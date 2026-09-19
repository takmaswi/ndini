"use client";

import { useCallback, useState } from "react";
import { PageHeader, SectionTitle } from "@/components/ui";
import { Gate } from "@/components/workspace/gate";
import { EmergencyCardEditor } from "@/components/safety/emergency-card-editor";
import { QrPanel } from "@/components/safety/qr-panel";
import { MissingPack } from "@/components/safety/missing-pack";
import { useCircle } from "@/lib/circle/context";
import { t } from "@/i18n";

export default function SafetyPage() {
  const { circle, can } = useCircle();
  const [token, setToken] = useState<string | null>(null);
  const showToken = useCallback((value: string) => setToken(value), []);
  return (
    <Gate module="safety" allow={can.seeSafety}>
      <div className="flex flex-col gap-6">
        <PageHeader title={t("safety.title")} />
        <section className="flex flex-col gap-3">
          <SectionTitle>{t("safety.card")}</SectionTitle>
          <div className="grid gap-4 lg:grid-cols-[1fr_auto]">
            <EmergencyCardEditor showToken={showToken} />
            {token && can.seeHealth ? <QrPanel circleId={circle.id} token={token} /> : null}
          </div>
        </section>
        <MissingPack />
      </div>
    </Gate>
  );
}
