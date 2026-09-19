"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { HeartPulse, LogOut, Save, ShieldCheck, UserMinus, XCircle } from "lucide-react";
import { Badge, Button, Card, EmptyState, Field, Input, Notice, PageHeader, SectionTitle, Select, Spinner } from "@/components/ui";
import { InviteCreator } from "@/components/workspace/invite-creator";
import { useCircle } from "@/lib/circle/context";
import { getSupabase } from "@/lib/supabase/client";
import { useLoad } from "@/lib/use-load";
import type { Role } from "@/lib/permissions";
import { formatDayMonth } from "@/lib/time";
import { t, tDynamic } from "@/i18n";

type Member = {
  id: string;
  user_id: string;
  role: Role;
  health_access: boolean;
  can_manage: boolean;
  display_name: string | null;
  relationship: string | null;
  phone: string | null;
  whatsapp: string | null;
};
type Invite = { id: string; code: string; role: Role; email: string | null; phone: string | null; expires_at: string };

const ROLES: Role[] = ["lead", "family", "carer", "friend", "clinician"];

function MyDetails({ me, onSaved }: { me: Member; onSaved: () => void }) {
  const [form, setForm] = useState({ display_name: me.display_name ?? "", relationship: me.relationship ?? "", phone: me.phone ?? "", whatsapp: me.whatsapp ?? "" });
  const [status, setStatus] = useState<"idle" | "saved" | "error">("idle");
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    // Keep the form in step when the member row reloads.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setForm({ display_name: me.display_name ?? "", relationship: me.relationship ?? "", phone: me.phone ?? "", whatsapp: me.whatsapp ?? "" });
  }, [me]);

  async function save() {
    setBusy(true);
    const { error } = await getSupabase()
      .from("circle_members")
      .update({
        display_name: form.display_name.trim() || null,
        relationship: form.relationship.trim() || null,
        phone: form.phone.trim() || null,
        whatsapp: form.whatsapp.trim() || null,
      })
      .eq("id", me.id);
    setBusy(false);
    setStatus(error ? "error" : "saved");
    if (!error) onSaved();
  }

  return (
    <Card className="flex flex-col gap-4">
      <SectionTitle>{t("members.myDetails")}</SectionTitle>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label={t("members.displayName")} htmlFor="me-name">
          <Input id="me-name" value={form.display_name} onChange={(e) => setForm({ ...form, display_name: e.target.value })} />
        </Field>
        <Field label={t("members.relationship")} htmlFor="me-rel" optional>
          <Input id="me-rel" value={form.relationship} onChange={(e) => setForm({ ...form, relationship: e.target.value })} />
        </Field>
        <Field label={t("members.phone")} htmlFor="me-phone" optional>
          <Input id="me-phone" type="tel" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
        </Field>
        <Field label={t("members.whatsapp")} htmlFor="me-wa" optional>
          <Input id="me-wa" type="tel" value={form.whatsapp} onChange={(e) => setForm({ ...form, whatsapp: e.target.value })} />
        </Field>
      </div>
      {status === "saved" ? <Notice tone="success">{t("app.saved")}</Notice> : null}
      {status === "error" ? <Notice tone="danger">{t("app.somethingWrong")}</Notice> : null}
      <div>
        <Button icon={Save} onClick={save} busy={busy}>
          {t("app.save")}
        </Button>
      </div>
    </Card>
  );
}

function MemberRow({ m, isMe, isLead, onChanged, onError }: { m: Member; isMe: boolean; isLead: boolean; onChanged: () => void; onError: (msg: string) => void }) {
  async function update(patch: Partial<Member>) {
    const { error } = await getSupabase().from("circle_members").update(patch).eq("id", m.id);
    if (error) onError(error.message.includes("Lead") ? t("members.lastLead") : t("app.somethingWrong"));
    onChanged();
  }
  async function remove() {
    if (!window.confirm(t("app.confirmDelete"))) return;
    const { error } = await getSupabase().from("circle_members").delete().eq("id", m.id);
    if (error) onError(error.message.includes("Lead") ? t("members.lastLead") : t("app.somethingWrong"));
    onChanged();
  }

  return (
    <Card as="li" className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-2">
        <p className="text-lg font-bold">{m.display_name || t("app.notSet")}</p>
        {isMe ? <Badge tone="info">{t("members.you")}</Badge> : null}
        <Badge tone="neutral" icon={ShieldCheck}>
          {tDynamic(`roles.${m.role}`)}
        </Badge>
        {m.role === "carer" && m.health_access ? (
          <Badge tone="success" icon={HeartPulse}>
            {t("members.healthAccess")}
          </Badge>
        ) : null}
        {m.can_manage && m.role !== "lead" ? <Badge tone="info">{t("members.canManage")}</Badge> : null}
      </div>
      {m.relationship ? <p className="text-muted">{m.relationship}</p> : null}
      {m.phone ? <p className="text-sm">{m.phone}</p> : null}
      {isLead && !isMe ? (
        <div className="flex flex-wrap items-end gap-2">
          <Field label={t("members.changeRole")} htmlFor={`role-${m.id}`}>
            <Select id={`role-${m.id}`} value={m.role} onChange={(e) => void update({ role: e.target.value as Role })}>
              {ROLES.map((r) => (
                <option key={r} value={r}>
                  {tDynamic(`roles.${r}`)}
                </option>
              ))}
            </Select>
          </Field>
          {m.role === "carer" ? (
            <Button size="sm" variant="secondary" icon={HeartPulse} onClick={() => void update({ health_access: !m.health_access })}>
              {m.health_access ? t("members.healthRemove") : t("members.healthApprove")}
            </Button>
          ) : null}
          {m.role !== "lead" && m.role !== "clinician" ? (
            <Button size="sm" variant="secondary" onClick={() => void update({ can_manage: !m.can_manage })}>
              {t("members.canManage")}: {m.can_manage ? t("app.on") : t("app.off")}
            </Button>
          ) : null}
          <Button size="sm" variant="ghost" icon={UserMinus} onClick={() => void remove()}>
            {t("members.removeMember")}
          </Button>
        </div>
      ) : null}
    </Card>
  );
}

export default function MembersPage() {
  const { circle, can, userId } = useCircle();
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const { data, loading, reload } = useLoad(async () => {
    const sb = getSupabase();
    const [members, invites] = await Promise.all([
      sb.from("circle_members").select("id, user_id, role, health_access, can_manage, display_name, relationship, phone, whatsapp").eq("circle_id", circle.id).order("created_at"),
      can.manage
        ? sb.from("invites").select("id, code, role, email, phone, expires_at").eq("circle_id", circle.id).is("accepted_at", null).is("revoked_at", null).gt("expires_at", new Date().toISOString()).order("created_at", { ascending: false })
        : Promise.resolve({ data: [] }),
    ]);
    return { members: (members.data ?? []) as Member[], invites: (invites.data ?? []) as Invite[] };
  }, [circle.id]);

  const me = data?.members.find((m) => m.user_id === userId) ?? null;

  async function revoke(id: string) {
    await getSupabase().from("invites").update({ revoked_at: new Date().toISOString() }).eq("id", id);
    await reload();
  }

  async function leave() {
    if (!me || !window.confirm(t("app.confirmDelete"))) return;
    const { error: leaveError } = await getSupabase().from("circle_members").delete().eq("id", me.id);
    if (leaveError) {
      setError(leaveError.message.includes("Lead") ? t("members.lastLead") : t("app.somethingWrong"));
      return;
    }
    router.push("/home");
    router.refresh();
  }

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title={t("members.title")} />
      {error ? <Notice tone="danger">{error}</Notice> : null}
      {loading || !data ? (
        <Spinner />
      ) : (
        <>
          <ul className="grid gap-3 lg:grid-cols-2" data-testid="members">
            {data.members.map((m) => (
              <MemberRow key={m.id} m={m} isMe={m.user_id === userId} isLead={can.isLead} onChanged={() => void reload()} onError={setError} />
            ))}
          </ul>
          {can.manage ? (
            <section className="flex flex-col gap-3">
              <SectionTitle>{t("members.invite")}</SectionTitle>
              <InviteCreator
                circleId={circle.id}
                circleName={circle.name}
                allowedRoles={can.isLead ? ROLES : ["family", "carer", "friend", "clinician"]}
                onCreated={() => void reload()}
              />
              <SectionTitle>{t("members.pending")}</SectionTitle>
              {data.invites.length === 0 ? (
                <EmptyState>{t("app.empty")}</EmptyState>
              ) : (
                <ul className="flex flex-col gap-2">
                  {data.invites.map((i) => (
                    <li key={i.id} className="flex flex-wrap items-center gap-3 rounded-xl border border-line bg-surface p-3">
                      <span className="font-mono text-lg font-bold tracking-widest">{i.code}</span>
                      <Badge tone="neutral">{tDynamic(`roles.${i.role}`)}</Badge>
                      <span className="text-muted">{i.email || i.phone || ""}</span>
                      <span className="text-sm text-muted">{t("members.expires", { date: formatDayMonth(new Date(i.expires_at)) })}</span>
                      <Button size="sm" variant="ghost" icon={XCircle} onClick={() => void revoke(i.id)}>
                        {t("members.revoke")}
                      </Button>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          ) : null}
          {me ? <MyDetails me={me} onSaved={() => void reload()} /> : null}
          <div>
            <Button variant="danger" icon={LogOut} onClick={() => void leave()}>
              {t("members.leave")}
            </Button>
          </div>
        </>
      )}
    </div>
  );
}
