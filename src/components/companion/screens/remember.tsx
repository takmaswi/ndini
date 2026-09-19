"use client";

import { useState } from "react";
import { Mic, Square } from "lucide-react";
import { offlineDb } from "@/lib/offline/db";
import { flushOutbox } from "@/lib/offline/sync";
import { recorderSupported, useRecorder } from "@/lib/recorder";
import { useCompanion, useScreenText } from "../context";
import { ArrowNav, BigButton, OfflineImage } from "../parts";
import { t, tList } from "@/i18n";

export function RememberScreen() {
  const { snap, online, url } = useCompanion();
  const photos = snap.memories.filter((m) => m.media_id && m.media_kind === "image" && url(m.media_id));
  const chosen = photos.some((m) => m.use_in_remember) ? photos.filter((m) => m.use_in_remember) : photos;
  const [index, setIndex] = useState(0);
  const [saved, setSaved] = useState(false);
  const recorder = useRecorder();
  const questions = tList("companion.remember.questions");
  const memory = chosen[index % Math.max(1, chosen.length)];
  const question = memory?.prompt_question || questions[index % questions.length];
  useScreenText(memory ? `${memory.caption ?? ""} ${question}` : t("companion.remember.noPhotos"));

  async function keep() {
    const r = recorder.result;
    if (!r || !memory) return;
    await offlineDb().outbox.add({
      circleId: snap.circleId,
      kind: "answer",
      blob: r.blob,
      mime: r.blob.type,
      durationSeconds: r.durationSeconds,
      parentMemoryId: memory.id,
      createdAt: Date.now(),
    });
    recorder.reset();
    setSaved(true);
    if (online) void flushOutbox(snap.circleId);
  }

  if (!memory) {
    return (
      <section>
        <h1>{t("companion.tiles.remember")}</h1>
        <p>{t("companion.remember.noPhotos")}</p>
      </section>
    );
  }

  return (
    <section className="flex flex-1 flex-col gap-5">
      <OfflineImage mediaId={memory.media_id} className="max-h-[38vh] w-full object-contain" />
      {memory.caption ? <p className="text-[0.9em]">{memory.caption}</p> : null}
      <h1 data-testid="remember-question">{question}</h1>
      {recorderSupported() ? (
        <div className="flex flex-wrap items-center gap-4">
          {recorder.recording ? (
            <BigButton tone="ink" icon={Square} onClick={recorder.stop}>
              {t("app.stopRecording")}
            </BigButton>
          ) : !recorder.result ? (
            <BigButton
              icon={Mic}
              onClick={() => {
                setSaved(false);
                void recorder.start();
              }}
            >
              {t("companion.remember.recordAnswer")}
            </BigButton>
          ) : (
            <>
              <audio controls src={recorder.result.url} />
              <BigButton tone="key" onClick={() => void keep()}>
                {t("app.save")}
              </BigButton>
            </>
          )}
        </div>
      ) : null}
      {saved ? <p role="status">{t("companion.remember.saved")}</p> : null}
      <ArrowNav
        onNext={
          chosen.length > 1
            ? () => {
                setSaved(false);
                recorder.reset();
                setIndex(index + 1);
              }
            : undefined
        }
      />
    </section>
  );
}
