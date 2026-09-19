"use client";

import { useState } from "react";
import { ListMusic, Music, Waves } from "lucide-react";
import { Badge, Button } from "@/components/ui";
import { EntityManager, type FieldDef } from "@/components/entity-manager";
import { useCircle } from "@/lib/circle/context";
import { t } from "@/i18n";

function playlistFields(): FieldDef[] {
  return [
    { name: "name", label: t("playlists.name"), type: "text", required: true },
    { name: "description", label: t("playlists.description"), type: "text" },
    { name: "is_calm", label: t("playlists.isCalm"), type: "checkbox" },
    { name: "sort_order", label: t("app.order"), type: "number" },
  ];
}

function trackFields(): FieldDef[] {
  return [
    { name: "title", label: t("playlists.trackTitle"), type: "text", required: true },
    { name: "artist", label: t("playlists.artist"), type: "text" },
    { name: "media_id", label: t("playlists.audioFile"), type: "audio" },
    { name: "external_url", label: t("playlists.externalUrl"), type: "url" },
    { name: "sort_order", label: t("app.order"), type: "number" },
  ];
}

function Tracks({ playlistId }: { playlistId: string }) {
  const { circle, can } = useCircle();
  return (
    <EntityManager
      table="tracks"
      circleId={circle.id}
      fields={trackFields()}
      filter={{ playlist_id: playlistId }}
      addLabel={t("playlists.addTrack")}
      canEdit={can.manage}
      validate={(v) => (v.media_id || v.external_url ? null : t("playlists.trackNeedsSource"))}
      emptyText={t("app.empty")}
      renderItem={(row) => (
        <p className="flex items-center gap-2">
          <Music aria-hidden className="size-4 shrink-0" />
          <span className="font-semibold">{String(row.title)}</span>
          {row.artist ? <span className="text-muted">{String(row.artist)}</span> : null}
        </p>
      )}
    />
  );
}

export function PlaylistManager() {
  const { circle, can } = useCircle();
  const [open, setOpen] = useState<string | null>(null);
  return (
    <EntityManager
      table="playlists"
      circleId={circle.id}
      fields={playlistFields()}
      title={t("playlists.title")}
      addLabel={t("playlists.add")}
      canEdit={can.manage}
      renderItem={(row) => (
        <div className="flex flex-col gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <ListMusic aria-hidden className="size-5" />
            <p className="text-lg font-bold">{String(row.name)}</p>
            {row.is_calm ? (
              <Badge tone="info" icon={Waves}>
                {t("playlists.isCalm")}
              </Badge>
            ) : null}
          </div>
          {row.description ? <p className="text-muted">{String(row.description)}</p> : null}
          <div>
            <Button variant="secondary" size="sm" icon={Music} onClick={() => setOpen(open === row.id ? null : row.id)} aria-expanded={open === row.id}>
              {t("playlists.tracks")}
            </Button>
          </div>
          {open === row.id ? <Tracks playlistId={row.id} /> : null}
        </div>
      )}
    />
  );
}
