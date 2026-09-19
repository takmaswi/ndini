"use client";

import { useState } from "react";
import { Eye, EyeOff, Plus, Save, Trash2 } from "lucide-react";
import { Badge, Button, Card, EmptyState, Field, Input, Modal, Notice, Select, Spinner, Textarea } from "@/components/ui";
import { db } from "@/components/entity-manager";
import { useCircle } from "@/lib/circle/context";
import { useLoad } from "@/lib/use-load";
import { parseSortLines } from "@/lib/companion/games";
import { t, tDynamic } from "@/i18n";

type Kind = "proverb" | "song_line" | "sort";
type Item = { id: string; kind: Kind; title: string; data: Record<string, unknown>; enabled: boolean };

const KIND_LABEL: Record<Kind, string> = {
  proverb: "companion.activities.proverb",
  song_line: "companion.activities.songLine",
  sort: "companion.activities.sort",
};

function ActivityForm({ item, onDone }: { item: Item | null; onDone: () => void }) {
  const { circle } = useCircle();
  const data = (item?.data ?? {}) as { start?: string; end?: string; options?: string[]; groups?: string[]; items?: Array<{ label: string; group: number }> };
  const [kind, setKind] = useState<Kind>(item?.kind ?? "proverb");
  const [title, setTitle] = useState(item?.title ?? "");
  const [start, setStart] = useState(data.start ?? "");
  const [end, setEnd] = useState(data.end ?? "");
  const [options, setOptions] = useState((data.options ?? []).join("\n"));
  const [groupA, setGroupA] = useState(data.groups?.[0] ?? "");
  const [groupB, setGroupB] = useState(data.groups?.[1] ?? "");
  const [items, setItems] = useState((data.items ?? []).map((i) => `${i.label}: ${i.group + 1}`).join("\n"));
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function save() {
    setError(null);
    let payload: Record<string, unknown>;
    if (kind === "sort") {
      const parsed = parseSortLines(items);
      if (!groupA.trim() || !groupB.trim() || parsed.length < 2) {
        setError(t("activitiesAdmin.itemsHint"));
        return;
      }
      payload = { groups: [groupA.trim(), groupB.trim()], items: parsed };
    } else {
      if (!start.trim() || !end.trim()) {
        setError(t("app.required"));
        return;
      }
      payload = {
        start: start.trim(),
        end: end.trim(),
        options: options
          .split("\n")
          .map((s) => s.trim())
          .filter(Boolean),
      };
    }
    const row = { kind, title: title.trim() || (kind === "sort" ? `${groupA} / ${groupB}` : start.trim()), data: payload };
    setBusy(true);
    const res = item ? await db().from("activity_items").update(row).eq("id", item.id) : await db().from("activity_items").insert({ ...row, circle_id: circle.id });
    setBusy(false);
    if (res.error) setError(t("app.somethingWrong"));
    else onDone();
  }

  return (
    <div className="flex flex-col gap-4">
      <Field label={t("activitiesAdmin.kind")} htmlFor="a-kind">
        <Select id="a-kind" value={kind} onChange={(e) => setKind(e.target.value as Kind)} disabled={Boolean(item)}>
          {(Object.keys(KIND_LABEL) as Kind[]).map((k) => (
            <option key={k} value={k}>
              {tDynamic(KIND_LABEL[k])}
            </option>
          ))}
        </Select>
      </Field>
      <Field label={t("activitiesAdmin.itemTitle")} htmlFor="a-title" optional>
        <Input id="a-title" value={title} onChange={(e) => setTitle(e.target.value)} />
      </Field>
      {kind === "sort" ? (
        <>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label={t("activitiesAdmin.groupA")} htmlFor="a-ga">
              <Input id="a-ga" value={groupA} onChange={(e) => setGroupA(e.target.value)} />
            </Field>
            <Field label={t("activitiesAdmin.groupB")} htmlFor="a-gb">
              <Input id="a-gb" value={groupB} onChange={(e) => setGroupB(e.target.value)} />
            </Field>
          </div>
          <Field label={t("activitiesAdmin.items")} htmlFor="a-items" hint={t("activitiesAdmin.itemsHint")}>
            <Textarea id="a-items" rows={6} value={items} onChange={(e) => setItems(e.target.value)} />
          </Field>
        </>
      ) : (
        <>
          <Field label={t("activitiesAdmin.start")} htmlFor="a-start">
            <Input id="a-start" value={start} onChange={(e) => setStart(e.target.value)} />
          </Field>
          <Field label={t("activitiesAdmin.end")} htmlFor="a-end">
            <Input id="a-end" value={end} onChange={(e) => setEnd(e.target.value)} />
          </Field>
          <Field label={t("activitiesAdmin.options")} htmlFor="a-options" hint={t("activitiesAdmin.optionsHint")} optional>
            <Textarea id="a-options" rows={3} value={options} onChange={(e) => setOptions(e.target.value)} />
          </Field>
        </>
      )}
      {error ? <Notice tone="danger">{error}</Notice> : null}
      <div>
        <Button icon={Save} onClick={save} busy={busy}>
          {t("app.save")}
        </Button>
      </div>
    </div>
  );
}

export function ActivityManager() {
  const { circle, can } = useCircle();
  const [editing, setEditing] = useState<Item | "new" | null>(null);
  const { data, loading, reload } = useLoad(async () => {
    const { data: rows, error } = await db().from("activity_items").select("id, kind, title, data, enabled").eq("circle_id", circle.id).in("kind", ["proverb", "song_line", "sort"]).order("created_at");
    if (error) throw error;
    return (rows ?? []) as Item[];
  }, [circle.id]);

  async function toggle(item: Item) {
    await db().from("activity_items").update({ enabled: !item.enabled }).eq("id", item.id);
    await reload();
  }

  async function remove(item: Item) {
    if (!window.confirm(t("app.confirmDelete"))) return;
    await db().from("activity_items").delete().eq("id", item.id);
    await reload();
  }

  return (
    <section className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-xl font-bold">{t("activitiesAdmin.title")}</h2>
        {can.manage ? (
          <Button icon={Plus} onClick={() => setEditing("new")}>
            {t("activitiesAdmin.add")}
          </Button>
        ) : null}
      </div>
      <Notice tone="info">{t("activitiesAdmin.auto")}</Notice>
      {loading ? (
        <Spinner />
      ) : !data?.length ? (
        <EmptyState>{t("app.empty")}</EmptyState>
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2">
          {data.map((item) => (
            <Card as="li" key={item.id} className="flex flex-col gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <p className="text-lg font-bold">{item.title}</p>
                <Badge tone="neutral">{tDynamic(KIND_LABEL[item.kind])}</Badge>
                {item.enabled ? (
                  <Badge tone="success" icon={Eye}>
                    {t("activitiesAdmin.enabled")}
                  </Badge>
                ) : (
                  <Badge tone="neutral" icon={EyeOff}>
                    {t("app.off")}
                  </Badge>
                )}
              </div>
              {can.manage ? (
                <div className="flex flex-wrap gap-2">
                  <Button size="sm" variant="secondary" onClick={() => setEditing(item)}>
                    {t("app.edit")}
                  </Button>
                  <Button size="sm" variant="secondary" icon={item.enabled ? EyeOff : Eye} onClick={() => void toggle(item)}>
                    {item.enabled ? t("app.off") : t("app.on")}
                  </Button>
                  <Button size="sm" variant="ghost" icon={Trash2} onClick={() => void remove(item)}>
                    {t("app.delete")}
                  </Button>
                </div>
              ) : null}
            </Card>
          ))}
        </ul>
      )}
      <Modal open={editing !== null} onClose={() => setEditing(null)} title={editing === "new" ? t("activitiesAdmin.add") : t("app.edit")}>
        {editing !== null ? (
          <ActivityForm
            item={editing === "new" ? null : editing}
            onDone={() => {
              setEditing(null);
              void reload();
            }}
          />
        ) : null}
      </Modal>
    </section>
  );
}
