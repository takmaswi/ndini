import { interpolate, tDynamic, tList } from "@/i18n";

// Date and time helpers. Display formats avoid dashes: "Saturday 19 September 2026", "08:30".

const TIME_RE = /^([01]?\d|2[0-3])[:.h]?([0-5]\d)$/;

/** "8:00, 20:30" -> ["08:00", "20:30"]. Returns null if any entry is not a valid time. */
export function parseTimes(input: string): string[] | null {
  const parts = input
    .split(/[,;\s]+/)
    .map((s) => s.trim())
    .filter(Boolean);
  const out: string[] = [];
  for (const part of parts) {
    const m = part.match(TIME_RE);
    if (!m) return null;
    out.push(`${m[1].padStart(2, "0")}:${m[2]}`);
  }
  return [...new Set(out)].sort();
}

/** ["08:00:00", "20:30:00"] -> "08:00, 20:30" */
export function formatTimes(times: string[] | null | undefined): string {
  return (times ?? []).map((x) => x.slice(0, 5)).join(", ");
}

export function toDateTimeLocal(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function fromDateTimeLocal(value: string): string | null {
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
}

export type DayPart = "morning" | "afternoon" | "evening" | "night";

export function dayPart(date: Date): DayPart {
  const h = date.getHours();
  if (h >= 5 && h < 12) return "morning";
  if (h >= 12 && h < 17) return "afternoon";
  if (h >= 17 && h < 21) return "evening";
  return "night";
}

export function formatLongDate(date: Date): string {
  return new Intl.DateTimeFormat("en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric" }).format(date);
}

export function formatDayMonth(date: Date): string {
  return new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", year: "numeric" }).format(date);
}

export function formatWeekday(date: Date): string {
  return new Intl.DateTimeFormat("en-GB", { weekday: "long" }).format(date);
}

export function formatTime(date: Date): string {
  return new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", hour12: false }).format(date);
}

/** Friendly spoken time, for example "half past ten". Words come from the i18n file. */
export function spokenTime(date: Date): string {
  const h = date.getHours();
  const m = date.getMinutes();
  const hour12 = ((h + 11) % 12) + 1;
  const next12 = (hour12 % 12) + 1;
  const words = tList("time.hours");
  if (m < 8) return interpolate(tDynamic("time.oclock"), { hour: words[hour12] });
  if (m < 23) return interpolate(tDynamic("time.quarterPast"), { hour: words[hour12] });
  if (m < 38) return interpolate(tDynamic("time.halfPast"), { hour: words[hour12] });
  if (m < 53) return interpolate(tDynamic("time.quarterTo"), { hour: words[next12] });
  return interpolate(tDynamic("time.oclock"), { hour: words[next12] });
}

export function formatDateTime(iso: string): string {
  const d = new Date(iso);
  return `${new Intl.DateTimeFormat("en-GB", { weekday: "short", day: "numeric", month: "short" }).format(d)}, ${formatTime(d)}`;
}

export function isoDate(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function addDays(date: Date, days: number): Date {
  const d = new Date(date);
  d.setDate(d.getDate() + days);
  return d;
}

export function startOfDay(date: Date): Date {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  return d;
}

/** Monday of the week containing date. */
export function startOfWeek(date: Date): Date {
  const d = startOfDay(date);
  const day = (d.getDay() + 6) % 7;
  return addDays(d, -day);
}

/** The moment a dose at "HH:MM" is due on a given day, in local time. */
export function doseTime(day: Date, hhmm: string): Date {
  const [h, m] = hhmm.split(":").map(Number);
  const d = startOfDay(day);
  d.setHours(h, m, 0, 0);
  return d;
}

export function sameDay(a: Date, b: Date): boolean {
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
}
