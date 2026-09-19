import { addDays, isoDate } from "@/lib/time";

export const SCORED_KINDS = ["sleep", "mood", "eating", "drinking"] as const;
export type DiaryEntry = { entry_date: string; kind: string; score: number | null };
export type BehaviourEntry = { triggers: string[]; helped_text: string | null; occurred_at: string };

/** Average score per kind per day for the last `days` days, oldest first. Null means no scored entry. */
export function dailyTrends(entries: DiaryEntry[], today: Date, days = 14): { dates: string[]; rows: Record<string, Array<number | null>> } {
  const dates = Array.from({ length: days }, (_, i) => isoDate(addDays(today, i - days + 1)));
  const rows: Record<string, Array<number | null>> = {};
  for (const kind of SCORED_KINDS) {
    rows[kind] = dates.map((d) => {
      const scores = entries.filter((e) => e.kind === kind && e.entry_date === d && e.score !== null).map((e) => e.score as number);
      return scores.length ? Math.round((scores.reduce((a, b) => a + b, 0) / scores.length) * 10) / 10 : null;
    });
  }
  return { dates, rows };
}

/** Triggers ticked most often, most common first. Ties keep alphabetical order so the list is stable. */
export function topTriggers(logs: Pick<BehaviourEntry, "triggers">[], limit = 5): Array<{ trigger: string; count: number }> {
  const counts = new Map<string, number>();
  for (const log of logs) for (const tr of log.triggers ?? []) counts.set(tr, (counts.get(tr) ?? 0) + 1);
  return [...counts.entries()]
    .map(([trigger, count]) => ({ trigger, count }))
    .sort((a, b) => b.count - a.count || a.trigger.localeCompare(b.trigger))
    .slice(0, limit);
}

/** Distinct, non empty notes on what helped, newest first. */
export function whatHelped(logs: BehaviourEntry[], limit = 5): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const log of [...logs].sort((a, b) => b.occurred_at.localeCompare(a.occurred_at))) {
    const text = log.helped_text?.trim();
    if (!text || seen.has(text.toLowerCase())) continue;
    seen.add(text.toLowerCase());
    out.push(text);
    if (out.length >= limit) break;
  }
  return out;
}
