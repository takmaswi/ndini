"use client";

import { useEffect } from "react";
import { Flower2, Music, Play, Square } from "lucide-react";
import { playOrSpeak } from "@/lib/speech";
import { useCompanion, useScreenText } from "../context";
import { BigButton } from "../parts";
import { usePlayer } from "./music";
import { t } from "@/i18n";

export function CalmScreen() {
  const { snap, url } = useCompanion();
  const message = snap.settings.calm_message || t("companion.calm.message");
  const calmList = snap.playlists.find((p) => p.is_calm) ?? snap.playlists[0];
  const player = usePlayer(calmList ? snap.tracks.filter((tr) => tr.playlist_id === calmList.id) : []);
  const voice = url(snap.settings.calm_media_id);
  useScreenText(message, snap.settings.calm_media_id);

  useEffect(() => {
    // Opening Calm was a tap, so sound is allowed: say the calm words straight away.
    playOrSpeak(voice, message, { rate: Math.min(snap.settings.speech_rate, 0.8), voiceName: snap.settings.voice_name });
    // Only on arrival.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <section className="flex flex-1 flex-col items-center gap-8 text-center">
      <Flower2 aria-hidden className="size-28" strokeWidth={1.6} />
      <h1>{t("companion.calm.title")}</h1>
      <p className="max-w-3xl text-[1.2em] leading-relaxed" data-testid="calm-message">
        {message}
      </p>
      <div className="flex flex-wrap justify-center gap-4">
        <BigButton icon={Play} onClick={() => playOrSpeak(voice, message, { rate: 0.75, voiceName: snap.settings.voice_name })}>
          {t("companion.calm.playVoice")}
        </BigButton>
        {player.playable.length ? (
          player.playing ? (
            <BigButton tone="ink" icon={Square} onClick={player.stop}>
              {t("companion.music.stop")}
            </BigButton>
          ) : (
            <BigButton tone="key" icon={Music} onClick={player.play}>
              {t("companion.calm.playMusic")}
            </BigButton>
          )
        ) : null}
      </div>
    </section>
  );
}
