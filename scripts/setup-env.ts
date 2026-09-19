// Writes .env.local and supabase/functions/.env for local development.
// Reads the local Supabase stack, keeps any values you already set, copies
// OPENROUTER_API_KEY and ELEVENLABS_API_KEY from your environment, and
// creates VAPID keys if none exist. Secret values are never printed.
import { execSync } from "node:child_process";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import webpush from "web-push";

const root = process.cwd();

function parseEnv(path: string): Record<string, string> {
  if (!existsSync(path)) return {};
  const out: Record<string, string> = {};
  for (const line of readFileSync(path, "utf8").split(/\r?\n/)) {
    const m = line.match(/^([A-Z0-9_]+)=(.*)$/);
    if (m) out[m[1]] = m[2];
  }
  return out;
}

function write(path: string, values: Record<string, string>) {
  const body = Object.entries(values)
    .map(([k, v]) => `${k}=${v}`)
    .join("\n");
  writeFileSync(path, body + "\n");
}

function localStatus(): Record<string, string> | null {
  try {
    const raw = execSync("npx supabase status -o json", { cwd: root, stdio: ["ignore", "pipe", "ignore"] }).toString();
    const start = raw.indexOf("{");
    return JSON.parse(raw.slice(start));
  } catch {
    return null;
  }
}

async function main() {
  const envPath = join(root, ".env.local");
  const fnEnvPath = join(root, "supabase/functions/.env");
  const current = parseEnv(envPath);
  const status = localStatus();

  const vapid = current.VAPID_PRIVATE_KEY ? null : webpush.generateVAPIDKeys();
  const appUrl = current.APP_URL ?? "http://localhost:3000";

  const values: Record<string, string> = {
    APP_URL: appUrl,
    NEXT_PUBLIC_APP_URL: current.NEXT_PUBLIC_APP_URL ?? appUrl,
    NEXT_PUBLIC_SUPABASE_URL: status?.API_URL ?? current.NEXT_PUBLIC_SUPABASE_URL ?? "",
    NEXT_PUBLIC_SUPABASE_ANON_KEY: status?.ANON_KEY ?? current.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "",
    SUPABASE_SERVICE_ROLE_KEY: status?.SERVICE_ROLE_KEY ?? current.SUPABASE_SERVICE_ROLE_KEY ?? "",
    OPENROUTER_API_KEY: process.env.OPENROUTER_API_KEY ?? current.OPENROUTER_API_KEY ?? "",
    AI_MODEL_FAST: current.AI_MODEL_FAST ?? "anthropic/claude-haiku-4.5",
    AI_MODEL_SMART: current.AI_MODEL_SMART ?? "anthropic/claude-sonnet-5",
    AI_MODEL_FALLBACKS: current.AI_MODEL_FALLBACKS ?? "anthropic/claude-sonnet-4.6,google/gemini-2.5-flash",
    AI_MONTHLY_CAP_USD: current.AI_MONTHLY_CAP_USD ?? "10",
    ELEVENLABS_API_KEY: process.env.ELEVENLABS_API_KEY ?? current.ELEVENLABS_API_KEY ?? "",
    NEXT_PUBLIC_VAPID_PUBLIC_KEY: vapid?.publicKey ?? current.NEXT_PUBLIC_VAPID_PUBLIC_KEY ?? "",
    VAPID_PUBLIC_KEY: vapid?.publicKey ?? current.VAPID_PUBLIC_KEY ?? "",
    VAPID_PRIVATE_KEY: vapid?.privateKey ?? current.VAPID_PRIVATE_KEY ?? "",
    VAPID_SUBJECT: current.VAPID_SUBJECT ?? "mailto:admin@example.com",
    CRON_SECRET: current.CRON_SECRET ?? "",
  };
  write(envPath, values);

  // Edge Functions get only what they need.
  write(fnEnvPath, {
    OPENROUTER_API_KEY: values.OPENROUTER_API_KEY,
    AI_MODEL_FAST: values.AI_MODEL_FAST,
    AI_MODEL_SMART: values.AI_MODEL_SMART,
    AI_MODEL_FALLBACKS: values.AI_MODEL_FALLBACKS,
    AI_MONTHLY_CAP_USD: values.AI_MONTHLY_CAP_USD,
    ELEVENLABS_API_KEY: values.ELEVENLABS_API_KEY,
    VAPID_PUBLIC_KEY: values.VAPID_PUBLIC_KEY,
    VAPID_PRIVATE_KEY: values.VAPID_PRIVATE_KEY,
    VAPID_SUBJECT: values.VAPID_SUBJECT,
    APP_URL: values.APP_URL,
  });

  // Let pg_cron and database triggers reach the local Edge Functions.
  if (status?.API_URL && status.SERVICE_ROLE_KEY) {
    const res = await fetch(`${status.API_URL}/rest/v1/rpc/admin_set_edge_config`, {
      method: "POST",
      headers: {
        apikey: status.SERVICE_ROLE_KEY,
        Authorization: `Bearer ${status.SERVICE_ROLE_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ p_url: "http://supabase_kong_ndini:8000", p_service_key: status.SERVICE_ROLE_KEY }),
    });
    console.log(res.ok ? "Stored the local function URL in Vault." : `Could not store Vault config (${res.status}).`);
  }

  const missing = ["OPENROUTER_API_KEY", "ELEVENLABS_API_KEY"].filter((k) => !values[k]);
  console.log("Wrote .env.local and supabase/functions/.env");
  if (!status) console.log("Local Supabase is not running. Start it with: npm run db:start");
  if (missing.length) console.log(`Not set (optional features stay off): ${missing.join(", ")}`);
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
