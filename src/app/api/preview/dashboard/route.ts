import { fetchQuery } from "convex/nextjs";
import { api } from "@convex/_generated/api";
import { previewEnabled } from "@/lib/preview";

export async function GET(): Promise<Response> {
  if (!previewEnabled) return new Response(null, { status: 404 });
  const dashboard = await fetchQuery(api.demo.dashboard, {});
  return Response.json(dashboard, { headers: { "Cache-Control": "no-store" } });
}
