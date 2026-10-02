import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { fetchQuery } from "convex/nextjs";
import { Home, LayoutDashboard, Plus, UserPlus } from "lucide-react";
import { api } from "@convex/_generated/api";
import { Logo } from "@/components/logo";
import { SignOutButton } from "@/components/sign-out";
import { getUser } from "@/lib/supabase/server";
import { SETUP_SECTIONS, setupProgress, setupSectionsFor, type Role } from "@/lib/permissions";
import { PREVIEW_CIRCLE_ID, previewEnabled } from "@/lib/preview";
import { t, tDynamic } from "@/i18n";

export const metadata: Metadata = { title: "Home" };

type Row = {
  role: Role;
  health_access: boolean;
  can_manage: boolean;
  circles: { id: string; name: string; setup_progress: unknown; persons: { full_name: string; preferred_name: string | null } | null } | null;
};

export default async function HomePage() {
  if (previewEnabled) redirect("/demo");
  let rows: Row[];
  if (previewEnabled) {
    const demo = await fetchQuery(api.demo.get, {});
    rows = demo ? [{
      role: "lead",
      health_access: true,
      can_manage: true,
      circles: {
        id: PREVIEW_CIRCLE_ID,
        name: demo.name,
        setup_progress: Object.fromEntries(SETUP_SECTIONS.map((section) => [section, "done"])),
        persons: { full_name: demo.personName, preferred_name: demo.preferredName },
      },
    }] : [];
  } else {
    const { supabase, user } = await getUser();
    if (!user) redirect("/login?next=/home");
    const { data } = await supabase
      .from("circle_members")
      .select("role, health_access, can_manage, circles(id, name, setup_progress, persons(full_name, preferred_name))")
      .eq("user_id", user.id)
      .order("created_at");
    rows = (data ?? []) as unknown as Row[];
  }

  return (
    <main className="mx-auto max-w-4xl px-5 py-8">
      <header className="mb-8 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Logo className="size-11" />
          <h1 className="text-3xl font-bold">{t("home.title")}</h1>
        </div>
        {!previewEnabled ? <SignOutButton /> : null}
      </header>
      <p className="mb-6 text-muted">{t("home.intro")}</p>
      {previewEnabled ? <p className="mb-6 rounded-xl border border-line bg-surface p-4 text-muted">{t("preview.notice")}</p> : null}

      {rows.length === 0 ? <p className="mb-6 rounded-xl border border-dashed border-line p-5">{t("home.none")}</p> : null}

      <ul className="grid gap-4 sm:grid-cols-2">
        {rows.map((row) => {
          const c = row.circles;
          if (!c) return null;
          const name = c.persons?.preferred_name || c.persons?.full_name || c.name;
          const sections = setupSectionsFor(row);
          const progress = setupProgress((c.setup_progress ?? {}) as Record<string, "done" | "skipped">, sections);
          return (
            <li key={c.id} className="flex flex-col gap-4 rounded-2xl border border-line bg-surface p-5">
              <div>
                <h2 className="text-2xl font-bold">{name}</h2>
                <p className="text-muted">{t("home.role", { role: tDynamic(`roles.${row.role}`) })}</p>
              </div>
              <div className="flex flex-wrap gap-2">
                {!previewEnabled ? <Link
                  href={`/companion?circle=${c.id}`}
                  className="inline-flex min-h-12 items-center gap-2 rounded-xl bg-primary px-4 font-semibold text-primary-ink hover:bg-primary-hover"
                >
                  <Home aria-hidden className="size-5" />
                  {t("home.openCompanion")}
                </Link> : null}
                <Link
                  href={`/c/${c.id}/dashboard`}
                  className="inline-flex min-h-12 items-center gap-2 rounded-xl border border-line px-4 font-semibold hover:bg-surface-2"
                >
                  <LayoutDashboard aria-hidden className="size-5" />
                  {t("home.openWorkspace")}
                </Link>
              </div>
              {!progress.complete && sections.length > 0 ? (
                <Link href={`/c/${c.id}/setup`} className="font-semibold text-primary underline underline-offset-4">
                  {t("home.continueSetup")} ({t("wizard.progress", { done: progress.done, total: progress.total })})
                </Link>
              ) : null}
            </li>
          );
        })}
      </ul>

      {!previewEnabled ? <div className="mt-8 flex flex-wrap gap-3">
        <Link href="/start" className="inline-flex min-h-12 items-center gap-2 rounded-xl border border-line bg-surface px-4 font-semibold hover:bg-surface-2">
          <Plus aria-hidden className="size-5" />
          {t("home.newCircle")}
        </Link>
        <Link href="/join" className="inline-flex min-h-12 items-center gap-2 rounded-xl border border-line bg-surface px-4 font-semibold hover:bg-surface-2">
          <UserPlus aria-hidden className="size-5" />
          {t("home.join")}
        </Link>
      </div> : null}
    </main>
  );
}
