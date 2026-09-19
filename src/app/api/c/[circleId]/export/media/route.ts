import { zipSync, type Zippable } from "fflate";
import { BUCKET, circleRoute } from "@/lib/api/circle-route";

export const maxDuration = 300;

export async function GET(_req: Request, { params }: { params: Promise<{ circleId: string }> }) {
  const { circleId } = await params;
  const ctx = await circleRoute(circleId);
  if (ctx instanceof Response) return ctx;
  const { supabase } = ctx;

  const { data: media } = await supabase.from("media").select("id, storage_path, kind").eq("circle_id", circleId).order("created_at");
  const files: Zippable = {};
  for (const m of media ?? []) {
    const { data: blob } = await supabase.storage.from(BUCKET).download(m.storage_path);
    if (!blob) continue;
    const name = m.storage_path.split("/").pop() ?? m.id;
    // Photos and audio are already compressed, so store them as they are.
    files[`${m.kind}/${name}`] = [new Uint8Array(await blob.arrayBuffer()), { level: 0 }];
  }
  const zip = zipSync(files);
  await supabase.rpc("log_view", { p_circle: circleId, p_table: "export", p_details: { kind: "media", files: Object.keys(files).length } });
  return new Response(Buffer.from(zip), {
    headers: {
      "content-type": "application/zip",
      "content-disposition": 'attachment; filename="ndini_media.zip"',
      "cache-control": "private, no-store",
    },
  });
}
