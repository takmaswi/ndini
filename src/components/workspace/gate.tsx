"use client";

import type { ReactNode } from "react";
import { Lock, PowerOff } from "lucide-react";
import { Notice } from "@/components/ui";
import { useCircle } from "@/lib/circle/context";
import { isOn, type Module } from "@/lib/permissions";
import { t } from "@/i18n";

/** Shows the page only if the module is switched on and the member may use it. */
export function Gate({ module, allow = true, deniedText, children }: { module?: Module; allow?: boolean; deniedText?: string; children: ReactNode }) {
  const { flags } = useCircle();
  if (module && !isOn(flags, module)) {
    return (
      <Notice tone="neutral">
        <span className="flex items-center gap-2">
          <PowerOff aria-hidden className="size-4" /> {t("app.moduleOff")}
        </span>
      </Notice>
    );
  }
  if (!allow) {
    return (
      <Notice tone="warning">
        <span className="flex items-center gap-2">
          <Lock aria-hidden className="size-4" /> {deniedText ?? t("app.notAllowed")}
        </span>
      </Notice>
    );
  }
  return <>{children}</>;
}
