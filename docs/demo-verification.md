# Ndini B demo verification

Verified 2 October 2026. Approved direction: B, Linen and oxblood.

Public demo: https://ndini-demo.vercel.app

Final deployment: https://ndini-demo-gy15g2ci2-takunda-maswis-projects.vercel.app

Vercel deployment ID: dpl_5UhRnbtkFAYatwgm3jQVQYDfxSG6. Status Ready. Dedicated project ndini-demo in takunda-maswis-projects. Cloud build used Next.js 16.3.8 and reported zero npm vulnerabilities.

## Working and verified

- Approved palette, editorial typography, five coherent generated photographs, responsive landing and an early mobile entry point.
- Family Today, care diary, memories, people and care plan. Notes are trimmed and bounded, persist across reload in the same browser tab, and appear in the handover. Sample visits and medicine can be marked complete and reset after confirmation.
- Companion Today, people, music and life. A family approved memory becomes visible in Companion. Help explicitly simulates a request and contacts nobody. The original instrumental actually plays and stops on leaving its screen. Speech has unavailable and failure feedback.
- Clear sample data and generated image disclosures, storage restriction feedback in both views, and keyboard focus retention following state changes.
- Anonymous public entry, loaded photographs, legacy entry redirects and blocked operational care requests. Preview middleware returns 403 before operational API execution. No care service credentials were supplied to Vercel.

## Checks performed

| Check | Result |
| --- | --- |
| npm run lint | Passed |
| npm run typecheck | Passed |
| npm test | 62 tests across 9 files passed |
| npm run build | Production Next.js 16.3.8 build passed |
| Local production Chromium demo suite | 15 tests passed |
| Public Vercel Chromium demo suite | 15 tests passed, 38.6 seconds |
| npm audit --json | Zero vulnerabilities |
| git diff --check | Passed |
| Independent spec and code/security review | No material findings after corrections |

Hosted suite command:

```powershell
$env:E2E_BASE_URL='https://ndini-demo.vercel.app'
npx playwright test --config playwright.demo.config.ts
```

Manual hosted visual inspection covered the 1440px desktop landing and family workspace, 320px mobile landing, and 1024px Companion. Screenshots are retained in docs/demo-proof: landing-desktop.jpg, landing-mobile.jpg, family-desktop.jpg and companion-tablet.jpg. Automated narrow screen checks covered both family and Companion navigation and overflow.

## Demo boundaries

This is a shareable synthetic product demonstration. Changes stay in the current browser tab using sessionStorage. No real people are contacted, no care records are stored on a server, and no operational care backend is activated. The prior audit's backend migration, invitation authorization and operational care acceptance work remains incomplete for a production service.

Real clinical use, authenticated multiuser workflows, physical device accessibility acceptance, Safari/Firefox, offline operation and every system speech voice were not tested. Build success and the demo checks do not establish production care readiness.

The photographic originals are 1672 x 941 landscapes and 1254 x 1254 portraits. Served portraits are 768 x 768. They are high quality web assets, not native 4K images. Actual dimensions, prompts and files are in docs/demo-assets.md and docs/demo-assets/manifest.json.

## Deployment and handoff

Source deployed from branch codex/ndini-linen-demo. No commit or push was performed. Existing untracked docs/AUDIT_FIX_PLAN.md was preserved.

Final dry upload inventory contained 255 files and zero sensitive file candidates. .vercelignore excludes local environment files, Supabase temporary runtime files, Claude configuration, tests and generated service workers. Preview service worker generation is disabled. Only NEXT_PUBLIC_NDINI_PREVIEW=true was passed to the build and runtime. Future redeploys must retain both preview flags:

```powershell
vercel deploy --project ndini-demo --scope takunda-maswis-projects --prod --yes --build-env NEXT_PUBLIC_NDINI_PREVIEW=true --env NEXT_PUBLIC_NDINI_PREVIEW=true --logs
```

Deploy source through the cloud build. Local builds use the developer environment and should not be uploaded as prebuilt public artifacts.

The patch update to Next.js 16.3.8 and Browserslist 4.28.7 cleared the dependency audit. Primary advisory references: [Next.js](https://github.com/advisories/GHSA-vcvr-r3jv-pc5j), [Browserslist](https://github.com/advisories/GHSA-c83g-rgw3-j3cx), [Browserslist config](https://github.com/advisories/GHSA-73wf-gq98-2v4g). The application does not import next/og ImageResponse.
