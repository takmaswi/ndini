# Demo progress

Approved: B, Linen and oxblood. Scope: synthetic complete demo, public Vercel deployment.

Ruling: use a new feature branch in the current checkout because source is clean and only an unrelated untracked document exists. Preserve that document. No commit or push.

Ruling: replace cloud dependent preview with local synthetic journeys; keep operational backend separate. This avoids activating incomplete care workflows for demo visitors.

Assets complete: five coherent photographic assets and original instrumental. Native landscapes1672x941, portraits1254x1254. No native 4K output or upscaling claim. WebP exports and originals retained.

Completed before dependency patch: lint, TypeScript,62unit tests, production build,15Chromium critical paths. Reviewed desktop and320px landing, desktop family, Companion desktop and narrow layouts. Native sample audio playback clock advanced; Help made no API request; memory approval and visit completion appeared in Companion.

Independent spec and code review passed after fixing storage disclosure, offline route copy, focus retention and timeline consistency.

Deployment dry inventory originally included local Supabase runtime files. Explicit exclusions were added before any upload. Final dry inventory:252files, zero sensitive file candidates, Next.js preset. Only NEXT_PUBLIC_NDINI_PREVIEW=true provided to cloud build and runtime. Initial dedicated deployment became Ready.

Ruling: cloud npm audit surfaced Next16.3.5 next/og advisory and Browserslist transitive advisories. The app does not import ImageResponse. Updated Next to16.3.8 and Browserslist to4.28.7. Revalidation passed: lint, typecheck,62unit tests, production build,15local production browser checks and zero dependency vulnerabilities.

Final deployment Ready: https://ndini-demo.vercel.app, deployment dpl_5UhRnbtkFAYatwgm3jQVQYDfxSG6. Final dry inventory255files, zero sensitive file candidates. All15Chromium checks passed against the anonymous public URL in38.6seconds. Hosted desktop,320px mobile and1024px Companion visual proof saved in docs/demo-proof. Detailed implemented, verified and untested boundaries are in docs/demo-verification.md. No commit or push performed.
