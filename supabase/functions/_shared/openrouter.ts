import { buildRequest, parseCompletion, type ChatMessage, type Completion, type ModelEnv, type Task } from "./ai-core.ts";

const DEFAULT_BASE = "https://openrouter.ai/api/v1";
const TIMEOUT_MS = 45_000;

/** One chat completion through OpenRouter. The key is read here and never leaves the server. */
export async function complete(task: Task, messages: ChatMessage[], env: ModelEnv): Promise<Completion> {
  const key = Deno.env.get("OPENROUTER_API_KEY");
  if (!key) throw new Error("not_configured");
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    // OPENROUTER_BASE_URL is only for tests against a local stand in.
    const base = (Deno.env.get("OPENROUTER_BASE_URL") || DEFAULT_BASE).replace(/\/$/, "");
    const res = await fetch(`${base}/chat/completions`, {
      method: "POST",
      signal: controller.signal,
      headers: {
        Authorization: `Bearer ${key}`,
        "Content-Type": "application/json",
        "HTTP-Referer": Deno.env.get("APP_URL") ?? "https://ndini.app",
        "X-Title": "Ndini",
      },
      body: JSON.stringify(buildRequest(task, messages, env)),
    });
    const body = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(`OpenRouter ${res.status}: ${(body as { error?: { message?: string } })?.error?.message ?? "request failed"}`);
    return parseCompletion(body);
  } finally {
    clearTimeout(timer);
  }
}
