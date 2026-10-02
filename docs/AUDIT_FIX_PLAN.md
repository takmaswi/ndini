# Ndini audit fix plan (for Claude Code)

Audit date: 2 October 2026. Owner report: `Ndini_Audit_Report.pdf` in the Taku Mental Health folder.
Owner rules still apply: all user facing text in `src/i18n/en.ts`, no dashes or hyphens in it, RLS on every table with pgTAP tests, OpenRouter key server side only.

Baseline when audited (clean Linux, local Supabase): lint, typecheck, build pass; Vitest 55/55; pgTAP 142/145 (3 fail, see H6); Playwright 13/13.

## Session 1: backend and blockers

0. **Backend decision (owner to confirm): stay on Supabase.**
   - `.env.local` on the owner's machine has `NEXT_PUBLIC_NDINI_PREVIEW=true`; this bypasses auth in `src/lib/supabase/proxy.ts` and makes `playwright.config.ts` run only `convex-preview.spec.ts`.
   - Create a Supabase cloud dev project (EU, Frankfurt), `supabase link`, `supabase db push`, deploy functions, set secrets. No Docker needed.
   - Set preview to false. Remove or quarantine `convex/`, `src/lib/preview.ts`, `src/app/api/preview/`, preview branches in `home/page.tsx`, `dashboard/page.tsx`, `load.ts`, `shell.tsx`, `login/page.tsx`, `page.tsx`. Add a guard in `next.config.ts` that throws when `NODE_ENV=production` and preview is true.
1. **C1 privilege escalation (critical).** `supabase/migrations/..._functions.sql`
   - `create_invite`: if `p_role = 'lead'` require `private.is_circle_member(p_circle, array['lead'])`. Exception for circles with no Lead yet (carer/friend started): allow, but record and require the accepter to be a different user.
   - `accept_invite`: reject when `v_inv.invited_by = auth.uid()`; on conflict with an existing membership, do not change role (raise "You are already in this circle"). Role upgrades only via Lead update of `circle_members`.
   - Write a NEW migration (do not edit applied ones). Add pgTAP: carer with can_manage cannot become lead via own invite; friend same; Lead invite from a real Lead still works; existing member accepting lead invite is not upgraded.
   - Proven exploit (rolls back): carer `create_circle('carer',...)` -> `create_invite(circle,'lead')` -> `accept_invite(code)` -> role lead, `can_see_health` true.
2. **H6** `private.check_medicines()`: loop over today AND yesterday (circle timezone) for each dose time; keep the 60 min / 6 h window. Existing pgTAP tests 14, 16, 17 then pass at any hour; add a test that pins a dose to 23:30 yesterday.
3. **H7** `scripts/seed-demo.ts` `check()`: fail only on `res.error` (inserts without `.select()` return `data: null`).

## Session 2: tablet reality

4. **H2** `src/components/companion/screens/help.tsx`: always render a large Help button that queues `raise_alert('help')` via outbox and flushes; show "waiting for a connection" when offline; show the call link as a secondary step only when a number exists.
5. **H1** Calling: screen pinning blocks launching other apps; WiFi tablets have no dialer; `wa.me` opens chat, not call (`people.tsx callLink`). Update guide PDF (`scripts/build-guide-pdf.ts`) to recommend a kiosk launcher with an allowlist (Ndini + WhatsApp) or a SIM tablet; consider hiding Call buttons when a "calls not possible on this device" Companion setting is on.
6. **H5** Offline durability: on Companion setup call `navigator.storage.persist()`; show `persisted()` and `estimate()` on Companion controls and in a device health card.
7. **M1** No scrolling on Companion at 1280x800 (minus system bars). Overflowing today: activities matching (976px), puzzle (1008), reminders (933), people (859). Fit to `100dvh`, paginate lists with existing arrow buttons. Add Playwright check: `document.scrollingElement.scrollHeight <= innerHeight` for every tile at 1280x720.

## Session 3: alerts and AI

8. **H3** Add SMS or WhatsApp fallback channel for `distress` and `help` (and optionally `medicine_not_logged`) to Lead + carer on duty. Server side only, behind env keys, stubbed when missing. Show per member push status on Settings.
9. **H4** Distress: keep regex as first pass in `supabase/functions/_shared/ai-core.ts`, confirm with a FAST model classification (zdr) before `raise_alert`; add Shona phrases (e.g. "ndiri kurwadziwa", "ndoda kuenda kumba"); debounce to one alert per 15 min per circle; carer Acknowledge on the alert; Lead option for whether "want to go home" alone alerts.
   - Current false positives: "the football team lost again", "I fell asleep in the garden", "I am going home to Mutare next week", "I love the song Take Me Home". False negatives: "I don't feel well", "ndiri kurwadziwa". Turn these into unit tests.
10. **M4** `talk.tsx`: remove typing box on Companion (keep for carers in workspace test mode); single Hold to talk; record with `src/lib/recorder.ts`, transcribe via `transcribe` function (ElevenLabs). Update default `ELEVENLABS_MODEL` to current (docs show `scribe_v2`), pass `language_code` when known.

## Session 4: Companion polish

11. **M2** Matching pairs (`activities.tsx` ~L179): replace face down concentration game (flip back timeout) with face up "find the same photo" among 2 or 3; praise every tap.
12. **M3** Puzzle: ghost image in slots, start at 2 pieces, single tap places piece.
13. **M5** Remember with me and life images: `object-contain`; captions and helper lines at base size (>= 24px).
14. **M6** Add optional `show_until date` to memories/messages; hide after; nudge Leads on messages older than 30 days.
15. **M7** Replace generic English proverbs in seed with Shona tsumo; allow family recorded prompt audio.
16. **W1** Generate Companion medicine reminders from `medications.times`; carer can log Given from the reminder.
17. **W5** Companion device sign in: a restricted member type that reads only approved Companion content (no health), used on the tablet.
18. **W6** Hide `companion_settings.pin_hash` from non Leads (column privilege or view); move to a slow salted hash (PBKDF2 via WebCrypto) and allow 6 digits.

## Session 5: workspace and compliance

19. **W2** Diary: group by day, quick log grid, pagination; non diagnostic flags (e.g. drinking poor 3 days).
20. **W3** Offline outbox for diary and medicine logs in the workspace.
21. **W4** Resize images client side before upload (~1600px long edge, JPEG/WebP).
22. **W7** On sign out clear Dexie store and Cache Storage.
23. **W8** Clinician access: owner to decide summaries only vs raw records.
24. **W9** `src/i18n/en.ts` ~L961: missing person step "30 minutes" -> 15 minutes (Alzheimer's Association guidance).
25. Directory (new migration, `directory_contacts`): ZARDA add website zarda.co.zw and confirm suburb (own site says Chisipite); DAZ add 073 253 6925; Friendship Bench add WhatsApp +263 784 845 294 and hours (Mon to Fri 9 to 4, Sat 9 to 12; English, Shona, Ndebele). HelpAge and ZIMNAMH: owner to confirm by phone.
26. **H8** Owner legal checklist (not code): consent basis for a person without capacity, POTRAZ transfer notification for EU hosting, licence tier, certified DPO, 24 h breach process.

## Verify at the end
`npm run test:all` against the cloud dev project with preview off; add the new pgTAP and Playwright tests above; screenshot every Companion tile at 1280x720.
