"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { ArrowLeft, ArrowRight, SkipForward } from "lucide-react";
import { Button, Notice, PageHeader } from "@/components/ui";
import { IdentityEditor } from "@/components/profile/identity-editor";
import { ChaptersEditor, HealthEditor, LikesEditor, MoodsEditor, PeopleEditor, RoutineEditor } from "@/components/profile/editors";
import { MedicineList } from "@/components/medicines/medicine-list";
import { EmergencyCardEditor } from "@/components/safety/emergency-card-editor";
import { CompanionSettingsEditor } from "@/components/companion-controls/settings-editor";
import { useCircle } from "@/lib/circle/context";
import { getSupabase } from "@/lib/supabase/client";
import { setupSectionsFor, type SetupSection } from "@/lib/permissions";
import { t, tDynamic } from "@/i18n";

export function WizardStep({ section }: { section: SetupSection }) {
  const { circle, member } = useCircle();
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const sections = setupSectionsFor(member);
  const index = sections.indexOf(section);
  const base = `/c/${circle.id}/setup`;

  if (index === -1) return <Notice tone="warning">{t("wizard.hiddenForCarer")}</Notice>;

  async function mark(state: "done" | "skipped") {
    setBusy(true);
    setError(null);
    const { error: rpcError } = await getSupabase().rpc("mark_setup", { p_circle: circle.id, p_section: section, p_state: state });
    setBusy(false);
    if (rpcError) {
      setError(t("app.somethingWrong"));
      return;
    }
    const next = sections[index + 1];
    router.push(next ? `${base}/${next}` : base);
    router.refresh();
  }

  const saveProps = { onSaved: () => void mark("done"), submitLabel: t("app.saveContinue") };
  const isList = section === "people" || section === "chapters";

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center gap-3 text-muted">
        <Link href={base} className="inline-flex items-center gap-1 font-semibold text-primary underline underline-offset-4">
          <ArrowLeft aria-hidden className="size-4" />
          {t("nav.setup")}
        </Link>
        <span>{t("wizard.stepOf", { n: index + 1, total: sections.length })}</span>
      </div>
      <div className="h-2 overflow-hidden rounded-full bg-surface-2" aria-hidden>
        <div className="h-full bg-primary" style={{ width: `${((index + 1) / sections.length) * 100}%` }} />
      </div>
      <PageHeader title={tDynamic(`wizard.sections.${section}`)} intro={tDynamic(`wizard.help.${section}`)} />

      {section === "identity" ? <IdentityEditor {...saveProps} /> : null}
      {section === "people" ? <PeopleEditor /> : null}
      {section === "chapters" ? <ChaptersEditor /> : null}
      {section === "likes" ? <LikesEditor {...saveProps} /> : null}
      {section === "routine" ? <RoutineEditor {...saveProps} /> : null}
      {section === "moods" ? <MoodsEditor {...saveProps} /> : null}
      {section === "health" ? (
        <div className="flex flex-col gap-6">
          <HealthEditor />
          <MedicineList />
        </div>
      ) : null}
      {section === "emergency" ? <EmergencyCardEditor {...saveProps} /> : null}
      {section === "companion" ? <CompanionSettingsEditor {...saveProps} /> : null}

      {error ? <Notice tone="danger">{error}</Notice> : null}

      <div className="flex flex-wrap gap-3 border-t border-line pt-5">
        <Button variant="secondary" icon={SkipForward} onClick={() => void mark("skipped")} busy={busy}>
          {t("app.skip")}
        </Button>
        {isList || section === "health" ? (
          <Button icon={ArrowRight} onClick={() => void mark("done")} busy={busy}>
            {t("app.continue")}
          </Button>
        ) : null}
      </div>
    </div>
  );
}
