# Ndini: full build specification for Claude Code

You are building **Ndini**, a Progressive Web App that supports a person living with dementia and the circle of family, carers and friends around them. The first user is the owner's father (early onset Alzheimer's, moderate stage, MMSE 10/30, wears hearing aids, parietal atrophy so spatial and visual judgement is affected). It must also work for many other families from day one.

## How to work

- Work fully autonomously. Do not ask me questions. Where something is ambiguous, pick the sensible option, record it in `docs/DECISIONS.md`, and continue.
- Build **every feature in this document** in one release. Each module sits behind a per circle feature flag so it can be switched off without code changes.
- Build in this order: repo and tooling, database and security, auth and setup, Companion, Circle, AI, PWA and offline, notifications, seed data, tests, docs.
- Commit to git after each module with clear messages. Never commit secrets.
- Run lint, type check, unit tests, database tests and end to end tests before you finish. Fix what fails.
- If a credential or service is missing (Supabase remote project, Docker, ElevenLabs key, VAPID keys), do not stop. Build it, stub it behind a clear check, and list it in the final report under "What you need to do".
- When everything is finished, print a final message that starts with `DONE` followed by: how to run it, what is working, what needs my keys or action, and known limitations. Keep it short.

## Writing rules for all app text

- Plain English only (launch language is English). Keep all strings in one i18n file so other languages can be added later.
- Short sentences, no jargon, person first language ("living with dementia").
- **No em dashes, en dashes or hyphens in any user facing text.** Rephrase instead.
- Warm and respectful. Never childish.

## Tech stack

- Next.js (latest stable, App Router), TypeScript strict, Tailwind CSS, React Server Components where sensible.
- PWA: Serwist (or equivalent maintained service worker tooling), web app manifest, installable, offline fallback page.
- Offline storage: IndexedDB via Dexie for Companion content (profile, people, story, playlists, audio and images needed by the Companion screen).
- Supabase: Postgres, Row Level Security on every table, Auth (email magic link and phone OTP), Storage (private buckets, signed URLs), Edge Functions (Deno) for AI and scheduled jobs, pg_cron for reminders and weekly jobs.
- Validation with Zod. Forms with React Hook Form.
- PDFs generated server side (for example with `@react-pdf/renderer` or `pdf-lib`).
- Web Push with VAPID keys.
- Tests: Vitest for units, pgTAP or SQL tests for RLS, Playwright for end to end.
- Use the Supabase CLI (`npx supabase`) with migrations in `supabase/migrations`. If Docker is available, run the local stack. If not, keep migrations ready and note it.

## Secrets and environment

- The OpenRouter key is in my environment as `OPENROUTER_API_KEY`. Read it from the environment, write it only into gitignored files (`.env.local` and `supabase/functions/.env`), and never print it, log it or send it to the browser.
- Provide `.env.example` with every variable: Supabase URL and keys, `OPENROUTER_API_KEY`, `AI_MODEL_FAST`, `AI_MODEL_SMART`, `AI_MODEL_FALLBACKS`, `AI_MONTHLY_CAP_USD` (default 10 per circle), `ELEVENLABS_API_KEY` (optional), VAPID public and private keys, `APP_URL`.
- Pick sensible current OpenRouter model IDs as defaults (a fast low cost model for FAST, a strong model for SMART) and keep them configurable.

## Roles and setup

### First screen: "Who is setting this up?"

Four large choices:

1. **I am setting this up for myself.** Short setup, read aloud with text to speech: name, what I like to be called, three favourite things, one person to call. Then strongly suggest inviting a support person. The person is the named owner of their profile.
2. **I am family or a guardian.** Full setup wizard. Creates the person's profile and a Circle with this user as Lead. Records the relationship and consent basis: given by the person, given by family on their behalf, or through a legal curator. Store who, when and how.
3. **I am a carer.** Same wizard. Sensitive sections (health, medicines, emergency details) stay hidden from the carer until a family Lead is invited and approves.
4. **I am a friend.** Join an existing Circle through an invite link or 6 character code, or start a basic profile and invite the family to take over as Lead.

### Roles inside a Circle

- **Lead**: full control, approves content, manages members and feature flags. A Circle can have more than one Lead.
- **Family**: add content, see diary, schedule, medicines.
- **Carer**: daily logging (diary, medicines given, rota), sees what is needed for care.
- **Friend**: add memories and messages only. Cannot see health data.
- **Clinician**: read only access to summaries. Build the role and permissions now.

One person living with dementia per Circle. A user can belong to many Circles. The app is multi family from day one.

### Setup wizard sections (each skippable, resumable, with progress shown)

Identity, My people, Life chapters, Likes and dislikes, Daily routine, What upsets and what calms, Health and medicines, Emergency details, Companion screen preferences (text size, voice, which tiles).

## Companion mode (the screen for the person)

Route `/companion`. Designed for a tablet on a stand, used with or near a carer.

Design rules, apply them strictly:

- Very large text (base at least 24px, headings larger), high contrast, plain backgrounds, no text over images, minimal blue for key actions.
- Big labelled buttons with icon plus word. Touch targets at least 72px.
- No swipe gestures anywhere. Use clear arrow buttons.
- One task per screen. A large Home button always visible.
- No timers, scores, levels or failure messages anywhere.
- Every screen has a speaker button that reads it aloud. Prefer a family recorded audio clip when one exists; otherwise browser text to speech in English at a slow rate.
- Screen Wake Lock while the Companion is open, where supported.
- Leaving Companion mode requires the Circle PIN.
- Works offline for all approved content.

Tiles (each one can be switched off by a Lead):

1. **Today**: day, date, time, morning, afternoon, evening or night cue with a simple picture, who is visiting today, what happens next.
2. **Who I am**: name, home, family, work, faith, proud moments, told as a short story with photos.
3. **My people**: photo, name and relationship ("Takunda, your son"), a recorded voice message, and a big Call button that opens a WhatsApp call or phone call link for that person.
4. **My life**: life story chapters (childhood, school, work, marriage, children, today) with photos and captions.
5. **My music**: playlists with one big play and stop button. Supports uploaded audio files that play offline and optional external links.
6. **Remember with me**: one approved photo, one gentle open question, a Next arrow. Option to record the answer, which goes to the memory inbox for approval.
7. **Activities** (no fail): matching pairs with family photos, sort pictures into two groups, finish the proverb, finish the song line, four piece photo puzzle with snap into place, simple colouring. Always end with praise, never a score.
8. **Calm**: a familiar recorded voice saying he is safe and at home, with calming music.
9. **Reminders**: medicines, water, meals and routine prompts, shown full screen with sound while the Companion is open.
10. **Help**: one button that calls the carer on duty from the rota, falling back to the Lead.
11. **Talk with me** (AI): see AI section. Built now, off by default until a Lead turns it on.

## Circle workspace (family, carers, friends)

Responsive for phone and desktop.

- **Dashboard**: today at a glance, who is on duty, next appointment, medicines due or missed, recent diary notes, pending approvals.
- **Profile builder** and a printable **"About me" handover sheet** (PDF) for new carers.
- **Memory inbox**: anyone in the Circle uploads photos, voice notes, audio, songs and written memories. Leads approve, edit captions and assign to a chapter, person or playlist before anything reaches the Companion.
- **Companion controls**: switch tiles on or off, text size, voice choice, reminder settings, Circle PIN.
- **Schedule and rota**: visits, appointments, carer shifts. Calendar and list view.
- **Medicines**: list with dose and times exactly as prescribed (no dosing advice anywhere), given, missed or refused log, adherence view.
- **Care diary**: sleep, mood, eating, drinking, toileting, incidents. **Behaviour log** with three parts: what happened before, what he did, what helped. Simple trends and a "possible triggers" view.
- **Doctor summary**: one page PDF covering a chosen date range (diary trends, behaviour, medicines adherence, questions for the doctor).
- **Weekly family update**: auto generated summary sent to the Circle.
- **Carer wellbeing**: short weekly check in (5 simple questions on stress, sleep, support). If scores are high, show supportive links. Visible only to the person who filled it in unless they choose to share.
- **Guidance library**: stage based articles (early, moderate, advanced, end of life, looking after yourself, legal and money matters in Zimbabwe, safety at home, wandering, hearing and vision, eating and drinking, communication tips). Write clear, practical, non diagnostic content and mark every article "Information only, not medical advice". Include a Zimbabwe contacts page with the directory below.
- **Safety**:
  - Emergency card with a QR code for an ID bracelet. The QR opens a public page `/e/[token]` showing only: first name, "I live with dementia", please call these contacts, and any critical notes the Lead chooses. Token can be revoked and regenerated.
  - Missing person pack: latest photo, description of clothes today (quick update button), usual places, printable poster PDF, and a checklist of steps.
  - A field to store a GPS watch app link and notes. Explain in the UI that the web app does not track location in the background.
- **Members and invites**: invite by link, code, email or phone, role management, remove members.
- **Settings**: feature flags per module, AI switch, AI monthly cap, data export (JSON and media zip) and delete Circle.
- **Audit log**: who viewed or changed sensitive records.

### Zimbabwe contacts directory (seed exactly)

- ZARDA (Zimbabwe Alzheimer's and Related Disorders Association): 12 Adare Road, Rolf Valley, Harare. +263 779 714 905. Carer support groups, counselling, training, helpline.
- Dementia Association of Zimbabwe: 073 731 6285, 071 393 9664. dementiazim.co.zw
- ZIMNAMH (Zimbabwe National Association for Mental Health): Psychiatry Unit, Sally Mugabe Hospital, Harare. +263 772 571 075. info@zimnamh.org.zw
- Friendship Bench: 4 Weale Road, Milton Park, Harare. Free talk therapy in person and on WhatsApp. friendshipbenchzimbabwe.org
- Island Hospice and Healthcare: 6 Natal Road, Harare. Palliative care and bereavement support. islandhospice.co.zw
- HelpAge Zimbabwe: helpage.co.zw

Add a note that contact details should be confirmed by phone and let Leads add their own contacts.

## AI features (OpenRouter, server side only)

All AI calls go through one Supabase Edge Function (`ai`) with a `task` parameter. The browser never sees the key.

Tasks:

1. `story_draft`: turn voice note transcripts and notes into draft life story pages and photo captions. Output goes to the memory inbox as a draft for Lead approval.
2. `caption`: short plain captions for photos from the context the family gives.
3. `companion_chat`: the Talk with me conversation (see rules).
4. `diary_summary`: summaries for the doctor PDF and the weekly family update.
5. `care_qa`: answers Circle members' care questions using only the guidance library (retrieval over approved articles; use Postgres full text search or pgvector). Cite which article was used. For anything medical, urgent or not covered, say so and point to the doctor or the contacts directory.

Implementation rules:

- OpenRouter chat completions with `provider: { zdr: true }`, tiered models from env (FAST for caption and summaries, SMART for companion and story), and fallbacks via the `models` array.
- Log every request and response to `ai_messages` with task, model, tokens and cost. Track spend per Circle per month in `ai_usage` and refuse politely when `AI_MONTHLY_CAP_USD` is reached.
- One switch in settings turns all AI off for a Circle.

Hard rules for `companion_chat` (enforce in the system prompt and in code):

- Speak only from facts approved in the person's profile, people, life story and memories. Pass these facts in the prompt. If a fact is not there, do not guess; gently change the subject to something known.
- Never invent memories, people, places or events.
- Never correct, test, quiz or argue with the person. Go along gently with their reality without adding false facts.
- Never claim to be a family member or a human. Never imitate a real person's voice.
- Never give medical, medicine or dosing advice.
- Short, warm sentences. One question at a time. Slow pace.
- Distress detection: if the person expresses fear, pain, wanting to go home, being lost, or anything alarming, respond calmly with the Calm content and immediately notify the carer on duty and Leads.
- All transcripts visible to Leads.

Voice input:

- If `ELEVENLABS_API_KEY` is set, transcribe voice notes with ElevenLabs Scribe through a server function. Otherwise store the audio without a transcript and let the user type one.
- Text to speech: browser speech synthesis in English as the fallback. Family recorded audio always takes priority.

## Notifications

- Web Push to Circle members for: medicine missed, distress alert, new content to approve, rota changes, weekly update.
- Per user notification preferences.
- pg_cron jobs for reminder scheduling and weekly summaries.
- Show a clear in app hint that on iPhone and iPad, push only works after "Add to Home Screen".

## Data model (minimum)

`users_profile`, `circles`, `circle_members` (role), `invites`, `persons` (one per circle), `consents`, `people` (relations of the person), `life_chapters`, `memories` (type, status: draft, pending, approved, archived), `media` (storage path, kind, duration), `playlists`, `tracks`, `activity_items`, `reminders`, `schedule_events`, `rota_shifts`, `medications`, `medication_logs`, `diary_entries`, `behaviour_logs`, `wellbeing_checkins`, `guidance_articles`, `directory_contacts`, `emergency_cards` (public token), `missing_packs`, `feature_flags`, `companion_settings`, `ai_conversations`, `ai_messages`, `ai_usage`, `push_subscriptions`, `notifications`, `audit_log`.

Security:

- RLS on every table using a `is_circle_member(circle_id, roles[])` helper. Friends never see health, medicines, diary or emergency details. Carers see health data only after Lead approval.
- Private storage buckets per circle with signed URLs.
- Write RLS tests proving one circle can never read another circle's data and that each role sees only what it should. This is the most important test suite.
- Audit sensitive reads and writes.

## Seed data

- A **demo Circle** with an invented person ("Baba Demo"), invented family members, placeholder images (generated simple illustrations or neutral placeholders, no real people), sample chapters, playlists with silent sample audio, diary entries and rota. Do not use any real family data.
- Seed the guidance library articles and the Zimbabwe directory.

## Visual design

- Calm, warm, trustworthy. A deep teal primary, warm off white background, dark ink text, one warm accent. Dark mode for the Circle workspace; Companion stays in its high contrast light theme unless changed.
- Clean sans serif font. Generous spacing. Accessible (WCAG AA minimum, AAA contrast on the Companion screen).
- App name **Ndini** (Shona for "It is me"). Simple, respectful logo mark and PWA icons in all required sizes.

## Documentation

- Because the owner does not read Markdown, generate **`docs/Ndini_Setup_and_Deploy_Guide.pdf`**: prerequisites, how to set environment variables in PowerShell, how to run locally, how to create the Supabase project and push migrations, deploy functions and set secrets, how to generate VAPID keys, how to deploy the web app (Vercel recommended), how to install on an Android tablet and use screen pinning, and a first day checklist for setting up the profile.
- Also keep a short `README.md` for developers and `docs/DECISIONS.md`.

## Definition of done

- `npm run build` succeeds with no type errors.
- Lint, unit, RLS and Playwright tests pass (Playwright covers: setup for each of the four "who is setting this up" choices, Companion navigation without swipes, approving a memory, logging a medicine, generating the doctor PDF, opening the public emergency page).
- App installs as a PWA and the Companion screen works offline after first load.
- AI function works when `OPENROUTER_API_KEY` is set and fails safely when it is not.
- Setup guide PDF exists.
- Final message starts with `DONE` as described above.
