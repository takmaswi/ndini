import { z } from "zod";
import { BUCKET, circleRoute, jsonError } from "@/lib/api/circle-route";
import { getAdminSupabase } from "@/lib/supabase/admin";

const Body = z.object({ confirm: z.string().min(1).max(200) });
const REMOVE_BATCH = 100;

export async function POST(req: Request, { params }: { params: Promise<{ circleId: string }> }) {
  const { circleId } = await params;
  const ctx = await circleRoute(circleId);
  if (ctx instanceof Response) return ctx;
  if (!ctx.can.isLead) return jsonError(403, "Only a Lead can delete a circle");
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return jsonError(400, "Type the circle name to confirm");

  // Collect file paths first: deleting the circle removes the media rows that point at them.
  const admin = getAdminSupabase();
  const { data: media } = await (admin ?? ctx.supabase).from("media").select("storage_path").eq("circle_id", circleId);
  const paths = (media ?? []).map((m) => m.storage_path);

  // The database checks the Lead role and the typed name again.
  const { error } = await ctx.supabase.rpc("delete_circle", { p_circle: circleId, p_confirm: parsed.data.confirm });
  if (error) return jsonError(400, error.message);

  if (admin) {
    for (let i = 0; i < paths.length; i += REMOVE_BATCH) {
      await admin.storage.from(BUCKET).remove(paths.slice(i, i + REMOVE_BATCH));
    }
  } else {
    console.warn(`delete_circle: ${paths.length} files left in storage because SUPABASE_SERVICE_ROLE_KEY is not set`);
  }
  return Response.json({ ok: true });
}
