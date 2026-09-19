"use client";

import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useState } from "react";
import { Check } from "lucide-react";
import { Button, Card, Field, Input, Notice, Textarea } from "@/components/ui";
import { getSupabase } from "@/lib/supabase/client";
import { t } from "@/i18n";

type Path = "family" | "carer" | "friend";

const schema = z.object({
  full_name: z.string().trim().min(1, t("app.required")).max(120),
  preferred_name: z.string().trim().max(60).optional(),
  display_name: z.string().trim().min(1, t("app.required")).max(80),
  relationship: z.string().trim().max(60).optional(),
  phone: z.string().trim().max(30).optional(),
  basis: z.enum(["self", "family_on_behalf", "legal_curator"]).optional(),
  consent_method: z.string().trim().max(500).optional(),
});
type Values = z.infer<typeof schema>;

export function CircleStartForm({ path }: { path: Path }) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const needsConsent = path !== "friend";
  const form = useForm<Values>({
    resolver: zodResolver(
      needsConsent
        ? schema.refine((v) => Boolean(v.basis), { path: ["basis"], message: t("app.required") }).refine((v) => Boolean(v.consent_method), {
            path: ["consent_method"],
            message: t("app.required"),
          })
        : schema,
    ),
    defaultValues: { basis: needsConsent ? undefined : undefined },
  });
  const errors = form.formState.errors;

  async function submit(values: Values) {
    setError(null);
    const { data, error: rpcError } = await getSupabase().rpc("create_circle", {
      p_setup_path: path,
      p_person: { full_name: values.full_name, preferred_name: values.preferred_name || null },
      p_member: {
        display_name: values.display_name,
        relationship: values.relationship || null,
        phone: values.phone || null,
        whatsapp: values.phone || null,
      },
      p_consent: needsConsent
        ? {
            basis: values.basis,
            method: values.consent_method,
            given_by_name: values.display_name,
            relationship: values.relationship || null,
          }
        : undefined,
    });
    if (rpcError || !data) {
      setError(t("app.somethingWrong"));
      return;
    }
    router.push(path === "friend" ? `/c/${data}/members?invite=lead` : `/c/${data}/setup${path === "carer" ? "?invite=lead" : ""}`);
    router.refresh();
  }

  const title = path === "family" ? t("wizardStart.familyTitle") : path === "carer" ? t("wizardStart.carerTitle") : t("wizardStart.friendTitle");

  return (
    <form onSubmit={form.handleSubmit(submit)} className="flex flex-col gap-6" noValidate>
      <h1 className="text-3xl font-bold">{title}</h1>
      {path === "carer" ? <Notice tone="info">{t("wizardStart.carerNote")}</Notice> : null}
      {path === "friend" ? <Notice tone="info">{t("wizardStart.friendNote")}</Notice> : null}
      <Card className="grid gap-4 sm:grid-cols-2">
        <Field label={t("wizardStart.personName")} htmlFor="full_name" error={errors.full_name?.message}>
          <Input id="full_name" {...form.register("full_name")} />
        </Field>
        <Field label={t("wizardStart.personCalled")} htmlFor="preferred_name" optional>
          <Input id="preferred_name" {...form.register("preferred_name")} />
        </Field>
        <Field label={t("wizardStart.yourName")} htmlFor="display_name" error={errors.display_name?.message}>
          <Input id="display_name" autoComplete="name" {...form.register("display_name")} />
        </Field>
        <Field label={t("wizardStart.relationship")} htmlFor="relationship" hint={t("wizardStart.relationshipHint")} optional>
          <Input id="relationship" {...form.register("relationship")} />
        </Field>
        <Field label={t("wizardStart.yourPhone")} htmlFor="phone" hint={t("wizardStart.yourPhoneHint")} optional>
          <Input id="phone" type="tel" autoComplete="tel" {...form.register("phone")} />
        </Field>
      </Card>

      {needsConsent ? (
        <Card className="flex flex-col gap-4">
          <h2 className="text-xl font-bold">{t("wizardStart.consentTitle")}</h2>
          <p className="text-muted">{t("wizardStart.consentIntro")}</p>
          <fieldset className="flex flex-col gap-2">
            <legend className="sr-only">{t("wizardStart.consentTitle")}</legend>
            {(
              [
                ["self", t("wizardStart.consentSelf")],
                ["family_on_behalf", t("wizardStart.consentFamily")],
                ["legal_curator", t("wizardStart.consentCurator")],
              ] as const
            ).map(([value, label]) => (
              <label key={value} className="flex min-h-12 items-center gap-3 rounded-xl border border-line px-4 has-[:checked]:border-primary has-[:checked]:bg-primary-soft">
                <input type="radio" value={value} className="size-5 accent-[var(--primary)]" {...form.register("basis")} />
                {label}
              </label>
            ))}
          </fieldset>
          {errors.basis ? <Notice tone="danger">{errors.basis.message}</Notice> : null}
          <Field label={t("wizardStart.consentHow")} htmlFor="consent_method" hint={t("wizardStart.consentHowHint")} error={errors.consent_method?.message}>
            <Textarea id="consent_method" rows={3} {...form.register("consent_method")} />
          </Field>
        </Card>
      ) : null}

      {error ? <Notice tone="danger">{error}</Notice> : null}
      <Button type="submit" size="lg" icon={Check} busy={form.formState.isSubmitting}>
        {form.formState.isSubmitting ? t("wizardStart.creating") : t("wizardStart.create")}
      </Button>
    </form>
  );
}
