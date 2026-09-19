"use client";

import { AlarmClock, CheckCircle2, Clock, Hand, XCircle } from "lucide-react";
import { Badge } from "@/components/ui";
import type { DoseState } from "@/lib/medicines";
import { t } from "@/i18n";

/** Dose status always shows an icon and a word, never colour alone. */
export function DoseBadge({ state }: { state: DoseState }) {
  switch (state) {
    case "given":
      return (
        <Badge tone="success" icon={CheckCircle2}>
          {t("dashboard.given")}
        </Badge>
      );
    case "missed":
      return (
        <Badge tone="danger" icon={XCircle}>
          {t("dashboard.missed")}
        </Badge>
      );
    case "refused":
      return (
        <Badge tone="warning" icon={Hand}>
          {t("dashboard.refused")}
        </Badge>
      );
    case "late":
      return (
        <Badge tone="danger" icon={AlarmClock}>
          {t("dashboard.notLogged")}
        </Badge>
      );
    case "due":
      return (
        <Badge tone="info" icon={Clock}>
          {t("dashboard.due")}
        </Badge>
      );
    default:
      return (
        <Badge tone="neutral" icon={Clock}>
          {t("schedule.upcoming")}
        </Badge>
      );
  }
}
