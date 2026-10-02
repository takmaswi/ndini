# Ndini

Ndini ("It is me" in Shona) is a PWA for a person living with dementia and the circle of people around them.

- **Companion** (`/companion`): an offline, high contrast tablet screen with 11 tiles, big buttons, no swipes, read aloud on every screen, a wake lock and a PIN to leave.
- **Circle workspace** (`/c/[circleId]/...`): profile and handover sheet, memory inbox, Companion controls, schedule and rota, medicines, care diary and behaviour log, doctor summary PDF, weekly update, carer wellbeing, guidance library, Zimbabwe contacts, safety (QR emergency card, missing person pack), members, settings and audit log.
- **Public emergency page** (`/e/[token]`): only the first name, critical notes and who to call.

The owner's step by step guide is `docs/Ndini_Setup_and_Deploy_Guide.pdf`. Judgement calls are in `docs/DECISIONS.md`.

## Stack

Next.js 16 (App Router, TypeScript strict, Tailwind v4), Serwist, Dexie, Supabase (Postgres with RLS, Auth, Storage, Edge Functions, pg_cron), Zod with React Hook Form, pdf-lib, Web Push. Tests: Vitest, pgTAP, Playwright.

## Run locally

### Convex preview without signup

The current local preview reads an invented circle and diary entry from the Ndini project in Mhofu's Convex team. It does not need Docker or a sign in. The preview is read only and currently covers the circle list and dashboard. Other modules still use Supabase while they are migrated.

With the selected Convex development deployment in `.env.local`, set `NEXT_PUBLIC_NDINI_PREVIEW=true`, then run:

```powershell
npx convex dev --once
npx convex run demo:seed
npx next dev -p 3100
```

Open `http://localhost:3100`. The sign in route opens the preview automatically. Do not use real personal or care information in this preview. The migration status and remaining work are in `docs/CONVEX_MIGRATION.md`.

Run `npm run test:preview` to check this mode without the local database. The browser test suite selects the Convex preview tests when `NEXT_PUBLIC_NDINI_PREVIEW=true`.

### Legacy Supabase development stack

Docker Desktop must be running.

```powershell
npm install
npm run db:start          # local Supabase on ports 55321 to 55324
npm run env:local         # writes .env.local and supabase/functions/.env (gitignored)
npm run seed:demo         # "Baba Demo's circle" with invented data
npm run dev -- -p 3100    # http://localhost:3100
npm run functions:serve   # Edge Functions, in a second terminal
```

`env:local` copies `OPENROUTER_API_KEY` and `ELEVENLABS_API_KEY` from your environment if they are set, and makes local VAPID keys. Without the OpenRouter key every AI feature says it is not set up and the rest of the app works.

Demo sign in: open `/login`, enter `lead.demo@example.com` and read the code in Mailpit at http://127.0.0.1:55324. Other demo users: `family.demo@`, `carer.demo@` (health access on), `friend.demo@`, `clinician.demo@example.com`. The Companion PIN is `1234`. Phone sign in needs an SMS provider (Twilio or similar) in Supabase; without one the login page says phone sign in is not set up. Once a provider is on, `+263770000001` with code `123456` is a local test number.

## Tests

```powershell
npm run lint
npm run typecheck
npm test            # Vitest unit tests
npm run test:db     # pgTAP: RLS isolation per role and database functions
npm run test:e2e    # Playwright against a production build on port 3100
npm run test:all    # everything above
```

## Layout

```
src/app                 routes (workspace under c/[circleId], public page under e/[token], API routes under api/)
src/components          UI, Companion screens, workspace parts
src/lib                 permissions, time, medicines, diary, PDF builders, offline store, Supabase clients
src/i18n/en.ts          every user facing string (no dashes or hyphens)
supabase/migrations     schema, RLS, functions, storage and cron, guidance library and contacts
supabase/functions      ai, transcribe, push, weekly-update (Deno) and _shared logic
supabase/tests          pgTAP tests
tests/unit, tests/e2e   Vitest and Playwright
scripts                 env setup, demo seed, icons, VAPID keys, i18n sync, guide PDF
```

## Rules for changes

- All user facing text goes in `src/i18n/en.ts`. No dashes or hyphens in it (a unit test checks). `npm run sync:i18n` copies it for the Edge Functions; `dev` and `build` do this automatically.
- Every table has RLS. Add a pgTAP test for any new table or policy.
- Keep the OpenRouter key server side. Only the `ai` Edge Function reads it.
- Each module sits behind a per circle feature flag (`feature_flags`), checked with `Gate` in the UI and by RLS or the functions on the server.

## Public preview with tester accounts

The public preview (`NEXT_PUBLIC_NDINI_PREVIEW=true`) offers two ways in:

1. **Guided tour** at `/demo`: a six step walk through a sample family (David, Tendai and Sarah). Changes stay in the browser tab.
2. **Tester accounts** at `/signup` and `/signin`: email and password accounts stored in Convex (`convex/password.ts`, `convex/accounts.ts`, `convex/circle.ts`). Each tester gets a private circle seeded with sample entries, a family workspace at `/app` and a Companion at `/app/companion`. Passwords are stored as scrypt hashes; sessions are random tokens kept in the browser.

Deploy: `npx convex deploy` (prints the production URL), then set `NEXT_PUBLIC_CONVEX_URL` and `NEXT_PUBLIC_NDINI_PREVIEW=true` on the Vercel project and redeploy. The full Supabase app is unchanged and still runs when the preview flag is off.
