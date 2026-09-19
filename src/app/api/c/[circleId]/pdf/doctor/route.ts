import { circleRoute, jsonError, slug } from "@/lib/api/circle-route";
import { buildDoctorPdf, type DoctorData } from "@/lib/pdf/documents";
import { pdfResponse } from "@/lib/pdf/writer";

const DATE = /^\d{4}-\d{2}-\d{2}$/;
const MAX_QUESTIONS = 12;

export async function GET(req: Request, { params }: { params: Promise<{ circleId: string }> }) {
  const { circleId } = await params;
  const ctx = await circleRoute(circleId);
  if (ctx instanceof Response) return ctx;
  if (!ctx.can.seeHealth) return jsonError(403, "Not allowed");
  const { supabase } = ctx;

  const url = new URL(req.url);
  const from = url.searchParams.get("from") ?? "";
  const to = url.searchParams.get("to") ?? "";
  if (!DATE.test(from) || !DATE.test(to) || from > to) return jsonError(400, "Choose a valid date range");
  const questions = (url.searchParams.get("questions") ?? "")
    .split("\n")
    .map((q) => q.trim().slice(0, 300))
    .filter(Boolean)
    .slice(0, MAX_QUESTIONS);

  const [person, summary, health, meds, flags] = await Promise.all([
    supabase.from("persons").select("full_name, preferred_name").eq("circle_id", circleId).single(),
    supabase.rpc("circle_summary", { p_circle: circleId, p_from: from, p_to: to }),
    supabase.from("person_health").select("*").eq("circle_id", circleId).maybeSingle(),
    supabase.from("medications").select("name, dose, times").eq("circle_id", circleId).eq("active", true).order("name"),
    supabase.from("feature_flags").select("enabled").eq("circle_id", circleId).eq("module", "ai").maybeSingle(),
  ]);
  if (!person.data || !summary.data) return jsonError(404, "Not found");

  let aiSummary: string | null = null;
  if (url.searchParams.get("ai") === "1" && flags.data?.enabled !== false) {
    const { data } = await supabase.functions.invoke("ai", { body: { task: "diary_summary", circle_id: circleId, from, to } });
    if (data && typeof data.summary === "string") aiSummary = data.summary;
  }

  const name = person.data.preferred_name || person.data.full_name;
  const bytes = await buildDoctorPdf({
    personName: person.data.full_name,
    from,
    to,
    summary: summary.data as unknown as DoctorData["summary"],
    health: (health.data as Record<string, string | null> | null) ?? null,
    medicines: (meds.data ?? []).map((m) => ({ ...m, times: (m.times ?? []) as string[] })),
    questions,
    aiSummary,
    today: new Date(),
  });
  await supabase.rpc("log_view", { p_circle: circleId, p_table: "doctor_summary", p_details: { from, to } });
  return pdfResponse(bytes, `ndini_doctor_summary_${slug(name)}_${to}.pdf`);
}
