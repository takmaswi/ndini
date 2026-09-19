import type { Metadata } from "next";
import { CompanionApp } from "@/components/companion/companion-app";
import { t } from "@/i18n";

export const dynamic = "force-static";
export const metadata: Metadata = { title: t("nav.openCompanion") };

// A static shell: all content comes from the offline store, so it works without a network.
export default function CompanionPage() {
  return <CompanionApp />;
}
