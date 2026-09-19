import { existsSync } from "node:fs";
import { expect, type Page } from "@playwright/test";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

if (existsSync(".env.local")) process.loadEnvFile(".env.local");

export function admin(): SupabaseClient {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) throw new Error("Run npm run env:local first so tests can reach Supabase.");
  return createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
}

/** A fresh email so every test run starts clean. */
export function uniqueEmail(label: string): string {
  return `e2e.${label}.${Date.now()}.${Math.floor(Math.random() * 1e6)}@example.com`;
}

/** Creates the user if needed and returns a one time sign in code. */
export async function otpFor(email: string): Promise<string> {
  const sb = admin();
  const { data: list } = await sb.auth.admin.listUsers({ perPage: 1000 });
  if (!list?.users.some((u) => u.email === email)) {
    const { error } = await sb.auth.admin.createUser({ email, email_confirm: true });
    if (error) throw error;
  }
  const { data, error } = await sb.auth.admin.generateLink({ type: "magiclink", email });
  if (error || !data.properties?.email_otp) throw error ?? new Error("no otp");
  return data.properties.email_otp;
}

/** Signs in through the real login screen with the email code. */
export async function signIn(page: Page, email: string, next = "/home") {
  const code = await otpFor(email);
  await page.goto(`/login?next=${encodeURIComponent(next)}`);
  await page.getByLabel("Email address").fill(email);
  await page.getByRole("button", { name: "I already have a code" }).click();
  await page.getByLabel("Six digit code").fill(code);
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await expect(page).toHaveURL(new RegExp(next.replace(/[?]/g, "\\?")));
}

export async function demoCircleId(): Promise<string> {
  const { data } = await admin().from("circles").select("id").eq("name", "Baba Demo's circle").order("created_at", { ascending: false }).limit(1).single();
  if (!data) throw new Error("Seed the demo circle first: npm run seed:demo");
  return data.id as string;
}
