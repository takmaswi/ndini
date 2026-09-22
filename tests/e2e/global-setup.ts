import { admin } from "./helpers";

// Makes sure the demo circle exists before the tests run.
export default async function globalSetup() {
  if (process.env.NEXT_PUBLIC_NDINI_PREVIEW === "true") return;
  const { data } = await admin().from("circles").select("id").eq("name", "Baba Demo's circle").limit(1);
  if (!data?.length) {
    const { execSync } = await import("node:child_process");
    execSync("npx tsx scripts/seed-demo.ts", { stdio: "inherit" });
  }
}
