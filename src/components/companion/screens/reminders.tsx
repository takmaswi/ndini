"use client";

import { Bell } from "lucide-react";
import { remainingToday } from "@/lib/companion/reminders";
import { useCompanion, useScreenText } from "../context";
import { reminderText } from "../reminder-watcher";
import { useNow } from "./home";
import { t } from "@/i18n";

export function RemindersScreen() {
  const { snap } = useCompanion();
  const now = useNow();
  const items = remainingToday(snap.reminders, now);
  useScreenText(
    items.length ? items.map((i) => `${t("companion.reminders.at", { time: i.time })}. ${reminderText(i.reminder)}`).join(" ") : t("companion.reminders.none"),
  );
  return (
    <section className="flex flex-col gap-6">
      <h1>{t("companion.reminders.title")}</h1>
      {items.length === 0 ? <p>{t("companion.reminders.none")}</p> : null}
      <ul className="flex flex-col gap-4">
        {items.map((i) => (
          <li key={`${i.reminder.id}${i.time}`} className="flex items-center gap-5 rounded-3xl border-[3px] border-line bg-surface p-5">
            <Bell aria-hidden className="size-12 shrink-0" />
            <div>
              <p className="text-[1.3em] font-bold">{i.time}</p>
              <p>{reminderText(i.reminder)}</p>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
