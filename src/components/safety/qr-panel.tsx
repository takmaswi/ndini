"use client";

import { useEffect, useState } from "react";
import QRCode from "qrcode";
import { ExternalLink, FileDown } from "lucide-react";
import { Card } from "@/components/ui";
import { t } from "@/i18n";

export function QrPanel({ circleId, token }: { circleId: string; token: string }) {
  const [src, setSrc] = useState<string | null>(null);
  const url = typeof window === "undefined" ? `/e/${token}` : `${window.location.origin}/e/${token}`;
  useEffect(() => {
    let active = true;
    void QRCode.toDataURL(url, { margin: 1, width: 240, errorCorrectionLevel: "M" }).then((data) => {
      if (active) setSrc(data);
    });
    return () => {
      active = false;
    };
  }, [url]);

  return (
    <Card className="flex flex-col items-start gap-3">
      {src ? (
        // A generated data URL, so next/image adds nothing.
        // eslint-disable-next-line @next/next/no-img-element
        <img src={src} alt={t("safety.cardScan")} width={240} height={240} className="rounded-lg border border-line bg-white p-2" />
      ) : null}
      <p className="break-all text-sm text-muted">{url}</p>
      <div className="flex flex-wrap gap-2">
        <a href={`/e/${token}`} target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-line px-4 font-semibold hover:bg-surface-2">
          <ExternalLink aria-hidden className="size-5" /> {t("safety.preview")}
        </a>
        <a href={`/api/c/${circleId}/pdf/card`} download className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-primary px-4 font-semibold text-primary-ink hover:opacity-90">
          <FileDown aria-hidden className="size-5" /> {t("safety.downloadCard")}
        </a>
      </div>
    </Card>
  );
}
