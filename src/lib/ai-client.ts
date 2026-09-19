"use client";

import { getSupabase } from "@/lib/supabase/client";
import { t } from "@/i18n";

export type AiResult<T> = { ok: true; data: T } | { ok: false; message: string };

/** Calls the single `ai` Edge Function. The browser never sees the OpenRouter key. */
export async function callAi<T = Record<string, unknown>>(task: string, body: Record<string, unknown>): Promise<AiResult<T>> {
  const { data, error } = await getSupabase().functions.invoke("ai", { body: { task, ...body } });
  if (error) {
    let message = t("ai.unavailable");
    try {
      const ctx = (error as { context?: Response }).context;
      const payload = ctx ? await ctx.json() : null;
      if (payload?.message) message = payload.message as string;
    } catch {
      // Keep the general message.
    }
    return { ok: false, message };
  }
  return { ok: true, data: data as T };
}

export async function transcribe(mediaId: string, circleId: string): Promise<{ transcript: string | null; configured: boolean }> {
  const { data, error } = await getSupabase().functions.invoke("transcribe", { body: { media_id: mediaId, circle_id: circleId } });
  if (error || !data) return { transcript: null, configured: false };
  return { transcript: (data.transcript as string | null) ?? null, configured: data.configured !== false };
}
