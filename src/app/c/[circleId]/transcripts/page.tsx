"use client";

import { AlertTriangle, MessagesSquare } from "lucide-react";
import { Badge, Card, EmptyState, PageHeader, Spinner } from "@/components/ui";
import { Gate } from "@/components/workspace/gate";
import { useCircle } from "@/lib/circle/context";
import { getSupabase } from "@/lib/supabase/client";
import { useLoad } from "@/lib/use-load";
import { formatDateTime } from "@/lib/time";
import { t } from "@/i18n";

type Conversation = { id: string; distress_flag: boolean; created_at: string };
type Message = { id: string; conversation_id: string; role: string; content: string; created_at: string };

export default function TranscriptsPage() {
  const { circle, can, personName } = useCircle();
  const { data, loading } = useLoad(async () => {
    const sb = getSupabase();
    const convs = await sb.from("ai_conversations").select("id, distress_flag, created_at").eq("circle_id", circle.id).eq("kind", "companion_chat").order("created_at", { ascending: false }).limit(30);
    if (convs.error) throw convs.error;
    const ids = (convs.data ?? []).map((c) => c.id);
    const msgs = ids.length
      ? await sb.from("ai_messages").select("id, conversation_id, role, content, created_at").in("conversation_id", ids).neq("role", "system").order("created_at")
      : { data: [] };
    return { convs: (convs.data ?? []) as Conversation[], msgs: (msgs.data ?? []) as Message[] };
  }, [circle.id]);

  return (
    <Gate module="ai" allow={can.isLead}>
      <div className="flex flex-col gap-4">
        <PageHeader title={t("ai.transcripts")} intro={t("ai.transcriptsHelp")} />
        {loading || !data ? (
          <Spinner />
        ) : data.convs.length === 0 ? (
          <EmptyState icon={MessagesSquare}>{t("ai.noTranscripts")}</EmptyState>
        ) : (
          <ul className="flex flex-col gap-4">
            {data.convs.map((c) => (
              <Card as="li" key={c.id} className="flex flex-col gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="font-bold">{formatDateTime(c.created_at)}</p>
                  {c.distress_flag ? (
                    <Badge tone="danger" icon={AlertTriangle}>
                      {t("ai.distress")}
                    </Badge>
                  ) : null}
                </div>
                <ol className="flex flex-col gap-2">
                  {data.msgs
                    .filter((m) => m.conversation_id === c.id)
                    .map((m) => (
                      <li key={m.id} className={m.role === "user" ? "rounded-xl bg-surface-2 p-3" : "rounded-xl border border-line p-3"}>
                        <p className="text-sm font-semibold">{m.role === "user" ? personName : t("app.name")}</p>
                        <p>{m.content}</p>
                      </li>
                    ))}
                </ol>
              </Card>
            ))}
          </ul>
        )}
      </div>
    </Gate>
  );
}
