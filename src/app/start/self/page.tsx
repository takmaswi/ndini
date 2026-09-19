import type { Metadata } from "next";
import { SelfSetup } from "./self-setup";
import { t } from "@/i18n";

export const metadata: Metadata = { title: t("self.title") };

export default function SelfSetupPage() {
  return (
    <main className="mx-auto max-w-2xl px-5 py-10">
      <SelfSetup />
    </main>
  );
}
