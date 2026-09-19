"use client";

import { useRef, useState } from "react";
import { Mic, Square, Trash2, Upload } from "lucide-react";
import { Button, Notice } from "@/components/ui";
import { uploadMedia, useSignedUrls, MAX_UPLOAD_BYTES } from "@/lib/media";
import { recorderSupported, useRecorder } from "@/lib/recorder";
import { t } from "@/i18n";

type Accept = "image" | "audio";

/** Pick, record or remove one media item. Calls onChange with the new media id. */
export function MediaPicker({
  circleId,
  value,
  onChange,
  accept,
  label,
  sensitive,
  allowRecord = accept === "audio",
}: {
  circleId: string;
  value: string | null | undefined;
  onChange: (mediaId: string | null) => void;
  accept: Accept;
  label: string;
  sensitive?: boolean;
  allowRecord?: boolean;
}) {
  const input = useRef<HTMLInputElement>(null);
  const urls = useSignedUrls([value]);
  const url = value ? urls[value] : undefined;
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const recorder = useRecorder();

  async function upload(blob: Blob, name?: string, durationSeconds?: number) {
    setError(null);
    if (blob.size > MAX_UPLOAD_BYTES) {
      setError(t("inbox.fileTooBig"));
      return;
    }
    setBusy(true);
    try {
      const media = await uploadMedia(circleId, blob, { name, sensitive, durationSeconds });
      onChange(media.id);
    } catch {
      setError(t("app.somethingWrong"));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-col gap-2">
      <span className="font-semibold">{label}</span>
      {value && url ? (
        accept === "image" ? (
          // Signed URLs are short lived, so next/image optimisation does not help here.
          // eslint-disable-next-line @next/next/no-img-element
          <img src={url} alt="" className="h-40 w-40 rounded-xl border border-line object-cover" />
        ) : (
          <audio controls src={url} className="w-full max-w-md" />
        )
      ) : null}
      <div className="flex flex-wrap gap-2">
        <input
          ref={input}
          type="file"
          accept={accept === "image" ? "image/*" : "audio/*"}
          className="sr-only"
          aria-label={label}
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) void upload(file, file.name);
            e.target.value = "";
          }}
        />
        <Button variant="secondary" icon={Upload} busy={busy} onClick={() => input.current?.click()}>
          {busy ? t("inbox.uploading") : t("app.upload")}
        </Button>
        {allowRecord && recorderSupported() ? (
          recorder.recording ? (
            <Button
              variant="danger"
              icon={Square}
              onClick={() => {
                recorder.stop();
              }}
            >
              {t("app.stopRecording")}
            </Button>
          ) : (
            <Button variant="secondary" icon={Mic} onClick={() => void recorder.start()}>
              {t("app.record")}
            </Button>
          )
        ) : null}
        {value ? (
          <Button variant="ghost" icon={Trash2} onClick={() => onChange(null)}>
            {t("app.remove")}
          </Button>
        ) : null}
      </div>
      {recorder.result ? (
        <div className="flex flex-wrap items-center gap-2">
          <audio controls src={recorder.result.url} />
          <Button
            onClick={() => {
              const r = recorder.result;
              if (r) void upload(r.blob, undefined, r.durationSeconds).then(() => recorder.reset());
            }}
            busy={busy}
          >
            {t("app.save")}
          </Button>
        </div>
      ) : null}
      {recorder.recording ? <p className="font-semibold text-danger">{t("app.recording")}</p> : null}
      {error ? <Notice tone="danger">{error}</Notice> : null}
    </div>
  );
}
