"use client";

import { CheckCircle2, PauseCircle } from "lucide-react";
import { Badge, Notice } from "@/components/ui";
import { EntityManager, type FieldDef } from "@/components/entity-manager";
import { useCircle } from "@/lib/circle/context";
import { formatTimes } from "@/lib/time";
import { t } from "@/i18n";

export function medicineFields(): FieldDef[] {
  return [
    { name: "name", label: t("medicines.name"), type: "text", required: true },
    { name: "dose", label: t("medicines.dose"), type: "text", required: true, hint: t("medicines.doseHint") },
    { name: "form", label: t("medicines.form"), type: "text" },
    { name: "times", label: t("medicines.times"), type: "times", hint: t("medicines.timesHint") },
    { name: "instructions", label: t("medicines.instructions"), type: "textarea" },
    { name: "prescriber", label: t("medicines.prescriber"), type: "text" },
    { name: "start_date", label: t("medicines.startDate"), type: "date" },
    { name: "end_date", label: t("medicines.endDate"), type: "date" },
    { name: "active", label: t("medicines.active"), type: "checkbox", defaultValue: true },
  ];
}

export function MedicineList({ onChanged }: { onChanged?: () => void }) {
  const { circle, can } = useCircle();
  if (!can.seeHealth) return <Notice tone="warning">{t("medicines.hidden")}</Notice>;
  return (
    <div className="flex flex-col gap-4">
      <Notice tone="info">{t("medicines.notice")}</Notice>
      <EntityManager
        table="medications"
        circleId={circle.id}
        fields={medicineFields()}
        title={t("medicines.title")}
        addLabel={t("medicines.add")}
        canEdit={can.editMedicines}
        canDelete={can.isLead}
        order={{ column: "name", ascending: true }}
        onChanged={onChanged}
        columns={2}
        renderItem={(row) => (
          <div className="flex flex-col gap-1">
            <div className="flex flex-wrap items-center gap-2">
              <p className="text-lg font-bold">{String(row.name)}</p>
              {row.active ? (
                <Badge tone="success" icon={CheckCircle2}>
                  {t("medicines.active")}
                </Badge>
              ) : (
                <Badge tone="neutral" icon={PauseCircle}>
                  {t("medicines.stopped")}
                </Badge>
              )}
            </div>
            <p>{String(row.dose)}</p>
            {Array.isArray(row.times) && row.times.length ? <p className="text-muted">{formatTimes(row.times as string[])}</p> : null}
            {row.instructions ? <p className="text-sm text-muted">{String(row.instructions)}</p> : null}
          </div>
        )}
      />
    </div>
  );
}
