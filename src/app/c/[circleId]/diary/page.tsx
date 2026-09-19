"use client";

import { useState } from "react";
import { Activity, Lightbulb } from "lucide-react";
import { Card, EmptyState, PageHeader, SectionTitle, Spinner, Tabs } from "@/components/ui";
import { Gate } from "@/components/workspace/gate";
import { EntityManager, type FieldDef } from "@/components/entity-manager";
import { useCircle } from "@/lib/circle/context";
import { getSupabase } from "@/lib/supabase/client";
import { useLoad } from "@/lib/use-load";
import { dailyTrends, SCORED_KINDS, topTriggers, whatHelped, type BehaviourEntry, type DiaryEntry } from "@/lib/diary";
import { addDays, formatDateTime, formatDayMonth, isoDate, startOfDay } from "@/lib/time";
import { messages, t, tDynamic } from "@/i18n";

type TabKey = "entries" | "trends" | "behaviour";
const DIARY_KINDS = Object.keys(messages.diary.kinds);
const TRIGGERS = Object.keys(messages.diary.triggerOptions);
const SCORES = ["1", "2", "3", "4", "5"];

function diaryFields(): FieldDef[] {
  return [
    { name: "entry_date", label: t("diary.date"), type: "date", required: true, defaultValue: isoDate(new Date()) },
    { name: "kind", label: t("diary.kind"), type: "select", required: true, defaultValue: "mood", options: DIARY_KINDS.map((k) => ({ value: k, label: tDynamic(`diary.kinds.${k}`) })) },
    { name: "score", label: t("diary.score"), type: "select", options: SCORES.map((s) => ({ value: s, label: `${s} ${tDynamic(`diary.scores.${s}`)}` })) },
    { name: "note", label: t("diary.note"), type: "textarea" },
  ];
}

function behaviourFields(): FieldDef[] {
  return [
    { name: "occurred_at", label: t("diary.occurred"), type: "datetime", required: true },
    { name: "before_text", label: t("diary.before"), type: "textarea", required: true },
    { name: "behaviour_text", label: t("diary.behaviourWhat"), type: "textarea", required: true },
    { name: "helped_text", label: t("diary.helped"), type: "textarea" },
    { name: "intensity", label: t("diary.intensity"), type: "select", options: SCORES.map((s) => ({ value: s, label: `${s} ${tDynamic(`diary.intensities.${s}`)}` })) },
    { name: "triggers", label: t("diary.triggers"), type: "multi", hint: t("diary.triggersHint"), options: TRIGGERS.map((k) => ({ value: k, label: tDynamic(`diary.triggerOptions.${k}`) })) },
  ];
}

function useNames() {
  const { circle } = useCircle();
  const { data } = useLoad(async () => {
    const { data: rows } = await getSupabase().from("circle_members").select("user_id, display_name").eq("circle_id", circle.id);
    return Object.fromEntries((rows ?? []).map((m) => [m.user_id, m.display_name ?? ""])) as Record<string, string>;
  }, [circle.id]);
  return data ?? {};
}

function Entries() {
  const { circle, can, userId } = useCircle();
  const names = useNames();
  return (
    <EntityManager
      table="diary_entries"
      circleId={circle.id}
      fields={diaryFields()}
      addLabel={t("diary.add")}
      canEdit={can.logCare}
      canUpdate={can.logCare}
      canDelete={can.editMedicines}
      order={{ column: "entry_date", ascending: false }}
      extraInsert={{ logged_by: userId }}
      columns={2}
      renderItem={(row) => (
        <div className="flex flex-col gap-1">
          <p className="font-bold">
            {tDynamic(`diary.kinds.${String(row.kind)}`)}
            {row.score ? `: ${row.score} ${tDynamic(`diary.scores.${String(row.score)}`)}` : ""}
          </p>
          <p className="text-sm text-muted">{formatDayMonth(new Date(`${String(row.entry_date)}T12:00:00`))}</p>
          {row.note ? <p>{String(row.note)}</p> : null}
          {row.logged_by && names[String(row.logged_by)] ? <p className="text-sm text-muted">{t("diary.loggedBy", { name: names[String(row.logged_by)] })}</p> : null}
        </div>
      )}
    />
  );
}

function Trends() {
  const { circle } = useCircle();
  const { data, loading } = useLoad(async () => {
    const today = startOfDay(new Date());
    const sb = getSupabase();
    const [diary, behaviour] = await Promise.all([
      sb.from("diary_entries").select("entry_date, kind, score").eq("circle_id", circle.id).gte("entry_date", isoDate(addDays(today, -13))),
      sb.from("behaviour_logs").select("triggers, helped_text, occurred_at").eq("circle_id", circle.id).gte("occurred_at", addDays(today, -30).toISOString()),
    ]);
    return { diary: (diary.data ?? []) as DiaryEntry[], behaviour: (behaviour.data ?? []) as BehaviourEntry[] };
  }, [circle.id]);
  if (loading || !data) return <Spinner />;
  const trends = dailyTrends(data.diary, new Date());
  const triggers = topTriggers(data.behaviour);
  const helped = whatHelped(data.behaviour);

  return (
    <div className="flex flex-col gap-6">
      <Card>
        <SectionTitle>{t("diary.trends")}</SectionTitle>
        <p className="mb-3 text-muted">{t("diary.trendsHelp")}</p>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] border-collapse text-center text-sm">
            <thead>
              <tr>
                <th scope="col" className="p-1 text-left">
                  {t("diary.kind")}
                </th>
                {trends.dates.map((d) => (
                  <th key={d} scope="col" className="p-1 font-semibold">
                    {d.slice(8)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {SCORED_KINDS.map((kind) => (
                <tr key={kind}>
                  <th scope="row" className="p-1 text-left font-semibold">
                    {tDynamic(`diary.kinds.${kind}`)}
                  </th>
                  {trends.rows[kind].map((v, i) => (
                    <td key={trends.dates[i]} className="p-1">
                      {v === null ? (
                        <span className="text-muted">.</span>
                      ) : (
                        <span
                          className="inline-flex min-w-8 items-center justify-center rounded-md border border-line font-bold"
                          style={{ background: `color-mix(in oklab, var(--primary) ${v * 12}%, transparent)` }}
                          title={tDynamic(`diary.scores.${Math.round(v)}`)}
                        >
                          {v}
                        </span>
                      )}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
      <Card>
        <SectionTitle>
          <span className="flex items-center gap-2">
            <Activity aria-hidden className="size-5" /> {t("diary.possibleTriggers")}
          </span>
        </SectionTitle>
        <p className="mb-3 text-muted">{t("diary.possibleTriggersHelp")}</p>
        {triggers.length ? (
          <ol className="flex flex-col gap-2">
            {triggers.map((tr) => (
              <li key={tr.trigger} className="flex items-center gap-3">
                <span className="w-56 font-semibold">{tDynamic(`diary.triggerOptions.${tr.trigger}`, undefined, tr.trigger)}</span>
                <span className="h-3 rounded-full bg-primary" style={{ width: `${Math.min(100, tr.count * 12)}%` }} aria-hidden />
                <span>{tr.count}</span>
              </li>
            ))}
          </ol>
        ) : (
          <EmptyState>{t("diary.noTriggers")}</EmptyState>
        )}
      </Card>
      <Card>
        <SectionTitle>
          <span className="flex items-center gap-2">
            <Lightbulb aria-hidden className="size-5" /> {t("diary.whatHelped")}
          </span>
        </SectionTitle>
        {helped.length ? (
          <ul className="list-disc pl-6">
            {helped.map((h) => (
              <li key={h}>{h}</li>
            ))}
          </ul>
        ) : (
          <EmptyState>{t("diary.noTriggers")}</EmptyState>
        )}
      </Card>
    </div>
  );
}

function Behaviour() {
  const { circle, can, userId } = useCircle();
  return (
    <EntityManager
      table="behaviour_logs"
      circleId={circle.id}
      fields={behaviourFields()}
      title={t("diary.behaviour")}
      addLabel={t("diary.addBehaviour")}
      canEdit={can.logCare}
      canDelete={can.editMedicines}
      order={{ column: "occurred_at", ascending: false }}
      extraInsert={{ logged_by: userId }}
      columns={2}
      renderItem={(row) => (
        <div className="flex flex-col gap-1">
          <p className="text-sm text-muted">{formatDateTime(String(row.occurred_at))}</p>
          <p>
            <span className="font-semibold">{t("diary.before")}: </span>
            {String(row.before_text)}
          </p>
          <p>
            <span className="font-semibold">{t("diary.behaviourWhat")}: </span>
            {String(row.behaviour_text)}
          </p>
          {row.helped_text ? (
            <p>
              <span className="font-semibold">{t("diary.helped")}: </span>
              {String(row.helped_text)}
            </p>
          ) : null}
          {row.intensity ? <p className="text-sm">{tDynamic(`diary.intensities.${String(row.intensity)}`)}</p> : null}
          {Array.isArray(row.triggers) && row.triggers.length ? (
            <p className="text-sm text-muted">{(row.triggers as string[]).map((x) => tDynamic(`diary.triggerOptions.${x}`, undefined, x)).join(", ")}</p>
          ) : null}
        </div>
      )}
    />
  );
}

export default function DiaryPage() {
  const { can } = useCircle();
  const [tab, setTab] = useState<TabKey>("entries");
  return (
    <Gate module="diary" allow={can.seeCare}>
      <div className="flex flex-col gap-4">
        <PageHeader title={t("diary.title")} />
        <Tabs<TabKey>
          label={t("diary.title")}
          value={tab}
          onChange={setTab}
          options={[
            { value: "entries", label: t("diary.title") },
            { value: "trends", label: t("diary.trends") },
            { value: "behaviour", label: t("diary.behaviour") },
          ]}
        />
        {tab === "entries" ? <Entries /> : null}
        {tab === "trends" ? <Trends /> : null}
        {tab === "behaviour" ? <Behaviour /> : null}
      </div>
    </Gate>
  );
}
