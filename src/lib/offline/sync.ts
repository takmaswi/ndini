"use client";

import { getSupabase } from "@/lib/supabase/client";
import { BUCKET, uploadMedia } from "@/lib/media";
import { offlineDb, type Contact, type Snapshot, type SnapMemory, type SnapPerson } from "@/lib/offline/db";
import { addDays, startOfDay } from "@/lib/time";

export type SyncResult = { ok: boolean; reason?: "offline" | "signed_out" | "error" };

/** Media ids the Companion needs to work offline. */
export function mediaNeeded(snap: Snapshot): string[] {
  const ids = new Set<string>();
  const add = (id: string | null | undefined) => {
    if (id) ids.add(id);
  };
  add(snap.person.photo_media_id);
  add(snap.person.home_photo_media_id);
  snap.people.forEach((p) => {
    add(p.photo_media_id);
    add(p.voice_media_id);
  });
  snap.memories.forEach((m) => add(m.media_id));
  snap.tracks.forEach((t) => add(t.media_id));
  snap.activities.forEach((a) => add(a.media_id));
  snap.reminders.forEach((r) => add(r.audio_media_id));
  add(snap.settings.calm_media_id);
  return [...ids];
}

async function fetchSnapshot(circleId: string): Promise<Snapshot> {
  const supabase = getSupabase();
  const today = startOfDay(new Date());
  const inAWeek = addDays(today, 7).toISOString();
  const [circle, person, people, chapters, memories, playlists, tracks, activities, reminders, events, rota, settings, flags, duty] = await Promise.all([
    supabase.from("circles").select("name").eq("id", circleId).single(),
    supabase
      .from("persons")
      .select(
        "full_name, preferred_name, home_place, home_description, family_summary, work_summary, faith, proud_moments, story_intro, favourite_things, likes, daily_routine, photo_media_id, home_photo_media_id",
      )
      .eq("circle_id", circleId)
      .single(),
    supabase
      .from("people")
      .select("id, name, relationship, relationship_phrase, phone, whatsapp, call_method, photo_media_id, voice_media_id")
      .eq("circle_id", circleId)
      .eq("show_on_companion", true)
      .order("sort_order")
      .order("name"),
    supabase.from("life_chapters").select("id, kind, title, body, sort_order").eq("circle_id", circleId).order("sort_order"),
    supabase
      .from("memories")
      .select("id, kind, title, body, caption, prompt_question, media_id, chapter_id, person_ref_id, use_in_remember, media(kind)")
      .eq("circle_id", circleId)
      .eq("status", "approved")
      .order("created_at"),
    supabase.from("playlists").select("id, name, is_calm, sort_order").eq("circle_id", circleId).order("sort_order"),
    supabase.from("tracks").select("id, playlist_id, title, artist, media_id, external_url, sort_order").eq("circle_id", circleId).order("sort_order"),
    supabase.from("activity_items").select("id, kind, title, data, media_id, sort_order").eq("circle_id", circleId).eq("enabled", true).order("sort_order"),
    supabase.from("reminders").select("id, kind, title, message, times, days, audio_media_id").eq("circle_id", circleId).eq("enabled", true),
    supabase
      .from("schedule_events")
      .select("id, kind, title, starts_at, ends_at, visitor_name, location")
      .eq("circle_id", circleId)
      .gte("starts_at", today.toISOString())
      .lt("starts_at", inAWeek)
      .order("starts_at"),
    supabase
      .from("rota_shifts")
      .select("id, carer_name, phone, starts_at, ends_at")
      .eq("circle_id", circleId)
      .gte("ends_at", today.toISOString())
      .lt("starts_at", inAWeek)
      .order("starts_at"),
    supabase.from("companion_settings").select("*").eq("circle_id", circleId).single(),
    supabase.from("feature_flags").select("module, enabled").eq("circle_id", circleId),
    supabase.rpc("get_on_duty", { p_circle: circleId }),
  ]);
  if (circle.error || person.error || settings.error || !person.data || !settings.data) throw circle.error ?? person.error ?? settings.error;

  const memoryRows = (memories.data ?? []) as unknown as Array<Omit<SnapMemory, "media_kind"> & { media: { kind: string } | null }>;
  const s = settings.data;
  return {
    circleId,
    circleName: circle.data?.name ?? "",
    person: { ...(person.data as unknown as SnapPerson), daily_routine: Array.isArray(person.data.daily_routine) ? (person.data.daily_routine as SnapPerson["daily_routine"]) : [] },
    people: people.data ?? [],
    chapters: chapters.data ?? [],
    memories: memoryRows.map(({ media, ...m }) => ({ ...m, media_kind: media?.kind ?? null })),
    playlists: playlists.data ?? [],
    tracks: tracks.data ?? [],
    activities: (activities.data ?? []).map((a) => ({ ...a, data: (a.data ?? {}) as Record<string, unknown> })),
    reminders: (reminders.data ?? []).map((r) => ({ ...r, times: r.times ?? [], days: r.days ?? [] })),
    events: events.data ?? [],
    rota: rota.data ?? [],
    settings: {
      text_size: s.text_size,
      voice_name: s.voice_name,
      speech_rate: Number(s.speech_rate),
      tiles: (s.tiles ?? {}) as Record<string, boolean>,
      pin_hash: s.pin_hash,
      reminders_enabled: s.reminders_enabled,
      reminder_sound: s.reminder_sound,
      theme: s.theme,
      calm_media_id: s.calm_media_id,
      calm_message: s.calm_message,
    },
    flags: Object.fromEntries((flags.data ?? []).map((f) => [f.module, f.enabled])),
    onDuty: (duty.data as Contact | null) ?? null,
    updatedAt: Date.now(),
  };
}

async function downloadMedia(circleId: string, ids: string[]): Promise<void> {
  const db = offlineDb();
  const existing = new Set((await db.blobs.where("circleId").equals(circleId).primaryKeys()) as string[]);
  const missing = ids.filter((id) => !existing.has(id));
  const unused = [...existing].filter((id) => !ids.includes(id));
  if (unused.length) await db.blobs.bulkDelete(unused);
  if (!missing.length) return;

  const supabase = getSupabase();
  const { data: rows } = await supabase.from("media").select("id, storage_path, mime_type").in("id", missing);
  if (!rows?.length) return;
  const { data: signed } = await supabase.storage.from(BUCKET).createSignedUrls(
    rows.map((r) => r.storage_path),
    600,
  );
  for (const row of rows) {
    const url = signed?.find((s) => s.path === row.storage_path)?.signedUrl;
    if (!url) continue;
    try {
      const res = await fetch(url);
      if (!res.ok) continue;
      const blob = await res.blob();
      await db.blobs.put({ mediaId: row.id, circleId, blob, mime: row.mime_type ?? blob.type, updatedAt: Date.now() });
    } catch {
      // Skip this file. The next sync tries again.
    }
  }
}

/** Sends answers and alerts that were recorded while offline. */
export async function flushOutbox(circleId: string): Promise<void> {
  const db = offlineDb();
  const supabase = getSupabase();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return;
  const items = await db.outbox.where("circleId").equals(circleId).toArray();
  for (const item of items) {
    try {
      if (item.kind === "answer" && item.blob) {
        const media = await uploadMedia(circleId, item.blob, { durationSeconds: item.durationSeconds });
        const { error } = await supabase.from("memories").insert({
          circle_id: circleId,
          kind: "voice",
          status: "pending",
          media_id: media.id,
          parent_memory_id: item.parentMemoryId ?? null,
          source: "companion_answer",
          submitted_by: auth.user.id,
        });
        if (error) throw error;
      } else if (item.kind === "alert" && item.alertKind) {
        const { error } = await supabase.rpc("raise_alert", { p_circle: circleId, p_kind: item.alertKind });
        if (error) throw error;
      }
      if (item.id !== undefined) await db.outbox.delete(item.id);
    } catch {
      return;
    }
  }
}

export async function syncCircle(circleId: string): Promise<SyncResult> {
  if (typeof navigator !== "undefined" && !navigator.onLine) return { ok: false, reason: "offline" };
  const { data } = await getSupabase().auth.getUser();
  if (!data.user) return { ok: false, reason: "signed_out" };
  try {
    const snap = await fetchSnapshot(circleId);
    await offlineDb().snapshots.put(snap);
    await downloadMedia(circleId, mediaNeeded(snap));
    await flushOutbox(circleId);
    return { ok: true };
  } catch {
    return { ok: false, reason: "error" };
  }
}
