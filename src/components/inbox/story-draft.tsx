"use client";

import { useState } from "react";
import { Sparkles } from "lucide-react";
import { Button, Field, Notice, Textarea } from "@/components/ui";
import { useCircle } from "@/lib/circle/context";
import { callAi } from "@/lib/ai-client";
import { t } from "@/i18n";

/** Turns family notes and transcripts into a draft story page for a Lead to check. */
export function StoryDraft({ onDone }: { onDone: () => void }) {
  const { circle } = useCircle();
  const [notes, setNotes] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function draft() {
    setBusy(true);
    setError(null);
    const res = await callAi("story_draft", { circle_id: circle.id, notes });
    setBusy(false);
    if (!res.ok) {
      setError(res.message);
      return;
    }
    onDone();
  }

  return (
    <div className="flex flex-col gap-4">
      <p className="text-muted">{t("inbox.draftStoryHelp")}</p>
      <Field label={t("inbox.notes")} htmlFor="story-notes">
        <Textarea id="story-notes" rows={8} value={notes} onChange={(e) => setNotes(e.target.value)} />
      </Field>
      {error ? <Notice tone="warning">{error}</Notice> : null}
      <div>
        <Button icon={Sparkles} onClick={draft} busy={busy} disabled={!notes.trim()}>
          {t("inbox.draftStory")}
        </Button>
      </div>
    </div>
  );
}
