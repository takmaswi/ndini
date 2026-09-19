"use client";

import { useCallback, useEffect, useRef, useState } from "react";

export type Recording = { blob: Blob; durationSeconds: number; url: string };

export function recorderSupported(): boolean {
  return typeof window !== "undefined" && typeof window.MediaRecorder !== "undefined" && Boolean(navigator.mediaDevices?.getUserMedia);
}

function preferredMime(): string | undefined {
  const options = ["audio/webm;codecs=opus", "audio/webm", "audio/mp4", "audio/ogg"];
  return options.find((m) => typeof MediaRecorder !== "undefined" && MediaRecorder.isTypeSupported(m));
}

/** Records a voice clip with the microphone. */
export function useRecorder() {
  const [recording, setRecording] = useState(false);
  const [result, setResult] = useState<Recording | null>(null);
  const [error, setError] = useState<string | null>(null);
  const recorder = useRef<MediaRecorder | null>(null);
  const chunks = useRef<Blob[]>([]);
  const started = useRef(0);

  useEffect(() => {
    return () => {
      recorder.current?.stream.getTracks().forEach((track) => track.stop());
    };
  }, []);

  const start = useCallback(async () => {
    setError(null);
    setResult(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mime = preferredMime();
      const rec = new MediaRecorder(stream, mime ? { mimeType: mime } : undefined);
      chunks.current = [];
      rec.ondataavailable = (e) => {
        if (e.data.size > 0) chunks.current.push(e.data);
      };
      rec.onstop = () => {
        stream.getTracks().forEach((track) => track.stop());
        const blob = new Blob(chunks.current, { type: rec.mimeType || mime || "audio/webm" });
        const durationSeconds = Math.round((Date.now() - started.current) / 100) / 10;
        setResult({ blob, durationSeconds, url: URL.createObjectURL(blob) });
        setRecording(false);
      };
      recorder.current = rec;
      started.current = Date.now();
      rec.start();
      setRecording(true);
    } catch {
      setError("microphone");
      setRecording(false);
    }
  }, []);

  const stop = useCallback(() => {
    if (recorder.current && recorder.current.state !== "inactive") recorder.current.stop();
  }, []);

  const reset = useCallback(() => setResult(null), []);

  return { recording, result, error, start, stop, reset };
}
