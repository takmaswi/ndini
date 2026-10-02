import Link from "next/link";
import { redirect } from "next/navigation";
import { HeartHandshake, Music, Tablet } from "lucide-react";
import { Logo } from "@/components/logo";
import { t } from "@/i18n";
import { getUser } from "@/lib/supabase/server";
import { previewEnabled } from "@/lib/preview";
import { DemoLanding } from "@/components/demo/landing";
import "./demo/demo.css";

export default async function LandingPage() {
  if (previewEnabled) return <DemoLanding />;
  const { user } = previewEnabled ? { user: null } : await getUser();
  if (user) redirect("/home");

  const points = [
    { icon: Music, text: t("landing.point1") },
    { icon: HeartHandshake, text: t("landing.point2") },
    { icon: Tablet, text: t("landing.point3") },
  ];

  return (
    <main className="mx-auto flex min-h-dvh max-w-3xl flex-col justify-center gap-10 px-5 py-12">
      <div className="flex items-center gap-4">
        <Logo className="size-16" />
        <div>
          <h1 className="text-5xl font-bold tracking-tight">{t("landing.title")}</h1>
        </div>
      </div>
      <p className="max-w-2xl text-2xl leading-snug">{t("landing.lead")}</p>
      <ul className="grid gap-4 sm:grid-cols-3">
        {points.map(({ icon: Icon, text }) => (
          <li key={text} className="rounded-2xl border border-line bg-surface p-5">
            <Icon aria-hidden className="mb-3 size-7 text-primary" />
            <p>{text}</p>
          </li>
        ))}
      </ul>
      <div className="flex flex-wrap gap-3">
        <Link href={previewEnabled ? "/home" : "/start"} className="inline-flex min-h-14 items-center rounded-xl bg-primary px-7 text-lg font-semibold text-primary-ink hover:bg-primary-hover">
          {previewEnabled ? t("preview.open") : t("landing.start")}
        </Link>
        {!previewEnabled ? <Link href="/login" className="inline-flex min-h-14 items-center rounded-xl border border-line bg-surface px-7 text-lg font-semibold hover:bg-surface-2">
          {t("landing.signIn")}
        </Link> : null}
      </div>
    </main>
  );
}
