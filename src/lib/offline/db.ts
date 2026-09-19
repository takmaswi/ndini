"use client";

import Dexie, { type EntityTable } from "dexie";

// Everything the Companion needs to work offline for one circle.
export type SnapPerson = {
  full_name: string;
  preferred_name: string | null;
  home_place: string | null;
  home_description: string | null;
  family_summary: string | null;
  work_summary: string | null;
  faith: string | null;
  proud_moments: string | null;
  story_intro: string | null;
  favourite_things: string[];
  likes: string[];
  daily_routine: Array<{ time: string; activity: string }>;
  photo_media_id: string | null;
  home_photo_media_id: string | null;
};

export type SnapPeople = {
  id: string;
  name: string;
  relationship: string | null;
  relationship_phrase: string | null;
  phone: string | null;
  whatsapp: string | null;
  call_method: string;
  photo_media_id: string | null;
  voice_media_id: string | null;
};

export type SnapChapter = { id: string; kind: string; title: string; body: string | null; sort_order: number };

export type SnapMemory = {
  id: string;
  kind: string;
  title: string | null;
  body: string | null;
  caption: string | null;
  prompt_question: string | null;
  media_id: string | null;
  media_kind: string | null;
  chapter_id: string | null;
  person_ref_id: string | null;
  use_in_remember: boolean;
};

export type SnapPlaylist = { id: string; name: string; is_calm: boolean; sort_order: number };
export type SnapTrack = { id: string; playlist_id: string; title: string; artist: string | null; media_id: string | null; external_url: string | null; sort_order: number };
export type SnapActivity = { id: string; kind: string; title: string; data: Record<string, unknown>; media_id: string | null; sort_order: number };
export type SnapReminder = { id: string; kind: string; title: string; message: string | null; times: string[]; days: number[]; audio_media_id: string | null };
export type SnapEvent = { id: string; kind: string; title: string; starts_at: string; ends_at: string | null; visitor_name: string | null; location: string | null };
export type SnapShift = { id: string; carer_name: string; phone: string | null; starts_at: string; ends_at: string };
export type SnapSettings = {
  text_size: string;
  voice_name: string | null;
  speech_rate: number;
  tiles: Record<string, boolean>;
  pin_hash: string | null;
  reminders_enabled: boolean;
  reminder_sound: boolean;
  theme: string;
  calm_media_id: string | null;
  calm_message: string | null;
};
export type Contact = { name: string | null; phone: string | null; whatsapp: string | null; source: string };

export type Snapshot = {
  circleId: string;
  circleName: string;
  person: SnapPerson;
  people: SnapPeople[];
  chapters: SnapChapter[];
  memories: SnapMemory[];
  playlists: SnapPlaylist[];
  tracks: SnapTrack[];
  activities: SnapActivity[];
  reminders: SnapReminder[];
  events: SnapEvent[];
  rota: SnapShift[];
  settings: SnapSettings;
  flags: Record<string, boolean>;
  onDuty: Contact | null;
  updatedAt: number;
};

export type StoredBlob = { mediaId: string; circleId: string; blob: Blob; mime: string; updatedAt: number };

export type OutboxItem = {
  id?: number;
  circleId: string;
  kind: "answer" | "alert";
  blob?: Blob;
  mime?: string;
  durationSeconds?: number;
  parentMemoryId?: string | null;
  alertKind?: "help" | "distress";
  createdAt: number;
};

export type ShownReminder = { key: string; at: number };

export class NdiniDB extends Dexie {
  snapshots!: EntityTable<Snapshot, "circleId">;
  blobs!: EntityTable<StoredBlob, "mediaId">;
  outbox!: EntityTable<OutboxItem, "id">;
  shown!: EntityTable<ShownReminder, "key">;

  constructor() {
    super("ndini");
    this.version(1).stores({
      snapshots: "circleId",
      blobs: "mediaId, circleId",
      outbox: "++id, circleId",
      shown: "key, at",
    });
  }
}

let instance: NdiniDB | null = null;

export function offlineDb(): NdiniDB {
  if (!instance) instance = new NdiniDB();
  return instance;
}
