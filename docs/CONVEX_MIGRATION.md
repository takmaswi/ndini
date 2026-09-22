# Ndini Convex migration

## Current state

- The Convex project `ndini` exists in Mhofu's team (`mhofu`). A cloud development deployment is selected locally.
- The local no signup preview reads a synthetic circle and diary entry from Convex. It covers `/home` and the demo dashboard. The preview is read only and does not use Docker.
- Production app routes, authentication, private media, AI functions, scheduled jobs and most workspace modules still depend on Supabase. This migration is not complete.
- No real family or care records have been moved. The existing repository contains a synthetic Supabase seed, but no evidence of production records.

## Migration order

1. Define explicit Convex tables and indexes for the 37 current tables. Preserve relationships, time semantics, and any legacy identifiers needed for import.
2. Port circle membership and authorization helpers. Every public Convex function must check identity, circle membership, role, and health access before reading or writing data. Friends must not see health data, clinicians must remain read only, private wellbeing stays with its author, and the last Lead must be protected.
3. Port setup, profile, people, memories, schedule, medicines, diary, guidance, safety, members, settings, and audit functions as native Convex queries and mutations. Move each UI module to those functions and remove its Supabase calls after browser verification.
4. Port private media to Convex file storage, with explicit circle and safety access checks. Port the AI, transcription, push, and weekly update Edge Functions to Convex actions and scheduled functions. Preserve the offline Companion cache and sync behavior.
5. Add signup and sign in after the data and test workflows are stable. Link the authenticated identity to circle memberships. Remove the preview flag before any real care data is entered.
6. If existing real data must be kept, export and import it with relationship, media, consent, and audit checks. Never use the synthetic preview as an import target.

## Verification gates

- Unit and integration tests for every role and every sensitive read or write, including cross circle isolation.
- Browser tests for setup, Companion, memory approval, medicine logging, doctor PDF, emergency page, and offline behavior.
- No active Supabase dependency in source, scripts, tests, environment examples, or setup guide before claiming the migration complete.
- Build, lint, type check, unit tests, database tests, and critical path browser tests must pass against Convex.
