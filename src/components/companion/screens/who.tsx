"use client";

import { useState } from "react";
import { useCompanion, useScreenText } from "../context";
import { ArrowNav, OfflineImage } from "../parts";
import { t } from "@/i18n";

type Page = { title?: string; text: string; mediaId?: string | null };

export function WhoScreen() {
  const { snap } = useCompanion();
  const p = snap.person;
  const called = p.preferred_name || p.full_name;
  const pages: Page[] = [
    {
      text: [t("companion.who.nameIs", { name: p.full_name }), p.preferred_name ? t("companion.who.calledIs", { name: p.preferred_name }) : "", p.story_intro ?? ""]
        .filter(Boolean)
        .join(" "),
      mediaId: p.photo_media_id,
    },
  ];
  if (p.home_place || p.home_description) {
    pages.push({ text: [p.home_place ? t("companion.who.homeIs", { place: p.home_place }) : "", p.home_description ?? ""].filter(Boolean).join(" "), mediaId: p.home_photo_media_id });
  }
  if (p.family_summary) pages.push({ title: t("companion.who.family"), text: p.family_summary });
  if (p.work_summary) pages.push({ title: t("companion.who.work"), text: p.work_summary });
  if (p.faith) pages.push({ title: t("companion.who.faith"), text: p.faith });
  if (p.proud_moments) pages.push({ title: t("companion.who.proud"), text: p.proud_moments });

  const [index, setIndex] = useState(0);
  const page = pages[Math.min(index, pages.length - 1)];
  useScreenText(`${page.title ? `${page.title}. ` : ""}${page.text}`);

  return (
    <section className="flex flex-1 flex-col gap-6">
      <h1>{index === 0 ? called : page.title}</h1>
      <div className="flex flex-col gap-6 md:flex-row md:items-start">
        {page.mediaId ? <OfflineImage mediaId={page.mediaId} className="h-72 w-full max-w-sm md:w-72" /> : null}
        <p className="text-[1.1em] leading-relaxed" data-testid="who-text">
          {page.text}
        </p>
      </div>
      <ArrowNav onBack={index > 0 ? () => setIndex(index - 1) : undefined} onNext={index < pages.length - 1 ? () => setIndex(index + 1) : undefined} />
    </section>
  );
}
