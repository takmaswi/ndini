"use client";

import { useState } from "react";
import { MessageCircle, Phone, Play } from "lucide-react";
import type { SnapPeople } from "@/lib/offline/db";
import { playOrSpeak } from "@/lib/speech";
import { useCompanion, useScreenText } from "../context";
import { ArrowNav, BigButton, Empty, OfflineImage } from "../parts";
import { t } from "@/i18n";

const PER_PAGE = 6;

export function callLink(p: { phone: string | null; whatsapp: string | null; call_method: string }): string | null {
  const wa = (p.whatsapp || p.phone || "").replace(/[^0-9]/g, "");
  if (p.call_method === "whatsapp" && wa) return `https://wa.me/${wa}`;
  const tel = (p.phone || p.whatsapp || "").replace(/[^0-9+]/g, "");
  return tel ? `tel:${tel}` : null;
}

function describe(p: SnapPeople): string {
  const phrase = p.relationship_phrase || p.relationship;
  return phrase ? t("companion.people.is", { name: p.name, phrase }) : p.name;
}

export function PeopleScreen() {
  const { snap } = useCompanion();
  const [page, setPage] = useState(0);
  const [selected, setSelected] = useState<SnapPeople | null>(null);
  const pages = Math.max(1, Math.ceil(snap.people.length / PER_PAGE));
  const shown = snap.people.slice(page * PER_PAGE, page * PER_PAGE + PER_PAGE);
  useScreenText(selected ? describe(selected) : `${t("companion.tiles.people")}. ${shown.map(describe).join(". ")}`, selected?.voice_media_id);

  if (selected) return <PersonDetail person={selected} onBack={() => setSelected(null)} />;

  return (
    <section className="flex flex-1 flex-col gap-6">
      <h1>{t("companion.tiles.people")}</h1>
      {snap.people.length === 0 ? <Empty /> : null}
      <ul className="grid grid-cols-2 gap-4 md:grid-cols-3">
        {shown.map((p) => (
          <li key={p.id}>
            <button type="button" onClick={() => setSelected(p)} className="flex w-full flex-col items-center gap-3 rounded-3xl border-[3px] border-line bg-surface p-4 font-bold">
              {p.photo_media_id ? <OfflineImage mediaId={p.photo_media_id} className="h-40 w-40" /> : null}
              <span>{p.name}</span>
              {p.relationship_phrase ? <span className="text-[0.8em] font-normal">{p.relationship_phrase}</span> : null}
            </button>
          </li>
        ))}
      </ul>
      <ArrowNav onBack={page > 0 ? () => setPage(page - 1) : undefined} onNext={page < pages - 1 ? () => setPage(page + 1) : undefined} />
    </section>
  );
}

function PersonDetail({ person, onBack }: { person: SnapPeople; onBack: () => void }) {
  const { url, snap } = useCompanion();
  const link = callLink(person);
  const voice = url(person.voice_media_id);
  return (
    <section className="flex flex-1 flex-col gap-6">
      <div className="flex flex-col gap-6 md:flex-row md:items-center">
        {person.photo_media_id ? <OfflineImage mediaId={person.photo_media_id} className="h-80 w-full max-w-sm md:w-80" /> : null}
        <div className="flex flex-col gap-4">
          <h1 data-testid="person-name">{describe(person)}</h1>
          {voice ? (
            <BigButton icon={Play} onClick={() => playOrSpeak(voice, describe(person), { rate: snap.settings.speech_rate })}>
              {t("companion.people.message")}
            </BigButton>
          ) : null}
          {link ? (
            <a
              href={link}
              target={link.startsWith("http") ? "_blank" : undefined}
              rel="noreferrer"
              className="inline-flex min-h-[88px] items-center justify-center gap-3 rounded-2xl border-[3px] border-primary bg-primary px-8 font-bold text-primary-ink"
              data-testid="call-button"
            >
              {person.call_method === "whatsapp" ? <MessageCircle aria-hidden className="size-[1.4em]" /> : <Phone aria-hidden className="size-[1.4em]" />}
              {person.call_method === "whatsapp" ? t("companion.people.callWhatsapp", { name: person.name }) : t("companion.people.call", { name: person.name })}
            </a>
          ) : (
            <p>{t("companion.people.noPhone", { name: person.name })}</p>
          )}
        </div>
      </div>
      <ArrowNav onBack={onBack} />
    </section>
  );
}
