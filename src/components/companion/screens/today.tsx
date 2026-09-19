"use client";

import { Moon, Sun, Sunrise, Sunset, type LucideIcon } from "lucide-react";
import { dayPart, formatDayMonth, formatTime, formatWeekday, sameDay, spokenTime, type DayPart } from "@/lib/time";
import { useCompanion, useScreenText } from "../context";
import { useNow } from "./home";
import { t } from "@/i18n";

const PART_ICON: Record<DayPart, LucideIcon> = { morning: Sunrise, afternoon: Sun, evening: Sunset, night: Moon };
const PART_TEXT = {
  morning: "companion.today.morning",
  afternoon: "companion.today.afternoon",
  evening: "companion.today.evening",
  night: "companion.today.night",
} as const;

export function TodayScreen() {
  const { snap } = useCompanion();
  const now = useNow();
  const part = dayPart(now);
  const Icon = PART_ICON[part];
  const todays = snap.events.filter((e) => sameDay(new Date(e.starts_at), now));
  const visitors = todays.filter((e) => e.kind === "visit");
  const upcoming = todays.find((e) => new Date(e.starts_at).getTime() > now.getTime());
  const hhmm = formatTime(now);
  const routineNext = snap.person.daily_routine.find((r) => r.time > hhmm);
  const nextText = upcoming ? `${formatTime(new Date(upcoming.starts_at))} ${upcoming.title}` : routineNext ? `${routineNext.time} ${routineNext.activity}` : t("companion.today.nothingNext");
  const shift = snap.rota.find((s) => new Date(s.starts_at) <= now && new Date(s.ends_at) >= now);
  const duty = shift?.carer_name ?? null;

  const lines = [
    t("companion.today.itIs", { day: formatWeekday(now) }),
    t("companion.today.date", { date: formatDayMonth(now) }),
    t("companion.today.time", { time: spokenTime(now) }),
    t(PART_TEXT[part]),
  ];
  const visitText = visitors.length
    ? `${t("companion.today.visiting")}: ${visitors.map((v) => v.visitor_name || v.title).join(", ")}.`
    : t("companion.today.noVisitors");
  useScreenText(`${lines.join(" ")} ${visitText} ${t("companion.today.next")}: ${nextText}.${duty ? ` ${t("companion.today.onDuty")}: ${duty}.` : ""}`);

  return (
    <section className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center gap-6 rounded-3xl border-[3px] border-line bg-surface p-6">
        <Icon aria-hidden className="size-28 shrink-0" strokeWidth={1.8} />
        <div>
          <h1 className="text-[1.8em]">{formatWeekday(now)}</h1>
          <p className="text-[1.2em] font-bold">{formatDayMonth(now)}</p>
          <p className="text-[1.6em] font-bold" data-testid="today-time">
            {hhmm}
          </p>
          <p>{t(PART_TEXT[part])}</p>
        </div>
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        <div className="rounded-3xl border-[3px] border-line bg-surface p-6">
          <h2>{t("companion.today.visiting")}</h2>
          {visitors.length ? (
            <ul>
              {visitors.map((v) => (
                <li key={v.id} className="mt-2">
                  <strong>{v.visitor_name || v.title}</strong> {formatTime(new Date(v.starts_at))}
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-2">{t("companion.today.noVisitors")}</p>
          )}
        </div>
        <div className="rounded-3xl border-[3px] border-line bg-surface p-6">
          <h2>{t("companion.today.next")}</h2>
          <p className="mt-2">{nextText}</p>
          {duty ? (
            <p className="mt-4">
              {t("companion.today.onDuty")}: <strong>{duty}</strong>
            </p>
          ) : null}
        </div>
      </div>
    </section>
  );
}
