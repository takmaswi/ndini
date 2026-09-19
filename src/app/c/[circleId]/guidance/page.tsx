"use client";

import Link from "next/link";
import { useState } from "react";
import { BookOpen, MessageCircleQuestion, Search } from "lucide-react";
import { Button, Card, EmptyState, Field, Input, Notice, PageHeader, Spinner, Textarea } from "@/components/ui";
import { Gate } from "@/components/workspace/gate";
import { useCircle } from "@/lib/circle/context";
import { getSupabase } from "@/lib/supabase/client";
import { useLoad } from "@/lib/use-load";
import { callAi } from "@/lib/ai-client";
import { messages, t, tDynamic } from "@/i18n";

type Article = { id: string; slug: string; category: string; title: string; summary: string };
type Answer = { answer: string; sources: Array<{ slug: string; title: string }> };

function AskBox() {
  const { circle, flags } = useCircle();
  const [question, setQuestion] = useState("");
  const [busy, setBusy] = useState(false);
  const [answer, setAnswer] = useState<Answer | null>(null);
  const [error, setError] = useState<string | null>(null);
  const aiOn = flags.ai !== false;

  async function ask() {
    setBusy(true);
    setError(null);
    setAnswer(null);
    const res = await callAi<Answer>("care_qa", { circle_id: circle.id, question });
    setBusy(false);
    if (res.ok) setAnswer(res.data);
    else setError(res.message);
  }

  return (
    <Card className="flex flex-col gap-3">
      <h2 className="flex items-center gap-2 text-xl font-bold">
        <MessageCircleQuestion aria-hidden className="size-6" /> {t("guidance.ask")}
      </h2>
      <p className="text-muted">{t("guidance.askHelp")}</p>
      {!aiOn ? (
        <Notice tone="neutral">{t("guidance.aiOff")}</Notice>
      ) : (
        <>
          <Field label={t("guidance.ask")} htmlFor="qa">
            <Textarea id="qa" rows={2} placeholder={t("guidance.askPlaceholder")} value={question} onChange={(e) => setQuestion(e.target.value)} />
          </Field>
          <div>
            <Button icon={Search} onClick={ask} busy={busy} disabled={question.trim().length < 3}>
              {busy ? t("guidance.asking") : t("guidance.askButton")}
            </Button>
          </div>
          {error ? <Notice tone="warning">{error}</Notice> : null}
          {answer ? (
            <div className="flex flex-col gap-2 rounded-xl bg-surface-2 p-4" role="status">
              <p className="whitespace-pre-line">{answer.answer}</p>
              {answer.sources?.length ? (
                <p className="text-sm">
                  {t("guidance.sources", { list: "" })}
                  {answer.sources.map((s, i) => (
                    <span key={s.slug}>
                      {i > 0 ? ", " : ""}
                      <Link className="font-semibold underline" href={`/c/${circle.id}/guidance/${s.slug}`}>
                        {s.title}
                      </Link>
                    </span>
                  ))}
                </p>
              ) : null}
              <p className="text-sm text-muted">{t("app.infoOnly")}</p>
            </div>
          ) : null}
        </>
      )}
    </Card>
  );
}

export default function GuidancePage() {
  const { circle } = useCircle();
  const [filter, setFilter] = useState("");
  const { data, loading } = useLoad(async () => {
    const { data: rows, error } = await getSupabase().from("guidance_articles").select("id, slug, category, title, summary").or(`circle_id.is.null,circle_id.eq.${circle.id}`).order("sort_order");
    if (error) throw error;
    return (rows ?? []) as Article[];
  }, [circle.id]);

  const q = filter.trim().toLowerCase();
  const shown = (data ?? []).filter((a) => !q || a.title.toLowerCase().includes(q) || a.summary.toLowerCase().includes(q));
  const categories = Object.keys(messages.guidance.categories).filter((c) => shown.some((a) => a.category === c));

  return (
    <Gate module="guidance">
      <div className="flex flex-col gap-6">
        <PageHeader title={t("guidance.title")} intro={t("guidance.intro")} />
        <AskBox />
        <Field label={t("app.search")} htmlFor="g-filter">
          <Input id="g-filter" type="search" value={filter} onChange={(e) => setFilter(e.target.value)} />
        </Field>
        {loading ? (
          <Spinner />
        ) : shown.length === 0 ? (
          <EmptyState>{t("app.empty")}</EmptyState>
        ) : (
          categories.map((cat) => (
            <section key={cat} className="flex flex-col gap-3">
              <h2 className="text-xl font-bold">{tDynamic(`guidance.categories.${cat}`)}</h2>
              <ul className="grid gap-3 md:grid-cols-2">
                {shown
                  .filter((a) => a.category === cat)
                  .map((a) => (
                    <li key={a.id}>
                      <Link href={`/c/${circle.id}/guidance/${a.slug}`} className="flex h-full flex-col gap-2 rounded-2xl border border-line bg-surface p-5 hover:bg-surface-2">
                        <span className="flex items-center gap-2 text-lg font-bold">
                          <BookOpen aria-hidden className="size-5 shrink-0" /> {a.title}
                        </span>
                        <span className="text-muted">{a.summary}</span>
                      </Link>
                    </li>
                  ))}
              </ul>
            </section>
          ))
        )}
      </div>
    </Gate>
  );
}
