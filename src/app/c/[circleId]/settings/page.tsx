"use client";

import { PageHeader } from "@/components/ui";
import { CircleDetails, DeleteCircle, ExportSettings, ModuleSettings } from "@/components/settings/circle-settings";
import { NotificationSettings } from "@/components/settings/notification-settings";
import { t } from "@/i18n";

export default function SettingsPage() {
  return (
    <div className="flex max-w-3xl flex-col gap-6">
      <PageHeader title={t("settings.title")} />
      <CircleDetails />
      <NotificationSettings />
      <ModuleSettings />
      <ExportSettings />
      <DeleteCircle />
    </div>
  );
}
