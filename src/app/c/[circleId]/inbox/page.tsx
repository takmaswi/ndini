"use client";

import { useState } from "react";
import { Plus, Sparkles } from "lucide-react";
import { Button, EmptyState, Modal, PageHeader, Spinner, Tabs } from "@/components/ui";
import { Gate } from "@/components/workspace/gate";
import { MemoryCard, type MemoryRow } from "@/components/inbox/memory-card";
import { MemoryForm } from "@/components/inbox/memory-form";
import { StoryDraft } from "@/components/inbox/story-draft";
import { useCircle } from "@/lib/circle/context";
import { getSupabase } from "@/lib/supabase/client";
import { must, useLoad } from "@/lib/use-load";
import { t } from "@/i18n";

type Filter = "pending" | "approved" | "draft" | "archived";

export default function InboxPage() {
  const { circle, can, userId, flags } = useCircle();
  const [filter, setFilter] = useState<Filter>(can.manage ? "pending" : "approved");
  const [adding, setAdding] = useState(false);
  const [drafting, setDrafting] = useState(false);

  const { data, loading, reload } = useLoad(async () => {
    const sb = getSupabase();
    const [memories, chapters, people, playlists] = await Promise.all([
      sb.from("memories").select("*, media(id, kind, mime_type)").eq("circle_id", circle.id).eq("status", filter).order("created_at", { ascending: false }),
      sb.from("life_chapters").select("id, title").eq("circle_id", circle.id).order("sort_order"),
      sb.from("people").select("id, name").eq("circle_id", circle.id).order("sort_order"),
      sb.from("playlists").select("id, name").eq("circle_id", circle.id).order("sort_order"),
    ]);
    return {
      memories: must(memories) as unknown as MemoryRow[],
      chapters: chapters.data ?? [],
      people: people.data ?? [],
      playlists: playlists.data ?? [],
    };
  }, [circle.id, filter]);

  const tabs: Array<{ value: Filter; label: string }> = [
    { value: "pending", label: t("inbox.filterPending") },
    { value: "approved", label: t("inbox.filterApproved") },
    { value: "draft", label: t("inbox.filterDrafts") },
    ...(can.manage ? [{ value: "archived" as const, label: t("inbox.filterArchived") }] : []),
  ];

  return (
    <Gate module="memory_inbox" allow={can.addMemories}>
      <PageHeader
        title={t("inbox.title")}
        intro={t("inbox.intro")}
        actions={
          <>
            {can.manage && flags.ai !== false ? (
              <Button variant="secondary" icon={Sparkles} onClick={() => setDrafting(true)}>
                {t("inbox.draftStory")}
              </Button>
            ) : null}
            <Button icon={Plus} onClick={() => setAdding(true)}>
              {t("inbox.add")}
            </Button>
          </>
        }
      />
      <Tabs<Filter> label={t("inbox.title")} value={filter} onChange={setFilter} options={tabs} />
      {loading || !data ? (
        <Spinner />
      ) : data.memories.length === 0 ? (
        <EmptyState>{t("inbox.none")}</EmptyState>
      ) : (
        <ul className="grid gap-4 xl:grid-cols-2">
          {data.memories.map((m) => (
            <MemoryCard
              key={m.id}
              memory={m}
              chapters={data.chapters}
              people={data.people}
              playlists={data.playlists}
              canManage={can.manage}
              isOwner={m.submitted_by === userId}
              aiOn={flags.ai !== false}
              onChanged={reload}
            />
          ))}
        </ul>
      )}
      <Modal open={adding} onClose={() => setAdding(false)} title={t("inbox.add")}>
        <MemoryForm
          onDone={() => {
            setAdding(false);
            setFilter("pending");
            void reload();
          }}
        />
      </Modal>
      <Modal open={drafting} onClose={() => setDrafting(false)} title={t("inbox.draftStory")}>
        <StoryDraft
          onDone={() => {
            setDrafting(false);
            setFilter("draft");
            void reload();
          }}
        />
      </Modal>
    </Gate>
  );
}
