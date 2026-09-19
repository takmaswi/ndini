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
- **Test phone number.** `+263770000001` with code `123456` works locally without an SMS provider.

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
