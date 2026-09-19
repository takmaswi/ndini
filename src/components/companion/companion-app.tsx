"use client";

import { useCallback, useEffect, useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { Home, LogOut, Volume2, WifiOff } from "lucide-react";
import { offlineDb } from "@/lib/offline/db";
import { syncCircle, type SyncResult } from "@/lib/offline/sync";
import { getCompanionCircle, setCompanionCircle, setCompanionLocked } from "@/lib/companion/device";
import { useWakeLock } from "@/lib/companion/wake-lock";
import { stopSpeaking } from "@/lib/speech";
import { CompanionProvider, useCompanion, type Screen } from "./context";
import { BigButton } from "./parts";
import { CircleChooser } from "./circle-chooser";
import { LeaveDialog } from "./leave-dialog";
import { ReminderWatcher } from "./reminder-watcher";
import { HomeScreen } from "./screens/home";
import { TodayScreen } from "./screens/today";
import { WhoScreen } from "./screens/who";
import { PeopleScreen } from "./screens/people";
import { LifeScreen } from "./screens/life";
import { MusicScreen } from "./screens/music";
import { RememberScreen } from "./screens/remember";
import { ActivitiesScreen } from "./screens/activities";
import { CalmScreen } from "./screens/calm";
import { RemindersScreen } from "./screens/reminders";
import { HelpScreen } from "./screens/help";
import { TalkScreen } from "./screens/talk";
import { t } from "@/i18n";

const SYNC_EVERY_MS = 10 * 60 * 1000;
const BASE_SIZES: Record<string, string> = { large: "26px", larger: "30px", largest: "36px" };

function useOnline() {
  const [online, setOnline] = useState(true);
  useEffect(() => {
    const update = () => setOnline(navigator.onLine);
    update();
    window.addEventListener("online", update);
    window.addEventListener("offline", update);
    return () => {
      window.removeEventListener("online", update);
      window.removeEventListener("offline", update);
    };
  }, []);
  return online;
}

export function CompanionApp() {
  const [circleId, setCircleId] = useState<string | null | undefined>(undefined);
  const online = useOnline();

  useEffect(() => {
    const fromUrl = new URLSearchParams(window.location.search).get("circle");
    if (fromUrl && /^[0-9a-f-]{36}$/i.test(fromUrl)) {
      setCompanionCircle(fromUrl);
      window.history.replaceState(null, "", "/companion");
    }
    // Reading the saved device circle after mount (localStorage is not available on the server).
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setCircleId(getCompanionCircle());
  }, []);

  if (circleId === undefined) return <main className="companion min-h-dvh bg-bg" />;
  if (!circleId) {
    return (
      <CircleChooser
        online={online}
        onChoose={(id) => {
          setCompanionCircle(id);
          setCircleId(id);
        }}
      />
    );
  }
  return <CompanionForCircle circleId={circleId} online={online} />;
}

function CompanionForCircle({ circleId, online }: { circleId: string; online: boolean }) {
  const snap = useLiveQuery(() => offlineDb().snapshots.get(circleId), [circleId]);
  const [sync, setSync] = useState<SyncResult | null>(null);
  const [syncing, setSyncing] = useState(false);
  const [screen, setScreen] = useState<Screen>({ name: "home" });

  useWakeLock(true);

  const runSync = useCallback(async () => {
    setSyncing(true);
    setSync(await syncCircle(circleId));
    setSyncing(false);
  }, [circleId]);

  useEffect(() => {
    setCompanionLocked(true);
    // First sync as soon as the Companion opens; later ones on a slow interval.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void runSync();
    const timer = window.setInterval(() => void runSync(), SYNC_EVERY_MS);
    const onOnline = () => void runSync();
    window.addEventListener("online", onOnline);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener("online", onOnline);
    };
  }, [runSync]);

  const go = useCallback((s: Screen) => {
    setScreen(s);
    window.scrollTo({ top: 0 });
  }, []);

  if (snap === undefined) return <main className="companion min-h-dvh bg-bg" />;

  if (!snap) {
    return (
      <main className="companion flex min-h-dvh flex-col items-center justify-center gap-6 bg-bg p-6 text-center text-ink">
        {syncing ? <p className="text-[1.2em]">{t("companion.syncing")}</p> : null}
        {!syncing && sync?.reason === "signed_out" ? (
          <a href="/login?next=/companion" className="rounded-2xl border-[3px] border-ink px-8 py-5 font-bold">
            {t("landing.signIn")}
          </a>
        ) : null}
        {!syncing && (sync?.reason === "offline" || sync?.reason === "error") ? <p>{t("companion.notReady")}</p> : null}
      </main>
    );
  }

  const size = BASE_SIZES[snap.settings.text_size] ?? BASE_SIZES.large;
  return (
    <div
      className="companion flex min-h-dvh flex-col bg-bg text-ink"
      data-contrast={snap.settings.theme === "contrast_dark" ? "dark" : "light"}
      style={{ ["--companion-base" as string]: size }}
    >
      <CompanionProvider snap={snap} online={online} go={go}>
        <TopBar screen={screen} syncing={syncing} />
        <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col px-4 pb-8 pt-4 sm:px-8">
          <ScreenView screen={screen} />
        </main>
        {snap.settings.reminders_enabled ? <ReminderWatcher /> : null}
      </CompanionProvider>
    </div>
  );
}

function TopBar({ screen, syncing }: { screen: Screen; syncing: boolean }) {
  const { go, readScreen, online, snap } = useCompanion();
  const [leaving, setLeaving] = useState(false);
  return (
    <header className="sticky top-0 z-20 border-b-[3px] border-line bg-bg">
      <div className="mx-auto flex max-w-5xl items-center gap-3 px-4 py-3 sm:px-8">
        <BigButton icon={Home} tone="ink" onClick={() => go({ name: "home" })} aria-current={screen.name === "home" ? "page" : undefined} data-testid="home-button">
          {t("companion.home")}
        </BigButton>
        <div className="flex-1" />
        {!online ? (
          <span className="hidden items-center gap-2 text-[0.7em] font-semibold sm:inline-flex" role="status">
            <WifiOff aria-hidden className="size-6" />
            {t("companion.offlineNote")}
          </span>
        ) : syncing ? (
          <span className="hidden text-[0.7em] text-muted sm:inline" role="status">
            {t("companion.syncing")}
          </span>
        ) : null}
        <BigButton icon={Volume2} onClick={readScreen} data-testid="read-aloud">
          {t("companion.readThis")}
        </BigButton>
        <button
          type="button"
          onClick={() => {
            stopSpeaking();
            setLeaving(true);
          }}
          className="inline-flex min-h-[72px] min-w-[72px] items-center justify-center gap-2 rounded-2xl px-3 text-[0.7em] font-semibold text-muted"
          data-testid="leave-button"
        >
          <LogOut aria-hidden className="size-6" />
          {t("companion.leave")}
        </button>
      </div>
      {leaving ? <LeaveDialog circleId={snap.circleId} pinHash={snap.settings.pin_hash} onCancel={() => setLeaving(false)} /> : null}
    </header>
  );
}

function ScreenView({ screen }: { screen: Screen }) {
  switch (screen.name) {
    case "today":
      return <TodayScreen />;
    case "who":
      return <WhoScreen />;
    case "people":
      return <PeopleScreen />;
    case "life":
      return <LifeScreen />;
    case "music":
      return <MusicScreen />;
    case "remember":
      return <RememberScreen />;
    case "activities":
      return <ActivitiesScreen />;
    case "calm":
      return <CalmScreen />;
    case "reminders":
      return <RemindersScreen />;
    case "help":
      return <HelpScreen />;
    case "talk":
      return <TalkScreen />;
    default:
      return <HomeScreen />;
  }
}
