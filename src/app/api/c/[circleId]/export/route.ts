import { circleRoute, slug } from "@/lib/api/circle-route";

// Everything a member might see about a circle. Row level security decides what each person actually gets.
const TABLES = [
  "circles",
  "circle_members",
  "persons",
  "person_health",
  "consents",
  "people",
  "life_chapters",
  "memories",
  "playlists",
  "tracks",
  "activity_items",
  "media",
  "medications",
  "medication_logs",
  "reminders",
  "schedule_events",
  "rota_shifts",
  "diary_entries",
  "behaviour_logs",
  "emergency_cards",
  "missing_packs",
  "companion_settings",
  "feature_flags",
  "weekly_updates",
  "ai_conversations",
  "ai_messages",
  "audit_log",
] as const;

const OMIT: Record<string, string[]> = { companion_settings: ["pin_hash"], emergency_cards: ["token"] };

export async function GET(_req: Request, { params }: { params: Promise<{ circleId: string }> }) {
  const { circleId } = await params;
  const ctx = await circleRoute(circleId);
  if (ctx instanceof Response) return ctx;
  const { supabase, userId } = ctx;

  const out: Record<string, unknown> = { exported_at: new Date().toISOString(), circle_id: circleId };
  const results = await Promise.all(
    TABLES.map(async (table) => {
      const column = table === "circles" ? "id" : "circle_id";
      // Untyped on purpose: the table name is a variable here.
      const { data } = await (supabase as unknown as { from: (t: string) => { select: (c: string) => { eq: (k: string, v: string) => Promise<{ data: unknown[] | null }> } } })
        .from(table)
        .select("*")
        .eq(column, circleId);
      const rows = (data ?? []).map((row) => {
        const copy = { ...(row as Record<string, unknown>) };
        for (const key of OMIT[table] ?? []) delete copy[key];
        return copy;
      });
      return [table, rows] as const;
    }),
  );
  for (const [table, rows] of results) out[table] = rows;
  const { data: wellbeing } = await supabase.from("wellbeing_checkins").select("*").eq("circle_id", circleId).eq("user_id", userId);
  out.my_wellbeing_checkins = wellbeing ?? [];

  await supabase.rpc("log_view", { p_circle: circleId, p_table: "export", p_details: { kind: "json" } });
  const name = (results.find(([t]) => t === "circles")?.[1][0] as { name?: string } | undefined)?.name ?? "circle";
  return new Response(JSON.stringify(out, null, 2), {
    headers: {
      "content-type": "application/json; charset=utf-8",
      "content-disposition": `attachment; filename="ndini_${slug(name)}_export.json"`,
      "cache-control": "private, no-store",
    },
  });
}
