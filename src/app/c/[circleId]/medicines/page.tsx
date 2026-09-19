"use client";

import { useState } from "react";
import { CheckCircle2, Hand, XCircle } from "lucide-react";
import { Button, Card, EmptyState, Notice, PageHeader, SectionTitle, Spinner, Tabs } from "@/components/ui";
import { Gate } from "@/components/workspace/gate";
import { DoseBadge } from "@/components/workspace/dose-badge";
import { MedicineList } from "@/components/medicines/medicine-list";
import { useCircle } from "@/lib/circle/context";
import { getSupabase } from "@/lib/supabase/client";
import { useLoad } from "@/lib/use-load";
import { adherence, dosesFor, type Dose, type Med, type MedLog } from "@/lib/medicines";
import { addDays, formatDateTime, formatTime, startOfDay } from "@/lib/time";
import { t, tDynamic } from "@/i18n";

type TabKey = "today" | "list" | "history";
const HISTORY_DAYS = 30;

function useMedicineData() {
  const { circle } = useCircle();
  return useLoad(async () => {
    const sb = getSupabase();
    const today = startOfDay(new Date());
    const [meds, logs, members] = await Promise.all([
      sb.from("medications").select("id, name, dose, times, active, start_date, end_date").eq("circle_id", circle.id).order("name"),
      sb.from("medication_logs").select("*").eq("circle_id", circle.id).gte("scheduled_for", addDays(today, -HISTORY_DAYS).toISOString()).order("scheduled_for", { ascending: false }),
      sb.from("circle_members").select("user_id, display_name").eq("circle_id", circle.id),
    ]);
    const names = Object.fromEntries((members.data ?? []).map((m) => [m.user_id, m.display_name ?? ""]));
    return { meds: (meds.data ?? []) as Med[], logs: (logs.data ?? []) as MedLog[], names };
  }, [circle.id]);
}

function TodayDoses() {
  const { circle, can, userId } = useCircle();
  const { data, loading, reload } = useMedicineData();
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState(false);

  async function log(dose: Dose, status: "given" | "missed" | "refused") {
    const key = `${dose.med.id}-${dose.time}`;
    setBusy(`${key}-${status}`);
    setError(false);
    const { error: insertError } = await getSupabase().from("medication_logs").insert({
      circle_id: circle.id,
      medication_id: dose.med.id,
      scheduled_for: dose.at.toISOString(),
      status,
      logged_by: userId,
    });
    setBusy(null);
    if (insertError) setError(true);
    await reload();
  }

  if (loading || !data) return <Spinner />;
  const doses = dosesFor(data.meds, data.logs, new Date(), new Date());
  if (!doses.length) return <EmptyState>{t("medicines.noDoses")}</EmptyState>;

  return (
    <div className="flex flex-col gap-3">
      {error ? <Notice tone="danger">{t("app.somethingWrong")}</Notice> : null}
      <ul className="grid gap-3 lg:grid-cols-2">
        {doses.map((dose) => {
          const key = `${dose.med.id}-${dose.time}`;
          return (
            <Card as="li" key={key} className="flex flex-col gap-3">
              <div className="flex flex-wrap items-center justify-between gap-2" data-testid={`dose-${dose.med.name}-${dose.time}`}>
                <div>
                  <p className="text-lg font-bold">
                    {dose.time} {dose.med.name}
                  </p>
                  <p className="text-muted">{dose.med.dose}</p>
                </div>
                <DoseBadge state={dose.state} />
              </div>
              {dose.log ? (
                <p className="text-sm text-muted">
                  {t("medicines.loggedBy", {
                    status: tDynamic(`notifications.statusWords.${dose.log.status}`),
                    time: formatTime(new Date(dose.log.logged_at)),
                    name: dose.log.logged_by ? data.names[dose.log.logged_by] : "",
                  })}
                </p>
              ) : null}
              {can.writeHealth ? (
                <div className="flex flex-wrap gap-2">
                  <Button size="sm" icon={CheckCircle2} busy={busy === `${key}-given`} onClick={() => void log(dose, "given")}>
                    {t("medicines.markGiven")}
                  </Button>
                  <Button size="sm" variant="secondary" icon={XCircle} busy={busy === `${key}-missed`} onClick={() => void log(dose, "missed")}>
                    {t("medicines.markMissed")}
                  </Button>
                  <Button size="sm" variant="secondary" icon={Hand} busy={busy === `${key}-refused`} onClick={() => void log(dose, "refused")}>
                    {t("medicines.markRefused")}
                  </Button>
                </div>
              ) : null}
            </Card>
          );
        })}
      </ul>
    </div>
  );
}

function History() {
  const { data, loading } = useMedicineData();
  if (loading || !data) return <Spinner />;
  const stats = adherence(data.logs);
  const medName = Object.fromEntries(data.meds.map((m) => [m.id, m.name]));
  return (
    <div className="flex flex-col gap-4">
      <Card>
        <SectionTitle>{t("medicines.adherence")}</SectionTitle>
        <p className="text-muted">{t("medicines.adherenceLast", { days: HISTORY_DAYS })}</p>
        <p className="text-2xl font-bold">{stats.rate === null ? t("app.notSet") : t("medicines.adherenceRate", { rate: stats.rate })}</p>
        <p>{t("doctor.adherence", { given: stats.given, missed: stats.missed, refused: stats.refused })}</p>
      </Card>
      <SectionTitle>{t("medicines.history")}</SectionTitle>
      {data.logs.length === 0 ? (
        <EmptyState>{t("app.empty")}</EmptyState>
      ) : (
        <ul className="flex flex-col gap-2">
          {data.logs.map((log) => (
            <li key={log.id} className="flex flex-wrap items-center gap-3 rounded-xl border border-line bg-surface p-3">
              <DoseBadge state={log.status} />
              <span className="font-semibold">{medName[log.medication_id] ?? ""}</span>
              <span className="text-muted">{formatDateTime(log.scheduled_for)}</span>
              {log.logged_by ? <span className="text-sm text-muted">{data.names[log.logged_by]}</span> : null}
              {log.notes ? <span className="text-sm">{log.notes}</span> : null}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export default function MedicinesPage() {
  const { can } = useCircle();
  const [tab, setTab] = useState<TabKey>("today");
  return (
    <Gate module="medicines" allow={can.seeHealth} deniedText={t("medicines.hidden")}>
      <div className="flex flex-col gap-4">
        <PageHeader title={t("medicines.title")} intro={t("medicines.notice")} />
        <Tabs<TabKey>
          label={t("medicines.title")}
          value={tab}
          onChange={setTab}
          options={[
            { value: "today", label: t("medicines.todayDoses") },
            { value: "list", label: t("medicines.title") },
            { value: "history", label: t("medicines.history") },
          ]}
        />
        {tab === "today" ? <TodayDoses /> : null}
        {tab === "list" ? <MedicineList /> : null}
        {tab === "history" ? <History /> : null}
      </div>
    </Gate>
  );
}
