"use client";

import { useEffect, useState } from "react";
import { HeartHandshake, Phone, Save } from "lucide-react";
import { Button, Card, Notice, PageHeader, SectionTitle, Spinner } from "@/components/ui";
import { Gate } from "@/components/workspace/gate";
import { useCircle } from "@/lib/circle/context";
import { getSupabase } from "@/lib/supabase/client";
import { useLoad } from "@/lib/use-load";
import { isHighStrain, wellbeingTotal, WELLBEING_MAX } from "@/lib/wellbeing";
import { formatDayMonth, isoDate, startOfWeek } from "@/lib/time";
import { t, tDynamic, tList } from "@/i18n";

type Checkin = { id: string; week_start: string; answers: number[]; total: number; shared: boolean };

function SupportContacts() {
  const { data } = useLoad(async () => {
    const { data: rows } = await getSupabase().from("directory_contacts").select("id, name, description, phones").is("circle_id", null).order("sort_order");
    return rows ?? [];
  }, []);
  if (!data?.length) return null;
  return (
    <div className="flex flex-col gap-2">
      <p className="font-semibold">{t("wellbeing.links")}</p>
      <ul className="flex flex-col gap-2">
        {data.map((c) => (
          <li key={c.id} className="rounded-xl border border-line p-3">
            <p className="font-semibold">{c.name}</p>
            {c.description ? <p className="text-sm text-muted">{c.description}</p> : null}
            <div className="mt-1 flex flex-wrap gap-2">
              {(c.phones ?? []).map((p: string) => (
                <a key={p} href={`tel:${p.replace(/[^0-9+]/g, "")}`} className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-line px-3 font-semibold hover:bg-surface-2">
                  <Phone aria-hidden className="size-4" /> {p}
                </a>
              ))}
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default function WellbeingPage() {
  const { circle, userId, member } = useCircle();
  const questions = tList("wellbeing.questions");
  const weekStart = isoDate(startOfWeek(new Date()));
  const [answers, setAnswers] = useState<Array<number | null>>(() => questions.map(() => null));
  const [shared, setShared] = useState(false);
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState<number[] | null>(null);
  const [error, setError] = useState(false);

  const { data, loading, reload } = useLoad(async () => {
    const { data: rows, error: loadError } = await getSupabase()
      .from("wellbeing_checkins")
      .select("id, week_start, answers, total, shared")
      .eq("circle_id", circle.id)
      .eq("user_id", userId)
      .order("week_start", { ascending: false })
      .limit(12);
    if (loadError) throw loadError;
    return (rows ?? []) as Checkin[];
  }, [circle.id, userId]);

  const current = data?.find((c) => c.week_start === weekStart) ?? null;
  useEffect(() => {
    if (!current) return;
    // Prefill with this week's answers so the check in can be updated.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setAnswers(current.answers);
    setShared(current.shared);
  }, [current]);

  async function submit() {
    if (answers.some((a) => a === null)) return;
    const values = answers as number[];
    setBusy(true);
    setError(false);
    const { error: saveError } = await getSupabase()
      .from("wellbeing_checkins")
      .upsert({ circle_id: circle.id, user_id: userId, week_start: weekStart, answers: values, total: wellbeingTotal(values), shared }, { onConflict: "circle_id,user_id,week_start" });
    setBusy(false);
    if (saveError) {
      setError(true);
      return;
    }
    setSaved(values);
    await reload();
  }

  return (
    <Gate module="wellbeing" allow={member.role !== "clinician"}>
      <div className="flex flex-col gap-4">
        <PageHeader title={t("wellbeing.title")} intro={t("wellbeing.intro")} />
        {loading ? (
          <Spinner />
        ) : (
          <Card className="flex max-w-3xl flex-col gap-5">
            {current ? <Notice tone="info">{t("wellbeing.alreadyDone")}</Notice> : null}
            {questions.map((q, i) => (
              <fieldset key={q} className="flex flex-col gap-2">
                <legend className="mb-1 font-semibold">{q}</legend>
                <div className="flex flex-wrap gap-2">
                  {Array.from({ length: WELLBEING_MAX + 1 }, (_, v) => (
                    <label key={v} className="flex min-h-11 cursor-pointer items-center gap-2 rounded-xl border border-line px-3 has-[:checked]:border-primary has-[:checked]:bg-surface-2">
                      <input
                        type="radio"
                        name={`q${i}`}
                        className="size-5 accent-[var(--primary)]"
                        checked={answers[i] === v}
                        onChange={() => setAnswers(answers.map((a, j) => (j === i ? v : a)))}
                      />
                      {tDynamic(`wellbeing.scale.${v}`)}
                    </label>
                  ))}
                </div>
              </fieldset>
            ))}
            <label className="flex min-h-11 items-center gap-3 font-semibold">
              <input type="checkbox" className="size-5 accent-[var(--primary)]" checked={shared} onChange={(e) => setShared(e.target.checked)} />
              {t("wellbeing.share")}
            </label>
            {error ? <Notice tone="danger">{t("app.somethingWrong")}</Notice> : null}
            <div>
              <Button icon={Save} onClick={submit} busy={busy} disabled={answers.some((a) => a === null)}>
                {t("wellbeing.submit")}
              </Button>
            </div>
            {saved ? (
              isHighStrain(saved) ? (
                <div className="flex flex-col gap-3 rounded-2xl border-2 border-accent p-4" role="status">
                  <p className="flex items-center gap-2 text-lg font-bold">
                    <HeartHandshake aria-hidden className="size-6" /> {t("wellbeing.highTitle")}
                  </p>
                  <p>{t("wellbeing.highText")}</p>
                  <SupportContacts />
                </div>
              ) : (
                <Notice tone="success">{t("wellbeing.lowText")}</Notice>
              )
            ) : null}
          </Card>
        )}
        {data && data.length > 0 ? (
          <Card>
            <SectionTitle>{t("wellbeing.history")}</SectionTitle>
            <ul className="flex flex-col gap-1">
              {data.map((c) => (
                <li key={c.id} className="flex flex-wrap gap-3">
                  <span className="font-semibold">{formatDayMonth(new Date(`${c.week_start}T12:00:00`))}</span>
                  <span>{t("wellbeing.score", { score: c.total })}</span>
                </li>
              ))}
            </ul>
          </Card>
        ) : null}
      </div>
    </Gate>
  );
}
