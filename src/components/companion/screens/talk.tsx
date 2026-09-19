"use client";

import { useRef, useState } from "react";
import { Mic, Send } from "lucide-react";
import { getSupabase } from "@/lib/supabase/client";
import { useCompanion, useScreenText } from "../context";
import { BigButton } from "../parts";
import { t } from "@/i18n";

type Line = { from: "person" | "ndini"; text: string };

type Recognition = {
  lang: string;
  interimResults: boolean;
  onresult: (e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void;
  onend: () => void;
  onerror: () => void;
  start: () => void;
};

function makeRecognition(): Recognition | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as { SpeechRecognition?: new () => Recognition; webkitSpeechRecognition?: new () => Recognition };
  const Ctor = w.SpeechRecognition ?? w.webkitSpeechRecognition;
  return Ctor ? new Ctor() : null;
}

export function TalkScreen() {
  const { snap, speak, online, go } = useCompanion();
  const name = snap.person.preferred_name || snap.person.full_name.split(" ")[0];
  const [lines, setLines] = useState<Line[]>([{ from: "ndini", text: `${t("ai.greeting", { name })} ${t("companion.talk.intro")}` }]);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [listening, setListening] = useState(false);
  const conversation = useRef<string | null>(null);
  useScreenText(lines[lines.length - 1]?.text ?? "");

  async function send(text: string) {
    const message = text.trim();
    if (!message || busy) return;
    setDraft("");
    setLines((l) => [...l, { from: "person", text: message }]);
    if (!online) {
      setLines((l) => [...l, { from: "ndini", text: t("companion.talk.unavailable") }]);
      return;
    }
    setBusy(true);
    const { data, error } = await getSupabase().functions.invoke("ai", {
      body: { task: "companion_chat", circle_id: snap.circleId, conversation_id: conversation.current, message },
    });
    setBusy(false);
    const reply = !error && data && typeof data.reply === "string" ? (data.reply as string) : t("companion.talk.unavailable");
    if (data?.conversation_id) conversation.current = data.conversation_id as string;
    setLines((l) => [...l, { from: "ndini", text: reply }]);
    speak(reply);
    if (data?.distress) window.setTimeout(() => go({ name: "calm" }), 6000);
  }

  function listen() {
    const rec = makeRecognition();
    if (!rec) return;
    rec.lang = "en";
    rec.interimResults = false;
    rec.onresult = (e) => void send(e.results[0]?.[0]?.transcript ?? "");
    rec.onend = () => setListening(false);
    rec.onerror = () => setListening(false);
    setListening(true);
    rec.start();
  }

  return (
    <section className="flex flex-1 flex-col gap-5">
      <h1>{t("companion.talk.title")}</h1>
      <ol className="flex flex-col gap-3" aria-live="polite">
        {lines.slice(-6).map((line, i) => (
          <li
            key={i}
            className={
              line.from === "ndini"
                ? "max-w-[85%] self-start rounded-3xl border-[3px] border-line bg-surface p-4"
                : "max-w-[85%] self-end rounded-3xl border-[3px] border-primary bg-primary-soft p-4"
            }
          >
            {line.text}
          </li>
        ))}
      </ol>
      {busy ? <p role="status">{t("companion.talk.thinking")}</p> : null}
      <div className="mt-auto flex flex-col gap-3">
        {makeRecognition() ? (
          <BigButton tone="key" icon={Mic} onClick={listen} disabled={listening || busy}>
            {listening ? t("companion.talk.listening") : t("companion.talk.speak")}
          </BigButton>
        ) : null}
        <form
          className="flex gap-3"
          onSubmit={(e) => {
            e.preventDefault();
            void send(draft);
          }}
        >
          <label className="sr-only" htmlFor="talk-input">
            {t("companion.talk.type")}
          </label>
          <input
            id="talk-input"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder={t("companion.talk.type")}
            className="min-h-[72px] flex-1 rounded-2xl border-[3px] border-line bg-surface px-4 text-[1em]"
          />
          <BigButton type="submit" icon={Send} disabled={busy}>
            {t("companion.talk.send")}
          </BigButton>
        </form>
      </div>
    </section>
  );
}
