"use client";

import { useEffect, useState } from "react";
import { ExternalLink, Plus, RefreshCw, Save, Trash2 } from "lucide-react";
import { Button, Card, Field, Input, Notice, Select, Spinner, Textarea, Toggle } from "@/components/ui";
import { getSupabase } from "@/lib/supabase/client";
import { useCircle } from "@/lib/circle/context";
import { maybe, useLoad } from "@/lib/use-load";
import { t } from "@/i18n";

type Contact = { name: string; relationship: string; phone: string };

export function EmergencyCardEditor({ onSaved, submitLabel, showToken }: { onSaved?: () => void; submitLabel?: string; showToken?: (token: string) => void }) {
  const { circle, can } = useCircle();
  const [active, setActive] = useState(false);
  const [firstName, setFirstName] = useState("");
  const [notes, setNotes] = useState("");
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [status, setStatus] = useState<"idle" | "saved" | "error" | "regenerated">("idle");
  const [busy, setBusy] = useState(false);

  const { data, loading, reload } = useLoad(async () => {
    const supabase = getSupabase();
    const [card, people] = await Promise.all([
      supabase.from("emergency_cards").select("*").eq("circle_id", circle.id).maybeSingle(),
      supabase.from("people").select("name, relationship, phone").eq("circle_id", circle.id).order("sort_order"),
    ]);
    await supabase.rpc("log_view", { p_circle: circle.id, p_table: "emergency_cards" });
    return { card: maybe(card), people: maybe(people) ?? [] };
  }, [circle.id]);

  useEffect(() => {
    const card = data?.card;
    if (!card) return;
    // Filling the form once the card has loaded.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setActive(card.active);
    setFirstName(card.first_name);
    setNotes(card.critical_notes ?? "");
    setContacts(Array.isArray(card.contacts) ? (card.contacts as Contact[]) : []);
    showToken?.(card.token);
  }, [data, showToken]);

  if (!can.seeHealth) return <Notice tone="warning">{t("safety.hidden")}</Notice>;
  if (loading) return <Spinner />;
  const readOnly = !can.editEmergency;

  async function save() {
    setBusy(true);
    const { error } = await getSupabase()
      .from("emergency_cards")
      .update({
        active,
        first_name: firstName.trim() || "",
        critical_notes: notes.trim() || null,
        contacts: contacts.filter((c) => c.name.trim() && c.phone.trim()),
      })
      .eq("circle_id", circle.id);
    setBusy(false);
    setStatus(error ? "error" : "saved");
    if (!error) onSaved?.();
  }

  async function regenerate() {
    if (!window.confirm(t("safety.regenerateHelp"))) return;
    const { error } = await getSupabase().rpc("regenerate_emergency_token", { p_circle: circle.id });
    if (!error) {
      await reload();
      setStatus("regenerated");
    }
  }

  const token = data?.card?.token;

  return (
    <Card className="flex flex-col gap-4">
      <p className="text-muted">{t("safety.cardHelp")}</p>
      <Toggle checked={active} onChange={setActive} label={t("safety.cardActive")} disabled={readOnly} />
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label={t("safety.firstName")} htmlFor="ec-first">
          <Input id="ec-first" value={firstName} disabled={readOnly} onChange={(e) => setFirstName(e.target.value)} />
        </Field>
      </div>
      <Field label={t("safety.criticalNotes")} htmlFor="ec-notes" hint={t("safety.criticalNotesHint")} optional>
        <Textarea id="ec-notes" value={notes} disabled={readOnly} onChange={(e) => setNotes(e.target.value)} />
      </Field>

      <fieldset className="flex flex-col gap-3">
        <legend className="mb-2 font-semibold">{t("safety.contacts")}</legend>
        {contacts.map((c, i) => (
          <div key={i} className="grid gap-2 rounded-xl border border-line p-3 sm:grid-cols-[1fr_1fr_1fr_auto] sm:items-end">
            <Field label={t("safety.contactName")} htmlFor={`ec-n-${i}`}>
              <Input id={`ec-n-${i}`} value={c.name} disabled={readOnly} onChange={(e) => setContacts(contacts.map((x, j) => (j === i ? { ...x, name: e.target.value } : x)))} />
            </Field>
            <Field label={t("safety.contactRelationship")} htmlFor={`ec-r-${i}`}>
              <Input
                id={`ec-r-${i}`}
                value={c.relationship}
                disabled={readOnly}
                onChange={(e) => setContacts(contacts.map((x, j) => (j === i ? { ...x, relationship: e.target.value } : x)))}
              />
            </Field>
            <Field label={t("safety.contactPhone")} htmlFor={`ec-p-${i}`}>
              <Input
                id={`ec-p-${i}`}
                type="tel"
                value={c.phone}
                disabled={readOnly}
                onChange={(e) => setContacts(contacts.map((x, j) => (j === i ? { ...x, phone: e.target.value } : x)))}
              />
            </Field>
            {!readOnly ? (
              <Button variant="ghost" icon={Trash2} onClick={() => setContacts(contacts.filter((_, j) => j !== i))}>
                <span className="sr-only">{t("app.remove")}</span>
              </Button>
            ) : null}
          </div>
        ))}
        {!readOnly ? (
          <div className="flex flex-wrap gap-2">
            <Button variant="secondary" icon={Plus} onClick={() => setContacts([...contacts, { name: "", relationship: "", phone: "" }])}>
              {t("safety.addContact")}
            </Button>
            {data?.people && data.people.length ? (
              <Select
                aria-label={t("safety.fromPeople")}
                className="max-w-xs"
                value=""
                onChange={(e) => {
                  const p = data.people[Number(e.target.value)];
                  if (p) setContacts([...contacts, { name: p.name, relationship: p.relationship ?? "", phone: p.phone ?? "" }]);
                }}
              >
                <option value="">{t("safety.fromPeople")}</option>
                {data.people.map((p, i) => (
                  <option key={i} value={i}>
                    {p.name}
                  </option>
                ))}
              </Select>
            ) : null}
          </div>
        ) : null}
      </fieldset>

      {status === "saved" ? <Notice tone="success">{t("app.saved")}</Notice> : null}
      {status === "regenerated" ? <Notice tone="success">{t("safety.regenerated")}</Notice> : null}
      {status === "error" ? <Notice tone="danger">{t("app.somethingWrong")}</Notice> : null}

      <div className="flex flex-wrap gap-2">
        {!readOnly ? (
          <Button icon={Save} onClick={save} busy={busy}>
            {submitLabel ?? t("app.save")}
          </Button>
        ) : null}
        {token ? (
          <a
            href={`/e/${token}`}
            target="_blank"
            rel="noreferrer"
            className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-line px-4 font-semibold hover:bg-surface-2"
          >
            <ExternalLink aria-hidden className="size-5" />
            {t("safety.preview")}
          </a>
        ) : null}
        {!readOnly ? (
          <Button variant="secondary" icon={RefreshCw} onClick={regenerate}>
            {t("safety.regenerate")}
          </Button>
        ) : null}
      </div>
    </Card>
  );
}
