import { defineConfig, devices } from "@playwright/test";
export default defineConfig({
  testDir:"tests/e2e", testMatch:["family-demo.spec.ts","companion-demo.spec.ts","linen-demo.spec.ts","accounts.spec.ts"],
  fullyParallel:false,workers:1,timeout:45000,expect:{timeout:15000},
  reporter:[["list"]],outputDir:"test-results/demo",
  use:{baseURL:process.env.E2E_BASE_URL ?? "http://localhost:3100",trace:"retain-on-failure",screenshot:"only-on-failure"},
  projects:[{name:"chromium",use:{...devices["Desktop Chrome"],viewport:{width:1440,height:1000}}}],
});
