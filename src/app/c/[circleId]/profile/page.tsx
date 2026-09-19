"use client";

import { useState } from "react";
import { FileDown } from "lucide-react";
import { Card, PageHeader, Tabs } from "@/components/ui";
import { IdentityEditor } from "@/components/profile/identity-editor";
import { ChaptersEditor, HealthEditor, LikesEditor, MoodsEditor, PeopleEditor, RoutineEditor } from "@/components/profile/editors";
import { ConsentList } from "@/components/profile/consent-list";
import { useCircle } from "@/lib/circle/context";
import { t } from "@/i18n";

type TabKey = "identity" | "people" | "chapters" | "likes" | "routine" | "moods" | "health" | "consents";

export default function ProfilePage() {
  const { circle, can, personName } = useCircle();
  const [tab, setTab] = useState<TabKey>("identity");
  const tabs: Array<{ value: TabKey; label: string }> = [
    { value: "identity", label: t("wizard.sections.identity") },
    { value: "people", label: t("wizard.sections.people") },
    { value: "chapters", label: t("wizard.sections.chapters") },
    { value: "likes", label: t("wizard.sections.likes") },
    { value: "routine", label: t("wizard.sections.routine") },
    { value: "moods", label: t("wizard.sections.moods") },
    ...(can.seeHealth ? [{ value: "health" as const, label: t("health.title") }] : []),
    ...(can.isLead || can.editMedicines ? [{ value: "consents" as const, label: t("profile.consents") }] : []),
  ];

  return (
    <div className="flex flex-col gap-4">
      <PageHeader
        title={`${t("profile.title")}: ${personName}`}
        actions={
          can.seeCare ? (
            <a
              href={`/api/c/${circle.id}/pdf/handover`}
              className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-line bg-surface px-4 font-semibold hover:bg-surface-2"
            >
              <FileDown aria-hidden className="size-5" />
              {t("profile.handover")}
            </a>
          ) : null
        }
      />
      {can.seeCare ? (
        <Card className="text-muted">
          <p>{t("profile.handoverHelp")}</p>
        </Card>
      ) : null}
      <Tabs<TabKey> label={t("profile.title")} value={tab} onChange={setTab} options={tabs} />
      {tab === "identity" ? <IdentityEditor /> : null}
      {tab === "people" ? <PeopleEditor /> : null}
      {tab === "chapters" ? <ChaptersEditor /> : null}
      {tab === "likes" ? <LikesEditor /> : null}
      {tab === "routine" ? <RoutineEditor /> : null}
      {tab === "moods" ? <MoodsEditor /> : null}
      {tab === "health" ? <HealthEditor /> : null}
      {tab === "consents" ? <ConsentList /> : null}
    </div>
  );
}
