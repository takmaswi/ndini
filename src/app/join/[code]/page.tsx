import type { Metadata } from "next";
import { JoinForm } from "../join-form";
import { t } from "@/i18n";

export const metadata: Metadata = { title: t("join.title") };

export default async function JoinCodePage({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  return (
    <main className="mx-auto max-w-xl px-5 py-10">
      <h1 className="mb-6 text-3xl font-bold">{t("join.title")}</h1>
      <JoinForm initialCode={code.toUpperCase()} />
    </main>
  );
}
