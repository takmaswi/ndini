// Sends Web Push for new notifications. Called by a database trigger and by pg_cron every minute.
// Only the service role may call it. Without VAPID keys it does nothing and says so.
import webpush from "npm:web-push@3.6.7";
import { corsHeaders, json } from "../_shared/http.ts";
import { adminClient, isServiceCall } from "../_shared/clients.ts";
import { isUrgent, pushText } from "../_shared/notify-core.ts";

const BATCH = 100;
const MAX_AGE_MS = 24 * 60 * 60 * 1000;

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (!isServiceCall(req)) return json({ message: "Not allowed" }, 403);

  const publicKey = Deno.env.get("VAPID_PUBLIC_KEY");
  const privateKey = Deno.env.get("VAPID_PRIVATE_KEY");
  if (!publicKey || !privateKey) return json({ configured: false, sent: 0 });
  webpush.setVapidDetails(Deno.env.get("VAPID_SUBJECT") ?? "mailto:admin@example.com", publicKey, privateKey);

  const admin = adminClient();
  const { data: rows } = await admin
    .from("notifications")
    .select("id, user_id, type, data, url, created_at")
    .is("push_sent_at", null)
    .gte("created_at", new Date(Date.now() - MAX_AGE_MS).toISOString())
    .order("created_at")
    .limit(BATCH);
  if (!rows?.length) return json({ configured: true, sent: 0 });

  // Claim the rows first so overlapping runs do not send twice.
  const ids = rows.map((r) => r.id);
  const { data: claimed } = await admin.from("notifications").update({ push_sent_at: new Date().toISOString() }).in("id", ids).is("push_sent_at", null).select("id");
  const mine = new Set((claimed ?? []).map((r) => r.id));
  const todo = rows.filter((r) => mine.has(r.id));

  const userIds = [...new Set(todo.map((r) => r.user_id))];
  const { data: subs } = await admin.from("push_subscriptions").select("id, user_id, endpoint, p256dh, auth").in("user_id", userIds.length ? userIds : ["00000000-0000-0000-0000-000000000000"]);

  let sent = 0;
  const gone: string[] = [];
  for (const n of todo) {
    const text = pushText(n.type, (n.data ?? {}) as Record<string, unknown>);
    const payload = JSON.stringify({ title: text.title, body: text.body, url: n.url ?? "/home", tag: n.type, urgent: isUrgent(n.type) });
    for (const s of (subs ?? []).filter((x) => x.user_id === n.user_id)) {
      try {
        await webpush.sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, payload, { TTL: isUrgent(n.type) ? 3600 : 86400, urgency: isUrgent(n.type) ? "high" : "normal" });
        sent++;
      } catch (e) {
        const status = (e as { statusCode?: number }).statusCode;
        if (status === 404 || status === 410) gone.push(s.id);
        else console.error(`push failed: ${status ?? (e instanceof Error ? e.message : e)}`);
      }
    }
  }
  if (gone.length) await admin.from("push_subscriptions").delete().in("id", gone);
  return json({ configured: true, sent, removed: gone.length });
});
