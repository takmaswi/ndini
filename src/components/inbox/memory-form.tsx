"use client";

import { useState } from "react";
import { Send } from "lucide-react";
import { Button, Field, Input, Notice, Select, Textarea } from "@/components/ui";
import { MediaPicker } from "@/components/media-picker";
import { useCircle } from "@/lib/circle/context";
import { getSupabase } from "@/lib/supabase/client";
import { t, tDynamic } from "@/i18n";

const KINDS = ["photo", "voice", "song", "audio", "written", "message"] as const;
type Kind = (typeof KINDS)[number];

export function MemoryForm({ onDone }: { onDone: () => void }) {
  const { circle, userId } = useCircle();
  const [kind, setKind] = useState<Kind>("photo");
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [caption, setCaption] = useState("");
  const [transcript, setTranscript] = useState("");
  const [mediaId, setMediaId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const needsMedia = kind === "photo" || kind === "voice" || kind === "song" || kind === "audio";

  async function submit() {
    setError(null);
    if (needsMedia && !mediaId) {
      setError(t("app.required"));
      return;
    }
    if (!needsMedia && !body.trim()) {
      setError(t("app.required"));
      return;
    }
    setBusy(true);
    const { error: insertError } = await getSupabase()
      .from("memories")
      .insert({
        circle_id: circle.id,
        kind,
        status: "pending",
        title: title.trim() || null,
        body: body.trim() || null,
        caption: caption.trim() || null,
        transcript: transcript.trim() || null,
        media_id: mediaId,
        submitted_by: userId,
        source: "upload",
      });
    setBusy(false);
    if (insertError) {
      setError(t("app.somethingWrong"));
      return;
    }
    onDone();
  }

  return (
    <div className="flex flex-col gap-4">
      <Field label={t("inbox.kind")} htmlFor="m-kind">
        <Select
          id="m-kind"
          value={kind}
          onChange={(e) => {
            setKind(e.target.value as Kind);
            setMediaId(null);
          }}
        >
          {KINDS.map((k) => (
            <option key={k} value={k}>
              {tDynamic(`inbox.kinds.${k}`)}
            </option>
          ))}
        </Select>
      </Field>
      <Field label={t("inbox.memoryTitle")} htmlFor="m-title" optional>
        <Input id="m-title" value={title} onChange={(e) => setTitle(e.target.value)} />
      </Field>
      {needsMedia ? (
        <MediaPicker
          circleId={circle.id}
          value={mediaId}
          onChange={setMediaId}
          accept={kind === "photo" ? "image" : "audio"}
          label={kind === "voice" ? t("inbox.recordVoice") : t("inbox.file")}
          allowRecord={kind === "voice" || kind === "audio"}
        />
      ) : null}
      {kind === "photo" ? (
        <Field label={t("inbox.caption")} htmlFor="m-caption" hint={t("inbox.captionHint")} optional>
          <Input id="m-caption" value={caption} onChange={(e) => setCaption(e.target.value)} />
        </Field>
      ) : null}
      {kind === "voice" || kind === "audio" ? (
        <Field label={t("inbox.transcript")} htmlFor="m-transcript" hint={t("inbox.transcriptHint")} optional>
          <Textarea id="m-transcript" value={transcript} onChange={(e) => setTranscript(e.target.value)} />
        </Field>
      ) : null}
      <Field label={t("inbox.body")} htmlFor="m-body" optional={needsMedia}>
        <Textarea id="m-body" value={body} onChange={(e) => setBody(e.target.value)} />
      </Field>
      {error ? <Notice tone="danger">{error}</Notice> : null}
      <div>
        <Button icon={Send} onClick={submit} busy={busy}>
          {t("app.save")}
        </Button>
      </div>
    </div>
  );
}
