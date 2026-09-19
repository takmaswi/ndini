"use client";

import { useEffect, useState } from "react";
import {
  Bell,
  BookOpen,
  CalendarDays,
  Flower2,
  Image as ImageIcon,
  MessageCircle,
  Music,
  Phone,
  Puzzle,
  UserRound,
  Users,
  type LucideIcon,
} from "lucide-react";
import { enabledTiles, type TileKey } from "@/lib/companion/tiles";
import { dayPart, formatLongDate } from "@/lib/time";
import { useCompanion, useScreenText } from "../context";
import { t, tDynamic } from "@/i18n";

const ICONS: Record<TileKey, LucideIcon> = {
  today: CalendarDays,
  who: UserRound,
  people: Users,
  life: BookOpen,
  music: Music,
  remember: ImageIcon,
  activities: Puzzle,
  calm: Flower2,
  reminders: Bell,
  help: Phone,
  talk: MessageCircle,
};

const GREETING = {
  morning: "companion.goodMorning",
  afternoon: "companion.goodAfternoon",
  evening: "companion.goodEvening",
  night: "companion.goodNight",
} as const;

export function useNow(intervalMs = 30_000): Date {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), intervalMs);
    return () => window.clearInterval(timer);
  }, [intervalMs]);
  return now;
}

export function HomeScreen() {
  const { snap, go } = useCompanion();
  const now = useNow();
  const name = snap.person.preferred_name || snap.person.full_name.split(" ")[0];
  const greeting = `${t(GREETING[dayPart(now)])} ${name}.`;
  const date = formatLongDate(now);
  const tiles = enabledTiles(snap.settings.tiles, snap.flags.ai !== false);
  useScreenText(`${greeting} ${date}.`);

  return (
    <section className="flex flex-col gap-6">
      <div>
        <h1 data-testid="companion-greeting">{greeting}</h1>
        <p className="text-[0.9em]">{date}</p>
      </div>
      <ul className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
        {tiles.map((key) => {
          const Icon = ICONS[key];
          const isHelp = key === "help";
          return (
            <li key={key}>
              <button
                type="button"
                onClick={() => go({ name: key })}
                data-testid={`tile-${key}`}
                className={
                  isHelp
                    ? "flex min-h-[150px] w-full flex-col items-center justify-center gap-3 rounded-3xl border-[3px] border-primary bg-primary p-4 font-bold text-primary-ink"
                    : "flex min-h-[150px] w-full flex-col items-center justify-center gap-3 rounded-3xl border-[3px] border-line bg-surface p-4 font-bold hover:bg-surface-2"
                }
              >
                <Icon aria-hidden className="size-14" strokeWidth={2.2} />
                <span className="text-center leading-tight">{tDynamic(`companion.tiles.${key}`)}</span>
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
