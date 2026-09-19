"use client";

import { useEffect, useRef, useState } from "react";
import { Bell, Check } from "lucide-react";
import { offlineDb, type SnapReminder } from "@/lib/offline/db";
import { dueReminders, type DueReminder } from "@/lib/companion/reminders";
import { playOrSpeak } from "@/lib/speech";
import { useCompanion } from "./context";
import { BigButton } from "./parts";
import { t, tDynamic } from "@/i18n";

const CHECK_EVERY_MS = 20_000;

function chime() {
  try {
    const AudioCtx = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new AudioCtx();
    [523.25, 659.25, 783.99].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.frequency.value = freq;
      osc.type = "sine";
      const start = ctx.currentTime + i * 0.35;
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(0.3, start + 0.05);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 1.2);
      osc.connect(gain).connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 1.3);
    });
    window.setTimeout(() => void ctx.close(), 2500);
  } catch {
    // Some browsers block sound until the screen is touched.
  }
}

export function reminderText(r: SnapReminder): string {
  if (r.message) return r.message;
  if (r.kind === "medicine") return t("companion.reminders.defaultMedicine");
  if (r.kind === "water") return t("companion.reminders.defaultWater");
  if (r.kind === "meal") return t("companion.reminders.defaultMeal");
  return r.title;
}

/** Shows reminders full screen, with sound, while the Companion is open. */
export function ReminderWatcher() {
  const { snap, url } = useCompanion();
  const [current, setCurrent] = useState<DueReminder<SnapReminder> | null>(null);
  const showing = useRef(false);

  useEffect(() => {
    const check = async () => {
      if (showing.current) return;
      const db = offlineDb();
      const shown = new Set((await db.shown.toCollection().primaryKeys()) as string[]);
      const due = dueReminders(snap.reminders, new Date(), shown);
      if (!due.length) return;
      const next = due[0];
      await db.shown.put({ key: next.key, at: Date.now() });
      showing.current = true;
      setCurrent(next);
      if (snap.settings.reminder_sound) chime();
      window.setTimeout(
        () => playOrSpeak(url(next.reminder.audio_media_id), reminderText(next.reminder), { rate: snap.settings.speech_rate, voiceName: snap.settings.voice_name }),
        1500,
      );
    };
    void check();
    const timer = window.setInterval(() => void check(), CHECK_EVERY_MS);
    return () => window.clearInterval(timer);
  }, [snap, url]);

  if (!current) return null;
  return (
    <div className="fixed inset-0 z-40 flex flex-col items-center justify-center gap-8 bg-bg p-8 text-center" role="alertdialog" aria-modal="true" aria-label={current.reminder.title}>
      <Bell aria-hidden className="size-24" strokeWidth={2} />
      <p className="text-[0.9em] font-semibold text-muted">{tDynamic(`controls.reminderKinds.${current.reminder.kind}`, undefined, current.reminder.title)}</p>
      <h1 className="text-[2em]">{reminderText(current.reminder)}</h1>
      <BigButton
        tone="key"
        icon={Check}
        onClick={() => {
          showing.current = false;
          setCurrent(null);
        }}
        className="min-w-64"
      >
        {t("companion.reminders.ok")}
      </BigButton>
    </div>
  );
}
