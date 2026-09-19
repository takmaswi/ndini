import { circleRoute, jsonError, mediaBytes } from "@/lib/api/circle-route";
import { buildPosterPdf } from "@/lib/pdf/documents";
import { pdfResponse } from "@/lib/pdf/writer";

export async function GET(_req: Request, { params }: { params: Promise<{ circleId: string }> }) {
  const { circleId } = await params;
  const ctx = await circleRoute(circleId);
  if (ctx instanceof Response) return ctx;
  if (!ctx.can.seeSafety) return jsonError(403, "Not allowed");
  const { supabase, can } = ctx;
  const [person, pack, card, people] = await Promise.all([
    supabase.from("persons").select("full_name, preferred_name, photo_media_id").eq("circle_id", circleId).single(),
    supabase.from("missing_packs").select("*").eq("circle_id", circleId).maybeSingle(),
    can.seeHealth ? supabase.from("emergency_cards").select("contacts").eq("circle_id", circleId).maybeSingle() : Promise.resolve({ data: null }),
    supabase.from("people").select("name, phone").eq("circle_id", circleId).not("phone", "is", null).order("sort_order").limit(3),
  ]);
  if (!person.data) return jsonError(404, "Not found");
  const cardContacts = card.data && Array.isArray(card.data.contacts) ? (card.data.contacts as Array<{ name: string; phone: string }>) : [];
  const contacts = cardContacts.length ? cardContacts : (people.data ?? []).map((p) => ({ name: p.name, phone: p.phone ?? "" }));
  const photo = (await mediaBytes(supabase, pack.data?.photo_media_id)) ?? (await mediaBytes(supabase, person.data.photo_media_id));
  const bytes = await buildPosterPdf({
    name: person.data.preferred_name ? `${person.data.full_name} (${person.data.preferred_name})` : person.data.full_name,
    photo,
    description: pack.data?.description ?? null,
    clothes: pack.data?.clothes_today ?? null,
    contacts,
  });
  await supabase.rpc("log_view", { p_circle: circleId, p_table: "missing_packs", p_details: { poster: true } });
  return pdfResponse(bytes, "ndini_missing_poster.pdf");
}
