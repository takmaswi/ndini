# Contributing to Ndini

Thank you for helping. Ndini is used by families on hard days, so the bar is care, not speed.

## Good first contributions

* Translating strings in `src/i18n/en.ts` into Shona or Ndebele
* Testing on low end Android tablets and phones and reporting what breaks
* Improving the guidance library with checked, locally relevant advice
* Accessibility fixes: contrast, text size, screen reader labels, read aloud
* Moving remaining modules from Supabase to Convex (see `docs/CONVEX_MIGRATION.md`)

## How to work

1. Open an issue first for anything larger than a small fix, so we can agree on the approach.
2. Fork the repo and create a branch from `main`.
3. Follow the setup steps in the README.
4. Run `npm run test:all` (or `npm run test:preview` for the Convex preview) before opening a pull request.

## Rules for changes

* All user facing text goes in `src/i18n/en.ts`. No dashes or hyphens in it; a unit test checks. `npm run sync:i18n` copies it for the Edge Functions, and `dev` and `build` do this automatically.
* Every table has row level security. Add a pgTAP test for any new table or policy.
* Keep API keys server side. Only the `ai` Edge Function reads the OpenRouter key.
* Each module sits behind a per circle feature flag, checked with `Gate` in the UI and by RLS or the functions on the server.
* The Companion must never correct, quiz or argue with the person, never claim to be a human or a family member, and never give medicine advice. Changes to AI behaviour need tests that prove this still holds.
* Never commit real names, photos, health details or care records. Use the fictional demo family.

## Reporting a security or privacy problem

Do not open a public issue. Contact the maintainer privately through [github.com/takmaswi](https://github.com/takmaswi) and describe what you found.

## Licence

By contributing, you agree that your work is released under the [MIT License](LICENSE).
