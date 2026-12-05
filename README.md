<p align="center">
  <img src="public/icons/icon.svg" alt="Ndini logo" width="96" height="96">
</p>

<h1 align="center">Ndini</h1>

<p align="center">
  <strong>Free, open source care software for people living with dementia and the family and carers around them.</strong><br>
  Built in Harare for Zimbabwean homes, cheap tablets and unreliable data.
</p>

<p align="center">
  <a href="LICENSE"><img alt="License: MIT" src="https://img.shields.io/badge/license-MIT-2B2D42"></a>
  <img alt="Status: preview" src="https://img.shields.io/badge/status-preview-E07A5F">
  <img alt="PWA, works offline" src="https://img.shields.io/badge/PWA-works%20offline-1baf7a">
</p>

---

*Ndini* means "it is me" in Shona. It is what a person says when they want to be recognised, and that is the whole idea: a person living with dementia is still an adult with a history, people they love and things they enjoy. Ndini helps them keep hold of that, and helps the people caring for them work together.

## Why this exists

In Zimbabwe, dementia care happens almost entirely at home. Families carry it with little formal support, few specialists, and not much written guidance in their own context. Carers change shifts, relatives live in other cities or abroad, and the important details (what calms him, which tablets he took this morning, who to call if he wanders) live in one person's head or a notebook.

Ndini puts that knowledge in one shared place, gives the person a calm screen they can actually use, and costs nothing.

## What it does

### The Companion
A tablet screen for the person living with dementia. It works offline, has high contrast, uses big buttons and no swipes, and reads every screen aloud. A wake lock keeps it on and a PIN stops it being closed by accident.

| Tile | What it shows |
|---|---|
| Today | Day, date, time of day with a picture cue, who is visiting and what happens next |
| Who I am | Name, home, family, work, faith and proud moments, told as a short story with photos |
| My people | Photo, name and relationship, a recorded voice message, and a big Call button |
| My life | Life story chapters with photos and captions |
| My music | Playlists that play offline with one big button |
| Remember with me | One approved photo and one gentle question. Answers go to the family for approval |
| Activities | Matching pairs, sorting, finishing proverbs and songs, puzzles, colouring. Always praise, never a score |
| Calm | A familiar recorded voice saying he is safe and at home, with calming music |
| Reminders | Medicines, water, meals and routines, shown full screen |
| Help | One button that calls the carer on duty, then the family lead |
| Talk with me | Optional AI conversation, off by default, with strict safety rules (see below) |

### The Circle workspace
Shared space for family, carers, friends and clinicians, each with the access their role needs.

* **Profile and handover sheet:** identity, routines, likes, what upsets and what calms
* **Memory inbox:** relatives submit memories and photos, the lead approves what reaches the Companion
* **Schedule and rota** for carers
* **Medicines** with a dose log
* **Care diary and behaviour log** (what happened before, what he did, what helped) with simple trends
* **Doctor summary PDF** to take to appointments
* **Weekly update** for relatives who live far away
* **Carer wellbeing** check ins, private to the carer
* **Guidance library** and a **Zimbabwe contacts** directory
* **Safety:** QR emergency card and a missing person pack
* **Members, settings and audit log**

### Public emergency page
Scanning the QR card opens a page with only the first name, critical notes and who to call. Nothing else is exposed.

## Privacy and safety by design

Care information is some of the most sensitive data a family has. Ndini treats it that way.

* **Row level security on every table**, with database tests proving each role sees only what it should. Friends never see health data, clinicians are read only, and a carer's wellbeing notes stay with that carer.
* **Consent and audit:** health access is switched on per person, and every sensitive action is logged.
* **Export and delete:** a circle can download everything it has stored, or delete it.
* **AI is optional and fenced.** Ndini works fully without an AI key. When AI is on, replies are checked in code before the person hears them. The Companion will never claim to be a family member or a human, never give medicine advice, and never correct, quiz or argue with the person. Replies are kept short. A monthly spend cap is built in.
* **No real people in this repository.** The demo family (David, his son Tendai, and carer Sarah) is fictional, and the demo images are generated.

## Project status

✅ **Working:** the full app on Supabase, including the Companion, every workspace module, PDFs, offline mode, push notifications and the AI functions, with unit, database and browser tests.

🔄 **In progress:** moving the backend to Convex. A public preview with a guided tour and tester accounts already runs on Convex. See [`docs/CONVEX_MIGRATION.md`](docs/CONVEX_MIGRATION.md).

🗺️ **Next:** finish the Convex migration, then pilot Ndini with families and carers in Harare.

Please do not enter real care records into the preview.

## Stack

Next.js 16 (App Router, TypeScript strict, Tailwind v4), Serwist and Dexie for offline, Supabase (Postgres with RLS, Auth, Storage, Edge Functions, pg_cron), Convex (preview), Zod with React Hook Form, pdf-lib, Web Push. AI through OpenRouter, defaulting to Claude Haiku for fast replies and Claude Sonnet for longer work. Tests: Vitest, pgTAP and Playwright.

## Run it locally

### Option 1: Convex preview (no Docker, no sign in)

With a Convex development deployment selected in `.env.local`, set `NEXT_PUBLIC_NDINI_PREVIEW=true`, then:

```powershell
npm install
npx convex dev --once
npx convex run demo:seed
npx next dev -p 3100
```

Open http://localhost:3100. The preview offers a six step guided tour at `/demo` and email and password tester accounts at `/signup`. Each tester gets a private sample circle, a family workspace at `/app` and a Companion at `/app/companion`. Passwords are stored as scrypt hashes.

### Option 2: Full app on Supabase

Docker Desktop must be running.

```powershell
npm install
npm run db:start          # local Supabase on ports 55321 to 55324
npm run env:local         # writes .env.local and supabase/functions/.env (gitignored)
npm run seed:demo         # "Baba Demo's circle" with invented data
npm run dev -- -p 3100    # http://localhost:3100
npm run functions:serve   # Edge Functions, in a second terminal
```

`env:local` copies `OPENROUTER_API_KEY` and `ELEVENLABS_API_KEY` from your environment if they are set, and makes local VAPID keys. Without an OpenRouter key every AI feature says it is not set up and the rest of the app works.

Demo sign in: open `/login`, enter `lead.demo@example.com` and read the code in Mailpit at http://127.0.0.1:55324. Other demo users: `family.demo@`, `carer.demo@` (health access on), `friend.demo@` and `clinician.demo@example.com`. The Companion PIN is `1234`.

A full setup and deployment guide is in [`docs/Ndini_Setup_and_Deploy_Guide.pdf`](docs/Ndini_Setup_and_Deploy_Guide.pdf). All settings are listed in [`.env.example`](.env.example).

## Tests

```powershell
npm run lint
npm run typecheck
npm test            # Vitest unit tests
npm run test:db     # pgTAP: RLS isolation per role and database functions
npm run test:e2e    # Playwright against a production build on port 3100
npm run test:all    # everything above
```

## Project layout

```
src/app                 routes (workspace under c/[circleId], public page under e/[token], API under api/)
src/components          UI, Companion screens, workspace parts
src/lib                 permissions, time, medicines, diary, PDF builders, offline store, data clients
src/i18n/en.ts          every user facing string
convex                  Convex schema and functions (preview)
supabase/migrations     schema, RLS, functions, storage and cron, guidance library and contacts
supabase/functions      ai, transcribe, push and weekly-update Edge Functions
supabase/tests          pgTAP tests
tests/unit, tests/e2e   Vitest and Playwright
scripts                 env setup, demo seed, icons, VAPID keys, i18n sync, guide PDF
docs                    decisions log, migration plan, setup guide
```

Design decisions and the reasons behind them are recorded in [`docs/DECISIONS.md`](docs/DECISIONS.md).

## Contributing

Contributions are welcome, especially from people who know dementia care, Shona or Ndebele, accessibility, or low end Android devices. Read [`CONTRIBUTING.md`](CONTRIBUTING.md) before opening a pull request.

If you are a carer, a clinician or an organisation in Zimbabwe and would like to pilot Ndini, open an issue or get in touch through [github.com/takmaswi](https://github.com/takmaswi).

## Disclaimer

Ndini is a support and organising tool. It is not a medical device and does not give medical advice. Always follow the guidance of a qualified health professional.

## License

[MIT](LICENSE). Free to use, change and share.
