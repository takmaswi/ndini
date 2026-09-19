import { doseTime, isoDate } from "@/lib/time";

export type ReminderLike = { id: string; times: string[]; days: number[] };
export type DueReminder<R extends ReminderLike> = { reminder: R; time: string; key: string; at: Date };

export const REMINDER_WINDOW_MINUTES = 10;

function occursToday(r: ReminderLike, now: Date): boolean {
  return !r.days?.length || r.days.includes(now.getDay());
}

export function reminderKey(id: string, day: Date, time: string): string {
  return `${id}:${isoDate(day)}:${time.slice(0, 5)}`;
}

/** Reminders whose time has just arrived (within the window) and have not been shown yet. */
export function dueReminders<R extends ReminderLike>(reminders: R[], now: Date, shown: Set<string>, windowMinutes = REMINDER_WINDOW_MINUTES): DueReminder<R>[] {
  const out: DueReminder<R>[] = [];
  for (const r of reminders) {
    if (!occursToday(r, now)) continue;
    for (const raw of r.times ?? []) {
      const time = raw.slice(0, 5);
      const at = doseTime(now, time);
      const diff = now.getTime() - at.getTime();
      const key = reminderKey(r.id, now, time);
      if (diff >= 0 && diff <= windowMinutes * 60_000 && !shown.has(key)) out.push({ reminder: r, time, key, at });
    }
  }
  return out.sort((a, b) => a.at.getTime() - b.at.getTime());
}

/** Reminders still to come today, soonest first. */
export function remainingToday<R extends ReminderLike>(reminders: R[], now: Date): Array<{ reminder: R; time: string; at: Date }> {
  const out: Array<{ reminder: R; time: string; at: Date }> = [];
  for (const r of reminders) {
    if (!occursToday(r, now)) continue;
    for (const raw of r.times ?? []) {
      const time = raw.slice(0, 5);
      const at = doseTime(now, time);
      if (at.getTime() >= now.getTime() - 60_000) out.push({ reminder: r, time, at });
    }
  }
  return out.sort((a, b) => a.at.getTime() - b.at.getTime());
}
