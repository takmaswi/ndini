import { createClient, type SupabaseClient } from "npm:@supabase/supabase-js@2";

export type { SupabaseClient };

const url = () => Deno.env.get("SUPABASE_URL") ?? "";

/** Service role client. Bypasses row level security, so every use checks membership first. */
export function adminClient(): SupabaseClient {
  return createClient(url(), Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "", { auth: { persistSession: false, autoRefreshToken: false } });
}

/** A client that acts as the signed in caller, so row level security applies. */
export function userClient(req: Request): SupabaseClient {
  return createClient(url(), Deno.env.get("SUPABASE_ANON_KEY") ?? "", {
    global: { headers: { Authorization: req.headers.get("Authorization") ?? "" } },
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

/** True when the request carries the service role key (scheduled jobs and database triggers). */
export function isServiceCall(req: Request): boolean {
  const key = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  const auth = req.headers.get("Authorization") ?? "";
  return Boolean(key) && auth === `Bearer ${key}`;
}

export type Member = { user_id: string; role: string; health_access: boolean; can_manage: boolean };

/** The caller and their membership of a circle, or null. */
export async function callerMember(req: Request, circleId: string): Promise<{ userId: string; member: Member } | null> {
  const client = userClient(req);
  const { data: auth } = await client.auth.getUser();
  if (!auth.user) return null;
  const { data } = await client.from("circle_members").select("user_id, role, health_access, can_manage").eq("circle_id", circleId).eq("user_id", auth.user.id).maybeSingle();
  return data ? { userId: auth.user.id, member: data as Member } : null;
}

export function canManage(m: Member): boolean {
  return m.role === "lead" || (m.can_manage && m.role !== "clinician");
}

export function canSeeHealth(m: Member): boolean {
  return ["lead", "family", "clinician"].includes(m.role) || (m.role === "carer" && m.health_access);
}
