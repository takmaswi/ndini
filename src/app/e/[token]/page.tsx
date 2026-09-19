import type { Metadata } from "next";
import { AlertTriangle, Phone } from "lucide-react";
import { getServerSupabase } from "@/lib/supabase/server";
import { Logo } from "@/components/logo";
import { t } from "@/i18n";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: t("safety.publicTitle"), robots: { index: false, follow: false } };

type Card = { first_name: string; critical_notes: string | null; contacts: Array<{ name: string; relationship: string | null; phone: string }> };

export default async function EmergencyPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const valid = /^[A-Za-z0-9_-]{16,64}$/.test(token);
  let card: Card | null = null;
  if (valid) {
    const supabase = await getServerSupabase();
    const { data } = await supabase.rpc("get_emergency_card", { p_token: token });
    card = (data as Card | null) ?? null;
  }

  if (!card) {
    return (
      <main className="mx-auto flex min-h-dvh max-w-xl flex-col items-center justify-center gap-4 px-5 text-center">
        <Logo className="size-14" />
        <p className="text-2xl font-bold" data-testid="card-invalid">
          {t("safety.publicInvalid")}
        </p>
      </main>
    );
  }

  return (
    <main className="mx-auto flex min-h-dvh max-w-xl flex-col gap-6 px-5 py-8 text-xl">
      <header className="flex flex-col gap-2">
        <p className="flex items-center gap-2 text-lg font-semibold text-muted">
          <Logo className="size-8" /> {t("app.name")}
        </p>
        <h1 className="text-4xl font-bold" data-testid="card-name">
          {t("safety.publicTitle")}. {card.first_name}
        </h1>
        <p className="text-2xl">{t("safety.publicLive")}</p>
        <p>{t("safety.publicAsk")}</p>
      </header>
      <ul className="flex flex-col gap-3">
        {card.contacts.map((c) => (
          <li key={`${c.name}-${c.phone}`}>
            <a
              href={`tel:${c.phone.replace(/[^0-9+]/g, "")}`}
              className="flex min-h-20 items-center gap-4 rounded-2xl bg-primary px-5 py-3 font-bold text-primary-ink"
            >
              <Phone aria-hidden className="size-8 shrink-0" />
              <span className="flex flex-col">
                <span>{t("safety.publicCall", { name: c.name })}</span>
                <span className="text-base font-semibold opacity-90">
                  {c.relationship ? `${c.relationship}, ` : ""}
                  {c.phone}
                </span>
              </span>
            </a>
          </li>
        ))}
      </ul>
      {card.critical_notes ? (
        <section className="rounded-2xl border-2 border-danger p-5">
          <h2 className="mb-2 flex items-center gap-2 font-bold">
            <AlertTriangle aria-hidden className="size-6" /> {t("safety.publicNotes")}
          </h2>
          <p className="whitespace-pre-line">{card.critical_notes}</p>
        </section>
      ) : null}
    </main>
  );
}
