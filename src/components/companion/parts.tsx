"use client";

import type { ButtonHTMLAttributes, ReactNode } from "react";
import { ArrowLeft, ArrowRight, type LucideIcon } from "lucide-react";
import { cx } from "@/components/ui";
import { useCompanion } from "./context";
import { t } from "@/i18n";

type BigButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  icon?: LucideIcon;
  tone?: "key" | "plain" | "ink";
  children: ReactNode;
};

/** Large labelled button with an icon. Touch target is at least 72px. */
export function BigButton({ icon: Icon, tone = "plain", className, children, type = "button", ...rest }: BigButtonProps) {
  const tones = {
    key: "bg-primary text-primary-ink border-primary hover:bg-primary-hover",
    plain: "bg-surface text-ink border-line hover:bg-surface-2",
    ink: "bg-ink text-bg border-ink",
  };
  return (
    <button
      type={type}
      className={cx(
        "inline-flex min-h-[72px] min-w-[72px] items-center justify-center gap-3 rounded-2xl border-[3px] px-6 py-3 text-[1em] font-bold disabled:opacity-50",
        tones[tone],
        className,
      )}
      {...rest}
    >
      {Icon ? <Icon aria-hidden className="size-[1.4em] shrink-0" strokeWidth={2.5} /> : null}
      <span>{children}</span>
    </button>
  );
}

/** Back and Next arrows. Swipe gestures are never used. */
export function ArrowNav({
  onBack,
  onNext,
  backLabel = t("app.back"),
  nextLabel = t("app.next"),
}: {
  onBack?: () => void;
  onNext?: () => void;
  backLabel?: string;
  nextLabel?: string;
}) {
  return (
    <div className="mt-auto flex items-center justify-between gap-4 pt-6">
      {onBack ? (
        <BigButton icon={ArrowLeft} onClick={onBack} data-testid="arrow-back">
          {backLabel}
        </BigButton>
      ) : (
        <span />
      )}
      {onNext ? (
        <BigButton icon={ArrowRight} tone="key" onClick={onNext} data-testid="arrow-next" className="flex-row-reverse">
          {nextLabel}
        </BigButton>
      ) : (
        <span />
      )}
    </div>
  );
}

/** A photo from offline storage. Never has text on top of it. */
export function OfflineImage({ mediaId, className, alt = "" }: { mediaId: string | null | undefined; className?: string; alt?: string }) {
  const { url } = useCompanion();
  const src = url(mediaId);
  if (!src) return null;
  // Blob URLs from IndexedDB cannot go through next/image.
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={src} alt={alt} className={cx("rounded-2xl border-[3px] border-line object-cover", className)} />;
}

export function ScreenTitle({ children }: { children: ReactNode }) {
  return <h1 className="mb-4">{children}</h1>;
}

export function Empty() {
  return <p className="text-muted">{t("companion.noContent")}</p>;
}
