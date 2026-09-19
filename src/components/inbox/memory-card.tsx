"use client";

import { useState } from "react";
import { Archive, Bot, CheckCircle2, Clock, FileText, RotateCcw, Sparkles, Tablet } from "lucide-react";
import { Badge, Button, Card, Field, Input, Notice, Select, Textarea } from "@/components/ui";
import { getSupabase } from "@/lib/supabase/client";
import { useSignedUrls } from "@/lib/media";
import { callAi, transcribe } from "@/lib/ai-client";
import { useCircle } from "@/lib/circle/context";
import { formatDateTime } from "@/lib/time";
import { t, tDynamic } from "@/i18n";

export type MemoryRow = {
  id: string;
  kind: string;
  status: "draft" | "pending" | "approved" | "archived";
  title: string | null;
  body: string | null;
  caption: string | null;
  transcript: string | null;
  prompt_question: string | null;
  media_id: string | null;
  chapter_id: string | null;
  person_ref_id: string | null;
  playlist_id: string | null;
  use_in_remember: boolean;
  source: string;
  submitted_by: string | null;
  created_at: string;
  media: { id: string; kind: string; mime_type: string | null } | null;
};

type Option = { id: string; name?: string; title?: string };

export function MemoryCard({
  memory,
  chapters,
  people,
  playlists,
  canManage,
  isOwner,
  aiOn,
  onChanged,
}: {
  memory: MemoryRow;
  chapters: Option[];
  people: Option[];
  playlists: Option[];
  canManage: boolean;
  isOwner: boolean;
  aiOn: boolean;
  onChanged: () => void;
}) {
  const { circle } = useCircle();
  const urls = useSignedUrls([memory.media_id]);
  const url = memory.media_id ? urls[memory.media_id] : undefined;
  const [caption, setCaption] = useState(memory.caption ?? "");
  const [transcriptText, setTranscriptText] = useState(memory.transcript ?? "");
  const [chapter, setChapter] = useState(memory.chapter_id ?? "");
  const [person, setPerson] = useState(memory.person_ref_id ?? "");
  const [playlist, setPlaylist] = useState(memory.playlist_id ?? "");
  const [remember, setRemember] = useState(memory.use_in_remember);
  const [question, setQuestion] = useState(memory.prompt_question ?? "");
  const [busy, setBusy] = useState<string | null>(null);
  const [note, setNote] = useState<{ tone: "success" | "warning" | "danger"; text: string } | null>(null);
  const reviewing = canManage && (memory.status === "pending" || memory.status === "draft");
  const isImage = memory.media?.kind === "image";
  const isAudio = memory.media?.kind === "audio";

  async function approve() {
    setBusy("approve");
    const sb = getSupabase();
    if (transcriptText !== (memory.transcript ?? "")) await sb.from("memories").update({ transcript: transcriptText || null }).eq("id", memory.id);
    const { error } = await sb.rpc("approve_memory", {
      p_memory: memory.id,
      p_caption: caption || undefined,
      p_chapter: chapter || undefined,
      p_person: person || undefined,
      p_playlist: playlist || undefined,
      p_use_in_remember: remember,
      p_prompt_question: question || undefined,
    });
    setBusy(null);
    if (error) setNote({ tone: "danger", text: t("app.somethingWrong") });
    else onChanged();
  }

  async function setStatus(status: "archived" | "pending") {
    setBusy(status);
    await getSupabase().from("memories").update({ status }).eq("id", memory.id);
    setBusy(null);
    onChanged();
  }

  async function suggestCaption() {
    setBusy("caption");
    const res = await callAi<{ caption: string }>("caption", { circle_id: circle.id, memory_id: memory.id, context: [memory.title, memory.body, caption].filter(Boolean).join(". ") });
    setBusy(null);
    if (res.ok && res.data.caption) {
      setCaption(res.data.caption);
      setNote({ tone: "success", text: t("ai.captionSuggested") });
    } else setNote({ tone: "warning", text: res.ok ? t("ai.unavailable") : res.message });
  }

  async function makeTranscript() {
    if (!memory.media_id) return;
    setBusy("transcript");
    const res = await transcribe(memory.media_id, circle.id);
    setBusy(null);
    if (res.transcript) setTranscriptText(res.transcript);
    else setNote({ tone: "warning", text: t("inbox.transcribeUnavailable") });
  }

  return (
    <Card as="li" className="flex flex-col gap-4" >
      <div className="flex flex-wrap items-center gap-2" data-testid={`memory-${memory.id}`}>
        <Badge tone="neutral" icon={FileText}>
          {tDynamic(`inbox.kinds.${memory.kind}`)}
        </Badge>
        {memory.status === "approved" ? (
          <Badge tone="success" icon={CheckCircle2}>
            {t("inbox.status.approved")}
          </Badge>
        ) : memory.status === "archived" ? (
          <Badge tone="neutral" icon={Archive}>
            {t("inbox.status.archived")}
          </Badge>
        ) : (
          <Badge tone="warning" icon={Clock}>
            {tDynamic(`inbox.status.${memory.status}`)}
          </Badge>
        )}
        {memory.source === "companion_answer" ? (
          <Badge tone="info" icon={Tablet}>
            {t("inbox.fromCompanion")}
          </Badge>
        ) : null}
        {memory.source === "ai_draft" ? (
          <Badge tone="info" icon={Bot}>
            {t("inbox.aiDraft")}
          </Badge>
        ) : null}
        <span className="text-sm text-muted">{formatDateTime(memory.created_at)}</span>
      </div>
      {memory.title ? <h3 className="text-lg font-bold">{memory.title}</h3> : null}
      {url && isImage ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={url} alt={caption || memory.title || ""} className="max-h-72 w-full rounded-xl border border-line object-contain" />
      ) : null}
      {url && isAudio ? <audio controls src={url} className="w-full" /> : null}
      {memory.body ? <p className="whitespace-pre-line">{memory.body}</p> : null}
      {!reviewing && memory.caption ? <p className="text-muted">{memory.caption}</p> : null}
      {!reviewing && memory.transcript ? <p className="italic text-muted">{memory.transcript}</p> : null}

      {reviewing ? (
        <div className="grid gap-3 sm:grid-cols-2">
          {isImage ? (
            <div className="sm:col-span-2">
              <Field label={t("inbox.caption")} htmlFor={`cap-${memory.id}`} hint={t("inbox.captionHint")}>
                <Input id={`cap-${memory.id}`} value={caption} onChange={(e) => setCaption(e.target.value)} />
              </Field>
            </div>
          ) : null}
          {isAudio ? (
            <div className="sm:col-span-2">
              <Field label={t("inbox.transcript")} htmlFor={`tr-${memory.id}`} hint={t("inbox.transcriptHint")}>
                <Textarea id={`tr-${memory.id}`} value={transcriptText} onChange={(e) => setTranscriptText(e.target.value)} />
              </Field>
            </div>
          ) : null}
          <Field label={t("inbox.chapter")} htmlFor={`ch-${memory.id}`} optional>
            <Select id={`ch-${memory.id}`} value={chapter} onChange={(e) => setChapter(e.target.value)}>
              <option value="">{t("app.notSet")}</option>
              {chapters.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.title}
                </option>
              ))}
            </Select>
          </Field>
          <Field label={t("inbox.person")} htmlFor={`pe-${memory.id}`} optional>
            <Select id={`pe-${memory.id}`} value={person} onChange={(e) => setPerson(e.target.value)}>
              <option value="">{t("app.notSet")}</option>
              {people.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </Select>
          </Field>
          {isAudio ? (
            <Field label={t("inbox.playlist")} htmlFor={`pl-${memory.id}`} optional>
              <Select id={`pl-${memory.id}`} value={playlist} onChange={(e) => setPlaylist(e.target.value)}>
                <option value="">{t("app.notSet")}</option>
                {playlists.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </Select>
            </Field>
          ) : null}
          {isImage ? (
            <>
              <label className="flex min-h-11 items-center gap-3 font-semibold">
                <input type="checkbox" className="size-5 accent-[var(--primary)]" checked={remember} onChange={(e) => setRemember(e.target.checked)} />
                {t("inbox.useInRemember")}
              </label>
              <Field label={t("inbox.promptQuestion")} htmlFor={`q-${memory.id}`} optional>
                <Input id={`q-${memory.id}`} value={question} onChange={(e) => setQuestion(e.target.value)} />
              </Field>
            </>
          ) : null}
        </div>
      ) : null}

      {note ? <Notice tone={note.tone}>{note.text}</Notice> : null}

      <div className="flex flex-wrap gap-2">
        {reviewing ? (
          <>
            <Button icon={CheckCircle2} onClick={approve} busy={busy === "approve"} data-testid="approve">
              {t("inbox.approve")}
            </Button>
            {isImage && aiOn ? (
              <Button variant="secondary" icon={Sparkles} onClick={suggestCaption} busy={busy === "caption"}>
                {t("inbox.suggestCaption")}
              </Button>
            ) : null}
            {isAudio ? (
              <Button variant="secondary" icon={FileText} onClick={makeTranscript} busy={busy === "transcript"}>
                {t("inbox.transcribe")}
              </Button>
            ) : null}
          </>
        ) : null}
        {canManage && memory.status !== "archived" ? (
          <Button variant="ghost" icon={Archive} onClick={() => void setStatus("archived")} busy={busy === "archived"}>
            {t("inbox.archive")}
          </Button>
        ) : null}
        {canManage && memory.status === "archived" ? (
          <Button variant="ghost" icon={RotateCcw} onClick={() => void setStatus("pending")} busy={busy === "pending"}>
            {t("inbox.restore")}
          </Button>
        ) : null}
        {!canManage && isOwner && memory.status === "pending" ? <p className="text-sm text-muted">{t("inbox.submitted")}</p> : null}
      </div>
    </Card>
  );
}
