"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Bell, Check, CheckCheck, ChevronLeft, Circle } from "lucide-react";
import { Badge, Button, EmptyState, LinkButton, Spinner } from "@/components/ui";
import { getSupabase } from "@/lib/supabase/client";
import { useLoad } from "@/lib/use-load";
import { notificationText } from "@/lib/notifications";
import { safeNext } from "@/lib/nav";
import { formatDateTime } from "@/lib/time";
import { t } from "@/i18n";

type Row = { id: string; type: string; data: Record<string, unknown>; url: string | null; read_at: string | null; created_at: string };

export default function NotificationsPage() {
  const [userId, setUserId] = useState<string | null>(null);
  useEffect(() => {
    void getSupabase()
      .auth.getUser()
      .then(({ data }) => setUserId(data.user?.id ?? null));
  }, []);

  const { data, loading, reload } = useLoad(async () => {
    if (!userId) return [] as Row[];
    const { data: rows, error } = await getSupabase().from("notifications").select("id, type, data, url, read_at, created_at").eq("user_id", userId).order("created_at", { ascending: false }).limit(100);
    if (error) throw error;
    return (rows ?? []) as Row[];
  }, [userId]);

  async function markRead(ids: string[]) {
    if (!ids.length) return;
    await getSupabase().from("notifications").update({ read_at: new Date().toISOString() }).in("id", ids);
    await reload();
  }

  const unread = (data ?? []).filter((n) => !n.read_at);

  return (
    <main className="mx-auto flex max-w-3xl flex-col gap-5 px-5 py-8">
      <div>
        <LinkButton href="/home" variant="ghost" size="sm" icon={ChevronLeft}>
          {t("app.back")}
        </LinkButton>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="flex items-center gap-2 text-3xl font-bold">
          <Bell aria-hidden className="size-7" /> {t("notifications.title")}
        </h1>
        {unread.length ? (
          <Button variant="secondary" icon={CheckCheck} onClick={() => void markRead(unread.map((n) => n.id))}>
            {t("notifications.markAllRead")}
          </Button>
        ) : null}
      </div>
      {loading || !userId ? (
        <Spinner />
      ) : !data?.length ? (
        <EmptyState>{t("notifications.none")}</EmptyState>
      ) : (
        <ul className="flex flex-col gap-3">
          {data.map((n) => {
            const text = notificationText(n.type, n.data);
            return (
              <li key={n.id} className={n.read_at ? "rounded-2xl border border-line bg-surface p-4" : "rounded-2xl border-2 border-primary bg-surface p-4"}>
                <div className="flex flex-wrap items-center gap-2">
                  {!n.read_at ? (
                    <Badge tone="info" icon={Circle}>
                      {t("notifications.unread")}
                    </Badge>
                  ) : null}
                  <span className="text-sm text-muted">{formatDateTime(n.created_at)}</span>
                </div>
                <p className="mt-1 text-lg font-bold">
                  {n.url ? (
                    <Link href={safeNext(n.url)} onClick={() => void markRead([n.id])} className="underline">
                      {text.title}
                    </Link>
                  ) : (
                    text.title
                  )}
                </p>
                <p>{text.body}</p>
                {!n.read_at ? (
                  <Button className="mt-2" size="sm" variant="ghost" icon={Check} onClick={() => void markRead([n.id])}>
                    {t("notifications.markRead")}
                  </Button>
                ) : null}
              </li>
            );
          })}
        </ul>
      )}
    </main>
  );
}
