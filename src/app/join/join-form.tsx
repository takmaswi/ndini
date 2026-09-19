"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Check, Search } from "lucide-react";
import { Button, Card, Field, Input, Notice } from "@/components/ui";
import { getSupabase } from "@/lib/supabase/client";
import { t, tDynamic } from "@/i18n";

type Preview = { valid: boolean; role?: string; circle_name?: string; person_name?: string };

export function JoinForm({ initialCode = "" }: { initialCode?: string }) {
  const router = useRouter();
  const [code, setCode] = useState(initialCode);
  const [preview, setPreview] = useState<Preview | null>(null);
  const [name, setName] = useState("");
  const [relationship, setRelationship] = useState("");
  const [phone, setPhone] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const check = useCallback(async (value: string) => {
    setError(null);
    setPreview(null);
    const { data, error: rpcError } = await getSupabase().rpc("preview_invite", { p_code: value.trim().toUpperCase() });
    if (rpcError) {
      setError(t("app.somethingWrong"));
      return;
    }
    setPreview(data as Preview);
  }, []);

  useEffect(() => {
    if (initialCode.length === 6) {
      // Look the code up straight away when it came from a link.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      void check(initialCode);
    }
  }, [initialCode, check]);

  async function accept() {
    setBusy(true);
    setError(null);
    const { data, error: rpcError } = await getSupabase().rpc("accept_invite", {
      p_code: code.trim().toUpperCase(),
      p_display_name: name || undefined,
      p_relationship: relationship || undefined,
      p_phone: phone || undefined,
    });
    setBusy(false);
    if (rpcError || !data) {
      setError(t("join.invalid"));
      return;
    }
    router.push(`/c/${data}/dashboard`);
    router.refresh();
  }

  return (
    <div className="flex flex-col gap-5">
      <Card className="flex flex-col gap-4">
        <form
          className="flex flex-col gap-4"
          onSubmit={(e) => {
            e.preventDefault();
            void check(code);
          }}
        >
          <Field label={t("join.code")} htmlFor="join-code">
            <Input
              id="join-code"
              value={code}
              maxLength={6}
              autoCapitalize="characters"
              className="font-mono text-2xl tracking-[0.3em] uppercase"
              onChange={(e) => setCode(e.target.value.toUpperCase())}
            />
          </Field>
          <Button type="submit" variant="secondary" icon={Search} disabled={code.trim().length !== 6}>
            {t("join.check")}
          </Button>
        </form>
      </Card>

      {preview && !preview.valid ? <Notice tone="warning">{t("join.invalid")}</Notice> : null}

      {preview?.valid ? (
        <Card className="flex flex-col gap-4">
          <p className="text-xl font-semibold" data-testid="invite-preview">
            {t("join.invited", { circle: preview.person_name || preview.circle_name || "", role: tDynamic(`roles.${preview.role}`) })}
          </p>
          <Field label={t("members.displayName")} htmlFor="join-name" optional>
            <Input id="join-name" value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" />
          </Field>
          <Field label={t("members.relationship")} htmlFor="join-rel" optional>
            <Input id="join-rel" value={relationship} onChange={(e) => setRelationship(e.target.value)} />
          </Field>
          <Field label={t("members.phone")} htmlFor="join-phone" optional>
            <Input id="join-phone" type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} />
          </Field>
          <Button icon={Check} onClick={accept} busy={busy} size="lg">
            {t("join.accept")}
          </Button>
        </Card>
      ) : null}

      {error ? <Notice tone="danger">{error}</Notice> : null}
    </div>
  );
}
