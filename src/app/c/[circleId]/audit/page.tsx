"use client";

import { useState } from "react";
import { Button, EmptyState, PageHeader, Spinner } from "@/components/ui";
import { Gate } from "@/components/workspace/gate";
import { useCircle } from "@/lib/circle/context";
import { getSupabase } from "@/lib/supabase/client";
import { useLoad } from "@/lib/use-load";
import { formatDateTime } from "@/lib/time";
import { t, tDynamic } from "@/i18n";

const PAGE = 50;

type Row = { id: number; actor_id: string | null; action: string; table_name: string; details: Record<string, unknown>; created_at: string };

export default function AuditPage() {
  const { circle, can } = useCircle();
  const [limit, setLimit] = useState(PAGE);
  const { data, loading } = useLoad(async () => {
    const sb = getSupabase();
    const [rows, members] = await Promise.all([
      sb.from("audit_log").select("id, actor_id, action, table_name, details, created_at").eq("circle_id", circle.id).order("created_at", { ascending: false }).limit(limit),
      sb.from("circle_members").select("user_id, display_name").eq("circle_id", circle.id),
    ]);
    if (rows.error) throw rows.error;
    return {
      rows: (rows.data ?? []) as Row[],
      names: Object.fromEntries((members.data ?? []).map((m) => [m.user_id, m.display_name ?? ""])) as Record<string, string>,
    };
  }, [circle.id, limit]);

  function who(row: Row, names: Record<string, string>): string {
    if (row.actor_id) return names[row.actor_id] || t("app.notSet");
    return row.details?.via === "public_page" ? t("audit.publicVisitor") : t("audit.system");
  }

  return (
    <Gate allow={can.isLead}>
      <div className="flex flex-col gap-4">
        <PageHeader title={t("audit.title")} intro={t("audit.intro")} />
        {loading && !data ? (
          <Spinner />
        ) : !data?.rows.length ? (
          <EmptyState>{t("app.empty")}</EmptyState>
        ) : (
          <div className="overflow-x-auto rounded-2xl border border-line bg-surface">
            <table className="w-full min-w-[640px] text-left">
              <thead className="border-b border-line">
                <tr>
                  <th scope="col" className="p-3">
                    {t("audit.when")}
                  </th>
                  <th scope="col" className="p-3">
                    {t("audit.who")}
                  </th>
                  <th scope="col" className="p-3">
                    {t("audit.what")}
                  </th>
                  <th scope="col" className="p-3">
                    {t("audit.record")}
                  </th>
                </tr>
              </thead>
              <tbody>
                {data.rows.map((row) => (
                  <tr key={row.id} className="border-b border-line last:border-0">
                    <td className="p-3 whitespace-nowrap">{formatDateTime(row.created_at)}</td>
                    <td className="p-3">{who(row, data.names)}</td>
                    <td className="p-3">{tDynamic(`audit.actions.${row.action}`, undefined, row.action)}</td>
                    <td className="p-3">{tDynamic(`audit.tables.${row.table_name}`, undefined, row.table_name)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {data && data.rows.length >= limit ? (
          <div>
            <Button variant="secondary" onClick={() => setLimit(limit + PAGE)} busy={loading}>
              {t("app.more")}
            </Button>
          </div>
        ) : null}
      </div>
    </Gate>
  );
}
