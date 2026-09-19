"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Bot, Download, Save, Trash2 } from "lucide-react";
import { Button, Card, Field, Input, Notice, SectionTitle, Toggle } from "@/components/ui";
import { useCircle } from "@/lib/circle/context";
import { getSupabase } from "@/lib/supabase/client";
import { useLoad } from "@/lib/use-load";
import { MODULES, type Module } from "@/lib/permissions";
import { t, tDynamic } from "@/i18n";

export function CircleDetails() {
  const { circle, can } = useCircle();
  const router = useRouter();
  const [name, setName] = useState(circle.name);
  const [timezone, setTimezone] = useState(circle.timezone);
  const [status, setStatus] = useState<"idle" | "saved" | "error">("idle");
  const [busy, setBusy] = useState(false);
  if (!can.manage) return null;

  async function save() {
    setBusy(true);
    const { error } = await getSupabase().from("circles").update({ name: name.trim(), timezone: timezone.trim() || "Africa/Harare" }).eq("id", circle.id);
    setBusy(false);
    setStatus(error ? "error" : "saved");
    router.refresh();
  }

  return (
    <Card className="flex flex-col gap-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label={t("settings.circleName")} htmlFor="s-name">
          <Input id="s-name" value={name} onChange={(e) => setName(e.target.value)} />
        </Field>
        <Field label={t("settings.timezone")} htmlFor="s-tz">
          <Input id="s-tz" value={timezone} onChange={(e) => setTimezone(e.target.value)} />
        </Field>
      </div>
      {status === "saved" ? <Notice tone="success">{t("app.saved")}</Notice> : null}
      {status === "error" ? <Notice tone="danger">{t("app.somethingWrong")}</Notice> : null}
      <div>
        <Button icon={Save} onClick={save} busy={busy} disabled={!name.trim()}>
          {t("app.save")}
        </Button>
      </div>
    </Card>
  );
}

export function ModuleSettings() {
  const { circle, can, flags } = useCircle();
  const router = useRouter();
  const [state, setState] = useState<Record<string, boolean>>(() => Object.fromEntries(MODULES.map((m) => [m, flags[m] !== false])));
  const [cap, setCap] = useState(circle.ai_cap_usd === null ? "" : String(circle.ai_cap_usd));
  const [error, setError] = useState(false);
  const [capSaved, setCapSaved] = useState(false);

  const { data: spent } = useLoad(async () => {
    if (!can.isLead) return null;
    const month = new Date();
    const first = `${month.getFullYear()}-${String(month.getMonth() + 1).padStart(2, "0")}-01`;
    const { data } = await getSupabase().from("ai_usage").select("cost_usd").eq("circle_id", circle.id).eq("month", first).maybeSingle();
    return Number(data?.cost_usd ?? 0);
  }, [circle.id]);

  if (!can.isLead) return null;

  async function setModule(module: Module, enabled: boolean) {
    setState({ ...state, [module]: enabled });
    const { error: saveError } = await getSupabase().from("feature_flags").upsert({ circle_id: circle.id, module, enabled }, { onConflict: "circle_id,module" });
    setError(Boolean(saveError));
    router.refresh();
  }

  async function saveCap() {
    const value = cap.trim() === "" ? null : Math.max(0, Number(cap));
    if (value !== null && Number.isNaN(value)) return;
    const { error: saveError } = await getSupabase().from("circles").update({ ai_cap_usd: value }).eq("id", circle.id);
    setError(Boolean(saveError));
    setCapSaved(!saveError);
  }

  return (
    <>
      <Card className="flex flex-col gap-3">
        <SectionTitle>{t("settings.modules")}</SectionTitle>
        <p className="text-muted">{t("settings.modulesHelp")}</p>
        {MODULES.filter((m) => m !== "ai").map((m) => (
          <Toggle key={m} checked={state[m]} onChange={(v) => void setModule(m, v)} label={tDynamic(`settings.moduleNames.${m}`)} />
        ))}
      </Card>
      <Card className="flex flex-col gap-3">
        <SectionTitle>
          <span className="flex items-center gap-2">
            <Bot aria-hidden className="size-5" /> {t("settings.ai")}
          </span>
        </SectionTitle>
        <p className="text-muted">{t("settings.aiHelp")}</p>
        <Toggle checked={state.ai} onChange={(v) => void setModule("ai", v)} label={t("settings.moduleNames.ai")} />
        <div className="flex flex-wrap items-end gap-3">
          <Field label={t("settings.aiCap")} htmlFor="s-cap">
            <Input id="s-cap" type="number" min={0} step={1} value={cap} onChange={(e) => setCap(e.target.value)} className="max-w-40" />
          </Field>
          <Button variant="secondary" icon={Save} onClick={saveCap}>
            {t("app.save")}
          </Button>
        </div>
        {capSaved ? <Notice tone="success">{t("app.saved")}</Notice> : null}
        {spent !== null && spent !== undefined ? (
          <p>{t("settings.aiSpent", { amount: spent.toFixed(2), cap: cap.trim() === "" ? t("settings.aiCapDefault") : Number(cap).toFixed(2) })}</p>
        ) : null}
        <p className="text-sm text-muted">{t("settings.aiNoKey")}</p>
      </Card>
      {error ? <Notice tone="danger">{t("app.somethingWrong")}</Notice> : null}
    </>
  );
}

export function ExportSettings() {
  const { circle } = useCircle();
  return (
    <Card className="flex flex-col gap-3">
      <SectionTitle>{t("settings.export")}</SectionTitle>
      <p className="text-muted">{t("settings.exportHelp")}</p>
      <div className="flex flex-wrap gap-2">
        <a href={`/api/c/${circle.id}/export`} download className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-line px-4 font-semibold hover:bg-surface-2">
          <Download aria-hidden className="size-5" /> {t("settings.exportJson")}
        </a>
        <a href={`/api/c/${circle.id}/export/media`} download className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-line px-4 font-semibold hover:bg-surface-2">
          <Download aria-hidden className="size-5" /> {t("settings.exportMedia")}
        </a>
      </div>
    </Card>
  );
}

export function DeleteCircle() {
  const { circle, can } = useCircle();
  const router = useRouter();
  const [typed, setTyped] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  if (!can.isLead) return null;

  async function remove() {
    setBusy(true);
    setError(false);
    const res = await fetch(`/api/c/${circle.id}/delete`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ confirm: typed }) });
    setBusy(false);
    if (!res.ok) {
      setError(true);
      return;
    }
    router.push("/home?deleted=1");
    router.refresh();
  }

  return (
    <Card className="flex flex-col gap-3 border-2 border-danger">
      <SectionTitle>{t("settings.danger")}</SectionTitle>
      <p>{t("settings.dangerHelp")}</p>
      <Field label={t("settings.typeName", { name: circle.name })} htmlFor="s-del">
        <Input id="s-del" value={typed} onChange={(e) => setTyped(e.target.value)} autoComplete="off" />
      </Field>
      {error ? <Notice tone="danger">{t("app.somethingWrong")}</Notice> : null}
      <div>
        <Button variant="danger" icon={Trash2} onClick={remove} busy={busy} disabled={typed !== circle.name}>
          {t("settings.deleteNow")}
        </Button>
      </div>
    </Card>
  );
}
