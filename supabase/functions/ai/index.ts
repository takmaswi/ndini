// The one AI entry point. Tasks: story_draft, caption, companion_chat, diary_summary, care_qa.
// The OpenRouter key stays on the server. Every exchange is logged and counted against the circle's monthly cap.
import { en } from "../_shared/i18n.ts";
import { corsHeaders, fail, json, readJson, UUID } from "../_shared/http.ts";
import { adminClient, callerMember, canManage, canSeeHealth, userClient, type Member, type SupabaseClient } from "../_shared/clients.ts";
import { complete } from "../_shared/openrouter.ts";
import {
  capFor,
  capReached,
  captionMessages,
  careQaMessages,
  checkCompanionReply,
  cleanCaption,
  companionSystemPrompt,
  detectDistress,
  factLines,
  isTask,
  mentionsMedicine,
  modelEnvFrom,
  monthStart,
  noDashes,
  parseCitations,
  parseStory,
  routeQuestion,
  storyMessages,
  summaryMessages,
  type ChatMessage,
  type Completion,
  type ProfileFacts,
  type Task,
} from "../_shared/ai-core.ts";

const T = en.ai;
const MAX_MESSAGE = 500;
const HISTORY = 8;

class Friendly extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}

type Ctx = {
  req: Request;
  body: Record<string, unknown>;
  task: Task;
  circleId: string;
  userId: string;
  member: Member;
  admin: SupabaseClient;
};

async function log(
  ctx: Ctx,
  row: { role: "user" | "assistant"; content: string; conversationId?: string | null; completion?: Completion; error?: string },
): Promise<void> {
  await ctx.admin.from("ai_messages").insert({
    circle_id: ctx.circleId,
    conversation_id: row.conversationId ?? null,
    task: ctx.task,
    role: row.role,
    content: row.content.slice(0, 8000),
    model: row.completion?.model ?? null,
    prompt_tokens: row.completion?.promptTokens ?? null,
    completion_tokens: row.completion?.completionTokens ?? null,
    cost_usd: row.completion?.cost ?? null,
    error: row.error ?? null,
    created_by: ctx.userId,
  });
}

/** Checks the key and the monthly cap, calls the model, logs both sides and records the spend. */
async function ai(ctx: Ctx, messages: ChatMessage[], conversationId: string | null = null, finalize?: (text: string) => string): Promise<Completion> {
  if (!Deno.env.get("OPENROUTER_API_KEY")) throw new Friendly(503, T.notConfigured);
  const [{ data: circle }, { data: usage }] = await Promise.all([
    ctx.admin.from("circles").select("ai_cap_usd").eq("id", ctx.circleId).single(),
    ctx.admin.from("ai_usage").select("cost_usd").eq("circle_id", ctx.circleId).eq("month", monthStart(new Date())).maybeSingle(),
  ]);
  const cap = capFor(circle?.ai_cap_usd, Deno.env.get("AI_MONTHLY_CAP_USD"));
  if (capReached(Number(usage?.cost_usd ?? 0), cap)) throw new Friendly(429, T.capReached);

  const prompt = messages[messages.length - 1]?.content ?? "";
  await log(ctx, { role: "user", content: prompt, conversationId });
  try {
    const raw = await complete(ctx.task, messages, modelEnvFrom((n) => Deno.env.get(n)));
    // Log what the person actually sees, after any safety changes.
    const result = finalize ? { ...raw, text: finalize(raw.text) } : raw;
    await log(ctx, { role: "assistant", content: result.text, conversationId, completion: result });
    await ctx.admin.rpc("record_ai_usage", { p_circle: ctx.circleId, p_tokens: result.promptTokens + result.completionTokens, p_cost: result.cost });
    return result;
  } catch (e) {
    const message = e instanceof Error ? e.message : String(e);
    console.error(`ai ${ctx.task} failed: ${message}`);
    await log(ctx, { role: "assistant", content: "", conversationId, error: message.slice(0, 500) });
    throw new Friendly(502, T.unavailable);
  }
}

async function loadFacts(admin: SupabaseClient, circleId: string): Promise<ProfileFacts> {
  const [person, people, chapters, memories] = await Promise.all([
    admin.from("persons").select("*").eq("circle_id", circleId).single(),
    admin.from("people").select("name, relationship, relationship_phrase").eq("circle_id", circleId).eq("show_on_companion", true).order("sort_order"),
    admin.from("life_chapters").select("title, body").eq("circle_id", circleId).order("sort_order"),
    admin.from("memories").select("title, caption, body, transcript").eq("circle_id", circleId).eq("status", "approved").order("approved_at", { ascending: false }).limit(40),
  ]);
  const p = person.data ?? {};
  return {
    name: p.full_name ?? "",
    preferredName: p.preferred_name ?? null,
    homePlace: p.home_place ?? null,
    homeDescription: p.home_description ?? null,
    family: p.family_summary ?? null,
    work: p.work_summary ?? null,
    faith: p.faith ?? null,
    proud: p.proud_moments ?? null,
    favourites: p.favourite_things ?? [],
    likes: p.likes ?? [],
    people: (people.data ?? []).map((x: { name: string; relationship: string | null; relationship_phrase: string | null }) => ({ name: x.name, relationship: x.relationship, phrase: x.relationship_phrase })),
    chapters: chapters.data ?? [],
    memories: memories.data ?? [],
  };
}

// Tasks -------------------------------------------------------------------------

async function caption(ctx: Ctx): Promise<Response> {
  if (!canManage(ctx.member)) throw new Friendly(403, en.app.notAllowed);
  let context = typeof ctx.body.context === "string" ? ctx.body.context : "";
  const memoryId = typeof ctx.body.memory_id === "string" && UUID.test(ctx.body.memory_id) ? ctx.body.memory_id : null;
  if (memoryId) {
    const { data: m } = await ctx.admin.from("memories").select("title, body, caption, circle_id, people(name, relationship_phrase), life_chapters(title)").eq("id", memoryId).maybeSingle();
    if (!m || m.circle_id !== ctx.circleId) throw new Friendly(404, en.app.notAllowed);
    const extra = [m.title, m.body, m.caption, (m.people as { name?: string } | null)?.name, (m.life_chapters as { title?: string } | null)?.title].filter(Boolean).join(". ");
    context = [context, extra].filter(Boolean).join(". ");
  }
  const result = await ai(ctx, captionMessages(context));
  return json({ caption: cleanCaption(result.text) });
}

async function storyDraft(ctx: Ctx): Promise<Response> {
  if (!canManage(ctx.member)) throw new Friendly(403, en.app.notAllowed);
  const notes = typeof ctx.body.notes === "string" ? ctx.body.notes.trim() : "";
  if (notes.length < 20) throw new Friendly(400, T.storyTooShort);
  const facts = factLines(await loadFacts(ctx.admin, ctx.circleId));
  const result = await ai(ctx, storyMessages(notes, facts));
  const story = parseStory(result.text, T.defaultStoryTitle);
  const { data, error } = await userClient(ctx.req)
    .from("memories")
    .insert({
      circle_id: ctx.circleId,
      kind: "written",
      status: "draft",
      source: "ai_draft",
      title: story.title,
      body: story.body,
      caption: story.captions[0] ?? null,
      submitted_by: ctx.userId,
    })
    .select("id")
    .single();
  if (error) throw new Friendly(500, en.app.somethingWrong);
  return json({ memory_id: data.id, title: story.title, captions: story.captions });
}

async function diarySummary(ctx: Ctx): Promise<Response> {
  if (!canSeeHealth(ctx.member)) throw new Friendly(403, en.app.notAllowed);
  const date = /^\d{4}-\d{2}-\d{2}$/;
  const to = typeof ctx.body.to === "string" && date.test(ctx.body.to) ? ctx.body.to : new Date().toISOString().slice(0, 10);
  const from = typeof ctx.body.from === "string" && date.test(ctx.body.from) ? ctx.body.from : new Date(Date.now() - 6 * 864e5).toISOString().slice(0, 10);
  const [stats, diary, behaviour] = await Promise.all([
    ctx.admin.rpc("circle_summary", { p_circle: ctx.circleId, p_from: from, p_to: to }),
    ctx.admin.from("diary_entries").select("entry_date, kind, score, note").eq("circle_id", ctx.circleId).gte("entry_date", from).lte("entry_date", to).not("note", "is", null).order("entry_date").limit(60),
    ctx.admin.from("behaviour_logs").select("behaviour_text, helped_text").eq("circle_id", ctx.circleId).gte("occurred_at", `${from}T00:00:00Z`).lte("occurred_at", `${to}T23:59:59Z`).limit(20),
  ]);
  const notes = [
    ...(diary.data ?? []).map((d: { entry_date: string; kind: string; note: string }) => `${d.entry_date} ${d.kind}: ${d.note}`),
    ...(behaviour.data ?? []).map((b: { behaviour_text: string; helped_text: string | null }) => `Behaviour: ${b.behaviour_text}${b.helped_text ? `. Helped: ${b.helped_text}` : ""}`),
  ];
  const result = await ai(ctx, summaryMessages(stats.data, notes));
  return json({ summary: noDashes(result.text) });
}

async function careQa(ctx: Ctx): Promise<Response> {
  const question = typeof ctx.body.question === "string" ? ctx.body.question.trim().slice(0, 1000) : "";
  if (question.length < 3) throw new Friendly(400, en.app.required);
  const route = routeQuestion(question);
  if (route === "urgent") return json({ answer: T.urgentRedirect, sources: [], route });

  const { data: found } = await userClient(ctx.req).rpc("search_guidance", { p_query: question, p_circle: ctx.circleId, p_limit: 3 });
  const articles = (found ?? []) as Array<{ slug: string; title: string; body: string }>;
  const sources = (list: typeof articles) => list.map((a) => ({ slug: a.slug, title: a.title }));
  if (route === "medical") return json({ answer: T.medicalRedirect, sources: sources(articles), route });
  if (!articles.length) return json({ answer: T.notCovered, sources: [], route: "not_covered" });

  const { data: conv } = await ctx.admin.from("ai_conversations").insert({ circle_id: ctx.circleId, kind: "care_qa", started_by: ctx.userId }).select("id").single();
  const result = await ai(ctx, careQaMessages(question, articles), conv?.id ?? null);
  if (/NOT_COVERED/.test(result.text)) return json({ answer: T.notCovered, sources: [], route: "not_covered" });
  const { text, used } = parseCitations(result.text, articles);
  return json({ answer: text, sources: sources(used), route });
}

async function companionChat(ctx: Ctx): Promise<Response> {
  const message = typeof ctx.body.message === "string" ? ctx.body.message.trim().slice(0, MAX_MESSAGE) : "";
  if (!message) throw new Friendly(400, en.app.required);
  const { data: settings } = await ctx.admin.from("companion_settings").select("tiles, calm_message").eq("circle_id", ctx.circleId).single();
  if ((settings?.tiles as Record<string, boolean> | undefined)?.talk !== true) throw new Friendly(403, T.off);

  let conversationId = typeof ctx.body.conversation_id === "string" && UUID.test(ctx.body.conversation_id) ? ctx.body.conversation_id : null;
  if (conversationId) {
    const { data: c } = await ctx.admin.from("ai_conversations").select("circle_id").eq("id", conversationId).maybeSingle();
    if (c?.circle_id !== ctx.circleId) conversationId = null;
  }
  if (!conversationId) {
    const { data: c } = await ctx.admin.from("ai_conversations").insert({ circle_id: ctx.circleId, kind: "companion_chat", started_by: ctx.userId }).select("id").single();
    conversationId = c?.id ?? null;
  }

  // Safety first, without the model: distress and medicine questions go straight to people.
  if (detectDistress(message) || mentionsMedicine(message)) {
    const distress = detectDistress(message);
    await log(ctx, { role: "user", content: message, conversationId });
    await ctx.admin.rpc("raise_alert", { p_circle: ctx.circleId, p_kind: distress ? "distress" : "help", p_note: message.slice(0, 200) });
    if (distress && conversationId) await ctx.admin.from("ai_conversations").update({ distress_flag: true }).eq("id", conversationId);
    const reply = distress ? settings?.calm_message?.trim() || T.calmReply : T.medicineReply;
    await log(ctx, { role: "assistant", content: reply, conversationId });
    return json({ reply, conversation_id: conversationId, distress });
  }

  const facts = await loadFacts(ctx.admin, ctx.circleId);
  const { data: history } = await ctx.admin
    .from("ai_messages")
    .select("role, content")
    .eq("conversation_id", conversationId)
    .in("role", ["user", "assistant"])
    .neq("content", "")
    .order("created_at", { ascending: false })
    .limit(HISTORY);
  const messages: ChatMessage[] = [
    { role: "system", content: companionSystemPrompt(facts) },
    ...((history ?? []) as ChatMessage[]).reverse(),
    { role: "user", content: message },
  ];
  const result = await ai(ctx, messages, conversationId, (text) => {
    const checked = checkCompanionReply(text);
    return checked.ok && checked.text ? checked.text : T.gentleFallback;
  });
  return json({ reply: result.text, conversation_id: conversationId, distress: false });
}

const HANDLERS: Record<Task, (ctx: Ctx) => Promise<Response>> = {
  caption,
  story_draft: storyDraft,
  diary_summary: diarySummary,
  care_qa: careQa,
  companion_chat: companionChat,
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return fail(405, T.unavailable);
  const body = await readJson(req);
  const task = body.task;
  const circleId = typeof body.circle_id === "string" ? body.circle_id : "";
  if (!isTask(task) || !UUID.test(circleId)) return fail(400, T.unavailable);

  const caller = await callerMember(req, circleId);
  if (!caller) return fail(403, en.app.notAllowed);
  const admin = adminClient();
  const { data: flag } = await admin.from("feature_flags").select("enabled").eq("circle_id", circleId).eq("module", "ai").maybeSingle();
  if (flag?.enabled === false) return fail(403, T.off, { code: "off" });

  try {
    return await HANDLERS[task]({ req, body, task, circleId, userId: caller.userId, member: caller.member, admin });
  } catch (e) {
    if (e instanceof Friendly) return fail(e.status, e.message);
    console.error(`ai ${task} crashed: ${e instanceof Error ? e.message : String(e)}`);
    return fail(500, T.unavailable);
  }
});
