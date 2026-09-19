import { doseTime, isoDate } from "@/lib/time";

export type Med = { id: string; name: string; dose: string; times: string[]; active: boolean; start_date: string | null; end_date: string | null };
export type MedLog = { id: string; medication_id: string; scheduled_for: string; status: "given" | "missed" | "refused"; logged_by: string | null; logged_at: string; notes: string | null };
export type DoseState = "given" | "missed" | "refused" | "upcoming" | "due" | "late";
export type Dose = { med: Med; time: string; at: Date; state: DoseState; log: MedLog | null };

const MATCH_WINDOW_MS = 90 * 60_000;
const DUE_WINDOW_MS = 60 * 60_000;

function activeOn(med: Med, day: Date): boolean {
  const d = isoDate(day);
  return med.active && (!med.start_date || med.start_date <= d) && (!med.end_date || med.end_date >= d);
}

/** Every dose for a day with its state. A dose more than an hour past with nothing logged is late. */
export function dosesFor(meds: Med[], logs: MedLog[], day: Date, now: Date): Dose[] {
  const out: Dose[] = [];
  for (const med of meds) {
    if (!activeOn(med, day)) continue;
    for (const raw of med.times ?? []) {
      const time = raw.slice(0, 5);
      const at = doseTime(day, time);
      const log =
        logs
          .filter((l) => l.medication_id === med.id && Math.abs(new Date(l.scheduled_for).getTime() - at.getTime()) <= MATCH_WINDOW_MS)
          .sort((a, b) => b.logged_at.localeCompare(a.logged_at))[0] ?? null;
      let state: DoseState;
      if (log) state = log.status;
      else if (now.getTime() < at.getTime() - DUE_WINDOW_MS) state = "upcoming";
      else if (now.getTime() <= at.getTime() + DUE_WINDOW_MS) state = "due";
      else state = "late";
      out.push({ med, time, at, state, log });
    }
  }
  return out.sort((a, b) => a.at.getTime() - b.at.getTime() || a.med.name.localeCompare(b.med.name));
}

/** Share of logged doses that were given, as a whole percentage. Null when nothing was logged. */
export function adherence(logs: Pick<MedLog, "status">[]): { given: number; missed: number; refused: number; rate: number | null } {
  const given = logs.filter((l) => l.status === "given").length;
  const missed = logs.filter((l) => l.status === "missed").length;
  const refused = logs.filter((l) => l.status === "refused").length;
  const total = given + missed + refused;
  return { given, missed, refused, rate: total ? Math.round((given / total) * 100) : null };
}
