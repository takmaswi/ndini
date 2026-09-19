"use client";

import { useState } from "react";
import { FileDown } from "lucide-react";
import { Card, Field, Input, Notice, PageHeader, Textarea } from "@/components/ui";
import { Gate } from "@/components/workspace/gate";
import { useCircle } from "@/lib/circle/context";
import { addDays, isoDate } from "@/lib/time";
import { t } from "@/i18n";

export default function DoctorPage() {
  const { circle, can, flags } = useCircle();
  const [from, setFrom] = useState(() => isoDate(addDays(new Date(), -30)));
  const [to, setTo] = useState(() => isoDate(new Date()));
  const [questions, setQuestions] = useState("");
  const [ai, setAi] = useState(false);
  const aiOn = flags.ai !== false;
  const valid = Boolean(from && to && from <= to);

  const params = new URLSearchParams({ from, to });
  if (questions.trim()) params.set("questions", questions.trim());
  if (ai && aiOn) params.set("ai", "1");
  const href = `/api/c/${circle.id}/pdf/doctor?${params.toString()}`;

  return (
    <Gate module="doctor_summary" allow={can.seeHealth}>
      <div className="flex flex-col gap-4">
        <PageHeader title={t("doctor.title")} intro={t("doctor.intro")} />
        <Card className="flex max-w-2xl flex-col gap-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label={t("app.from")} htmlFor="d-from">
              <Input id="d-from" type="date" value={from} max={to} onChange={(e) => setFrom(e.target.value)} />
            </Field>
            <Field label={t("app.to")} htmlFor="d-to">
              <Input id="d-to" type="date" value={to} min={from} onChange={(e) => setTo(e.target.value)} />
            </Field>
          </div>
          <Field label={t("doctor.questions")} htmlFor="d-q" hint={t("doctor.questionsHint")} optional>
            <Textarea id="d-q" rows={4} value={questions} onChange={(e) => setQuestions(e.target.value)} />
          </Field>
          {aiOn ? (
            <label className="flex min-h-11 items-center gap-3 font-semibold">
              <input type="checkbox" className="size-5 accent-[var(--primary)]" checked={ai} onChange={(e) => setAi(e.target.checked)} />
              {t("doctor.includeAi")}
            </label>
          ) : null}
          <Notice tone="info">{t("app.infoOnly")}</Notice>
          <div>
            {valid ? (
              <a
                href={href}
                download
                data-testid="doctor-pdf"
                className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-primary px-4 font-semibold text-primary-ink hover:opacity-90"
              >
                <FileDown aria-hidden className="size-5" />
                {t("doctor.generate")}
              </a>
            ) : (
              <Notice tone="warning">{t("schedule.endBeforeStart")}</Notice>
            )}
          </div>
        </Card>
      </div>
    </Gate>
  );
}
