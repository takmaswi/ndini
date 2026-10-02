# Ndini Linen Demo Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use subagent-driven-development or executing-plans to implement this plan task by task. Steps use checkbox syntax for tracking.

**Goal:** Implement selected B across a complete synthetic demo and verify a public Vercel deployment.

**Architecture:** A dedicated /demo route family shares tab scoped state, with a separate accessible Companion. Preview mode redirects former entry points and blocks operational APIs before they run. Existing live backend code remains separate.

**Tech Stack:** Next 16, React 19, TypeScript, existing Lucide, Vitest, Playwright, Sharp, built in ImageGen.

**Spec:** PRODUCT.md and DESIGN.md, approved B board and the completed product audit.

## Global Constraints

- Preserve existing untracked docs/AUDIT_FIX_PLAN.md and every CLAUDE.md.
- No real care data or operational requests in demo mode.
- User facing strings in src/i18n/en.ts, with no dashes.
- No dependencies added; branch codex/ndini-linen-demo, no commit or push authorized.
- Deployment is authorized to a dedicated synthetic Vercel demo.

### Task 1: Demo state and isolation

Files: src/lib/demo/model.ts, src/components/demo/provider.tsx, tests/unit/demo.test.ts, src/lib/supabase/proxy.ts, src/proxy.ts.
Interface: DemoState { notes: Note[]; approved: boolean; visitDone: boolean; medicineDone: boolean }, demoReducer(state, action), initialDemoState(), useDemo() returns {state,dispatch,reset,storageAvailable}.

- [x] Write tests for trimmed bounded notes, approval reflected in state, reset and corrupted saved data.
- Historical red-run checkpoint: the final verification report does not assert an initial missing-module run.
- [x] Implement reducer, validated session storage and preview API interception.
- [x] Run unit tests and check intercepted API POST returns 403.

### Task 2: Family and Companion journeys

Files: src/components/demo/family.tsx, src/components/demo/companion.tsx, src/app/demo/layout.tsx, src/app/demo/page.tsx, src/app/demo/[section]/page.tsx, src/app/demo/companion/page.tsx, tests/e2e/linen-demo.spec.ts.
Interfaces: FamilyDemo({section?:string}), CompanionDemo(), shared useDemo hook; agents own separate i18n modules merged by root.

- [x] Write browser assertions for diary save, memory approval propagating to Companion, Help disclosure, audio and responsive navigation.
- Historical baseline: the audited app lacked these complete synthetic demo journeys.
- [x] Build family timeline, diary form, memory approval and people views; build Companion Today, people, music, life and Help states.
- [x] Run critical journeys against production build; fix failures before deployment.

### Task 3: Brand, assets and integration

Files: src/components/demo/landing.tsx, src/app/demo/demo.css, src/app/page.tsx, src/app/layout.tsx, public/images/demo/*, public/samples/demo-music.wav, docs/demo-assets.md.

- [x] Generate standalone candid family photograph and coherent portraits from approved reference.
- [x] Record actual dimensions and prompts, optimize with Sharp without claiming native 4K.
- [x] Implement separate text and photograph composition, early mobile CTA and approved palette.
- [x] Add preview redirects from /home and /companion; sync copy using `npm run sync:i18n`.
- [x] Inspect desktop, 320 pixel mobile and tablet screenshots, keyboard focus and overflow.

### Task 4: Review, deploy, acceptance

Files: .vercelignore, docs/demo-verification.md, docs/demo-progress.md.

- [x] Run lint, typecheck, all unit tests, production build and Chromium demo journeys.
- [x] Have independent spec and security/code review; fix material findings and rerun affected checks.
- [x] Deploy dedicated Vercel project with only NEXT_PUBLIC_NDINI_PREVIEW=true. Exclude local secrets explicitly.
- [x] Open unauthenticated public deployment, verify links, local interactions, images and blocked care APIs.
- [x] Record implemented, verified and untested boundaries plus actual URL and deliver handoff.
