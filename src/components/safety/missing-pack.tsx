"use client";

import { useEffect, useState } from "react";
import { CheckSquare, FileDown, RotateCcw, Save, Shirt } from "lucide-react";
import { Button, Card, Field, Input, Notice, SectionTitle, Spinner, Textarea } from "@/components/ui";
import { MediaPicker } from "@/components/media-picker";
import { useCircle } from "@/lib/circle/context";
import { getSupabase } from "@/lib/supabase/client";
import { maybe, useLoad } from "@/lib/use-load";
import { formatDateTime } from "@/lib/time";
import { t, tList } from "@/i18n";

type Pack = {
  photo_media_id: string | null;
  description: string;
  clothes_today: string;
  clothes_updated_at: string | null;
  usual_places: string;
  checklist: Record<string, boolean>;
  gps_app_link: string;
  gps_notes: string;
};

const EMPTY: Pack = { photo_media_id: null, description: "", clothes_today: "", clothes_updated_at: null, usual_places: "", checklist: {}, gps_app_link: "", gps_notes: "" };

export function MissingPack() {
  const { circle } = useCircle();
  const [pack, setPack] = useState<Pack>(EMPTY);
  const [status, setStatus] = useState<"idle" | "saved" | "error">("idle");
  const [busy, setBusy] = useState<string | null>(null);
  const steps = tList("safety.checklistSteps");

  const { data, loading } = useLoad(async () => {
    const sb = getSupabase();
    const row = maybe(await sb.from("missing_packs").select("*").eq("circle_id", circle.id).maybeSingle());
    await sb.rpc("log_view", { p_circle: circle.id, p_table: "missing_packs" });
    return row;
  }, [circle.id]);

  useEffect(() => {
    if (!data) return;
    // Filling the form once the pack has loaded.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setPack({
      photo_media_id: data.photo_media_id,
      description: data.description ?? "",
      clothes_today: data.clothes_today ?? "",
      clothes_updated_at: data.clothes_updated_at,
      usual_places: data.usual_places ?? "",
      checklist: (data.checklist ?? {}) as Record<string, boolean>,
      gps_app_link: data.gps_app_link ?? "",
      gps_notes: data.gps_notes ?? "",
    });
  }, [data]);

  async function write(patch: Partial<Pack>, key: string) {
    setBusy(key);
    const next = { ...pack, ...patch };
    const row = {
      circle_id: circle.id,
      photo_media_id: next.photo_media_id,
      description: next.description.trim() || null,
      clothes_today: next.clothes_today.trim() || null,
      clothes_updated_at: next.clothes_updated_at,
      usual_places: next.usual_places.trim() || null,
      checklist: next.checklist,
      gps_app_link: next.gps_app_link.trim() || null,
      gps_notes: next.gps_notes.trim() || null,
    };
    const { error } = await getSupabase().from("missing_packs").upsert(row, { onConflict: "circle_id" });
    setBusy(null);
    setStatus(error ? "error" : "saved");
    if (!error) setPack(next);
  }

  if (loading) return <Spinner />;

  return (
    <div className="flex flex-col gap-4">
      <Card className="flex flex-col gap-4">
        <SectionTitle
          action={
            <a href={`/api/c/${circle.id}/pdf/poster`} download className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-primary px-4 font-semibold text-primary-ink hover:opacity-90">
              <FileDown aria-hidden className="size-5" /> {t("safety.poster")}
            </a>
          }
        >
          {t("safety.missing")}
        </SectionTitle>
        <p className="text-muted">{t("safety.missingHelp")}</p>
        <MediaPicker circleId={circle.id} value={pack.photo_media_id} onChange={(id) => setPack({ ...pack, photo_media_id: id })} accept="image" label={t("safety.latestPhoto")} sensitive />
        <Field label={t("safety.description")} htmlFor="mp-desc" hint={t("safety.descriptionHint")}>
          <Textarea id="mp-desc" value={pack.description} onChange={(e) => setPack({ ...pack, description: e.target.value })} />
        </Field>
        <Field label={t("safety.clothesToday")} htmlFor="mp-clothes" hint={pack.clothes_updated_at ? t("safety.clothesUpdated", { time: formatDateTime(pack.clothes_updated_at) }) : undefined}>
          <Input id="mp-clothes" value={pack.clothes_today} onChange={(e) => setPack({ ...pack, clothes_today: e.target.value })} />
        </Field>
        <div>
          <Button variant="secondary" icon={Shirt} busy={busy === "clothes"} onClick={() => void write({ clothes_updated_at: new Date().toISOString() }, "clothes")}>
            {t("safety.updateClothes")}
          </Button>
        </div>
        <Field label={t("safety.usualPlaces")} htmlFor="mp-places">
          <Textarea id="mp-places" value={pack.usual_places} onChange={(e) => setPack({ ...pack, usual_places: e.target.value })} />
        </Field>
        <SectionTitle>{t("safety.gps")}</SectionTitle>
        <p className="text-muted">{t("safety.gpsExplain")}</p>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label={t("safety.gpsLink")} htmlFor="mp-gps" optional>
            <Input id="mp-gps" type="url" value={pack.gps_app_link} onChange={(e) => setPack({ ...pack, gps_app_link: e.target.value })} />
          </Field>
          <Field label={t("safety.gpsNotes")} htmlFor="mp-gpsn" optional>
            <Input id="mp-gpsn" value={pack.gps_notes} onChange={(e) => setPack({ ...pack, gps_notes: e.target.value })} />
          </Field>
        </div>
        {status === "saved" ? <Notice tone="success">{t("app.saved")}</Notice> : null}
        {status === "error" ? <Notice tone="danger">{t("app.somethingWrong")}</Notice> : null}
        <div>
          <Button icon={Save} busy={busy === "save"} onClick={() => void write({}, "save")}>
            {t("app.save")}
          </Button>
        </div>
      </Card>
      <Card className="flex flex-col gap-3">
        <SectionTitle
          action={
            <Button variant="ghost" size="sm" icon={RotateCcw} onClick={() => void write({ checklist: {} }, "reset")}>
              {t("safety.resetChecklist")}
            </Button>
          }
        >
          <span className="flex items-center gap-2">
            <CheckSquare aria-hidden className="size-5" /> {t("safety.checklist")}
          </span>
        </SectionTitle>
        <ol className="flex flex-col gap-2">
          {steps.map((step, i) => (
            <li key={step}>
              <label className="flex min-h-11 items-start gap-3 rounded-xl border border-line p-3">
                <input
                  type="checkbox"
                  className="mt-1 size-5 shrink-0 accent-[var(--primary)]"
                  checked={Boolean(pack.checklist[String(i)])}
                  onChange={(e) => void write({ checklist: { ...pack.checklist, [String(i)]: e.target.checked } }, `step-${i}`)}
                />
                <span>
                  {i + 1}. {step}
                </span>
              </label>
            </li>
          ))}
        </ol>
      </Card>
    </div>
  );
}
