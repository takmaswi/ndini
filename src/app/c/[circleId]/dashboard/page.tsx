"use client";

import Link from "next/link";
import { AlertTriangle, CalendarDays, Inbox, NotebookPen, Pill, UserRound } from "lucide-react";
import { Button, Card, EmptyState, LinkButton, Notice, PageHeader, Spinner } from "@/components/ui";
import { DoseBadge } from "@/components/workspace/dose-badge";
import { useCircle } from "@/lib/circle/context";
import { getSupabase } from "@/lib/supabase/client";
import { useLoad } from "@/lib/use-load";
import { dosesFor, type Med, type MedLog } from "@/lib/medicines";
import { addDays, formatDateTime, formatDayMonth, startOfDay } from "@/lib/time";
import { setupProgress, setupSectionsFor } from "@/lib/permissions";
import { notificationText } from "@/lib/notifications";
import { t, tDynamic } from "@/i18n";
import { isPreviewCircle } from "@/lib/preview";

type Duty = { source: string; name?: string | null; phone?: string | null };

export default function DashboardPage() {
  const { circle, can, member, flags, userId } = useCircle();
  const base = `/c/${circle.id}`;
  const { data, error, loading, reload } = useLoad(async () => {
    if (isPreviewCircle(circle.id)) {
      const response = await fetch("/api/preview/dashboard", { cache: "no-store" });
      if (!response.ok) throw new Error("Convex preview is unavailable");
      const preview = await response.json() as { diary: Array<{ id: string; entry_date: string; kind: string; score: number; note: string }> };
      return { duty: null as Duty | null, appt: null, doses: [], diary: preview.diary, pending: 0, alerts: [] };
    }
    const sb = getSupabase();
    const today = startOfDay(new Date());
    const [duty, appt, meds, logs, diary, pending, alerts] = await Promise.all([
      can.seeCare ? sb.rpc("get_on_duty", { p_circle: circle.id }) : Promise.resolve({ data: null }),
      can.seeCare
        ? sb.from("schedule_events").select("title, starts_at, location").eq("circle_id", circle.id).eq("kind", "appointment").gte("starts_at", new Date().toISOString()).order("starts_at").limit(1).maybeSingle()
        : Promise.resolve({ data: null }),
      can.seeHealth ? sb.from("medications").select("id, name, dose, times, active, start_date, end_date").eq("circle_id", circle.id).eq("active", true) : Promise.resolve({ data: [] }),
      can.seeHealth
        ? sb.from("medication_logs").select("*").eq("circle_id", circle.id).gte("scheduled_for", addDays(today, -1).toISOString()).lt("scheduled_for", addDays(today, 1).toISOString())
        : Promise.resolve({ data: [] }),
      can.seeCare ? sb.from("diary_entries").select("id, entry_date, kind, score, note").eq("circle_id", circle.id).order("created_at", { ascending: false }).limit(5) : Promise.resolve({ data: [] }),
      can.manage ? sb.from("memories").select("id", { count: "exact", head: true }).eq("circle_id", circle.id).eq("status", "pending") : Promise.resolve({ count: 0 }),
      sb
        .from("notifications")
        .select("id, type, data, created_at")
        .eq("user_id", userId)
        .eq("circle_id", circle.id)
        .is("read_at", null)
        .in("type", ["distress", "help", "medicine_missed", "medicine_not_logged"])
        .order("created_at", { ascending: false })
        .limit(5),
    ]);
    return {
      duty: (duty.data as Duty | null) ?? null,
      appt: appt.data as { title: string; starts_at: string; location: string | null } | null,
      doses: dosesFor((meds.data ?? []) as Med[], (logs.data ?? []) as MedLog[], today, new Date()),
      diary: (diary.data ?? []) as Array<{ id: string; entry_date: string; kind: string; score: number | null; note: string | null }>,
      pending: "count" in pending ? (pending.count ?? 0) : 0,
      alerts: (alerts.data ?? []) as Array<{ id: string; type: string; data: Record<string, unknown>; created_at: string }>,
    };
  }, [circle.id]);

  const progress = setupProgress(circle.setup_progress, setupSectionsFor(member));

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title={t("dashboard.title")} intro={formatDayMonth(new Date())} />
      {!progress.complete ? (
        <Notice tone="warning">
          <p className="font-semibold">{t("dashboard.setupIncomplete")}</p>
          <Link href={`${base}/setup`} className="font-semibold underline">
            {t("home.continueSetup")} ({t("wizard.progress", { done: progress.done, total: progress.total })})
          </Link>
        </Notice>
      ) : null}
      {loading ? (
        <Spinner />
      ) : error ? (
        <Notice tone="danger">
          <p className="mb-3">{t("app.somethingWrong")}</p>
          <Button variant="secondary" onClick={() => void reload()}>{t("app.tryAgain")}</Button>
        </Notice>
      ) : !data ? (
        <Spinner />
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {data.alerts.length ? (
            <Card className="border-danger/50 lg:col-span-2">
              <h2 className="mb-3 flex items-center gap-2 text-xl font-bold">
                <AlertTriangle aria-hidden className="size-5 text-danger" />
                {t("dashboard.alerts")}
              </h2>
              <ul className="flex flex-col gap-2">
                {data.alerts.map((a) => {
                  const text = notificationText(a.type, a.data);
                  return (
                    <li key={a.id}>
                      <strong>{text.title}</strong>: {text.body} <span className="text-muted">({formatDateTime(a.created_at)})</span>
                    </li>
                  );
                })}
              </ul>
            </Card>
          ) : null}

          {can.seeCare ? (
            <Card>
              <h2 className="mb-2 flex items-center gap-2 text-xl font-bold">
                <UserRound aria-hidden className="size-5 text-primary" />
                {t("dashboard.onDuty")}
              </h2>
              {data.duty && data.duty.source === "rota" ? (
                <p className="text-lg">
                  <strong>{data.duty.name}</strong> {data.duty.phone ? <a className="underline" href={`tel:${data.duty.phone}`}>{data.duty.phone}</a> : null}
                </p>
              ) : (
                <p className="text-muted">{t("dashboard.nobodyOnDuty")}</p>
              )}
              <h3 className="mb-1 mt-4 flex items-center gap-2 font-bold">
                <CalendarDays aria-hidden className="size-5 text-primary" />
                {t("dashboard.nextAppointment")}
              </h3>
              {data.appt ? (
                <p>
                  {data.appt.title}, {formatDateTime(data.appt.starts_at)}
                  {data.appt.location ? `, ${data.appt.location}` : ""}
                </p>
              ) : (
                <p className="text-muted">{t("dashboard.noAppointment")}</p>
              )}
            </Card>
          ) : null}

          {can.seeHealth && flags.medicines !== false ? (
            <Card>
              <h2 className="mb-3 flex items-center gap-2 text-xl font-bold">
                <Pill aria-hidden className="size-5 text-primary" />
                {t("dashboard.medicinesToday")}
              </h2>
              {data.doses.length === 0 ? (
                <p className="text-muted">{t("medicines.noDoses")}</p>
              ) : (
                <ul className="flex flex-col gap-2">
                  {data.doses.map((d) => (
                    <li key={`${d.med.id}${d.time}`} className="flex flex-wrap items-center justify-between gap-2">
                      <span>
                        <strong>{d.time}</strong> {d.med.name}
                      </span>
                      <DoseBadge state={d.state} />
                    </li>
                  ))}
                </ul>
              )}
              <Link href={`${base}/medicines`} className="mt-3 inline-block font-semibold text-primary underline">
                {t("medicines.log")}
              </Link>
            </Card>
          ) : null}

          {can.seeCare ? (
            <Card>
              <h2 className="mb-3 flex items-center gap-2 text-xl font-bold">
                <NotebookPen aria-hidden className="size-5 text-primary" />
                {t("dashboard.recentDiary")}
              </h2>
              {data.diary.length === 0 ? (
                <EmptyState>{t("dashboard.noDiary")}</EmptyState>
              ) : (
                <ul className="flex flex-col gap-2">
                  {data.diary.map((d) => (
                    <li key={d.id}>
                      <strong>{tDynamic(`diary.kinds.${d.kind}`)}</strong>
                      {d.score ? `, ${tDynamic(`diary.scores.${d.score}`)}` : ""}
                      {d.note ? `: ${d.note}` : ""} <span className="text-muted">({formatDayMonth(new Date(d.entry_date))})</span>
                    </li>
                  ))}
                </ul>
              )}
            </Card>
          ) : null}

          {can.manage && flags.memory_inbox !== false ? (
            <Card>
              <h2 className="mb-3 flex items-center gap-2 text-xl font-bold">
                <Inbox aria-hidden className="size-5 text-primary" />
                {t("dashboard.approvals")}
              </h2>
              <p className="mb-3 text-3xl font-bold" data-testid="pending-count">
                {data.pending}
              </p>
              {data.pending ? (
                <LinkButton href={`${base}/inbox`} variant="secondary">
                  {t("dashboard.reviewNow")}
                </LinkButton>
              ) : (
                <p className="text-muted">{t("dashboard.noApprovals")}</p>
              )}
            </Card>
          ) : null}
        </div>
      )}
    </div>
  );
}
