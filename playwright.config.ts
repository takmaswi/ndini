import { existsSync } from "node:fs";
import { defineConfig, devices } from "@playwright/test";

if (existsSync(".env.local")) process.loadEnvFile(".env.local");

const PORT = Number(process.env.E2E_PORT ?? 3100);
const baseURL = process.env.E2E_BASE_URL ?? `http://localhost:${PORT}`;
const preview = process.env.NEXT_PUBLIC_NDINI_PREVIEW === "true";

// End to end tests run against a production build (so the service worker is active)
// and the local Supabase stack with the demo seed.
export default defineConfig({
  testDir: "tests",
  // Set E2E_SCRATCH=1 to also run local screenshot scripts in tests/scratch.
  testMatch: preview
    ? ["e2e/family-demo.spec.ts", "e2e/companion-demo.spec.ts", "e2e/linen-demo.spec.ts"]
    : process.env.E2E_SCRATCH
      ? ["e2e/**/*.spec.ts", "scratch/**/*.spec.ts"]
      : ["e2e/**/*.spec.ts"],
  testIgnore: preview ? [] : ["e2e/convex-preview.spec.ts"],
  fullyParallel: false,
  workers: 1,
  retries: process.env.CI ? 1 : 0,
  timeout: 90_000,
  expect: { timeout: 15_000 },
  reporter: [["list"], ["html", { open: "never" }]],
  globalSetup: "./tests/e2e/global-setup.ts",
  use: {
    baseURL,
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
    viewport: { width: 1180, height: 820 },
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"], viewport: { width: 1180, height: 820 } } }],
  webServer: process.env.E2E_BASE_URL
    ? undefined
    : {
        command: `npm run build && npx next start -p ${PORT}`,
        url: `${baseURL}/login`,
        reuseExistingServer: true,
        timeout: 600_000,
      },
});
