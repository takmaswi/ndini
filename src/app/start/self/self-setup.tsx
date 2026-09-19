"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { ArrowLeft, ArrowRight, Check, Volume2 } from "lucide-react";
import { Button, Field, Input, Notice } from "@/components/ui";
import { InviteCreator } from "@/components/workspace/invite-creator";
import { getSupabase } from "@/lib/supabase/client";
import { speak, stopSpeaking } from "@/lib/speech";
import { t } from "@/i18n";

const schema = z.object({
  full_name: z.string().trim().min(1, t("app.required")).max(120),
  preferred_name: z.string().trim().max(60).optional(),
  fav1: z.string().trim().max(80).optional(),
  fav2: z.string().trim().max(80).optional(),
  fav3: z.string().trim().max(80).optional(),
  call_name: z.string().trim().max(80).optional(),
  call_relationship: z.string().trim().max(80).optional(),
  call_phone: z.string().trim().max(30).optional(),
  consent: z.boolean().refine((v) => v, t("app.required")),
});
type Values = z.infer<typeof schema>;

const STEPS: Array<{ question: string; fields: Array<keyof Values> }> = [
  { question: t("self.nameQ"), fields: ["full_name"] },
  { question: t("self.calledQ"), fields: ["preferred_name"] },
  { question: t("self.favouritesQ"), fields: ["fav1", "fav2", "fav3"] },
  { question: t("self.callQ"), fields: ["call_name", "call_relationship", "call_phone", "consent"] },
];

export function SelfSetup() {
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [circleId, setCircleId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const interacted = useRef(false);
  const form = useForm<Values>({ resolver: zodResolver(schema), defaultValues: { consent: false } });

  const question = STEPS[step]?.question ?? "";

  useEffect(() => {
    // Read each question aloud once the person has tapped something (browsers block sound before that).
    if (interacted.current && !circleId) speak(question, { rate: 0.8 });
    return () => stopSpeaking();
  }, [question, circleId]);

  async function next() {
    interacted.current = true;
    const ok = await form.trigger(STEPS[step].fields);
    if (!ok) return;
    if (step < STEPS.length - 1) {
      setStep(step + 1);
      return;
    }
    await form.handleSubmit(finish)();
  }

  async function finish(values: Values) {
    setError(null);
    const favourites = [values.fav1, values.fav2, values.fav3].filter((v): v is string => Boolean(v && v.trim()));
    const { data, error: rpcError } = await getSupabase().rpc("create_circle", {
      p_setup_path: "self",
      p_person: {
        full_name: values.full_name,
        preferred_name: values.preferred_name || null,
        favourite_things: favourites,
        call_person: values.call_name
          ? { name: values.call_name, relationship: values.call_relationship ?? "", phone: values.call_phone ?? "" }
          : null,
      },
      p_member: { display_name: values.preferred_name || values.full_name },
      p_consent: { basis: "self", method: t("self.consent"), given_by_name: values.full_name },
    });
    if (rpcError || !data) {
      setError(t("app.somethingWrong"));
      return;
    }
    setCircleId(data);
  }

  if (circleId) {
    return (
      <section className="flex flex-col gap-6">
        <h1 className="text-4xl font-bold">{t("self.supportTitle")}</h1>
        <p className="text-2xl leading-snug">{t("self.supportText")}</p>
        <Button variant="secondary" icon={Volume2} size="lg" onClick={() => speak(`${t("self.supportTitle")}. ${t("self.supportText")}`)}>
          {t("self.listen")}
        </Button>
        <InviteCreator circleId={circleId} defaultRole="family" large />
        <Button variant="secondary" size="lg" onClick={() => router.push(`/c/${circleId}/dashboard`)}>
          {t("self.supportLater")}
        </Button>
      </section>
    );
  }

  const errors = form.formState.errors;

  return (
    <form
      className="flex flex-col gap-6 text-xl"
      onSubmit={(e) => {
        e.preventDefault();
        void next();
      }}
      noValidate
    >
      <p className="text-lg font-semibold text-muted">{t("self.step", { n: step + 1, total: STEPS.length })}</p>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <h1 className="text-4xl font-bold leading-tight">{question}</h1>
        <Button
          variant="secondary"
          icon={Volume2}
          size="lg"
          onClick={() => {
            interacted.current = true;
            speak(question, { rate: 0.8 });
          }}
        >
          {t("self.listen")}
        </Button>
      </div>

      {step === 0 ? (
        <Field label={t("profile.fullName")} htmlFor="full_name" error={errors.full_name?.message}>
          <Input id="full_name" className="min-h-16 text-2xl" autoComplete="name" {...form.register("full_name")} />
        </Field>
      ) : null}
      {step === 1 ? (
        <Field label={t("profile.preferredName")} htmlFor="preferred_name" optional>
          <Input id="preferred_name" className="min-h-16 text-2xl" {...form.register("preferred_name")} />
        </Field>
      ) : null}
      {step === 2
        ? ([1, 2, 3] as const).map((n) => (
            <Field key={n} label={t("self.favouriteLabel", { n })} htmlFor={`fav${n}`} optional>
              <Input id={`fav${n}`} className="min-h-16 text-2xl" {...form.register(`fav${n}`)} />
            </Field>
          ))
        : null}
      {step === 3 ? (
        <>
          <Field label={t("self.callName")} htmlFor="call_name" optional>
            <Input id="call_name" className="min-h-16 text-2xl" {...form.register("call_name")} />
          </Field>
          <Field label={t("self.callRelationship")} htmlFor="call_relationship" optional>
            <Input id="call_relationship" className="min-h-16 text-2xl" {...form.register("call_relationship")} />
          </Field>
          <Field label={t("self.callPhone")} htmlFor="call_phone" optional>
            <Input id="call_phone" type="tel" className="min-h-16 text-2xl" {...form.register("call_phone")} />
          </Field>
          <label className="flex items-start gap-3 rounded-xl border border-line bg-surface p-4">
            <input type="checkbox" className="mt-1 size-7 accent-[var(--primary)]" {...form.register("consent")} />
            <span>{t("self.consent")}</span>
          </label>
          {errors.consent ? <Notice tone="danger">{errors.consent.message}</Notice> : null}
        </>
      ) : null}

      {error ? <Notice tone="danger">{error}</Notice> : null}

      <div className="flex flex-wrap gap-3">
        {step > 0 ? (
          <Button variant="secondary" size="lg" icon={ArrowLeft} onClick={() => setStep(step - 1)}>
            {t("app.back")}
          </Button>
        ) : null}
        <Button type="submit" size="lg" icon={step === STEPS.length - 1 ? Check : ArrowRight} busy={form.formState.isSubmitting}>
          {step === STEPS.length - 1 ? t("self.finish") : t("app.next")}
        </Button>
      </div>
    </form>
  );
}
