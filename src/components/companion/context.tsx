"use client";

import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { offlineDb, type Snapshot } from "@/lib/offline/db";
import { playOrSpeak, speak as speakText, stopSpeaking } from "@/lib/speech";

export type Screen =
  | { name: "home" }
  | { name: "today" }
  | { name: "who" }
  | { name: "people" }
  | { name: "life" }
  | { name: "music" }
  | { name: "remember" }
  | { name: "activities" }
  | { name: "calm" }
  | { name: "reminders" }
  | { name: "help" }
  | { name: "talk" };

type ReadAloud = { text: string; audioMediaId?: string | null };

type Ctx = {
  snap: Snapshot;
  online: boolean;
  url: (mediaId: string | null | undefined) => string | undefined;
  go: (screen: Screen) => void;
  speak: (text: string) => void;
  readAloud: ReadAloud;
  setReadAloud: (r: ReadAloud) => void;
  readScreen: () => void;
};

const CompanionContext = createContext<Ctx | null>(null);

/** Object URLs for the media stored offline for this circle. */
function useBlobUrls(circleId: string) {
  const blobs = useLiveQuery(() => offlineDb().blobs.where("circleId").equals(circleId).toArray(), [circleId]);
  const urls = useMemo(() => {
    const map = new Map<string, string>();
    for (const b of blobs ?? []) map.set(b.mediaId, URL.createObjectURL(b.blob));
    return map;
  }, [blobs]);
  useEffect(() => () => urls.forEach((u) => URL.revokeObjectURL(u)), [urls]);
  return urls;
}

export function CompanionProvider({
  snap,
  online,
  go,
  children,
}: {
  snap: Snapshot;
  online: boolean;
  go: (screen: Screen) => void;
  children: ReactNode;
}) {
  const urls = useBlobUrls(snap.circleId);
  const [readAloud, setReadAloud] = useState<ReadAloud>({ text: "" });
  const value = useMemo<Ctx>(() => {
    const url = (id: string | null | undefined) => (id ? urls.get(id) : undefined);
    const opts = { rate: snap.settings.speech_rate, voiceName: snap.settings.voice_name };
    return {
      snap,
      online,
      url,
      go: (screen) => {
        stopSpeaking();
        go(screen);
      },
      speak: (text) => speakText(text, opts),
      readAloud,
      setReadAloud,
      readScreen: () => playOrSpeak(url(readAloud.audioMediaId), readAloud.text, opts),
    };
  }, [snap, online, urls, go, readAloud]);
  return <CompanionContext.Provider value={value}>{children}</CompanionContext.Provider>;
}

export function useCompanion(): Ctx {
  const ctx = useContext(CompanionContext);
  if (!ctx) throw new Error("useCompanion must be used inside CompanionProvider");
  return ctx;
}

/** Each screen says what the speaker button should read. Family audio wins when given. */
export function useScreenText(text: string, audioMediaId?: string | null) {
  const { setReadAloud } = useCompanion();
  useEffect(() => {
    setReadAloud({ text, audioMediaId });
  }, [text, audioMediaId, setReadAloud]);
}
