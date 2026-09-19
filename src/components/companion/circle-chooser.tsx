"use client";

import { useEffect, useState } from "react";
import { getSupabase } from "@/lib/supabase/client";
import { t } from "@/i18n";

type Option = { id: string; name: string };

export function CircleChooser({ online, onChoose }: { online: boolean; onChoose: (id: string) => void }) {
  const [options, setOptions] = useState<Option[] | null>(null);
  const [signedOut, setSignedOut] = useState(false);

  useEffect(() => {
    if (!online) return;
    let active = true;
    void (async () => {
      const supabase = getSupabase();
      const { data: auth } = await supabase.auth.getUser();
      if (!auth.user) {
        if (active) setSignedOut(true);
        return;
      }
      const { data } = await supabase.from("circle_members").select("circles(id, name, persons(full_name, preferred_name))").eq("user_id", auth.user.id);
      const rows = (data ?? []) as unknown as Array<{ circles: { id: string; name: string; persons: { full_name: string; preferred_name: string | null } | null } | null }>;
      if (active) {
        setOptions(
          rows
            .filter((r) => r.circles)
            .map((r) => ({ id: r.circles!.id, name: r.circles!.persons?.preferred_name || r.circles!.persons?.full_name || r.circles!.name })),
        );
      }
    })();
    return () => {
      active = false;
    };
  }, [online]);

  return (
    <main className="companion flex min-h-dvh flex-col items-center justify-center gap-6 bg-bg p-6 text-ink">
      {!online ? <p className="text-center">{t("companion.notReady")}</p> : null}
      {signedOut ? (
        <a href="/login?next=/companion" className="rounded-2xl border-[3px] border-ink px-8 py-5 font-bold">
          {t("landing.signIn")}
        </a>
      ) : null}
      {options ? (
        <>
          <h1>{t("companion.chooseCircle")}</h1>
          <ul className="flex w-full max-w-xl flex-col gap-4">
            {options.map((o) => (
              <li key={o.id}>
                <button type="button" onClick={() => onChoose(o.id)} className="min-h-[88px] w-full rounded-2xl border-[3px] border-ink bg-surface px-6 font-bold">
                  {o.name}
                </button>
              </li>
            ))}
          </ul>
          {options.length === 0 ? (
            <a href="/start" className="underline">
              {t("home.newCircle")}
            </a>
          ) : null}
        </>
      ) : null}
    </main>
  );
}
