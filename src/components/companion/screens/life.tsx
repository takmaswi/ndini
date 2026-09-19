"use client";

import { useState } from "react";
import { useCompanion, useScreenText } from "../context";
import { ArrowNav, Empty, OfflineImage } from "../parts";
import { t } from "@/i18n";

const ORDER = ["childhood", "school", "work", "marriage", "children", "today", "other"];

export function LifeScreen() {
  const { snap } = useCompanion();
  const chapters = [...snap.chapters].sort((a, b) => ORDER.indexOf(a.kind) - ORDER.indexOf(b.kind) || a.sort_order - b.sort_order);
  const [index, setIndex] = useState(0);
  const chapter = chapters[index];
  const photos = chapter ? snap.memories.filter((m) => m.chapter_id === chapter.id && m.media_id && m.media_kind === "image").slice(0, 2) : [];
  useScreenText(chapter ? `${chapter.title}. ${chapter.body ?? ""} ${photos.map((p) => p.caption ?? "").join(". ")}` : t("companion.noContent"));

  if (!chapter) {
    return (
      <section>
        <h1>{t("companion.tiles.life")}</h1>
        <Empty />
      </section>
    );
  }

  return (
    <section className="flex flex-1 flex-col gap-6">
      <h1 data-testid="chapter-title">{chapter.title}</h1>
      {chapter.body ? <p className="text-[1.05em] leading-relaxed">{chapter.body}</p> : null}
      {photos.length ? (
        <div className="grid gap-4 sm:grid-cols-2">
          {photos.map((m) => (
            <figure key={m.id} className="flex flex-col gap-2">
              <OfflineImage mediaId={m.media_id} className="aspect-[4/3] w-full" />
              {m.caption ? <figcaption className="text-[0.85em]">{m.caption}</figcaption> : null}
            </figure>
          ))}
        </div>
      ) : null}
      <ArrowNav onBack={index > 0 ? () => setIndex(index - 1) : undefined} onNext={index < chapters.length - 1 ? () => setIndex(index + 1) : undefined} />
    </section>
  );
}
