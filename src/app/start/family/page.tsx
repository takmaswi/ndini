import type { Metadata } from "next";
import { CircleStartForm } from "../circle-start-form";
import { t } from "@/i18n";

export const metadata: Metadata = { title: t("start.familyTitle") };

export default function FamilyStartPage() {
  return (
    <main className="mx-auto max-w-3xl px-5 py-10">
      <CircleStartForm path="family" />
    </main>
  );
}
