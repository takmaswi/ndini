import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { LoginForm } from "./login-form";
import { safeNext } from "@/lib/nav";
import { Logo } from "@/components/logo";
import { t } from "@/i18n";
import { previewEnabled } from "@/lib/preview";

export const metadata: Metadata = { title: t("auth.title") };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string; error?: string }> }) {
  if (previewEnabled) redirect("/home");
  const params = await searchParams;
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center gap-6 px-5 py-10">
      <div className="flex items-center gap-3">
        <Logo className="size-12" />
        <h1 className="text-3xl font-bold">{t("auth.title")}</h1>
      </div>
      <LoginForm next={safeNext(params.next)} linkError={params.error === "link"} />
    </main>
  );
}
