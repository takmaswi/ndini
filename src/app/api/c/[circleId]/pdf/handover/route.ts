import { circleRoute, jsonError, mediaBytes, slug } from "@/lib/api/circle-route";
import { buildHandoverPdf } from "@/lib/pdf/documents";
import { pdfResponse } from "@/lib/pdf/writer";

export async function GET(_req: Request, { params }: { params: Promise<{ circleId: string }> }) {
  const { circleId } = await params;
  const ctx = await circleRoute(circleId);
  if (ctx instanceof Response) return ctx;
  if (!ctx.can.seeCare) return jsonError(403, "Not allowed");
  const { supabase, can } = ctx;

  const [person, people, chapters, health, meds, card] = await Promise.all([
    supabase.from("persons").select("*").eq("circle_id", circleId).single(),
    supabase.from("people").select("name, relationship, phone").eq("circle_id", circleId).order("sort_order"),
    supabase.from("life_chapters").select("title, body").eq("circle_id", circleId).order("sort_order"),
    can.seeHealth ? supabase.from("person_health").select("*").eq("circle_id", circleId).maybeSingle() : Promise.resolve({ data: null }),
    can.seeHealth ? supabase.from("medications").select("name, dose, times, instructions").eq("circle_id", circleId).eq("active", true).order("name") : Promise.resolve({ data: null }),
    can.seeHealth ? supabase.from("emergency_cards").select("contacts").eq("circle_id", circleId).maybeSingle() : Promise.resolve({ data: null }),
  ]);
  if (!person.data) return jsonError(404, "Not found");
  const p = person.data;

  const bytes = await buildHandoverPdf({
    person: {
      full_name: p.full_name,
      preferred_name: p.preferred_name,
      home_place: p.home_place,
      home_description: p.home_description,
      family_summary: p.family_summary,
      work_summary: p.work_summary,
      faith: p.faith,
      likes: p.likes ?? [],
      dislikes: p.dislikes ?? [],
      upsets: p.upsets,
      calms: p.calms,
      daily_routine: Array.isArray(p.daily_routine) ? (p.daily_routine as Array<{ time: string; activity: string }>) : [],
    },
    photo: await mediaBytes(supabase, p.photo_media_id),
    people: people.data ?? [],
    chapters: chapters.data ?? [],
    health: (health.data as Record<string, string | null> | null) ?? null,
    medicines: meds.data ? meds.data.map((m) => ({ ...m, times: (m.times ?? []) as string[] })) : null,
    contacts: card.data && Array.isArray(card.data.contacts) ? (card.data.contacts as Array<{ name: string; relationship: string | null; phone: string }>) : null,
  });
  await supabase.rpc("log_view", { p_circle: circleId, p_table: "handover" });
  return pdfResponse(bytes, `ndini_handover_${slug(p.preferred_name || p.full_name)}.pdf`);
}
