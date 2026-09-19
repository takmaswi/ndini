# Ndini: decisions log

Judgement calls made while building v1 without asking questions. Newest sections are added at the end.

## Repo and tooling

- **Git branches.** The repo starts on `main` with one initial commit. All build work happens on `build/ndini-v1` so it can go through a pull request, following the owner's rule of never committing features straight to main.
- **Next.js 16 with webpack for production builds.** Next 16 builds with Turbopack by default, but Serwist's Next plugin needs webpack. `npm run build` runs `next build --webpack`. Development still uses Turbopack, and the service worker is switched off in development.
- **`proxy.ts`, not `middleware.ts`.** Next 16 renamed middleware to proxy. It only refreshes the Supabase session and redirects signed out users away from private pages.
- **TypeScript 5.9.** TypeScript 7 (the native port) was the newest release, but 5.9 is what Next 16 and the ESLint config are tested against.
- **ESLint 9.** ESLint 10 was available, but `eslint-config-next` plugins are proven on 9.
- **Font: Atkinson Hyperlegible.** A clean sans serif designed by the Braille Institute for low vision readers. It suits a person with visual and spatial difficulties better than a general UI font.
- **Local Supabase on its own ports (553xx).** Another Supabase project was already running on this machine on the default 543xx ports. Ndini uses 55321 (API), 55322 (database), 55323 (Studio), 55324 (Mailpit). Analytics and vector storage are switched off locally to save memory.
- **Local auth limits raised.** Email, SMS and verification rate limits are raised in `supabase/config.toml` so automated tests can sign in many times. Production limits are set in the Supabase dashboard.
- **Test phone number.** `+263770000001` with code `123456` is configured, but the Supabase CLI switches phone sign in off entirely when no SMS provider is set, so locally the login page shows its phone not set up message. Email codes are used for all tests.

## Database and security

- **Private helper schema.** RLS helpers live in a `private` schema that the API does not expose. A public `is_circle_member(circle_id, roles[])` wrapper exists with the name from the spec.
- **Health data in its own table.** `person_health` is separate from `persons` so friends can see the profile (name, likes, story) but never health details.
- **What counts as health data.** Medicines, medicine logs, the health profile, the emergency card, weekly updates and the doctor summary need health access. Carers see these only after a Lead switches on `health_access` for them.
- **Care diary and behaviour log are visible to carers without extra approval.** The spec says carers do daily logging including the diary. Friends never see them. Clinicians can read them.
- **Missing person pack is visible to Lead, Family and Carer.** Whoever is caring on the day must be able to act if the person goes missing, even before health approval. Friends and clinicians cannot see it. Photos for it are stored in a `safety` folder with the same rule.
- **Friends** can read the profile, people, life chapters, approved memories and playlists (what the Companion shows), and can add memories and messages. They cannot see the schedule, rota, reminders, diary, medicines or any safety data.
- **Clinicians** are read only everywhere. They see health, diary and medicines, and cannot write anything.
- **Carer or friend who starts a circle.** They join with their own role plus a `can_manage` flag, so they can build the profile and invite people before a family Lead exists. `can_manage` never unlocks health data. A Lead can remove the flag later.
- **Self setup.** A person setting up for themselves becomes the Lead of their own circle and the named owner (`persons.owner_user_id`).
- **At least one Lead.** Once a circle has a Lead, a trigger stops the last Lead from leaving or being demoted.
- **Audit log.** Triggers record every insert, update and delete on sensitive tables. Postgres cannot see reads, so the app calls `log_view` when someone opens health details, medicines, the emergency card, the doctor summary or the handover sheet, and the public emergency page records its own views.
- **Notifications hold a type and data, not words.** Text comes from the i18n file when shown in the app or sent as a push, so every user facing string stays in one file.
- **One private storage bucket** (`circle-media`) with paths `{circle_id}/general/...` and `{circle_id}/safety/...`, protected by storage RLS, served through signed URLs.
- **Guidance library and Zimbabwe directory are a migration, not seed data,** because production needs them too. The demo circle is seed data.
- **Scheduled jobs.** pg_cron checks for late medicines every 5 minutes (in SQL), dispatches pushes every minute, and asks for the weekly update every Sunday at 18:00 Harare time. Jobs that call Edge Functions read the project URL and service key from Supabase Vault and do nothing until those are stored.

## Companion

- **Leaving without a PIN.** If no Circle PIN is set yet, Leave shows a plain confirm step instead of locking the family out. Setup asks for a PIN, and the dialog says one is missing.
- **Calls.** Each person has a call method, phone or WhatsApp. The Call button opens `tel:` or `wa.me`, which is what Zimbabwean families use day to day.
- **One key colour.** Blue marks the main action on each Companion screen (Next, Play, Call). Everything else is black on the high contrast background, so the person always knows where to press.
- **Talk with me is off by default** as a tile, even though the circle wide AI switch starts on. A Lead has to switch the tile on in Companion controls. The tile also hides itself if AI is off for the circle.
- **Sort game accepts every choice.** Activities never mark an answer wrong. A sorted item always goes where it was put and gets praise. The puzzle only lets a piece snap into its own place, so it cannot be done wrong.
- **Offline.** `/companion` is a static page precached by the service worker. It reads a Dexie snapshot of everything approved for the circle, including photos and audio as blobs. It syncs on open, every few minutes and when the network comes back. Actions taken offline (help presses) wait in an outbox.
- **PIN checked offline.** The PIN is stored as SHA256 of `ndini:{circle}:{pin}`, so the tablet can check it without a network.

## Circle workspace

- **Invites are shared by the member, not sent by the server.** Creating an invite gives a code and link with WhatsApp, SMS and email buttons that open the member's own apps. This needs no email or SMS provider and matches how families already share things.
- **Weekly calendar plus lists** for the schedule rather than a month grid. A week is what a rota is planned around, and it reads well on a phone.
- **Diary trends as a table of daily averages** with the number shown in each cell and a shade behind it, so the meaning never depends on colour alone.
- **Wellbeing threshold.** A check in counts as a hard week when the total is 12 or more out of 20, or any single answer is the top of the scale. Support contacts from the directory are shown then.
- **Doctor summary PDF** is built on the server with pdf-lib from `circle_summary`, the current medicines and the family's questions. An optional AI paragraph is added only when the Lead ticks the box.
- **Deleting a circle** goes through a route that first collects storage paths, then calls `delete_circle` as the signed in Lead (which checks the typed name again), then removes the files with the service role key.
- **Export** is JSON of every table the member can see (row level security decides) plus a separate zip of photos and audio. The PIN hash and the emergency token are left out of the JSON.

## AI

- **Default models.** FAST is `anthropic/claude-haiku-4.5` for captions, summaries and care questions. SMART is `anthropic/claude-sonnet-5` for Talk with me and story drafts. Fallbacks are `anthropic/claude-sonnet-4.6` and `google/gemini-2.5-flash`. All are sent as the OpenRouter `models` array with `provider: { zdr: true }`.
- **Safety runs before the model.** In Talk with me, distress words or any mention of medicine skip the model entirely: the person hears the circle's calm message (or a medicine redirect), and the carer on duty and the Leads are alerted. Care questions that sound urgent or medical get a fixed redirect without a model call.
- **Code checks on replies.** Companion replies that claim to be a person or family member, give medicine advice, or correct or quiz the person are replaced with a gentle fixed line. Replies are cut to three sentences and one question. What the person actually hears is what goes in the transcript.
- **No dashes from the model either.** All AI output passes through a cleaner that turns dashes into commas or spaces.
- **Care questions use Postgres full text search** over the guidance library (OR matching of the question's words, ranked). pgvector was not needed for twelve articles.
- **Cap.** The circle's own monthly cap wins when set, otherwise `AI_MONTHLY_CAP_USD` (10 dollars). Spend comes from OpenRouter's reported cost per request.
- **`OPENROUTER_BASE_URL`** is an optional test only setting so the full AI path can run against a local stand in. It was used to test the function end to end without a real key.
- **Transcription** uses ElevenLabs Scribe (`scribe_v1`, override with `ELEVENLABS_MODEL`) only when the key is set. Without it the inbox says so and the family types the transcript.

## Notifications

- **Push text comes from the i18n file** on both sides: the app renders it for the notifications page, and the push function has its own copy of the file, kept in sync by `scripts/sync-i18n.ts` and checked by a unit test.
- **Web Push in the Edge Function** uses the `web-push` npm package. Rows are claimed (`push_sent_at`) before sending so overlapping runs never send twice. Dead subscriptions (404, 410) are removed.
- **Weekly update** is built from numbers with fixed sentences from the i18n file, with an AI paragraph on top when AI is available and under the cap.

## Testing and local setup

- **Port 3100** for dev and end to end tests, because another app on this machine uses 3000. Auth redirects allow both.
- **`agentRules: false`** in `next.config.ts`. `next dev` otherwise writes AGENTS.md and CLAUDE.md files into the repo.
- **End to end tests run against a production build** so the service worker is real and the offline test means something.
- **Sign in during tests** uses the admin API to get a one time email code, then types it into the real login screen.
