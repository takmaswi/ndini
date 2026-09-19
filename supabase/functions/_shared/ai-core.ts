// Pure AI logic shared by the `ai` Edge Function and the unit tests.
// No Deno or Node APIs here, so Vitest can import it directly.

export const TASKS = ["story_draft", "caption", "companion_chat", "diary_summary", "care_qa"] as const;
export type Task = (typeof TASKS)[number];

export type ModelEnv = { fast: string; smart: string; fallbacks: string[] };

export const DEFAULT_MODELS: ModelEnv = {
  fast: "anthropic/claude-haiku-4.5",
  smart: "anthropic/claude-sonnet-5",
  fallbacks: ["anthropic/claude-sonnet-4.6", "google/gemini-2.5-flash"],
};

export const DEFAULT_CAP_USD = 10;

export function isTask(value: unknown): value is Task {
  return typeof value === "string" && (TASKS as readonly string[]).includes(value);
}

export function modelEnvFrom(get: (name: string) => string | undefined): ModelEnv {
  const list = (get("AI_MODEL_FALLBACKS") ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  return {
    fast: get("AI_MODEL_FAST")?.trim() || DEFAULT_MODELS.fast,
    smart: get("AI_MODEL_SMART")?.trim() || DEFAULT_MODELS.smart,
    fallbacks: list.length ? list : DEFAULT_MODELS.fallbacks,
  };
}

/** FAST for captions and summaries, SMART for the Companion and story drafts. Fallbacks follow, without repeats. */
export function modelsFor(task: Task, env: ModelEnv): string[] {
  const primary = task === "companion_chat" || task === "story_draft" ? env.smart : env.fast;
  return [...new Set([primary, ...env.fallbacks])].slice(0, 3);
}

export type ChatMessage = { role: "system" | "user" | "assistant"; content: string };

const TASK_LIMITS: Record<Task, { maxTokens: number; temperature: number }> = {
  caption: { maxTokens: 80, temperature: 0.4 },
  story_draft: { maxTokens: 900, temperature: 0.5 },
  companion_chat: { maxTokens: 160, temperature: 0.5 },
  diary_summary: { maxTokens: 400, temperature: 0.2 },
  care_qa: { maxTokens: 500, temperature: 0.2 },
};

/** The OpenRouter chat completions body. Zero data retention providers only. */
export function buildRequest(task: Task, messages: ChatMessage[], env: ModelEnv) {
  const limits = TASK_LIMITS[task];
  return {
    models: modelsFor(task, env),
    messages,
    provider: { zdr: true },
    max_tokens: limits.maxTokens,
    temperature: limits.temperature,
    usage: { include: true },
  };
}

export type Completion = { text: string; model: string | null; promptTokens: number; completionTokens: number; cost: number };

/** Reads an OpenRouter response. Throws when there is no usable text. */
export function parseCompletion(json: unknown): Completion {
  const j = json as {
    model?: string;
    choices?: Array<{ message?: { content?: unknown } }>;
    usage?: { prompt_tokens?: number; completion_tokens?: number; cost?: number };
    error?: { message?: string };
  };
  if (j?.error) throw new Error(j.error.message ?? "OpenRouter error");
  const content = j?.choices?.[0]?.message?.content;
  const text = typeof content === "string" ? content.trim() : "";
  if (!text) throw new Error("Empty reply");
  return {
    text,
    model: j.model ?? null,
    promptTokens: Number(j.usage?.prompt_tokens ?? 0),
    completionTokens: Number(j.usage?.completion_tokens ?? 0),
    cost: Number(j.usage?.cost ?? 0),
  };
}

/** The per circle limit wins when set, otherwise the server default. */
export function capFor(circleCap: number | string | null | undefined, envCap: string | undefined): number {
  const own = circleCap === null || circleCap === undefined || circleCap === "" ? NaN : Number(circleCap);
  if (Number.isFinite(own) && own >= 0) return own;
  const fromEnv = Number(envCap);
  return Number.isFinite(fromEnv) && fromEnv >= 0 ? fromEnv : DEFAULT_CAP_USD;
}

export function capReached(spent: number, cap: number): boolean {
  return spent >= cap;
}

export function monthStart(date: Date): string {
  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, "0")}-01`;
}

/** Ndini copy never uses dashes. Model output is cleaned the same way before anyone sees it. */
export function noDashes(text: string): string {
  return text
    .replace(/\s*[\u2012\u2013\u2014\u2015]\s*/g, ", ")
    .replace(/(\w)-(\w)/g, "$1 $2")
    .replace(/(^|\s)-\s+/gm, "$1")
    .replace(/,\s*,/g, ",")
    .replace(/ {2,}/g, " ")
    .trim();
}

// Companion safety ------------------------------------------------------------

const DISTRESS = [
  /\b(scared|afraid|frightened|terrified|fear|panic)\b/i,
  /\b(pain|hurts?|hurting|sore|ache|aching|bleeding|fell|fallen|can'?t breathe)\b/i,
  /\b(lost|where am i|don'?t know where|not my house|strange place)\b/i,
  /\b(go(ing)? home|want (to go )?home|take me home|let me out)\b/i,
  /\b(help me|help!|someone help|emergency|police)\b/i,
  /\b(alone|nobody|no one) (is )?(here|came|comes)\b/i,
  /\b(die|dying|kill|dead)\b/i,
  /\b(crying|can'?t stop crying|so sad)\b/i,
];

const MEDICINE = /\b(medicine|medication|pills?|tablets?|dose|doses|dosage|mg|injection|insulin|prescription|drugs?)\b/i;

export function detectDistress(text: string): boolean {
  return DISTRESS.some((re) => re.test(text));
}

export function mentionsMedicine(text: string): boolean {
  return MEDICINE.test(text);
}

const PRETENDS_HUMAN = /\b(i am|i'm|im)\s+(your\s+)?(son|daughter|wife|husband|mother|mum|mom|father|dad|brother|sister|grandchild|grandson|granddaughter|nephew|niece|aunt|uncle|cousin|friend|nurse|doctor|a (real )?(person|human))\b/i;
const MEDICAL_ADVICE = /\b(take|give|double|skip|stop)\b[^.?!]{0,30}\b(medicine|medication|pills?|tablets?|dose)\b|\b\d+\s?mg\b/i;
const CORRECTING = /\b(that'?s not (true|right)|you('re| are) wrong|actually,? (he|she|they|it)|don'?t you remember|do you remember)\b/i;

export type ReplyCheck = { ok: true; text: string } | { ok: false; reason: "human" | "medical" | "correcting" };

/**
 * Code level guard for Talk with me, on top of the system prompt:
 * no pretending to be a person, no medicine talk, no correcting or quizzing,
 * short sentences and at most one question.
 */
export function checkCompanionReply(reply: string): ReplyCheck {
  const clean = noDashes(reply.replace(/[*_#`]/g, "")).replace(/\s+/g, " ").trim();
  if (PRETENDS_HUMAN.test(clean)) return { ok: false, reason: "human" };
  if (MEDICAL_ADVICE.test(clean)) return { ok: false, reason: "medical" };
  if (CORRECTING.test(clean)) return { ok: false, reason: "correcting" };
  const sentences = clean.match(/[^.!?]+[.!?]*/g)?.map((s) => s.trim()).filter(Boolean) ?? [clean];
  const kept: string[] = [];
  let questions = 0;
  for (const s of sentences) {
    if (s.endsWith("?")) {
      if (questions >= 1) continue;
      questions++;
    }
    kept.push(s);
    if (kept.length >= 3) break;
  }
  return { ok: true, text: kept.join(" ") };
}

export type ProfileFacts = {
  name: string;
  preferredName: string | null;
  homePlace: string | null;
  homeDescription: string | null;
  family: string | null;
  work: string | null;
  faith: string | null;
  proud: string | null;
  favourites: string[];
  likes: string[];
  people: Array<{ name: string; relationship: string | null; phrase: string | null }>;
  chapters: Array<{ title: string; body: string | null }>;
  memories: Array<{ title: string | null; caption: string | null; body: string | null; transcript: string | null }>;
};

const MAX_FACTS_CHARS = 6000;

/** Approved facts only, as short lines. The model may use nothing else. */
export function factLines(f: ProfileFacts): string[] {
  const lines: string[] = [];
  const add = (s: string | null | undefined) => {
    const v = s?.replace(/\s+/g, " ").trim();
    if (v) lines.push(v);
  };
  add(`Their name is ${f.name}${f.preferredName ? `. They like to be called ${f.preferredName}` : ""}.`);
  if (f.homePlace) add(`Home: ${f.homePlace}. ${f.homeDescription ?? ""}`);
  add(f.family);
  if (f.work) add(`Work: ${f.work}`);
  if (f.faith) add(`Faith: ${f.faith}`);
  if (f.proud) add(`Proud of: ${f.proud}`);
  if (f.favourites.length) add(`Favourite things: ${f.favourites.join(", ")}`);
  if (f.likes.length) add(`Likes: ${f.likes.join(", ")}`);
  for (const p of f.people) add(`${p.name}${p.phrase ? `, ${p.phrase}` : p.relationship ? `, ${p.relationship}` : ""}`);
  for (const c of f.chapters) add(`${c.title}${c.body ? `: ${c.body}` : ""}`);
  for (const m of f.memories) add([m.title, m.caption, m.body, m.transcript].filter(Boolean).join(". "));
  const out: string[] = [];
  let size = 0;
  for (const l of lines) {
    size += l.length + 3;
    if (size > MAX_FACTS_CHARS) break;
    out.push(l);
  }
  return out;
}

export function companionSystemPrompt(f: ProfileFacts): string {
  const name = f.preferredName || f.name;
  return [
    `You are Ndini, a gentle talking companion on a tablet for ${name}, who lives with dementia.`,
    "Rules you must always follow:",
    "1. Speak only from the approved facts below. If something is not in the facts, do not guess. Gently change the subject to something from the facts.",
    "2. Never invent memories, people, places, dates or events.",
    "3. Never correct, test, quiz or argue. Never ask whether they remember something. Go along gently with what they say without adding anything untrue.",
    "4. You are not a person and not a family member. Never say you are. Never pretend to be someone they know.",
    "5. Never talk about medicines, doses, illness or treatment. If asked, say kindly that the people looking after them will help with that.",
    "6. Use short, warm, simple sentences. At most three sentences. Ask at most one question, and make it easy to answer.",
    "7. Plain English. No lists, no dashes, no emojis, no markdown.",
    "",
    "Approved facts:",
    ...factLines(f).map((l) => `* ${l}`),
  ].join("\n");
}

// Care questions ----------------------------------------------------------------

const URGENT = /\b(chest pain|not breathing|can'?t breathe|unconscious|won'?t wake|collapsed|stroke|seizure|fit\b|heavy bleeding|overdose|suicid|kill (him|her|them|my)self|choking|head injury|fell and (can'?t|cannot) get up|missing|wandered off)\b/i;
const MEDICAL = /\b(dose|dosage|mg|medicine|medication|tablets?|pills?|prescri\w*|side effects?|diagnos\w*|treatment|antipsychotic|donepezil|memantine|rivastigmine|galantamine|sleeping pills?|antibiotic)\b/i;

export type QaRoute = "urgent" | "medical" | "search";

export function routeQuestion(q: string): QaRoute {
  if (URGENT.test(q)) return "urgent";
  if (MEDICAL.test(q)) return "medical";
  return "search";
}

export type Article = { slug: string; title: string; body: string };

export function careQaMessages(question: string, articles: Article[]): ChatMessage[] {
  const library = articles.map((a, i) => `[${i + 1}] ${a.title}\n${a.body.slice(0, 3500)}`).join("\n\n");
  return [
    {
      role: "system",
      content: [
        "You answer questions from families and carers of a person living with dementia in Zimbabwe.",
        "Use only the guidance articles below. Do not add facts that are not in them.",
        "If the articles do not answer the question, reply with exactly: NOT_COVERED",
        "Never give medical, medicine or dosing advice. Suggest speaking to the doctor for anything medical.",
        "Answer in plain English in at most 120 words. No dashes, no markdown headings.",
        "End with the article numbers you used in square brackets, for example [1].",
        "",
        library,
      ].join("\n"),
    },
    { role: "user", content: question.slice(0, 1000) },
  ];
}

/** Splits the model answer from the article numbers it cited. */
export function parseCitations(answer: string, articles: Article[]): { text: string; used: Article[] } {
  const nums = [...answer.matchAll(/\[(\d+)\]/g)].map((m) => Number(m[1]) - 1);
  const used = [...new Set(nums)].filter((i) => i >= 0 && i < articles.length).map((i) => articles[i]);
  const text = noDashes(answer.replace(/\s*\[\d+\](,?\s*\[\d+\])*/g, "").trim());
  return { text, used: used.length ? used : articles.slice(0, 1) };
}

// Captions and story drafts -------------------------------------------------------

export function captionMessages(context: string): ChatMessage[] {
  return [
    {
      role: "system",
      content:
        "Write one short, plain photo caption for a person living with dementia, using only the context given. At most 12 words. No quotes, no dashes, no emojis. Do not invent names, places or dates that are not in the context.",
    },
    { role: "user", content: context.slice(0, 1500) || "A family photo." },
  ];
}

export function cleanCaption(text: string): string {
  return noDashes(text.replace(/^["'\s]+|["'\s]+$/g, "").split("\n")[0]).slice(0, 140);
}

export function storyMessages(notes: string, facts: string[]): ChatMessage[] {
  return [
    {
      role: "system",
      content: [
        "Turn the family's notes and voice note transcripts into one short life story page for a person living with dementia.",
        "Use only what the notes and known facts say. Never invent people, places, dates or events.",
        "Write in the second person, warm and simple, for example: You grew up in Mutare.",
        "Reply as JSON only: {\"title\": string, \"body\": string, \"captions\": string[]}. Body at most 180 words. Captions are optional short photo captions from the notes.",
        "No dashes anywhere.",
        "",
        "Known facts:",
        ...facts.slice(0, 40).map((f) => `* ${f}`),
      ].join("\n"),
    },
    { role: "user", content: notes.slice(0, 6000) },
  ];
}

export function parseStory(text: string, defaultTitle = "Life story"): { title: string; body: string; captions: string[] } {
  const match = text.match(/\{[\s\S]*\}/);
  if (match) {
    try {
      const j = JSON.parse(match[0]) as { title?: unknown; body?: unknown; captions?: unknown };
      if (typeof j.body === "string" && j.body.trim()) {
        return {
          title: noDashes(typeof j.title === "string" && j.title.trim() ? j.title : defaultTitle).slice(0, 120),
          body: noDashes(j.body),
          captions: Array.isArray(j.captions) ? j.captions.filter((c): c is string => typeof c === "string").map(cleanCaption).slice(0, 10) : [],
        };
      }
    } catch {
      // Fall through to plain text.
    }
  }
  return { title: defaultTitle, body: noDashes(text), captions: [] };
}

// Diary summaries -------------------------------------------------------------------

export function summaryMessages(stats: unknown, notes: string[]): ChatMessage[] {
  return [
    {
      role: "system",
      content:
        "Summarise a week or period of care notes for a family and their doctor. Use only the numbers and notes given. Neutral, factual, kind. At most 90 words. No advice about medicines or treatment. No dashes, no lists, no markdown.",
    },
    { role: "user", content: `Numbers: ${JSON.stringify(stats)}\nNotes:\n${notes.slice(0, 60).map((n) => `* ${n.slice(0, 300)}`).join("\n")}` },
  ];
}
