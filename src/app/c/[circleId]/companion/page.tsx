"use client";

import { useState } from "react";
import { Tablet } from "lucide-react";
import { LinkButton, PageHeader, Tabs } from "@/components/ui";
import { Gate } from "@/components/workspace/gate";
import { CompanionSettingsEditor } from "@/components/companion-controls/settings-editor";
import { ReminderList } from "@/components/companion-controls/reminder-list";
import { PlaylistManager } from "@/components/companion-controls/playlist-manager";
import { ActivityManager } from "@/components/companion-controls/activity-manager";
import { useCircle } from "@/lib/circle/context";
import { t } from "@/i18n";

type TabKey = "settings" | "reminders" | "music" | "activities";

export default function CompanionControlsPage() {
  const { can } = useCircle();
  const [tab, setTab] = useState<TabKey>("settings");
  return (
    <Gate module="companion" allow={can.manage}>
      <div className="flex flex-col gap-4">
        <PageHeader
          title={t("controls.title")}
          actions={
            <LinkButton href="/companion" icon={Tablet}>
              {t("nav.openCompanion")}
            </LinkButton>
          }
        />
        <Tabs<TabKey>
          label={t("controls.title")}
          value={tab}
          onChange={setTab}
          options={[
            { value: "settings", label: t("controls.tiles") },
            { value: "reminders", label: t("controls.reminders") },
            { value: "music", label: t("playlists.title") },
            { value: "activities", label: t("activitiesAdmin.title") },
          ]}
        />
        {tab === "settings" ? <CompanionSettingsEditor /> : null}
        {tab === "reminders" ? <ReminderList /> : null}
        {tab === "music" ? <PlaylistManager /> : null}
        {tab === "activities" ? <ActivityManager /> : null}
      </div>
    </Gate>
  );
}
