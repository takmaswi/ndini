import { describe, expect, it } from "vitest";
import { adherence, dosesFor, type Med, type MedLog } from "@/lib/medicines";
import { dailyTrends, topTriggers, whatHelped } from "@/lib/diary";
import { isHighStrain, wellbeingTotal } from "@/lib/wellbeing";
import { parseArticle } from "@/lib/guidance";
import { addDays, formatTimes, isoDate, parseTimes, spokenTime, startOfWeek } from "@/lib/time";
import { dueReminders, remainingToday, reminderKey } from "@/lib/companion/reminders";

const day = new Date(2026, 8, 19); // Saturday 19 September 2026
const at = (h: number, m = 0) => new Date(2026, 8, 19, h, m);
const med: Med = { id: "m1", name: "Donepezil", dose: "5 mg", times: ["08:00:00", "20:00:00"], active: true, start_date: null, end_date: null };
const log = (status: MedLog["status"], h: number): MedLog => ({ id: `l${h}`, medication_id: "m1", scheduled_for: at(h).toISOString(), status, logged_by: "u", logged_at: at(h, 5).toISOString(), notes: null });

describe("time", () => {
  it("parses and formats dose times", () => {
    expect(parseTimes("8:00, 20.30 8h00")).toEqual(["08:00", "20:30"]);
    expect(parseTimes("25:00")).toBeNull();
    expect(formatTimes(["08:00:00", "20:30:00"])).toBe("08:00, 20:30");
  });

  it("speaks the time in words", () => {
    expect(spokenTime(at(10, 30))).toBe("half past ten");
    expect(spokenTime(at(13, 0))).toBe("one o'clock");
    expect(spokenTime(at(8, 45))).toBe("quarter to nine");
  });

  it("finds Monday and adds days", () => {
    expect(isoDate(startOfWeek(day))).toBe("2026-09-14");
    expect(isoDate(addDays(day, 13))).toBe("2026-10-02");
  });
});

describe("medicines", () => {
  it("marks each dose given, due, late or upcoming", () => {
    const doses = dosesFor([med], [log("given", 8)], day, at(20, 30));
    expect(doses.map((d) => [d.time, d.state])).toEqual([
      ["08:00", "given"],
      ["20:00", "due"],
    ]);
    expect(dosesFor([med], [], day, at(21, 30))[1].state).toBe("late");
    expect(dosesFor([med], [], day, at(6, 0))[0].state).toBe("upcoming");
  });

  it("skips stopped medicines and dates outside the course", () => {
    expect(dosesFor([{ ...med, active: false }], [], day, at(9))).toEqual([]);
    expect(dosesFor([{ ...med, end_date: "2026-09-18" }], [], day, at(9))).toEqual([]);
  });

  it("works out adherence", () => {
    expect(adherence([log("given", 8), log("given", 20), log("missed", 9), log("refused", 10)])).toEqual({ given: 2, missed: 1, refused: 1, rate: 50 });
    expect(adherence([]).rate).toBeNull();
  });
});

describe("diary", () => {
  it("averages scores per day", () => {
    const trends = dailyTrends(
      [
        { entry_date: "2026-09-19", kind: "mood", score: 4 },
        { entry_date: "2026-09-19", kind: "mood", score: 3 },
        { entry_date: "2026-09-18", kind: "sleep", score: 2 },
      ],
      day,
      3,
    );
    expect(trends.dates).toEqual(["2026-09-17", "2026-09-18", "2026-09-19"]);
    expect(trends.rows.mood).toEqual([null, null, 3.5]);
    expect(trends.rows.sleep).toEqual([null, 2, null]);
  });

  it("ranks possible triggers and collects what helped", () => {
    const logs = [
      { triggers: ["noise", "evening"], helped_text: "Hymns", occurred_at: "2026-09-10T10:00:00Z" },
      { triggers: ["noise"], helped_text: "hymns", occurred_at: "2026-09-12T10:00:00Z" },
      { triggers: ["hunger"], helped_text: "A cup of tea", occurred_at: "2026-09-13T10:00:00Z" },
    ];
    expect(topTriggers(logs)[0]).toEqual({ trigger: "noise", count: 2 });
    expect(whatHelped(logs)).toEqual(["A cup of tea", "hymns"]);
  });
});

describe("wellbeing", () => {
  it("flags a hard week", () => {
    expect(wellbeingTotal([1, 1, 1, 1, 1])).toBe(5);
    expect(isHighStrain([1, 1, 1, 1, 1])).toBe(false);
    expect(isHighStrain([3, 3, 3, 3, 0])).toBe(true);
    expect(isHighStrain([0, 0, 4, 0, 0])).toBe(true);
  });
});

describe("guidance", () => {
  it("turns article text into paragraphs and lists", () => {
    expect(parseArticle("Intro line\ncontinues.\n\nThings:\n* One\n* Two\n\nEnd.")).toEqual([
      { type: "p", text: "Intro line continues." },
      { type: "p", text: "Things:" },
      { type: "ul", items: ["One", "Two"] },
      { type: "p", text: "End." },
    ]);
  });
});

describe("Companion reminders", () => {
  const water = { id: "r1", times: ["10:00:00"], days: [6] };
  it("shows a reminder once, inside its window, on its days", () => {
    expect(dueReminders([water], at(10, 5), new Set())).toHaveLength(1);
    expect(dueReminders([water], at(10, 5), new Set([reminderKey("r1", day, "10:00")]))).toHaveLength(0);
    expect(dueReminders([water], at(10, 30), new Set())).toHaveLength(0);
    expect(dueReminders([{ ...water, days: [1] }], at(10, 5), new Set())).toHaveLength(0);
  });

  it("lists what is still to come today", () => {
    expect(remainingToday([water], at(9)).map((r) => r.time)).toEqual(["10:00"]);
    expect(remainingToday([water], at(11))).toEqual([]);
  });
});
