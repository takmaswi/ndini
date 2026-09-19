// Builds the weekly family update. pg_cron calls it on Sunday evening for every circle,
// and a Lead can run it for one circle from the Weekly update page.
import { en } from "../_shared/i18n.ts";
import { corsHeaders, fail, json, readJson, UUID } from "../_shared/http.ts";
import { adminClient, callerMember, canManage, isServiceCall, type SupabaseClient } from "../_shared/clients.ts";
import { weekStart, weeklyLines, type WeeklyStats } from "../_shared/notify-core.ts";
import { complete } from "../_shared/openrouter.ts";
import { capFor, modelEnvFrom, monthStart, noDashes, summaryMessages } from "../_shared/ai-core.ts";

async function aiParagraph(admin: SupabaseClient, circleId: string, stats: unknown, from: string, to: string): Promise<string | null> {
  if (!Deno.env.get("OPENROUTER_API_KEY")) return null;
  const [{ data: flag }, { data: circle }, { data: usage }, { data: notes }] = await Promise.all([
    admin.from("feature_flags").select("enabled").eq("circle_id", circleId).eq("module", "ai").maybeSingle(),
    admin.from("circles").select("ai_cap_usd").eq("id", circleId).single(),
    admin.from("ai_usage").select("cost_usd").eq("circle_id", circleId).eq("month", monthStart(new Date())).maybeSingle(),
    admin.from("diary_entries").select("kind, note").eq("circle_id", circleId).gte("entry_date", from).lte("entry_date", to).not("note", "is", null).limit(40),
  ]);
  if (flag?.enabled === false) return null;
  if (Number(usage?.cost_usd ?? 0) >= capFor(circle?.ai_cap_usd, Deno.env.get("AI_MONTHLY_CAP_USD"))) return null;
  try {
    const result = await complete("diary_summary", summaryMessages(stats, (notes ?? []).map((n: { kind: string; note: string }) => `${n.kind}: ${n.note}`)), modelEnvFrom((k) => Deno.env.get(k)));
    await admin.from("ai_messages").insert({
      circle_id: circleId,
      task: "diary_summary",
      role: "assistant",
      content: result.text,
      model: result.model,
      prompt_tokens: result.promptTokens,
      completion_tokens: result.completionTokens,
      cost_usd: result.cost,
    });
    await admin.rpc("record_ai_usage", { p_circle: circleId, p_tokens: result.promptTokens + result.completionTokens, p_cost: result.cost });
    return noDashes(result.text);
  } catch (e) {
    console.error(`weekly ai summary failed: ${e instanceof Error ? e.message : e}`);
    return null;
  }
}

async function buildFor(admin: SupabaseClient, circleId: string, now: Date): Promise<boolean> {
  const start = weekStart(now);
  const end = new Date(`${start}T00:00:00Z`);
  end.setUTCDate(end.getUTCDate() + 6);
  const to = end.toISOString().slice(0, 10);
  const { data: stats, error } = await admin.rpc("circle_summary", { p_circle: circleId, p_from: start, p_to: to });
  if (error || !stats) return false;
  const lines = weeklyLines(stats as WeeklyStats);
  const summary = await aiParagraph(admin, circleId, stats, start, to);
  const content = [summary, ...lines].filter(Boolean).join("\n\n");
  const { error: upsertError } = await admin.from("weekly_updates").upsert({ circle_id: circleId, week_start: start, content, stats }, { onConflict: "circle_id,week_start" });
  if (upsertError) return false;
  await admin.rpc("notify_weekly_update", { p_circle: circleId });
  return true;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  const admin = adminClient();
  const now = new Date();

  if (isServiceCall(req)) {
    const { data: off } = await admin.from("feature_flags").select("circle_id").eq("module", "weekly_update").eq("enabled", false);
    const skip = new Set((off ?? []).map((r) => r.circle_id));
    const { data: circles } = await admin.from("circles").select("id");
    let made = 0;
    for (const c of circles ?? []) {
      if (!skip.has(c.id) && (await buildFor(admin, c.id, now))) made++;
    }
    return json({ made });
  }

  const body = await readJson(req);
  const circleId = typeof body.circle_id === "string" ? body.circle_id : "";
  if (!UUID.test(circleId)) return fail(400, en.app.somethingWrong);
  const caller = await callerMember(req, circleId);
  if (!caller || !canManage(caller.member)) return fail(403, en.app.notAllowed);
  const { data: flag } = await admin.from("feature_flags").select("enabled").eq("circle_id", circleId).eq("module", "weekly_update").maybeSingle();
  if (flag?.enabled === false) return fail(403, en.app.moduleOff);
  const ok = await buildFor(admin, circleId, now);
  return ok ? json({ made: 1 }) : fail(500, en.app.somethingWrong);
});
