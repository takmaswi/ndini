import { circleRoute, jsonError } from "@/lib/api/circle-route";
import { buildCardPdf } from "@/lib/pdf/documents";
import { pdfResponse } from "@/lib/pdf/writer";
import { appUrl } from "@/lib/env";

export async function GET(req: Request, { params }: { params: Promise<{ circleId: string }> }) {
  const { circleId } = await params;
  const ctx = await circleRoute(circleId);
  if (ctx instanceof Response) return ctx;
  if (!ctx.can.seeHealth) return jsonError(403, "Not allowed");
  const { data: card } = await ctx.supabase.from("emergency_cards").select("token, first_name, contacts").eq("circle_id", circleId).maybeSingle();
  if (!card) return jsonError(404, "Not found");
  // Prefer the configured public address so printed cards keep working behind proxies.
  const origin = process.env.APP_URL ? appUrl() : new URL(req.url).origin;
  const bytes = await buildCardPdf({
    firstName: card.first_name,
    url: `${origin}/e/${card.token}`,
    contacts: Array.isArray(card.contacts) ? (card.contacts as Array<{ name: string; phone: string }>) : [],
  });
  return pdfResponse(bytes, "ndini_emergency_card.pdf");
}
