"use client";

import { useState } from "react";
import { RefreshCw } from "lucide-react";
import { Button, Card, EmptyState, Notice, PageHeader, Spinner } from "@/components/ui";
import { Gate } from "@/components/workspace/gate";
import { useCircle } from "@/lib/circle/context";
import { getSupabase } from "@/lib/supabase/client";
import { useLoad } from "@/lib/use-load";
import { formatDayMonth } from "@/lib/time";
import { t } from "@/i18n";

export default function WeeklyPage() {
  const { circle, can } = useCircle();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  const { data, loading, reload } = useLoad(async () => {
    const { data: rows, error: loadError } = await getSupabase().from("weekly_updates").select("id, week_start, content, created_at").eq("circle_id", circle.id).order("week_start", { ascending: false }).limit(12);
    if (loadError) throw loadError;
    return rows ?? [];
  }, [circle.id]);

  async function generate() {
    setBusy(true);
    setError(false);
    const { error: fnError } = await getSupabase().functions.invoke("weekly-update", { body: { circle_id: circle.id } });
    setBusy(false);
    if (fnError) setError(true);
    await reload();
  }

  return (
    <Gate module="weekly_update" allow={can.seeHealth}>
      <div className="flex flex-col gap-4">
        <PageHeader
          title={t("weekly.title")}
          intro={t("weekly.intro")}
          actions={
            can.manage ? (
              <Button icon={RefreshCw} onClick={generate} busy={busy}>
                {t("weekly.generate")}
              </Button>
            ) : null
          }
        />
        {error ? <Notice tone="danger">{t("app.somethingWrong")}</Notice> : null}
        {loading || !data ? (
          <Spinner />
        ) : data.length === 0 ? (
          <EmptyState>{t("weekly.none")}</EmptyState>
        ) : (
          <ul className="flex flex-col gap-4">
            {data.map((u) => (
              <Card as="li" key={u.id}>
                <h2 className="mb-2 text-xl font-bold">{t("weekly.weekOf", { date: formatDayMonth(new Date(`${u.week_start}T12:00:00`)) })}</h2>
                <p className="whitespace-pre-line">{u.content}</p>
              </Card>
            ))}
          </ul>
        )}
      </div>
    </Gate>
  );
}
