"use client";

import { useEffect, useState } from "react";
import { getSupabase } from "@/lib/supabase/client";

export const BUCKET = "circle-media";
export const MAX_UPLOAD_BYTES = 50 * 1024 * 1024;

export type MediaKind = "image" | "audio" | "video" | "document";

export function kindFromMime(mime: string): MediaKind {
  if (mime.startsWith("image/")) return "image";
  if (mime.startsWith("audio/")) return "audio";
  if (mime.startsWith("video/")) return "video";
  return "document";
}

export function extensionFor(mime: string, fallbackName?: string): string {
  const fromName = fallbackName?.split(".").pop();
  if (fromName && fromName.length <= 5 && fromName !== fallbackName) return fromName.toLowerCase();
  const map: Record<string, string> = {
    "image/jpeg": "jpg",
    "image/png": "png",
    "image/webp": "webp",
    "image/gif": "gif",
    "audio/webm": "webm",
    "audio/ogg": "ogg",
    "audio/mpeg": "mp3",
    "audio/mp4": "m4a",
    "audio/wav": "wav",
    "video/mp4": "mp4",
    "video/webm": "webm",
  };
  return map[mime.split(";")[0]] ?? "bin";
}

export type UploadResult = { id: string; storage_path: string; kind: MediaKind };

export async function uploadMedia(
  circleId: string,
  file: Blob,
  options: { name?: string; sensitive?: boolean; durationSeconds?: number } = {},
): Promise<UploadResult> {
  if (file.size > MAX_UPLOAD_BYTES) throw new Error("too_big");
  const supabase = getSupabase();
  const { data: auth } = await supabase.auth.getUser();
  const mime = file.type || "application/octet-stream";
  const kind = kindFromMime(mime);
  const folder = options.sensitive ? "safety" : "general";
  const path = `${circleId}/${folder}/${crypto.randomUUID()}.${extensionFor(mime, options.name)}`;
  const { error: uploadError } = await supabase.storage.from(BUCKET).upload(path, file, { contentType: mime, upsert: false });
  if (uploadError) throw uploadError;
  const { data, error } = await supabase
    .from("media")
    .insert({
      circle_id: circleId,
      storage_path: path,
      kind,
      mime_type: mime,
      size_bytes: file.size,
      duration_seconds: options.durationSeconds ?? null,
      is_sensitive: Boolean(options.sensitive),
      uploaded_by: auth.user?.id ?? null,
    })
    .select("id, storage_path, kind")
    .single();
  if (error || !data) throw error ?? new Error("media_insert_failed");
  return data as UploadResult;
}

const urlCache = new Map<string, { url: string; expires: number }>();
const SIGNED_TTL = 60 * 60;

/** Signed URLs for media ids, cached for most of their lifetime. */
export async function signedUrlsFor(mediaIds: Array<string | null | undefined>): Promise<Record<string, string>> {
  const ids = [...new Set(mediaIds.filter((id): id is string => Boolean(id)))];
  const now = Date.now();
  const result: Record<string, string> = {};
  const missing = ids.filter((id) => {
    const hit = urlCache.get(id);
    if (hit && hit.expires > now) {
      result[id] = hit.url;
      return false;
    }
    return true;
  });
  if (missing.length === 0) return result;
  const supabase = getSupabase();
  const { data: rows } = await supabase.from("media").select("id, storage_path").in("id", missing);
  const paths = (rows ?? []).map((r) => r.storage_path);
  if (paths.length === 0) return result;
  const { data: signed } = await supabase.storage.from(BUCKET).createSignedUrls(paths, SIGNED_TTL);
  for (const row of rows ?? []) {
    const match = signed?.find((s) => s.path === row.storage_path);
    if (match?.signedUrl) {
      result[row.id] = match.signedUrl;
      urlCache.set(row.id, { url: match.signedUrl, expires: now + (SIGNED_TTL - 300) * 1000 });
    }
  }
  return result;
}

export function useSignedUrls(mediaIds: Array<string | null | undefined>): Record<string, string> {
  const key = [...new Set(mediaIds.filter(Boolean))].sort().join(",");
  const [urls, setUrls] = useState<Record<string, string>>({});
  useEffect(() => {
    let active = true;
    if (!key) return;
    void signedUrlsFor(key.split(",")).then((map) => {
      if (active) setUrls(map);
    });
    return () => {
      active = false;
    };
  }, [key]);
  return urls;
}
