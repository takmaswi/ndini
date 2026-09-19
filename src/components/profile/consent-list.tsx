"use client";

import { ShieldCheck } from "lucide-react";
import { EntityManager, type FieldDef } from "@/components/entity-manager";
import { useCircle } from "@/lib/circle/context";
import { formatDayMonth } from "@/lib/time";
import { t, tDynamic } from "@/i18n";

export function ConsentList() {
  const { circle, can, userId } = useCircle();
  const fields: FieldDef[] = [
    {
      name: "basis",
      label: t("wizardStart.consentTitle"),
      type: "select",
      required: true,
      defaultValue: "family_on_behalf",
      options: (["self", "family_on_behalf", "legal_curator"] as const).map((b) => ({ value: b, label: tDynamic(`profile.consentBasis.${b}`) })),
    },
    { name: "given_by_name", label: t("wizardStart.yourName"), type: "text", required: true },
    { name: "relationship", label: t("wizardStart.relationship"), type: "text" },
    { name: "method", label: t("wizardStart.consentHow"), type: "textarea", required: true, hint: t("wizardStart.consentHowHint") },
  ];
  return (
    <EntityManager
      table="consents"
      circleId={circle.id}
      fields={fields}
      title={t("profile.consents")}
      addLabel={t("profile.addConsent")}
      canEdit={can.manage}
      canUpdate={false}
      canDelete={can.isLead}
      extraInsert={{ given_by: userId }}
      order={{ column: "created_at", ascending: false }}
      renderItem={(row) => (
        <div className="flex gap-3">
          <ShieldCheck aria-hidden className="mt-1 size-5 shrink-0 text-primary" />
          <div>
            <p className="font-semibold">
              {t("profile.consentBy", {
                basis: tDynamic(`profile.consentBasis.${row.basis}`),
                name: String(row.given_by_name),
                date: formatDayMonth(new Date(String(row.created_at))),
              })}
            </p>
            <p className="text-muted">{String(row.method)}</p>
          </div>
        </div>
      )}
    />
  );
}
