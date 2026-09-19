// Turns a notification row into push text from the i18n file. Mirrors src/lib/notifications.ts.
import { en } from "./i18n.ts";

type Entry = { title: string; body: string };

function fill(text: string, vars: Record<string, string>): string {
  return text.replace(/\{(\w+)\}/g, (_, k: string) => vars[k] ?? "").replace(/\s+/g, " ").trim();
}

export function pushText(type: string, data: Record<string, unknown>): Entry {
  const entry = (en.notifications.types as Record<string, Entry>)[type];
  if (!entry) return { title: en.app.name, body: "" };
  const statusWords = en.notifications.statusWords as Record<string, string>;
  const vars: Record<string, string> = {
    medicine: String(data.medicine ?? ""),
    status: typeof data.status === "string" ? statusWords[data.status] ?? data.status : "",
    note: String(data.note ?? ""),
    carer: String(data.carer ?? ""),
  };
  return { title: fill(entry.title, vars), body: fill(entry.body, vars) };
}

/** Alerts must wake the phone and stay on screen; routine news can be quiet. */
export function isUrgent(type: string): boolean {
  return type === "distress" || type === "help" || type === "medicine_missed" || type === "medicine_not_logged";
}

export type WeeklyStats = {
  diary: Record<string, { entries: number; average: number | null }>;
  behaviour: { count: number };
  medicines: { given: number; missed: number; refused: number };
  visits: number;
};

/** The plain weekly update, built from numbers only. */
export function weeklyLines(s: WeeklyStats): string[] {
  const w = en.weekly;
  const kinds = en.diary.kinds as Record<string, string>;
  const lines: string[] = [];
  for (const [kind, v] of Object.entries(s.diary ?? {})) {
    if (v.average === null || kind === "note" || kind === "incident") continue;
    lines.push(fill(w.diaryLine, { kind: kinds[kind] ?? kind, avg: String(v.average), entries: String(v.entries) }));
  }
  if (!lines.length) lines.push(w.quietWeek);
  if (s.behaviour?.count) lines.push(s.behaviour.count === 1 ? w.behaviourLineOne : fill(w.behaviourLine, { count: String(s.behaviour.count) }));
  const m = s.medicines ?? { given: 0, missed: 0, refused: 0 };
  if (m.given + m.missed + m.refused > 0) lines.push(fill(w.medicineLine, { given: String(m.given), missed: String(m.missed), refused: String(m.refused) }));
  if (s.visits) lines.push(s.visits === 1 ? w.visitsLineOne : fill(w.visitsLine, { count: String(s.visits) }));
  return lines;
}

/** Monday of the week that contains the date, as YYYY-MM-DD (UTC). */
export function weekStart(date: Date): string {
  const d = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
  const day = (d.getUTCDay() + 6) % 7;
  d.setUTCDate(d.getUTCDate() - day);
  return d.toISOString().slice(0, 10);
}
