"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import {
  Bell,
  BookOpen,
  CalendarDays,
  ClipboardList,
  FileText,
  HeartPulse,
  Home,
  Inbox,
  LayoutDashboard,
  LogOut,
  Menu,
  MessagesSquare,
  Moon,
  NotebookPen,
  Phone,
  Pill,
  ScrollText,
  Settings,
  ShieldAlert,
  Smile,
  Sun,
  Tablet,
  UserRound,
  Users,
  X,
  type LucideIcon,
} from "lucide-react";
import { useCircle } from "@/lib/circle/context";
import { visibleNav, type NavKey } from "@/lib/permissions";
import { getSupabase } from "@/lib/supabase/client";
import { isPreviewCircle } from "@/lib/preview";
import { Logo } from "@/components/logo";
import { cx } from "@/components/ui";
import { t, tDynamic, type TKey } from "@/i18n";

const NAV: Record<NavKey, { href: string; icon: LucideIcon; label: TKey }> = {
  dashboard: { href: "dashboard", icon: LayoutDashboard, label: "nav.dashboard" },
  profile: { href: "profile", icon: UserRound, label: "nav.profile" },
  inbox: { href: "inbox", icon: Inbox, label: "nav.inbox" },
  companion: { href: "companion", icon: Tablet, label: "nav.companion" },
  schedule: { href: "schedule", icon: CalendarDays, label: "nav.schedule" },
  medicines: { href: "medicines", icon: Pill, label: "nav.medicines" },
  diary: { href: "diary", icon: NotebookPen, label: "nav.diary" },
  doctor: { href: "doctor", icon: FileText, label: "nav.doctor" },
  weekly: { href: "weekly", icon: ClipboardList, label: "nav.weekly" },
  wellbeing: { href: "wellbeing", icon: Smile, label: "nav.wellbeing" },
  guidance: { href: "guidance", icon: BookOpen, label: "nav.guidance" },
  contacts: { href: "contacts", icon: Phone, label: "nav.contacts" },
  safety: { href: "safety", icon: ShieldAlert, label: "nav.safety" },
  members: { href: "members", icon: Users, label: "nav.members" },
  settings: { href: "settings", icon: Settings, label: "nav.settings" },
  audit: { href: "audit", icon: ScrollText, label: "nav.audit" },
  transcripts: { href: "transcripts", icon: MessagesSquare, label: "nav.transcripts" },
};

function readTheme(): boolean {
  if (typeof document === "undefined") return false;
  const explicit = document.documentElement.dataset.theme;
  return explicit ? explicit === "dark" : window.matchMedia("(prefers-color-scheme: dark)").matches;
}

function ThemeToggle() {
  const [dark, setDark] = useState(false);
  useEffect(() => {
    const update = () => setDark(readTheme());
    update();
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);
  function toggle() {
    const next = dark ? "light" : "dark";
    document.documentElement.dataset.theme = next;
    try {
      localStorage.setItem("ndini.theme", next);
    } catch {
      // Storage can be blocked. The theme still changes for this visit.
    }
    setDark(!dark);
  }
  return (
    <button
      type="button"
      onClick={toggle}
      className="inline-flex min-h-10 items-center gap-2 rounded-lg px-3 text-sm font-semibold hover:bg-surface-2"
      aria-label={`${t("app.theme")}: ${dark ? t("app.themeDark") : t("app.themeLight")}`}
    >
      {dark ? <Moon aria-hidden className="size-5" /> : <Sun aria-hidden className="size-5" />}
      <span className="hidden sm:inline">{dark ? t("app.themeDark") : t("app.themeLight")}</span>
    </button>
  );
}

function NotificationsLink() {
  const { userId } = useCircle();
  const [unread, setUnread] = useState(0);
  useEffect(() => {
    let active = true;
    void getSupabase()
      .from("notifications")
      .select("id", { count: "exact", head: true })
      .eq("user_id", userId)
      .is("read_at", null)
      .then(({ count }) => {
        if (active) setUnread(count ?? 0);
      });
    return () => {
      active = false;
    };
  }, [userId]);
  return (
    <Link href="/notifications" className="relative inline-flex min-h-10 items-center gap-2 rounded-lg px-3 text-sm font-semibold hover:bg-surface-2">
      <Bell aria-hidden className="size-5" />
      <span className="hidden sm:inline">{t("nav.notifications")}</span>
      {unread > 0 ? (
        <span className="rounded-full bg-accent px-2 text-xs font-bold text-white dark:text-black">
          {unread}
          <span className="sr-only"> {t("nav.notifications")}</span>
        </span>
      ) : null}
    </Link>
  );
}

export function WorkspaceShell({ children }: { children: ReactNode }) {
  const { circle, member, flags, personName } = useCircle();
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const base = `/c/${circle.id}`;
  const isPreview = isPreviewCircle(circle.id);
  const items: NavKey[] = isPreview ? ["dashboard"] : visibleNav(member, flags);
  const roleLabel = tDynamic(`roles.${member.role}`);

  async function signOut() {
    await getSupabase().auth.signOut();
    router.replace("/login");
    router.refresh();
  }

  const nav = (
    <nav aria-label={t("app.menu")} className="flex flex-col gap-0.5">
      {items.map((key) => {
        const item = NAV[key];
        const href = `${base}/${item.href}`;
        const active = pathname === href || pathname.startsWith(`${href}/`);
        const Icon = item.icon;
        return (
          <Link
            key={key}
            href={href}
            onClick={() => setOpen(false)}
            aria-current={active ? "page" : undefined}
            className={cx(
              "flex min-h-11 items-center gap-3 rounded-lg px-3 font-semibold",
              active ? "bg-primary-soft text-primary" : "text-ink hover:bg-surface-2",
            )}
          >
            <Icon aria-hidden className="size-5 shrink-0" />
            {t(item.label)}
          </Link>
        );
      })}
    </nav>
  );

  return (
    <div className="min-h-dvh">
      <header className="no-print sticky top-0 z-30 border-b border-line bg-surface/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center gap-2 px-3 py-2 sm:px-5">
          <button
            type="button"
            className="inline-flex min-h-11 items-center gap-2 rounded-lg px-2 font-semibold lg:hidden"
            onClick={() => setOpen(true)}
            aria-expanded={open}
            aria-controls="mobile-nav"
          >
            <Menu aria-hidden className="size-6" />
            <span className="sr-only">{t("app.menu")}</span>
          </button>
          <Link href="/home" className="flex items-center gap-2 font-bold">
            <Logo className="size-8" />
            <span className="hidden sm:inline">{t("app.name")}</span>
          </Link>
          <span className="truncate text-muted" title={circle.name}>
            <span aria-hidden> / </span>
            {personName || circle.name}
          </span>
          <div className="ml-auto flex items-center gap-1">
            {!isPreview && flags.companion !== false ? (
              <Link
                href={`/companion?circle=${circle.id}`}
                className="inline-flex min-h-10 items-center gap-2 rounded-lg bg-primary px-3 text-sm font-semibold text-primary-ink hover:bg-primary-hover"
              >
                <Home aria-hidden className="size-5" />
                <span className="hidden md:inline">{t("nav.openCompanion")}</span>
              </Link>
            ) : null}
            {!isPreview ? <NotificationsLink /> : null}
            <ThemeToggle />
            {!isPreview ? <button type="button" onClick={signOut} className="inline-flex min-h-10 items-center gap-2 rounded-lg px-3 text-sm font-semibold hover:bg-surface-2">
              <LogOut aria-hidden className="size-5" />
              <span className="hidden sm:inline">{t("app.signOut")}</span>
            </button> : null}
          </div>
        </div>
      </header>

      {open ? (
        <div className="fixed inset-0 z-40 bg-black/40 lg:hidden" onClick={() => setOpen(false)}>
          <div id="mobile-nav" className="h-full w-72 max-w-[85vw] overflow-y-auto bg-surface p-3" onClick={(e) => e.stopPropagation()}>
            <div className="mb-2 flex items-center justify-between">
              <span className="flex items-center gap-2 px-2 font-bold">
                <HeartPulse aria-hidden className="size-5 text-primary" />
                {roleLabel}
              </span>
              <button type="button" onClick={() => setOpen(false)} className="inline-flex min-h-11 items-center rounded-lg px-3">
                <X aria-hidden className="size-6" />
                <span className="sr-only">{t("app.close")}</span>
              </button>
            </div>
            {nav}
          </div>
        </div>
      ) : null}

      <div className="mx-auto flex max-w-7xl gap-6 px-3 sm:px-5">
        <aside className="no-print sticky top-16 hidden h-[calc(100dvh-4rem)] w-60 shrink-0 overflow-y-auto py-5 lg:block">
          <p className="mb-3 flex items-center gap-2 px-3 text-sm font-semibold text-muted">
            <HeartPulse aria-hidden className="size-4" />
            {t("home.role", { role: roleLabel })}
          </p>
          {nav}
        </aside>
        <main id="main" className="min-w-0 flex-1 py-6">
          {isPreview ? <p className="mb-5 rounded-xl border border-line bg-surface p-4 text-muted">{t("preview.notice")}</p> : null}
          {children}
        </main>
      </div>
    </div>
  );
}
