import Link from "next/link";
import { WifiOff } from "lucide-react";
import { t } from "@/i18n";

export const dynamic = "force-static";

export default function OfflinePage() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-lg flex-col items-center justify-center gap-5 p-6 text-center">
      <WifiOff aria-hidden className="size-14 text-primary" />
      <h1 className="text-3xl font-bold">{t("offline.title")}</h1>
      <p className="text-lg text-muted">{t("offline.text")}</p>
      <Link href="/companion" className="inline-flex min-h-14 items-center rounded-xl bg-primary px-6 text-lg font-semibold text-primary-ink">
        {t("offline.openCompanion")}
      </Link>
    </main>
  );
}
