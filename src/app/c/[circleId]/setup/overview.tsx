"use client";

import Link from "next/link";
import { ArrowRight, CheckCircle2, Circle, Lock, SkipForward } from "lucide-react";
import { Badge, Card, LinkButton, Notice, PageHeader } from "@/components/ui";
import { InviteCreator } from "@/components/workspace/invite-creator";
import { useCircle } from "@/lib/circle/context";
import { SETUP_SECTIONS, setupProgress, setupSectionsFor } from "@/lib/permissions";
import { t, tDynamic } from "@/i18n";

export function SetupOverview({ inviteLead }: { inviteLead: boolean }) {
  const { circle, member, personName, hasLead } = useCircle();
  const sections = setupSectionsFor(member);
  const progress = setupProgress(circle.setup_progress, sections);
  const hidden = SETUP_SECTIONS.filter((s) => !sections.includes(s));

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title={t("wizard.title", { name: personName })} intro={t("wizard.resume")} />
      {(inviteLead || !hasLead) && (member.role === "carer" || member.role === "friend") ? (
        <Card className="flex flex-col gap-3">
          <h2 className="text-xl font-bold">{t("wizardStart.inviteLeadTitle")}</h2>
          <p className="text-muted">{t("wizardStart.inviteLeadText")}</p>
          <InviteCreator circleId={circle.id} circleName={personName} defaultRole="lead" allowedRoles={["lead", "family"]} />
        </Card>
      ) : null}

      <div className="flex flex-wrap items-center gap-3">
        <p className="text-lg font-semibold" data-testid="setup-progress">
          {t("wizard.progress", { done: progress.done, total: progress.total })}
        </p>
        <div className="h-3 min-w-40 flex-1 overflow-hidden rounded-full bg-surface-2" aria-hidden>
          <div className="h-full bg-primary" style={{ width: `${progress.total ? (progress.done / progress.total) * 100 : 0}%` }} />
        </div>
      </div>

      {progress.complete ? (
        <Notice tone="success">
          <p>{t("wizard.finished")}</p>
          <Link className="font-semibold underline" href={`/c/${circle.id}/dashboard`}>
            {t("wizard.goDashboard")}
          </Link>
        </Notice>
      ) : progress.next ? (
        <div>
          <LinkButton href={`/c/${circle.id}/setup/${progress.next}`} icon={ArrowRight} size="lg">
            {t("app.continue")}: {tDynamic(`wizard.sections.${progress.next}`)}
          </LinkButton>
        </div>
      ) : null}

      <ol className="grid gap-3 sm:grid-cols-2">
        {sections.map((section, index) => {
          const state = circle.setup_progress[section];
          return (
            <li key={section}>
              <Link
                href={`/c/${circle.id}/setup/${section}`}
                className="flex h-full items-start gap-3 rounded-2xl border border-line bg-surface p-4 hover:border-primary"
              >
                {state === "done" ? (
                  <CheckCircle2 aria-hidden className="mt-1 size-6 shrink-0 text-success" />
                ) : state === "skipped" ? (
                  <SkipForward aria-hidden className="mt-1 size-6 shrink-0 text-muted" />
                ) : (
                  <Circle aria-hidden className="mt-1 size-6 shrink-0 text-muted" />
                )}
                <span className="flex-1">
                  <span className="block text-sm text-muted">{t("wizard.stepOf", { n: index + 1, total: sections.length })}</span>
                  <span className="block text-lg font-bold">{tDynamic(`wizard.sections.${section}`)}</span>
                  <span className="block text-muted">{tDynamic(`wizard.help.${section}`)}</span>
                </span>
                <Badge tone={state === "done" ? "success" : "neutral"}>
                  {state === "done" ? t("wizard.completed") : state === "skipped" ? t("wizard.skipped") : t("wizard.notStarted")}
                </Badge>
              </Link>
            </li>
          );
        })}
        {hidden.map((section) => (
          <li key={section} className="flex items-start gap-3 rounded-2xl border border-dashed border-line p-4 text-muted">
            <Lock aria-hidden className="mt-1 size-6 shrink-0" />
            <span>
              <span className="block text-lg font-bold">{tDynamic(`wizard.sections.${section}`)}</span>
              <span className="block">{t("wizard.hiddenForCarer")}</span>
            </span>
          </li>
        ))}
      </ol>
    </div>
  );
}
