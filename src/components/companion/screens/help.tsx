"use client";

import { useState } from "react";
import { Phone } from "lucide-react";
import { offlineDb } from "@/lib/offline/db";
import { flushOutbox } from "@/lib/offline/sync";
import { useCompanion, useScreenText } from "../context";
import { t } from "@/i18n";

/** One button that calls whoever is on duty, falling back to a Lead. */
export function HelpScreen() {
  const { snap, online } = useCompanion();
  const [pressed, setPressed] = useState(false);
  const now = new Date();
  const shift = snap.rota.find((s) => new Date(s.starts_at) <= now && new Date(s.ends_at) >= now && s.phone);
  const contact = shift ? { name: shift.carer_name, phone: shift.phone } : snap.onDuty?.phone ? { name: snap.onDuty.name, phone: snap.onDuty.phone } : null;
  const tel = contact?.phone?.replace(/[^0-9+]/g, "");
  useScreenText(contact ? t("companion.help.calling", { name: contact.name ?? "" }) : t("companion.help.nobody"));

  async function alertFamily() {
    setPressed(true);
    await offlineDb().outbox.add({ circleId: snap.circleId, kind: "alert", alertKind: "help", createdAt: Date.now() });
    if (online) void flushOutbox(snap.circleId);
  }

  return (
    <section className="flex flex-1 flex-col items-center justify-center gap-8 text-center">
      <h1>{t("companion.help.title")}</h1>
      {tel ? (
        <a
          href={`tel:${tel}`}
          onClick={() => void alertFamily()}
          className="inline-flex min-h-[180px] w-full max-w-xl flex-col items-center justify-center gap-4 rounded-3xl border-[4px] border-primary bg-primary p-6 text-[1.4em] font-bold text-primary-ink"
          data-testid="help-call"
        >
          <Phone aria-hidden className="size-20" />
          {t("companion.help.button")}
        </a>
      ) : (
        <p className="text-[1.1em]">{t("companion.help.nobody")}</p>
      )}
      {contact?.name ? <p className="text-[1.1em]">{t("companion.help.calling", { name: contact.name })}</p> : null}
      {pressed ? <p role="status">{t("companion.help.alertSent")}</p> : null}
    </section>
  );
}
