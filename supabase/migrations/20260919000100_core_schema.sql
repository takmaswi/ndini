-- Ndini core schema: types, tables, indexes.
-- Every table gets Row Level Security in the next migration.

create extension if not exists pgcrypto with schema extensions;

create schema if not exists private;
grant usage on schema private to authenticated, anon, service_role;

-- Types -----------------------------------------------------------------

create type public.member_role as enum ('lead', 'family', 'carer', 'friend', 'clinician');
create type public.memory_status as enum ('draft', 'pending', 'approved', 'archived');
create type public.memory_kind as enum ('photo', 'voice', 'audio', 'song', 'written', 'message', 'video');
create type public.media_kind as enum ('image', 'audio', 'video', 'document');
create type public.consent_basis as enum ('self', 'family_on_behalf', 'legal_curator');
create type public.med_log_status as enum ('given', 'missed', 'refused');

-- Shared trigger for updated_at ------------------------------------------

create or replace function private.touch_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

-- Users -------------------------------------------------------------------

create table public.users_profile (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text,
  email text,
  phone text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create or replace function private.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.users_profile (id, email, phone, display_name)
  values (
    new.id,
    new.email,
    new.phone,
    coalesce(new.raw_user_meta_data ->> 'display_name', split_part(coalesce(new.email, ''), '@', 1))
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function private.handle_new_user();

-- Circles and membership -------------------------------------------------

create table public.circles (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 120),
  timezone text not null default 'Africa/Harare',
  setup_progress jsonb not null default '{}'::jsonb,
  setup_path text not null default 'family' check (setup_path in ('self', 'family', 'carer', 'friend')),
  ai_cap_usd numeric(10, 2),
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.circle_members (
  id uuid primary key default gen_random_uuid(),
  circle_id uuid not null references public.circles (id) on delete cascade,
  user_id uuid not null references public.users_profile (id) on delete cascade,
  role public.member_role not null,
  health_access boolean not null default false,
  can_manage boolean not null default false,
  display_name text,
  relationship text,
  phone text,
  whatsapp text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (circle_id, user_id)
);
create index circle_members_user_idx on public.circle_members (user_id);

create table public.invites (
  id uuid primary key default gen_random_uuid(),
  circle_id uuid not null references public.circles (id) on delete cascade,
  code text not null unique check (code ~ '^[A-Z0-9]{6}$'),
  role public.member_role not null,
  email text,
  phone text,
  note text,
  invited_by uuid references auth.users (id) on delete set null,
  expires_at timestamptz not null default now() + interval '14 days',
  accepted_by uuid references auth.users (id) on delete set null,
  accepted_at timestamptz,
  revoked_at timestamptz,
  created_at timestamptz not null default now()
);
create index invites_circle_idx on public.invites (circle_id);

-- The person living with dementia (one per circle) -----------------------

create table public.media (
  id uuid primary key default gen_random_uuid(),
  circle_id uuid not null references public.circles (id) on delete cascade,
  storage_path text not null unique,
  kind public.media_kind not null,
  mime_type text,
  duration_seconds numeric(10, 2),
  size_bytes bigint,
  is_sensitive boolean not null default false,
  uploaded_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now()
);
create index media_circle_idx on public.media (circle_id);

create table public.persons (
  id uuid primary key default gen_random_uuid(),
  circle_id uuid not null unique references public.circles (id) on delete cascade,
  full_name text not null,
  preferred_name text,
  date_of_birth date,
  home_place text,
  home_description text,
  family_summary text,
  work_summary text,
  faith text,
  proud_moments text,
  story_intro text,
  favourite_things text[] not null default '{}',
  likes text[] not null default '{}',
  dislikes text[] not null default '{}',
  upsets text,
  calms text,
  daily_routine jsonb not null default '[]'::jsonb,
  photo_media_id uuid references public.media (id) on delete set null,
  home_photo_media_id uuid references public.media (id) on delete set null,
  owner_user_id uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Health details are kept apart so they can be protected separately.
create table public.person_health (
  id uuid primary key default gen_random_uuid(),
  circle_id uuid not null unique references public.circles (id) on delete cascade,
  diagnosis text,
  stage text,
  hearing text,
  vision text,
  mobility text,
  allergies text,
  conditions text,
  doctor_name text,
  doctor_phone text,
  clinic text,
  medical_aid text,
  blood_group text,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.consents (
  id uuid primary key default gen_random_uuid(),
  circle_id uuid not null references public.circles (id) on delete cascade,
  basis public.consent_basis not null,
  given_by uuid references auth.users (id) on delete set null,
  given_by_name text not null,
  relationship text,
  method text not null,
  details text,
  created_at timestamptz not null default now()
);
create index consents_circle_idx on public.consents (circle_id);

create table public.people (
  id uuid primary key default gen_random_uuid(),
  circle_id uuid not null references public.circles (id) on delete cascade,
  name text not null,
  relationship text,
  relationship_phrase text,
  phone text,
  whatsapp text,
  call_method text not null default 'phone' check (call_method in ('phone', 'whatsapp')),
  photo_media_id uuid references public.media (id) on delete set null,
  voice_media_id uuid references public.media (id) on delete set null,
  notes text,
  show_on_companion boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index people_circle_idx on public.people (circle_id);

create table public.life_chapters (
  id uuid primary key default gen_random_uuid(),
  circle_id uuid not null references public.circles (id) on delete cascade,
  kind text not null default 'other' check (kind in ('childhood', 'school', 'work', 'marriage', 'children', 'today', 'other')),
  title text not null,
  body text,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index life_chapters_circle_idx on public.life_chapters (circle_id);

create table public.playlists (
  id uuid primary key default gen_random_uuid(),
  circle_id uuid not null references public.circles (id) on delete cascade,
  name text not null,
  description text,
  is_calm boolean not null default false,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);
create index playlists_circle_idx on public.playlists (circle_id);

create table public.tracks (
  id uuid primary key default gen_random_uuid(),
  circle_id uuid not null references public.circles (id) on delete cascade,
  playlist_id uuid not null references public.playlists (id) on delete cascade,
  title text not null,
  artist text,
  media_id uuid references public.media (id) on delete set null,
  external_url text,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  check (media_id is not null or external_url is not null)
);
create index tracks_playlist_idx on public.tracks (playlist_id);

create table public.memories (
  id uuid primary key default gen_random_uuid(),
  circle_id uuid not null references public.circles (id) on delete cascade,
  kind public.memory_kind not null,
  status public.memory_status not null default 'pending',
  title text,
  body text,
  caption text,
  transcript text,
  prompt_question text,
  media_id uuid references public.media (id) on delete set null,
  chapter_id uuid references public.life_chapters (id) on delete set null,
  person_ref_id uuid references public.people (id) on delete set null,
  playlist_id uuid references public.playlists (id) on delete set null,
  parent_memory_id uuid references public.memories (id) on delete set null,
  use_in_remember boolean not null default false,
  source text not null default 'upload' check (source in ('upload', 'companion_answer', 'ai_draft', 'setup')),
  submitted_by uuid references auth.users (id) on delete set null,
  approved_by uuid references auth.users (id) on delete set null,
  approved_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index memories_circle_status_idx on public.memories (circle_id, status);

create table public.activity_items (
  id uuid primary key default gen_random_uuid(),
  circle_id uuid not null references public.circles (id) on delete cascade,
  kind text not null check (kind in ('pairs', 'sort', 'proverb', 'song_line', 'puzzle', 'colouring')),
  title text not null,
  data jsonb not null default '{}'::jsonb,
  media_id uuid references public.media (id) on delete set null,
  enabled boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);
create index activity_items_circle_idx on public.activity_items (circle_id);

-- Care: schedule, rota, medicines, diary ----------------------------------

create table public.medications (
  id uuid primary key default gen_random_uuid(),
  circle_id uuid not null references public.circles (id) on delete cascade,
  name text not null,
  dose text not null,
  form text,
  times time[] not null default '{}',
  instructions text,
  prescriber text,
  start_date date,
  end_date date,
  active boolean not null default true,
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index medications_circle_idx on public.medications (circle_id);

create table public.medication_logs (
  id uuid primary key default gen_random_uuid(),
  circle_id uuid not null references public.circles (id) on delete cascade,
  medication_id uuid not null references public.medications (id) on delete cascade,
  scheduled_for timestamptz not null,
  status public.med_log_status not null,
  notes text,
  logged_by uuid references auth.users (id) on delete set null,
  logged_at timestamptz not null default now()
);
create index medication_logs_circle_idx on public.medication_logs (circle_id, scheduled_for);

create table public.medication_dose_alerts (
  id uuid primary key default gen_random_uuid(),
  circle_id uuid not null references public.circles (id) on delete cascade,
  medication_id uuid not null references public.medications (id) on delete cascade,
  scheduled_for timestamptz not null,
  created_at timestamptz not null default now(),
  unique (medication_id, scheduled_for)
);

create table public.reminders (
  id uuid primary key default gen_random_uuid(),
  circle_id uuid not null references public.circles (id) on delete cascade,
  kind text not null default 'routine' check (kind in ('medicine', 'water', 'meal', 'routine', 'other')),
  title text not null,
  message text,
  times time[] not null default '{}',
  days smallint[] not null default '{0,1,2,3,4,5,6}',
  audio_media_id uuid references public.media (id) on delete set null,
  enabled boolean not null default true,
  created_at timestamptz not null default now()
);
create index reminders_circle_idx on public.reminders (circle_id);

create table public.schedule_events (
  id uuid primary key default gen_random_uuid(),
  circle_id uuid not null references public.circles (id) on delete cascade,
  kind text not null default 'visit' check (kind in ('visit', 'appointment', 'outing', 'other')),
  title text not null,
  starts_at timestamptz not null,
  ends_at timestamptz,
  location text,
  visitor_name text,
  person_ref_id uuid references public.people (id) on delete set null,
  notes text,
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now()
);
create index schedule_events_circle_idx on public.schedule_events (circle_id, starts_at);

create table public.rota_shifts (
  id uuid primary key default gen_random_uuid(),
  circle_id uuid not null references public.circles (id) on delete cascade,
  member_id uuid references public.circle_members (id) on delete set null,
  carer_name text not null,
  phone text,
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  notes text,
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  check (ends_at > starts_at)
);
create index rota_shifts_circle_idx on public.rota_shifts (circle_id, starts_at);

create table public.diary_entries (
  id uuid primary key default gen_random_uuid(),
  circle_id uuid not null references public.circles (id) on delete cascade,
  entry_date date not null default current_date,
  kind text not null check (kind in ('sleep', 'mood', 'eating', 'drinking', 'toileting', 'incident', 'note')),
  score smallint check (score between 1 and 5),
  note text,
  logged_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now()
);
create index diary_entries_circle_idx on public.diary_entries (circle_id, entry_date);

create table public.behaviour_logs (
  id uuid primary key default gen_random_uuid(),
  circle_id uuid not null references public.circles (id) on delete cascade,
  occurred_at timestamptz not null default now(),
  before_text text not null,
  behaviour_text text not null,
  helped_text text,
  intensity smallint check (intensity between 1 and 5),
  triggers text[] not null default '{}',
  logged_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now()
);
create index behaviour_logs_circle_idx on public.behaviour_logs (circle_id, occurred_at);

create table public.wellbeing_checkins (
  id uuid primary key default gen_random_uuid(),
  circle_id uuid not null references public.circles (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  week_start date not null,
  answers smallint[] not null check (array_length(answers, 1) = 5),
  total smallint not null,
  shared boolean not null default false,
  created_at timestamptz not null default now(),
  unique (circle_id, user_id, week_start)
);

-- Guidance and directory --------------------------------------------------

create table public.guidance_articles (
  id uuid primary key default gen_random_uuid(),
  circle_id uuid references public.circles (id) on delete cascade,
  slug text not null,
  category text not null,
  title text not null,
  summary text not null,
  body text not null,
  sort_order integer not null default 0,
  published boolean not null default true,
  fts tsvector generated always as (
    setweight(to_tsvector('english', coalesce(title, '')), 'A') ||
    setweight(to_tsvector('english', coalesce(summary, '')), 'B') ||
    setweight(to_tsvector('english', coalesce(body, '')), 'C')
  ) stored,
  created_at timestamptz not null default now(),
  unique (circle_id, slug)
);
create index guidance_articles_fts_idx on public.guidance_articles using gin (fts);

create table public.directory_contacts (
  id uuid primary key default gen_random_uuid(),
  circle_id uuid references public.circles (id) on delete cascade,
  name text not null,
  description text,
  address text,
  phones text[] not null default '{}',
  email text,
  website text,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

-- Safety ------------------------------------------------------------------

create table public.emergency_cards (
  id uuid primary key default gen_random_uuid(),
  circle_id uuid not null unique references public.circles (id) on delete cascade,
  token text not null unique,
  active boolean not null default true,
  first_name text not null,
  critical_notes text,
  contacts jsonb not null default '[]'::jsonb,
  updated_at timestamptz not null default now()
);

create table public.missing_packs (
  id uuid primary key default gen_random_uuid(),
  circle_id uuid not null unique references public.circles (id) on delete cascade,
  photo_media_id uuid references public.media (id) on delete set null,
  description text,
  clothes_today text,
  clothes_updated_at timestamptz,
  usual_places text,
  checklist jsonb not null default '{}'::jsonb,
  gps_app_link text,
  gps_notes text,
  updated_at timestamptz not null default now()
);

-- Settings ----------------------------------------------------------------

create table public.feature_flags (
  id uuid primary key default gen_random_uuid(),
  circle_id uuid not null references public.circles (id) on delete cascade,
  module text not null,
  enabled boolean not null default true,
  updated_at timestamptz not null default now(),
  unique (circle_id, module)
);

create table public.companion_settings (
  id uuid primary key default gen_random_uuid(),
  circle_id uuid not null unique references public.circles (id) on delete cascade,
  text_size text not null default 'large' check (text_size in ('large', 'larger', 'largest')),
  voice_name text,
  speech_rate numeric(3, 2) not null default 0.8 check (speech_rate between 0.5 and 1.2),
  tiles jsonb not null default '{"today":true,"who":true,"people":true,"life":true,"music":true,"remember":true,"activities":true,"calm":true,"reminders":true,"help":true,"talk":false}'::jsonb,
  pin_hash text,
  reminders_enabled boolean not null default true,
  reminder_sound boolean not null default true,
  theme text not null default 'contrast_light' check (theme in ('contrast_light', 'contrast_dark')),
  calm_media_id uuid references public.media (id) on delete set null,
  calm_message text,
  updated_at timestamptz not null default now()
);

-- AI ----------------------------------------------------------------------

create table public.ai_conversations (
  id uuid primary key default gen_random_uuid(),
  circle_id uuid not null references public.circles (id) on delete cascade,
  kind text not null check (kind in ('companion_chat', 'care_qa')),
  started_by uuid references auth.users (id) on delete set null,
  distress_flag boolean not null default false,
  created_at timestamptz not null default now()
);

create table public.ai_messages (
  id uuid primary key default gen_random_uuid(),
  circle_id uuid references public.circles (id) on delete cascade,
  conversation_id uuid references public.ai_conversations (id) on delete cascade,
  task text not null,
  role text not null check (role in ('user', 'assistant', 'system')),
  content text not null,
  model text,
  prompt_tokens integer,
  completion_tokens integer,
  cost_usd numeric(12, 6),
  error text,
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now()
);
create index ai_messages_circle_idx on public.ai_messages (circle_id, created_at);

create table public.ai_usage (
  id uuid primary key default gen_random_uuid(),
  circle_id uuid not null references public.circles (id) on delete cascade,
  month date not null,
  requests integer not null default 0,
  tokens integer not null default 0,
  cost_usd numeric(12, 6) not null default 0,
  unique (circle_id, month)
);

-- Notifications -----------------------------------------------------------

create table public.push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  endpoint text not null unique,
  p256dh text not null,
  auth text not null,
  user_agent text,
  created_at timestamptz not null default now()
);

create table public.notification_preferences (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  circle_id uuid not null references public.circles (id) on delete cascade,
  prefs jsonb not null default '{}'::jsonb,
  unique (user_id, circle_id)
);

create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  circle_id uuid references public.circles (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  type text not null,
  data jsonb not null default '{}'::jsonb,
  url text,
  read_at timestamptz,
  push_sent_at timestamptz,
  created_at timestamptz not null default now()
);
create index notifications_user_idx on public.notifications (user_id, created_at desc);
create index notifications_unsent_idx on public.notifications (created_at) where push_sent_at is null;

create table public.weekly_updates (
  id uuid primary key default gen_random_uuid(),
  circle_id uuid not null references public.circles (id) on delete cascade,
  week_start date not null,
  content text not null,
  stats jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  unique (circle_id, week_start)
);

-- Audit -------------------------------------------------------------------

create table public.audit_log (
  id bigint generated always as identity primary key,
  circle_id uuid references public.circles (id) on delete cascade,
  actor_id uuid references auth.users (id) on delete set null,
  action text not null,
  table_name text not null,
  record_id uuid,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index audit_log_circle_idx on public.audit_log (circle_id, created_at desc);

-- updated_at triggers -----------------------------------------------------

do $$
declare t text;
begin
  foreach t in array array['users_profile','circles','circle_members','persons','person_health','people',
    'life_chapters','memories','medications','emergency_cards','missing_packs','companion_settings','feature_flags']
  loop
    execute format('create trigger touch_%1$s before update on public.%1$s for each row execute function private.touch_updated_at()', t);
  end loop;
end $$;
