import type { Metadata } from "next";
import Link from "next/link";
import { HandHeart, Stethoscope, User, Users } from "lucide-react";
import { Logo } from "@/components/logo";
import { t } from "@/i18n";

export const metadata: Metadata = { title: t("start.title") };

const choices = [
  { href: "/start/self", icon: User, title: t("start.selfTitle"), help: t("start.selfHelp") },
  { href: "/start/family", icon: Users, title: t("start.familyTitle"), help: t("start.familyHelp") },
  { href: "/start/carer", icon: Stethoscope, title: t("start.carerTitle"), help: t("start.carerHelp") },
  { href: "/start/friend", icon: HandHeart, title: t("start.friendTitle"), help: t("start.friendHelp") },
];

export default function StartPage() {
  return (
    <main className="mx-auto max-w-4xl px-5 py-10">
      <div className="mb-8 flex items-center gap-3">
        <Logo className="size-12" />
        <div>
          <h1 className="text-4xl font-bold">{t("start.title")}</h1>
          <p className="text-lg text-muted">{t("start.intro")}</p>
        </div>
      </div>
      <ul className="grid gap-4 sm:grid-cols-2">
        {choices.map(({ href, icon: Icon, title, help }) => (
          <li key={href}>
            <Link
              href={href}
              className="flex h-full min-h-40 flex-col gap-3 rounded-2xl border-2 border-line bg-surface p-6 transition-colors hover:border-primary hover:bg-primary-soft"
            >
              <Icon aria-hidden className="size-10 text-primary" />
              <span className="text-2xl font-bold">{title}</span>
              <span className="text-muted">{help}</span>
            </Link>
          </li>
        ))}
      </ul>
    </main>
  );
}
