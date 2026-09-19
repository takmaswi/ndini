"use client";

import { useMemo, useState } from "react";
import { CalendarDays, ChevronLeft, ChevronRight, MapPin, UserRound } from "lucide-react";
import { Badge, Button, Card, PageHeader, Spinner, Tabs } from "@/components/ui";
import { Gate } from "@/components/workspace/gate";
import { EntityManager, type FieldDef } from "@/components/entity-manager";
import { useCircle } from "@/lib/circle/context";
import { getSupabase } from "@/lib/supabase/client";
import { useLoad } from "@/lib/use-load";
import { addDays, formatDateTime, formatDayMonth, formatTime, formatWeekday, sameDay, startOfWeek } from "@/lib/time";
import { t, tDynamic } from "@/i18n";

type TabKey = "calendar" | "events" | "rota";
type Event = { id: string; kind: string; title: string; starts_at: string; ends_at: string | null; location: string | null; visitor_name: string | null };
type Shift = { id: string; carer_name: string; starts_at: string; ends_at: string; phone: string | null };

const EVENT_KINDS = ["visit", "appointment", "outing", "other"] as const;

function endAfterStart(v: Record<string, unknown>): string | null {
  if (v.ends_at && v.starts_at && String(v.ends_at) <= String(v.starts_at)) return t("schedule.endBeforeStart");
  return null;
}

function eventFields(): FieldDef[] {
  return [
    { name: "kind", label: t("schedule.kind"), type: "select", required: true, defaultValue: "visit", options: EVENT_KINDS.map((k) => ({ value: k, label: tDynamic(`schedule.kinds.${k}`) })) },
    { name: "title", label: t("schedule.eventTitle"), type: "text", required: true },
    { name: "starts_at", label: t("schedule.starts"), type: "datetime", required: true },
    { name: "ends_at", label: t("schedule.ends"), type: "datetime" },
    { name: "location", label: t("schedule.location"), type: "text" },
    { name: "visitor_name", label: t("schedule.visitor"), type: "text" },
    { name: "notes", label: t("schedule.notes"), type: "textarea" },
  ];
}

function WeekCalendar() {
  const { circle } = useCircle();
  const [weekStart, setWeekStart] = useState(() => startOfWeek(new Date()));
  const { data, loading } = useLoad(async () => {
    const sb = getSupabase();
    const from = weekStart.toISOString();
    const to = addDays(weekStart, 7).toISOString();
    const [events, shifts] = await Promise.all([
      sb.from("schedule_events").select("id, kind, title, starts_at, ends_at, location, visitor_name").eq("circle_id", circle.id).gte("starts_at", from).lt("starts_at", to).order("starts_at"),
      sb.from("rota_shifts").select("id, carer_name, starts_at, ends_at, phone").eq("circle_id", circle.id).lt("starts_at", to).gt("ends_at", from).order("starts_at"),
    ]);
    return { events: (events.data ?? []) as Event[], shifts: (shifts.data ?? []) as Shift[] };
  }, [circle.id, weekStart.getTime()]);

  const days = useMemo(() => Array.from({ length: 7 }, (_, i) => addDays(weekStart, i)), [weekStart]);
  const today = new Date();

  return (
    <section className="flex flex-col gap-4" aria-label={t("schedule.calendar")}>
      <div className="flex flex-wrap items-center gap-2">
        <Button variant="secondary" icon={ChevronLeft} onClick={() => setWeekStart(addDays(weekStart, -7))}>
          {t("schedule.previousWeek")}
        </Button>
        <p className="px-2 font-semibold">{formatDayMonth(weekStart)}</p>
        <Button variant="secondary" icon={ChevronRight} onClick={() => setWeekStart(addDays(weekStart, 7))}>
          {t("schedule.nextWeek")}
        </Button>
      </div>
      {loading || !data ? (
        <Spinner />
      ) : (
        <ol className="grid gap-3 md:grid-cols-7">
          {days.map((day) => {
            const events = data.events.filter((e) => sameDay(new Date(e.starts_at), day));
            const shifts = data.shifts.filter((s) => new Date(s.starts_at) < addDays(day, 1) && new Date(s.ends_at) > day);
            return (
              <Card as="li" key={day.toISOString()} className={sameDay(day, today) ? "border-2 border-primary p-3" : "p-3"}>
                <p className="font-bold">{formatWeekday(day)}</p>
                <p className="mb-2 text-sm text-muted">{formatDayMonth(day)}</p>
                <ul className="flex flex-col gap-2 text-sm">
                  {shifts.map((s) => (
                    <li key={s.id} className="rounded-lg bg-surface-2 p-2">
                      <span className="flex items-center gap-1 font-semibold">
                        <UserRound aria-hidden className="size-4" /> {s.carer_name}
                      </span>
                      {t("schedule.shiftTime", { start: formatTime(new Date(s.starts_at)), end: formatTime(new Date(s.ends_at)) })}
                    </li>
                  ))}
                  {events.map((e) => (
                    <li key={e.id} className="rounded-lg border border-line p-2">
                      <span className="flex items-center gap-1 font-semibold">
                        <CalendarDays aria-hidden className="size-4" /> {formatTime(new Date(e.starts_at))}
                      </span>
                      {e.title}
                      <span className="block text-muted">{tDynamic(`schedule.kinds.${e.kind}`)}</span>
                    </li>
                  ))}
                  {!events.length && !shifts.length ? <li className="text-muted">{t("schedule.nothing")}</li> : null}
                </ul>
              </Card>
            );
          })}
        </ol>
      )}
    </section>
  );
}

function RotaManager() {
  const { circle, can, userId } = useCircle();
  const { data: members } = useLoad(async () => {
    const { data } = await getSupabase().from("circle_members").select("id, display_name, role").eq("circle_id", circle.id).in("role", ["carer", "family", "lead"]);
    return data ?? [];
  }, [circle.id]);
  const fields: FieldDef[] = [
    { name: "carer_name", label: t("schedule.carerName"), type: "text", required: true },
    {
      name: "member_id",
      label: t("schedule.member"),
      type: "select",
      hint: t("schedule.noMember"),
      options: (members ?? []).map((m) => ({ value: m.id, label: `${m.display_name ?? ""} (${tDynamic(`roles.${m.role}`)})` })),
    },
    { name: "phone", label: t("schedule.phone"), type: "tel" },
    { name: "starts_at", label: t("schedule.starts"), type: "datetime", required: true },
    { name: "ends_at", label: t("schedule.ends"), type: "datetime", required: true },
    { name: "notes", label: t("schedule.notes"), type: "textarea" },
  ];
  return (
    <EntityManager
      key={members ? "ready" : "loading"}
      table="rota_shifts"
      circleId={circle.id}
      fields={fields}
      title={t("schedule.rota")}
      addLabel={t("schedule.addShift")}
      canEdit={can.logCare}
      canDelete={can.manage || can.editMedicines}
      order={{ column: "starts_at", ascending: false }}
      extraInsert={{ created_by: userId }}
      validate={endAfterStart}
      columns={2}
      renderItem={(row) => (
        <div className="flex flex-col gap-1">
          <p className="text-lg font-bold">{String(row.carer_name)}</p>
          <p>
            {formatDateTime(String(row.starts_at))} {t("app.to").toLowerCase()} {formatDateTime(String(row.ends_at))}
          </p>
          {row.phone ? <p className="text-muted">{String(row.phone)}</p> : null}
          {row.notes ? <p className="text-sm text-muted">{String(row.notes)}</p> : null}
        </div>
      )}
    />
  );
}

function EventList() {
  const { circle, can, userId } = useCircle();
  return (
    <EntityManager
      table="schedule_events"
      circleId={circle.id}
      fields={eventFields()}
      title={t("schedule.events")}
      addLabel={t("schedule.addEvent")}
      canEdit={can.logCare}
      canDelete={can.manage || can.editMedicines}
      order={{ column: "starts_at", ascending: false }}
      extraInsert={{ created_by: userId }}
      validate={endAfterStart}
      columns={2}
      renderItem={(row) => {
        const past = new Date(String(row.starts_at)) < new Date();
        return (
          <div className="flex flex-col gap-1">
            <div className="flex flex-wrap items-center gap-2">
              <p className="text-lg font-bold">{String(row.title)}</p>
              <Badge tone={past ? "neutral" : "info"} icon={CalendarDays}>
                {past ? t("schedule.past") : t("schedule.upcoming")}
              </Badge>
            </div>
            <p>
              {tDynamic(`schedule.kinds.${String(row.kind)}`)}: {formatDateTime(String(row.starts_at))}
            </p>
            {row.location ? (
              <p className="flex items-center gap-1 text-muted">
                <MapPin aria-hidden className="size-4" /> {String(row.location)}
              </p>
            ) : null}
            {row.visitor_name ? <p className="text-muted">{String(row.visitor_name)}</p> : null}
          </div>
        );
      }}
    />
  );
}

export default function SchedulePage() {
  const { can } = useCircle();
  const [tab, setTab] = useState<TabKey>("calendar");
  return (
    <Gate module="schedule" allow={can.seeCare}>
      <div className="flex flex-col gap-4">
        <PageHeader title={t("schedule.title")} />
        <Tabs<TabKey>
          label={t("schedule.title")}
          value={tab}
          onChange={setTab}
          options={[
            { value: "calendar", label: t("schedule.calendar") },
            { value: "events", label: t("schedule.events") },
            { value: "rota", label: t("schedule.rota") },
          ]}
        />
        {tab === "calendar" ? <WeekCalendar /> : null}
        {tab === "events" ? <EventList /> : null}
        {tab === "rota" ? <RotaManager /> : null}
      </div>
    </Gate>
  );
}
