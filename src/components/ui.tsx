"use client";

import Link from "next/link";
import {
  forwardRef,
  useEffect,
  useRef,
  type ButtonHTMLAttributes,
  type InputHTMLAttributes,
  type ReactNode,
  type SelectHTMLAttributes,
  type TextareaHTMLAttributes,
} from "react";
import { AlertTriangle, CheckCircle2, Info, Loader2, XCircle, type LucideIcon } from "lucide-react";
import { t } from "@/i18n";

export function cx(...parts: Array<string | false | null | undefined>): string {
  return parts.filter(Boolean).join(" ");
}

type Variant = "primary" | "secondary" | "ghost" | "danger";

const variants: Record<Variant, string> = {
  primary: "bg-primary text-primary-ink hover:bg-primary-hover border border-transparent",
  secondary: "bg-surface text-ink border border-line hover:bg-surface-2",
  ghost: "bg-transparent text-ink hover:bg-surface-2 border border-transparent",
  danger: "bg-danger text-white hover:opacity-90 border border-transparent dark:text-black",
};

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: Variant;
  icon?: LucideIcon;
  busy?: boolean;
  size?: "sm" | "md" | "lg";
};

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { variant = "primary", icon: Icon, busy, size = "md", className, children, disabled, type = "button", ...rest },
  ref,
) {
  const sizes = { sm: "min-h-9 px-3 text-sm", md: "min-h-11 px-4", lg: "min-h-14 px-6 text-lg" };
  return (
    <button
      ref={ref}
      type={type}
      disabled={disabled || busy}
      className={cx(
        "inline-flex items-center justify-center gap-2 rounded-xl font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-60",
        variants[variant],
        sizes[size],
        className,
      )}
      {...rest}
    >
      {busy ? <Loader2 aria-hidden className="size-5 animate-spin" /> : Icon ? <Icon aria-hidden className="size-5 shrink-0" /> : null}
      {children}
    </button>
  );
});

export function LinkButton({
  href,
  children,
  variant = "primary",
  icon: Icon,
  className,
  size = "md",
  prefetch,
}: {
  href: string;
  children: ReactNode;
  variant?: Variant;
  icon?: LucideIcon;
  className?: string;
  size?: "sm" | "md" | "lg";
  prefetch?: boolean;
}) {
  const sizes = { sm: "min-h-9 px-3 text-sm", md: "min-h-11 px-4", lg: "min-h-14 px-6 text-lg" };
  return (
    <Link
      href={href}
      prefetch={prefetch}
      className={cx(
        "inline-flex items-center justify-center gap-2 rounded-xl font-semibold transition-colors",
        variants[variant],
        sizes[size],
        className,
      )}
    >
      {Icon ? <Icon aria-hidden className="size-5 shrink-0" /> : null}
      {children}
    </Link>
  );
}

export function Card({ children, className, as: As = "section" }: { children: ReactNode; className?: string; as?: "section" | "div" | "article" | "li" }) {
  return <As className={cx("rounded-2xl border border-line bg-surface p-5 shadow-[0_1px_0_rgba(0,0,0,0.03)]", className)}>{children}</As>;
}

export function PageHeader({ title, intro, actions }: { title: string; intro?: string; actions?: ReactNode }) {
  return (
    <header className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div className="max-w-2xl">
        <h1 className="text-3xl font-bold tracking-tight">{title}</h1>
        {intro ? <p className="mt-2 text-muted">{intro}</p> : null}
      </div>
      {actions ? <div className="flex flex-wrap gap-2">{actions}</div> : null}
    </header>
  );
}

export function SectionTitle({ children, action }: { children: ReactNode; action?: ReactNode }) {
  return (
    <div className="mb-3 flex items-center justify-between gap-3">
      <h2 className="text-xl font-bold">{children}</h2>
      {action}
    </div>
  );
}

type Tone = "info" | "success" | "warning" | "danger" | "neutral";
const toneIcon: Record<Tone, LucideIcon> = {
  info: Info,
  success: CheckCircle2,
  warning: AlertTriangle,
  danger: XCircle,
  neutral: Info,
};
const toneClass: Record<Tone, string> = {
  info: "bg-primary-soft text-ink border-primary/30",
  success: "bg-success-soft text-ink border-success/40",
  warning: "bg-warning-soft text-ink border-warning/40",
  danger: "bg-danger-soft text-ink border-danger/40",
  neutral: "bg-surface-2 text-ink border-line",
};
const toneIconClass: Record<Tone, string> = {
  info: "text-primary",
  success: "text-success",
  warning: "text-warning",
  danger: "text-danger",
  neutral: "text-muted",
};

/** A notice always pairs an icon with words, never colour alone. */
export function Notice({ tone = "info", children, className, role }: { tone?: Tone; children: ReactNode; className?: string; role?: string }) {
  const Icon = toneIcon[tone];
  return (
    <div role={role ?? (tone === "danger" ? "alert" : "status")} className={cx("flex gap-3 rounded-xl border p-4", toneClass[tone], className)}>
      <Icon aria-hidden className={cx("mt-0.5 size-5 shrink-0", toneIconClass[tone])} />
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  );
}

export function Badge({ tone = "neutral", icon, children }: { tone?: Tone; icon?: LucideIcon; children: ReactNode }) {
  const Icon = icon ?? toneIcon[tone];
  return (
    <span className={cx("inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-sm font-semibold", toneClass[tone])}>
      <Icon aria-hidden className={cx("size-4", toneIconClass[tone])} />
      {children}
    </span>
  );
}

export function Field({
  label,
  htmlFor,
  hint,
  error,
  children,
  optional,
}: {
  label: string;
  htmlFor?: string;
  hint?: string;
  error?: string;
  children: ReactNode;
  optional?: boolean;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={htmlFor} className="font-semibold">
        {label}
        {optional ? <span className="font-normal text-muted"> ({t("app.optional")})</span> : null}
      </label>
      {hint ? <p className="text-sm text-muted">{hint}</p> : null}
      {children}
      {error ? (
        <p className="flex items-center gap-1.5 text-sm font-semibold text-danger" role="alert">
          <XCircle aria-hidden className="size-4" />
          {error}
        </p>
      ) : null}
    </div>
  );
}

const inputClass =
  "w-full rounded-xl border border-line bg-surface px-3.5 py-2.5 text-ink placeholder:text-muted/70 focus-visible:border-primary";

export const Input = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement>>(function Input({ className, ...rest }, ref) {
  return <input ref={ref} className={cx(inputClass, "min-h-11", className)} {...rest} />;
});

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaHTMLAttributes<HTMLTextAreaElement>>(function Textarea(
  { className, rows = 4, ...rest },
  ref,
) {
  return <textarea ref={ref} rows={rows} className={cx(inputClass, className)} {...rest} />;
});

export const Select = forwardRef<HTMLSelectElement, SelectHTMLAttributes<HTMLSelectElement>>(function Select({ className, children, ...rest }, ref) {
  return (
    <select ref={ref} className={cx(inputClass, "min-h-11", className)} {...rest}>
      {children}
    </select>
  );
});

export function Toggle({
  checked,
  onChange,
  label,
  description,
  disabled,
  id,
}: {
  checked: boolean;
  onChange: (value: boolean) => void;
  label: string;
  description?: string;
  disabled?: boolean;
  id?: string;
}) {
  return (
    <label className={cx("flex cursor-pointer items-start justify-between gap-4 py-2", disabled && "cursor-not-allowed opacity-60")}>
      <span>
        <span className="font-semibold">{label}</span>
        {description ? <span className="block text-sm text-muted">{description}</span> : null}
      </span>
      <span className="relative mt-1 inline-flex shrink-0 items-center">
        <input
          id={id}
          type="checkbox"
          role="switch"
          className="peer sr-only"
          checked={checked}
          disabled={disabled}
          onChange={(e) => onChange(e.target.checked)}
        />
        <span className="h-7 w-12 rounded-full border border-line bg-surface-2 transition-colors peer-checked:border-primary peer-checked:bg-primary peer-focus-visible:outline-3 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-[var(--focus)]" />
        <span className="absolute left-1 size-5 rounded-full bg-muted transition-transform peer-checked:translate-x-5 peer-checked:bg-primary-ink" />
        <span className="sr-only">{checked ? t("app.yes") : t("app.no")}</span>
      </span>
    </label>
  );
}

export function Spinner({ label = t("app.loading") }: { label?: string }) {
  return (
    <p className="flex items-center gap-2 text-muted" role="status">
      <Loader2 aria-hidden className="size-5 animate-spin" />
      {label}
    </p>
  );
}

export function EmptyState({ children, icon: Icon = Info }: { children: ReactNode; icon?: LucideIcon }) {
  return (
    <div className="flex items-center gap-3 rounded-xl border border-dashed border-line p-5 text-muted">
      <Icon aria-hidden className="size-5 shrink-0" />
      <div>{children}</div>
    </div>
  );
}

export function Modal({ open, onClose, title, children }: { open: boolean; onClose: () => void; title: string; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);
  return (
    <dialog
      ref={ref}
      onClose={onClose}
      aria-label={title}
      className="m-auto w-[min(640px,calc(100vw-2rem))] rounded-2xl border border-line bg-surface p-0 text-ink backdrop:bg-black/50"
    >
      <div className="flex items-center justify-between gap-3 border-b border-line px-5 py-4">
        <h2 className="text-xl font-bold">{title}</h2>
        <Button variant="ghost" size="sm" onClick={onClose}>
          {t("app.close")}
        </Button>
      </div>
      <div className="max-h-[75vh] overflow-y-auto px-5 py-4">{open ? children : null}</div>
    </dialog>
  );
}

export function Tabs<T extends string>({
  value,
  onChange,
  options,
  label,
}: {
  value: T;
  onChange: (value: T) => void;
  options: Array<{ value: T; label: string }>;
  label: string;
}) {
  return (
    <div role="tablist" aria-label={label} className="mb-4 inline-flex flex-wrap gap-1 rounded-xl border border-line bg-surface p-1">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          role="tab"
          aria-selected={value === o.value}
          onClick={() => onChange(o.value)}
          className={cx(
            "min-h-10 rounded-lg px-4 font-semibold",
            value === o.value ? "bg-primary text-primary-ink" : "text-ink hover:bg-surface-2",
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}
