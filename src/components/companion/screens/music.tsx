"use client";

import { useEffect, useRef, useState } from "react";
import { ExternalLink, Music, Play, SkipForward, Square } from "lucide-react";
import type { SnapPlaylist, SnapTrack } from "@/lib/offline/db";
import { stopSpeaking } from "@/lib/speech";
import { useCompanion, useScreenText } from "../context";
import { ArrowNav, BigButton, Empty } from "../parts";
import { t } from "@/i18n";

/** Plays a list of tracks one after another from offline storage. */
export function usePlayer(tracks: SnapTrack[]) {
  const { url } = useCompanion();
  const audio = useRef<HTMLAudioElement | null>(null);
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const playable = tracks.filter((tr) => tr.media_id && url(tr.media_id));

  useEffect(() => () => audio.current?.pause(), []);

  function playAt(i: number) {
    const track = playable[i];
    if (!track) return;
    stopSpeaking();
    audio.current?.pause();
    const a = new Audio(url(track.media_id));
    a.onended = () => {
      const next = (i + 1) % playable.length;
      setIndex(next);
      playAt(next);
    };
    audio.current = a;
    setIndex(i);
    void a.play().then(
      () => setPlaying(true),
      () => setPlaying(false),
    );
  }

  function stop() {
    audio.current?.pause();
    setPlaying(false);
  }

  return { playable, index, playing, play: () => playAt(index), stop, next: () => playAt((index + 1) % Math.max(1, playable.length)), current: playable[index] };
}

export function MusicScreen() {
  const { snap } = useCompanion();
  const [playlist, setPlaylist] = useState<SnapPlaylist | null>(null);
  useScreenText(playlist ? playlist.name : `${t("companion.music.choose")}. ${snap.playlists.map((p) => p.name).join(". ")}`);
  if (playlist) return <Player playlist={playlist} onBack={() => setPlaylist(null)} />;
  return (
    <section className="flex flex-1 flex-col gap-6">
      <h1>{t("companion.music.choose")}</h1>
      {snap.playlists.length === 0 ? <Empty /> : null}
      <ul className="grid gap-4 sm:grid-cols-2">
        {snap.playlists.map((p) => (
          <li key={p.id}>
            <BigButton icon={Music} className="w-full justify-start" onClick={() => setPlaylist(p)}>
              {p.name}
            </BigButton>
          </li>
        ))}
      </ul>
    </section>
  );
}

function Player({ playlist, onBack }: { playlist: SnapPlaylist; onBack: () => void }) {
  const { snap, online } = useCompanion();
  const tracks = snap.tracks.filter((tr) => tr.playlist_id === playlist.id).sort((a, b) => a.sort_order - b.sort_order);
  const player = usePlayer(tracks);
  const links = tracks.filter((tr) => !tr.media_id && tr.external_url);
  return (
    <section className="flex flex-1 flex-col gap-6">
      <h1>{playlist.name}</h1>
      {player.current ? (
        <p className="text-[1.2em] font-bold" data-testid="now-playing">
          {player.current.title}
          {player.current.artist ? `, ${player.current.artist}` : ""}
        </p>
      ) : null}
      {player.playable.length ? (
        <div className="flex flex-wrap gap-4">
          {player.playing ? (
            <BigButton tone="ink" icon={Square} onClick={player.stop} className="min-h-[120px] min-w-[240px] text-[1.3em]">
              {t("companion.music.stop")}
            </BigButton>
          ) : (
            <BigButton tone="key" icon={Play} onClick={player.play} className="min-h-[120px] min-w-[240px] text-[1.3em]" data-testid="play-button">
              {t("companion.music.play")}
            </BigButton>
          )}
          {player.playable.length > 1 ? (
            <BigButton icon={SkipForward} onClick={player.next}>
              {t("companion.music.nextSong")}
            </BigButton>
          ) : null}
        </div>
      ) : links.length === 0 ? (
        <Empty />
      ) : null}
      {links.length ? (
        <ul className="flex flex-col gap-3">
          {links.map((tr) => (
            <li key={tr.id}>
              {online ? (
                <a href={tr.external_url ?? "#"} target="_blank" rel="noreferrer" className="inline-flex min-h-[72px] items-center gap-3 rounded-2xl border-[3px] border-line px-6 font-bold">
                  <ExternalLink aria-hidden className="size-[1.2em]" />
                  {t("companion.music.openLink")}: {tr.title}
                </a>
              ) : (
                <p>
                  {tr.title}: {t("companion.music.linkNeedsInternet")}
                </p>
              )}
            </li>
          ))}
        </ul>
      ) : null}
      <ArrowNav
        onBack={() => {
          player.stop();
          onBack();
        }}
      />
    </section>
  );
}
