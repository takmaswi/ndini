"use client";

import { useState } from "react";
import { Copy, Mail, MessageCircle, MessageSquare, UserPlus } from "lucide-react";
import { Button, Field, Input, Notice, Select, cx } from "@/components/ui";
import { getSupabase } from "@/lib/supabase/client";
import type { Role } from "@/lib/permissions";
import { t, tDynamic } from "@/i18n";

type Created = { code: string; email: string | null; phone: string | null; role: Role };

export function inviteLink(code: string): string {
  const origin = typeof window === "undefined" ? "" : window.location.origin;
  return `${origin}/join/${code}`;
}

export function InviteCreator({
  circleId,
  circleName,
  defaultRole = "family",
  allowedRoles = ["lead", "family", "carer", "friend", "clinician"],
  large,
  onCreated,
}: {
  circleId: string;
  circleName?: string;
  defaultRole?: Role;
  allowedRoles?: Role[];
  large?: boolean;
  onCreated?: () => void;
}) {
  const [role, setRole] = useState<Role>(defaultRole);
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [created, setCreated] = useState<Created | null>(null);
  const [copied, setCopied] = useState(false);

  async function create() {
    setBusy(true);
    setError(null);
    const { data, error: rpcError } = await getSupabase().rpc("create_invite", {
      p_circle: circleId,
      p_role: role,
      p_email: email || undefined,
      p_phone: phone || undefined,
    });
    setBusy(false);
    if (rpcError || !data) {
      setError(t("app.somethingWrong"));
      return;
    }
    const invite = data as unknown as Created;
    setCreated(invite);
    onCreated?.();
  }

  const link = created ? inviteLink(created.code) : "";
  const message = created
    ? t("members.inviteText", {
        circle: circleName ?? t("app.name"),
        role: tDynamic(`roles.${created.role}`),
        link,
        code: created.code,
      })
    : "";

  return (
    <div className={cx("flex flex-col gap-4 rounded-2xl border border-line bg-surface p-5", large && "text-lg")}>
      {!created ? (
        <>
          <Field label={t("members.role")} htmlFor="invite-role" hint={tDynamic(`roles.${role}Help`)}>
            <Select id="invite-role" value={role} onChange={(e) => setRole(e.target.value as Role)}>
              {allowedRoles.map((r) => (
                <option key={r} value={r}>
                  {tDynamic(`roles.${r}`)}
                </option>
              ))}
            </Select>
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label={t("members.email")} htmlFor="invite-email" optional>
              <Input id="invite-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
            </Field>
            <Field label={t("members.phone")} htmlFor="invite-phone" optional>
              <Input id="invite-phone" type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} />
            </Field>
          </div>
          <Button icon={UserPlus} onClick={create} busy={busy} size={large ? "lg" : "md"}>
            {t("members.create")}
          </Button>
        </>
      ) : (
        <>
          <div>
            <p className="font-semibold">{t("members.code")}</p>
            <p className="font-mono text-4xl font-bold tracking-[0.3em]" data-testid="invite-code">
              {created.code}
            </p>
          </div>
          <div>
            <p className="font-semibold">{t("members.link")}</p>
            <p className="break-all text-muted" data-testid="invite-link">
              {link}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button
              variant="secondary"
              icon={Copy}
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(link);
                  setCopied(true);
                } catch {
                  setCopied(false);
                }
              }}
            >
              {copied ? t("app.copied") : t("app.copy")}
            </Button>
            <a
              className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-line px-4 font-semibold hover:bg-surface-2"
              href={`https://wa.me/${(created.phone ?? "").replace(/[^0-9]/g, "")}?text=${encodeURIComponent(message)}`}
              target="_blank"
              rel="noreferrer"
            >
              <MessageCircle aria-hidden className="size-5" />
              {t("members.shareWhatsapp")}
            </a>
            <a
              className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-line px-4 font-semibold hover:bg-surface-2"
              href={`sms:${created.phone ?? ""}?&body=${encodeURIComponent(message)}`}
            >
              <MessageSquare aria-hidden className="size-5" />
              {t("members.shareSms")}
            </a>
            <a
              className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-line px-4 font-semibold hover:bg-surface-2"
              href={`mailto:${created.email ?? ""}?subject=${encodeURIComponent(t("app.name"))}&body=${encodeURIComponent(message)}`}
            >
              <Mail aria-hidden className="size-5" />
              {t("members.shareEmail")}
            </a>
          </div>
          <Button variant="ghost" onClick={() => setCreated(null)}>
            {t("members.invite")}
          </Button>
        </>
      )}
      {error ? <Notice tone="danger">{error}</Notice> : null}
    </div>
  );
}
