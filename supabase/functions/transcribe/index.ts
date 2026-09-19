// Voice note transcription with ElevenLabs Scribe. Optional: without ELEVENLABS_API_KEY it says so and
// the family types the transcript instead.
import { en } from "../_shared/i18n.ts";
import { corsHeaders, fail, json, readJson, UUID } from "../_shared/http.ts";
import { callerMember, userClient } from "../_shared/clients.ts";

const ENDPOINT = "https://api.elevenlabs.io/v1/speech-to-text";
const MAX_BYTES = 50 * 1024 * 1024;

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return fail(405, en.inbox.transcribeUnavailable);
  const body = await readJson(req);
  const circleId = typeof body.circle_id === "string" ? body.circle_id : "";
  const mediaId = typeof body.media_id === "string" ? body.media_id : "";
  if (!UUID.test(circleId) || !UUID.test(mediaId)) return fail(400, en.inbox.transcribeUnavailable);

  const caller = await callerMember(req, circleId);
  if (!caller || caller.member.role === "clinician") return fail(403, en.app.notAllowed);

  const key = Deno.env.get("ELEVENLABS_API_KEY");
  if (!key) return json({ configured: false, transcript: null });

  // Read the file as the caller, so storage policies decide access.
  const client = userClient(req);
  const { data: media } = await client.from("media").select("storage_path, mime_type, size_bytes, kind").eq("id", mediaId).eq("circle_id", circleId).maybeSingle();
  if (!media || media.kind !== "audio") return fail(404, en.inbox.transcribeUnavailable);
  if (Number(media.size_bytes ?? 0) > MAX_BYTES) return fail(413, en.inbox.fileTooBig);
  const { data: blob, error } = await client.storage.from("circle-media").download(media.storage_path);
  if (error || !blob) return fail(404, en.inbox.transcribeUnavailable);

  const form = new FormData();
  form.append("model_id", Deno.env.get("ELEVENLABS_MODEL") ?? "scribe_v1");
  form.append("file", new File([blob], media.storage_path.split("/").pop() ?? "voice", { type: media.mime_type ?? "audio/webm" }));
  const res = await fetch(ENDPOINT, { method: "POST", headers: { "xi-api-key": key }, body: form });
  if (!res.ok) {
    console.error(`transcribe failed: ${res.status}`);
    return json({ configured: true, transcript: null }, 502);
  }
  const out = (await res.json()) as { text?: string };
  return json({ configured: true, transcript: (out.text ?? "").trim() || null });
});
