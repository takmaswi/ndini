"use client";

import { Bell, BellOff } from "lucide-react";
import { Badge } from "@/components/ui";
import { EntityManager, type FieldDef } from "@/components/entity-manager";
import { useCircle } from "@/lib/circle/context";
import { formatTimes } from "@/lib/time";
import { t, tDynamic } from "@/i18n";

const KINDS = ["medicine", "water", "meal", "routine", "other"] as const;

function fields(): FieldDef[] {
  return [
    { name: "kind", label: t("controls.reminderKind"), type: "select", required: true, defaultValue: "routine", options: KINDS.map((k) => ({ value: k, label: tDynamic(`controls.reminderKinds.${k}`) })) },
    { name: "title", label: t("controls.reminderTitle"), type: "text", required: true },
    { name: "message", label: t("controls.reminderMessage"), type: "textarea" },
    { name: "times", label: t("controls.reminderTimes"), type: "times", required: true, hint: t("controls.reminderTimesHint") },
    { name: "days", label: t("controls.reminderDays"), type: "days" },
    { name: "audio_media_id", label: t("controls.reminderAudio"), type: "audio" },
    { name: "enabled", label: t("controls.reminderEnabled"), type: "checkbox", defaultValue: true },
  ];
}

export function ReminderList() {
  const { circle, can } = useCircle();
  return (
    <EntityManager
      table="reminders"
      circleId={circle.id}
      fields={fields()}
      title={t("controls.reminderList")}
      addLabel={t("controls.addReminder")}
      canEdit={can.logCare}
      canDelete={can.manage || can.editMedicines}
      order={{ column: "created_at", ascending: true }}
      columns={2}
      renderItem={(row) => (
        <div className="flex flex-col gap-1">
          <div className="flex flex-wrap items-center gap-2">
            <p className="text-lg font-bold">{String(row.title)}</p>
            {row.enabled ? (
              <Badge tone="success" icon={Bell}>
                {t("controls.reminderEnabled")}
              </Badge>
            ) : (
              <Badge tone="neutral" icon={BellOff}>
                {t("app.off")}
              </Badge>
            )}
          </div>
          <p className="text-muted">
            {tDynamic(`controls.reminderKinds.${String(row.kind)}`)}: {formatTimes(row.times as string[])}
          </p>
          {row.message ? <p>{String(row.message)}</p> : null}
        </div>
      )}
    />
  );
}
