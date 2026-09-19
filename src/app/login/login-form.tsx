"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Mail, Phone, KeyRound } from "lucide-react";
import { Button, Card, Field, Input, Notice, Tabs } from "@/components/ui";
import { getSupabase } from "@/lib/supabase/client";
import { t } from "@/i18n";

type Method = "email" | "phone";

const emailSchema = z.object({ id: z.string().trim().email(t("app.required")) });
const phoneSchema = z.object({ id: z.string().trim().regex(/^\+?[0-9 ]{9,16}$/, t("auth.phoneHint")) });
const codeSchema = z.object({ code: z.string().trim().regex(/^[0-9]{6}$/, t("auth.wrongCode")) });

function normalisePhone(value: string): string {
  const digits = value.replace(/[^0-9+]/g, "");
  return digits.startsWith("+") ? digits : `+${digits}`;
}

export function LoginForm({ next, linkError }: { next: string; linkError: boolean }) {
  const router = useRouter();
  const [method, setMethod] = useState<Method>("email");
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [showCode, setShowCode] = useState(false);
  const [error, setError] = useState<string | null>(linkError ? t("auth.linkExpired") : null);

  const idForm = useForm<{ id: string }>({ resolver: zodResolver(method === "email" ? emailSchema : phoneSchema) });
  const codeForm = useForm<{ code: string }>({ resolver: zodResolver(codeSchema) });

  async function sendCode({ id }: { id: string }) {
    setError(null);
    const supabase = getSupabase();
    const redirect = `${window.location.origin}/auth/callback?next=${encodeURIComponent(next)}`;
    const result =
      method === "email"
        ? await supabase.auth.signInWithOtp({ email: id.trim(), options: { emailRedirectTo: redirect, shouldCreateUser: true } })
        : await supabase.auth.signInWithOtp({ phone: normalisePhone(id) });
    if (result.error) {
      setError(method === "phone" ? t("auth.phoneUnavailable") : t("app.somethingWrong"));
      return;
    }
    setSentTo(id.trim());
    setShowCode(true);
  }

  async function verify({ code }: { code: string }) {
    setError(null);
    const id = (sentTo ?? idForm.getValues("id") ?? "").trim();
    if (!id) {
      setError(t("app.required"));
      return;
    }
    const supabase = getSupabase();
    const result =
      method === "email"
        ? await supabase.auth.verifyOtp({ email: id, token: code.trim(), type: "email" })
        : await supabase.auth.verifyOtp({ phone: normalisePhone(id), token: code.trim(), type: "sms" });
    if (result.error) {
      setError(t("auth.wrongCode"));
      return;
    }
    router.replace(next);
    router.refresh();
  }

  return (
    <Card className="flex flex-col gap-5">
      <p className="text-muted">{t("auth.intro")}</p>
      <Tabs<Method>
        label={t("auth.title")}
        value={method}
        onChange={(m) => {
          setMethod(m);
          setSentTo(null);
          setShowCode(false);
          setError(null);
        }}
        options={[
          { value: "email", label: t("auth.emailTab") },
          { value: "phone", label: t("auth.phoneTab") },
        ]}
      />

      <form onSubmit={idForm.handleSubmit(sendCode)} className="flex flex-col gap-4" noValidate>
        <Field
          label={method === "email" ? t("auth.email") : t("auth.phone")}
          htmlFor="login-id"
          hint={method === "phone" ? t("auth.phoneHint") : undefined}
          error={idForm.formState.errors.id?.message}
        >
          <Input
            id="login-id"
            type={method === "email" ? "email" : "tel"}
            autoComplete={method === "email" ? "email" : "tel"}
            inputMode={method === "email" ? "email" : "tel"}
            {...idForm.register("id")}
          />
        </Field>
        <Button type="submit" icon={method === "email" ? Mail : Phone} busy={idForm.formState.isSubmitting}>
          {idForm.formState.isSubmitting ? t("auth.sending") : t("auth.sendCode")}
        </Button>
      </form>

      {sentTo ? (
        <Notice tone="success">
          {method === "email" ? t("auth.codeSentEmail", { email: sentTo }) : t("auth.codeSentPhone", { phone: sentTo })}
        </Notice>
      ) : null}

      {showCode ? (
        <form onSubmit={codeForm.handleSubmit(verify)} className="flex flex-col gap-4" noValidate>
          <Field label={t("auth.code")} htmlFor="login-code" error={codeForm.formState.errors.code?.message}>
            <Input id="login-code" inputMode="numeric" autoComplete="one-time-code" maxLength={6} {...codeForm.register("code")} />
          </Field>
          <Button type="submit" icon={KeyRound} busy={codeForm.formState.isSubmitting}>
            {codeForm.formState.isSubmitting ? t("auth.verifying") : t("auth.verify")}
          </Button>
        </form>
      ) : (
        <button type="button" className="self-start font-semibold text-primary underline underline-offset-4" onClick={() => setShowCode(true)}>
          {t("auth.haveCode")}
        </button>
      )}

      {error ? <Notice tone="danger">{error}</Notice> : null}
    </Card>
  );
}
