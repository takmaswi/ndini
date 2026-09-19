"use client";

import Link from "next/link";
import { useState } from "react";
import { KeyRound, UserRoundPlus } from "lucide-react";
import { CircleStartForm } from "../circle-start-form";
import { t } from "@/i18n";

export function FriendStart() {
  const [starting, setStarting] = useState(false);
  if (starting) return <CircleStartForm path="friend" />;
  return (
    <section className="flex flex-col gap-6">
      <h1 className="text-3xl font-bold">{t("start.friendTitle")}</h1>
      <div className="grid gap-4 sm:grid-cols-2">
        <Link href="/join" className="flex min-h-40 flex-col gap-3 rounded-2xl border-2 border-line bg-surface p-6 hover:border-primary hover:bg-primary-soft">
          <KeyRound aria-hidden className="size-10 text-primary" />
          <span className="text-2xl font-bold">{t("wizardStart.friendJoin")}</span>
          <span className="text-muted">{t("wizardStart.friendJoinHelp")}</span>
        </Link>
        <button
          type="button"
          onClick={() => setStarting(true)}
          className="flex min-h-40 flex-col gap-3 rounded-2xl border-2 border-line bg-surface p-6 text-left hover:border-primary hover:bg-primary-soft"
        >
          <UserRoundPlus aria-hidden className="size-10 text-primary" />
          <span className="text-2xl font-bold">{t("wizardStart.friendStart")}</span>
          <span className="text-muted">{t("wizardStart.friendStartHelp")}</span>
        </button>
      </div>
    </section>
  );
}
