import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { getUser } from "@/lib/supabase/server";
import { permissionsFor, type Permissions, type Role } from "@/lib/permissions";
import type { Database } from "@/lib/database.types";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const BUCKET = "circle-media";

export type CircleRoute = {
  supabase: SupabaseClient<Database>;
  userId: string;
  role: Role;
  can: Permissions;
};

export function jsonError(status: number, message: string): Response {
  return Response.json({ error: message }, { status });
}

/** Signed in circle member, or an error Response. The database policies still apply to every query. */
export async function circleRoute(circleId: string): Promise<CircleRoute | Response> {
  if (!UUID.test(circleId)) return jsonError(404, "Not found");
  const { supabase, user } = await getUser();
  if (!user) return jsonError(401, "Please sign in");
  const { data: member } = await supabase.from("circle_members").select("role, health_access, can_manage").eq("circle_id", circleId).eq("user_id", user.id).maybeSingle();
  if (!member) return jsonError(404, "Not found");
  const role = member.role as Role;
  return { supabase, userId: user.id, role, can: permissionsFor({ role, health_access: member.health_access, can_manage: member.can_manage }) };
}

/** Downloads one media item through the member's own storage access. */
export async function mediaBytes(supabase: SupabaseClient<Database>, mediaId: string | null | undefined): Promise<{ bytes: Uint8Array; mime: string | null } | null> {
  if (!mediaId) return null;
  const { data: media } = await supabase.from("media").select("storage_path, mime_type").eq("id", mediaId).maybeSingle();
  if (!media) return null;
  const { data: blob } = await supabase.storage.from(BUCKET).download(media.storage_path);
  if (!blob) return null;
  return { bytes: new Uint8Array(await blob.arrayBuffer()), mime: media.mime_type };
}

export function slug(name: string): string {
  return name.toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "").slice(0, 40) || "ndini";
}
