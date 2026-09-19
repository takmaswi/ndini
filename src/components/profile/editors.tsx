"use client";

import { useEffect, useState } from "react";
import { Plus, Save, Trash2 } from "lucide-react";
import { Button, Card, Field, Input, Notice, Spinner, Textarea } from "@/components/ui";
import { EntityManager, type FieldDef } from "@/components/entity-manager";
import { getSupabase } from "@/lib/supabase/client";
import { useCircle } from "@/lib/circle/context";
import { useSignedUrls } from "@/lib/media";
import { maybe, must, useLoad } from "@/lib/use-load";
import { t, tDynamic } from "@/i18n";

type SaveProps = { onSaved?: () => void; submitLabel?: string };

const lines = (v: string) =>
  v
    .split("\n")
    .map((s) => s.trim())
    .filter(Boolean);

function Photo({ id, urls }: { id: unknown; urls: Record<string, string> }) {
  const url = typeof id === "string" ? urls[id] : undefined;
  if (!url) return null;
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={url} alt="" className="size-20 shrink-0 rounded-xl border border-line object-cover" />;
}

export function PeopleEditor() {
  const { circle, can, member } = useCircle();
  const { data } = useLoad(async () => must(await getSupabase().from("people").select("photo_media_id").eq("circle_id", circle.id)), [circle.id]);
  const urls = useSignedUrls((data ?? []).map((p) => p.photo_media_id));
  const fields: FieldDef[] = [
    { name: "name", label: t("people.name"), type: "text", required: true },
    { name: "relationship", label: t("people.relationship"), type: "text" },
    { name: "relationship_phrase", label: t("people.relationshipPhrase"), type: "text", hint: t("people.relationshipPhraseHint") },
    { name: "phone", label: t("people.phone"), type: "tel" },
    { name: "whatsapp", label: t("people.whatsapp"), type: "tel" },
    {
      name: "call_method",
      label: t("people.callMethod"),
      type: "select",
      required: true,
      defaultValue: "phone",
      options: [
        { value: "phone", label: t("people.callPhone") },
        { value: "whatsapp", label: t("people.callWhatsapp") },
      ],
    },
    { name: "photo_media_id", label: t("people.photo"), type: "image" },
    { name: "voice_media_id", label: t("people.voice"), type: "audio" },
    { name: "notes", label: t("people.notes"), type: "textarea" },
    { name: "show_on_companion", label: t("people.showOnCompanion"), type: "checkbox", defaultValue: true },
    { name: "sort_order", label: t("people.sortOrder"), type: "number", defaultValue: "0" },
  ];
  const editable = can.manage || member.role === "family";
  return (
    <EntityManager
      table="people"
      circleId={circle.id}
      fields={fields}
      addLabel={t("people.add")}
      canEdit={editable}
      canDelete={can.manage}
      columns={2}
      renderItem={(row) => (
        <div className="flex items-center gap-4">
          <Photo id={row.photo_media_id} urls={urls} />
          <div>
            <p className="text-lg font-bold">{String(row.name)}</p>
            <p className="text-muted">{String(row.relationship_phrase ?? row.relationship ?? "")}</p>
            {row.phone ? <p>{String(row.phone)}</p> : null}
          </div>
        </div>
      )}
    />
  );
}

export function ChaptersEditor() {
  const { circle, can, member } = useCircle();
  const kinds = ["childhood", "school", "work", "marriage", "children", "today", "other"];
  const fields: FieldDef[] = [
    { name: "kind", label: t("chapters.kind"), type: "select", required: true, defaultValue: "childhood", options: kinds.map((k) => ({ value: k, label: tDynamic(`chapters.kinds.${k}`) })) },
    { name: "title", label: t("chapters.chapterTitle"), type: "text", required: true },
    { name: "body", label: t("chapters.body"), type: "textarea" },
    { name: "sort_order", label: t("people.sortOrder"), type: "number", defaultValue: "0" },
  ];
  return (
    <EntityManager
      table="life_chapters"
      circleId={circle.id}
      fields={fields}
      addLabel={t("chapters.add")}
      canEdit={can.manage || member.role === "family"}
      canDelete={can.manage}
      renderItem={(row) => (
        <div>
          <p className="text-sm font-semibold text-muted">{tDynamic(`chapters.kinds.${row.kind}`)}</p>
          <p className="text-lg font-bold">{String(row.title)}</p>
          {row.body ? <p className="line-clamp-3 text-muted">{String(row.body)}</p> : null}
        </div>
      )}
    />
  );
}

function usePerson() {
  const { circle } = useCircle();
  return useLoad(async () => must(await getSupabase().from("persons").select("*").eq("circle_id", circle.id).single()), [circle.id]);
}

export function LikesEditor({ onSaved, submitLabel }: SaveProps) {
  const { circle } = useCircle();
  const { data, loading } = usePerson();
  const [fav, setFav] = useState("");
  const [likes, setLikes] = useState("");
  const [dislikes, setDislikes] = useState("");
  const [status, setStatus] = useState<"idle" | "saved" | "error">("idle");
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (!data) return;
    // Filling the form once the profile has loaded.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setFav(data.favourite_things.join("\n"));
    setLikes(data.likes.join("\n"));
    setDislikes(data.dislikes.join("\n"));
  }, [data]);
  if (loading) return <Spinner />;
  async function save() {
    setBusy(true);
    const { error } = await getSupabase()
      .from("persons")
      .update({ favourite_things: lines(fav), likes: lines(likes), dislikes: lines(dislikes) })
      .eq("circle_id", circle.id);
    setBusy(false);
    setStatus(error ? "error" : "saved");
    if (!error) onSaved?.();
  }
  return (
    <Card className="flex flex-col gap-4">
      <Field label={t("profile.favouriteThings")} htmlFor="fav" hint={t("profile.listHint")}>
        <Textarea id="fav" rows={3} value={fav} onChange={(e) => setFav(e.target.value)} />
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label={t("profile.likes")} htmlFor="likes" hint={t("profile.listHint")}>
          <Textarea id="likes" rows={5} value={likes} onChange={(e) => setLikes(e.target.value)} />
        </Field>
        <Field label={t("profile.dislikes")} htmlFor="dislikes" hint={t("profile.listHint")}>
          <Textarea id="dislikes" rows={5} value={dislikes} onChange={(e) => setDislikes(e.target.value)} />
        </Field>
      </div>
      {status === "saved" ? <Notice tone="success">{t("app.saved")}</Notice> : null}
      {status === "error" ? <Notice tone="danger">{t("app.somethingWrong")}</Notice> : null}
      <div>
        <Button icon={Save} onClick={save} busy={busy}>
          {submitLabel ?? t("app.save")}
        </Button>
      </div>
    </Card>
  );
}

export function MoodsEditor({ onSaved, submitLabel }: SaveProps) {
  const { circle } = useCircle();
  const { data, loading } = usePerson();
  const [upsets, setUpsets] = useState("");
  const [calms, setCalms] = useState("");
  const [status, setStatus] = useState<"idle" | "saved" | "error">("idle");
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (!data) return;
    // Filling the form once the profile has loaded.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setUpsets(data.upsets ?? "");
    setCalms(data.calms ?? "");
  }, [data]);
  if (loading) return <Spinner />;
  async function save() {
    setBusy(true);
    const { error } = await getSupabase()
      .from("persons")
      .update({ upsets: upsets.trim() || null, calms: calms.trim() || null })
      .eq("circle_id", circle.id);
    setBusy(false);
    setStatus(error ? "error" : "saved");
    if (!error) onSaved?.();
  }
  return (
    <Card className="flex flex-col gap-4">
      <Field label={t("profile.upsets")} htmlFor="upsets">
        <Textarea id="upsets" rows={5} value={upsets} onChange={(e) => setUpsets(e.target.value)} />
      </Field>
      <Field label={t("profile.calms")} htmlFor="calms">
        <Textarea id="calms" rows={5} value={calms} onChange={(e) => setCalms(e.target.value)} />
      </Field>
      {status === "saved" ? <Notice tone="success">{t("app.saved")}</Notice> : null}
      {status === "error" ? <Notice tone="danger">{t("app.somethingWrong")}</Notice> : null}
      <div>
        <Button icon={Save} onClick={save} busy={busy}>
          {submitLabel ?? t("app.save")}
        </Button>
      </div>
    </Card>
  );
}

type RoutineItem = { time: string; activity: string };

export function RoutineEditor({ onSaved, submitLabel }: SaveProps) {
  const { circle } = useCircle();
  const { data, loading } = usePerson();
  const [items, setItems] = useState<RoutineItem[]>([]);
  const [status, setStatus] = useState<"idle" | "saved" | "error">("idle");
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (!data) return;
    const routine = Array.isArray(data.daily_routine) ? (data.daily_routine as RoutineItem[]) : [];
    // Filling the form once the profile has loaded.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setItems(routine.length ? routine : [{ time: "07:00", activity: "" }]);
  }, [data]);
  if (loading) return <Spinner />;
  async function save() {
    setBusy(true);
    const clean = items.filter((i) => i.activity.trim()).sort((a, b) => a.time.localeCompare(b.time));
    const { error } = await getSupabase().from("persons").update({ daily_routine: clean }).eq("circle_id", circle.id);
    setBusy(false);
    setStatus(error ? "error" : "saved");
    if (!error) onSaved?.();
  }
  return (
    <Card className="flex flex-col gap-4">
      <ul className="flex flex-col gap-3">
        {items.map((item, index) => (
          <li key={index} className="flex flex-wrap items-end gap-3">
            <Field label={t("profile.routineTime")} htmlFor={`rt-${index}`}>
              <Input
                id={`rt-${index}`}
                type="time"
                value={item.time}
                onChange={(e) => setItems(items.map((it, i) => (i === index ? { ...it, time: e.target.value } : it)))}
                className="w-36"
              />
            </Field>
            <div className="min-w-48 flex-1">
              <Field label={t("profile.routineActivity")} htmlFor={`ra-${index}`}>
                <Input
                  id={`ra-${index}`}
                  value={item.activity}
                  onChange={(e) => setItems(items.map((it, i) => (i === index ? { ...it, activity: e.target.value } : it)))}
                />
              </Field>
            </div>
            <Button variant="ghost" icon={Trash2} onClick={() => setItems(items.filter((_, i) => i !== index))}>
              <span className="sr-only">{t("app.remove")}</span>
            </Button>
          </li>
        ))}
      </ul>
      <div className="flex flex-wrap gap-2">
        <Button variant="secondary" icon={Plus} onClick={() => setItems([...items, { time: "12:00", activity: "" }])}>
          {t("profile.addRoutine")}
        </Button>
        <Button icon={Save} onClick={save} busy={busy}>
          {submitLabel ?? t("app.save")}
        </Button>
      </div>
      {status === "saved" ? <Notice tone="success">{t("app.saved")}</Notice> : null}
      {status === "error" ? <Notice tone="danger">{t("app.somethingWrong")}</Notice> : null}
    </Card>
  );
}

const HEALTH_FIELDS = [
  ["diagnosis", "health.diagnosis"],
  ["stage", "health.stage"],
  ["hearing", "health.hearing"],
  ["vision", "health.vision"],
  ["mobility", "health.mobility"],
  ["allergies", "health.allergies"],
  ["conditions", "health.conditions"],
  ["doctor_name", "health.doctorName"],
  ["doctor_phone", "health.doctorPhone"],
  ["clinic", "health.clinic"],
  ["medical_aid", "health.medicalAid"],
  ["blood_group", "health.bloodGroup"],
] as const;

type HealthKey = (typeof HEALTH_FIELDS)[number][0] | "notes";

export function HealthEditor({ onSaved, submitLabel }: SaveProps) {
  const { circle, can } = useCircle();
  const [values, setValues] = useState<Partial<Record<HealthKey, string>>>({});
  const [status, setStatus] = useState<"idle" | "saved" | "error">("idle");
  const [busy, setBusy] = useState(false);
  const { data, loading } = useLoad(async () => {
    const res = await getSupabase().from("person_health").select("*").eq("circle_id", circle.id).maybeSingle();
    await getSupabase().rpc("log_view", { p_circle: circle.id, p_table: "person_health" });
    return maybe(res);
  }, [circle.id]);
  useEffect(() => {
    if (!data) return;
    const next: Partial<Record<HealthKey, string>> = {};
    for (const [key] of HEALTH_FIELDS) next[key] = (data[key] as string | null) ?? "";
    next.notes = data.notes ?? "";
    // Filling the form once the record has loaded.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setValues(next);
  }, [data]);

  if (!can.seeHealth) return <Notice tone="warning">{t("health.hidden")}</Notice>;
  if (loading) return <Spinner />;
  const readOnly = !can.editMedicines;

  async function save() {
    setBusy(true);
    const row = Object.fromEntries(Object.entries(values).map(([k, v]) => [k, v?.trim() ? v.trim() : null]));
    const { error } = await getSupabase()
      .from("person_health")
      .upsert({ ...row, circle_id: circle.id }, { onConflict: "circle_id" });
    setBusy(false);
    setStatus(error ? "error" : "saved");
    if (!error) onSaved?.();
  }

  return (
    <Card className="flex flex-col gap-4">
      <div className="grid gap-4 sm:grid-cols-2">
        {HEALTH_FIELDS.map(([key, label]) => (
          <Field key={key} label={t(label)} htmlFor={`h-${key}`} optional>
            <Input
              id={`h-${key}`}
              disabled={readOnly}
              value={values[key] ?? ""}
              onChange={(e) => setValues({ ...values, [key]: e.target.value })}
            />
          </Field>
        ))}
      </div>
      <Field label={t("health.notes")} htmlFor="h-notes" optional>
        <Textarea id="h-notes" disabled={readOnly} value={values.notes ?? ""} onChange={(e) => setValues({ ...values, notes: e.target.value })} />
      </Field>
      {status === "saved" ? <Notice tone="success">{t("app.saved")}</Notice> : null}
      {status === "error" ? <Notice tone="danger">{t("app.somethingWrong")}</Notice> : null}
      {!readOnly ? (
        <div>
          <Button icon={Save} onClick={save} busy={busy}>
            {submitLabel ?? t("app.save")}
          </Button>
        </div>
      ) : null}
    </Card>
  );
}
