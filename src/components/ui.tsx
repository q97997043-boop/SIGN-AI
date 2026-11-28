import Link from "next/link";
import type { ButtonHTMLAttributes, ReactNode } from "react";
import { AlertIcon, CheckIcon, InfoIcon, SparkIcon } from "./icons";

export function cx(...c: (string | false | null | undefined)[]) {
  return c.filter(Boolean).join(" ");
}

type Variant = "primary" | "secondary" | "ghost" | "danger";
const VARIANTS: Record<Variant, string> = {
  primary: "bg-brand-600 text-white hover:bg-brand-700 shadow-sm shadow-brand-900/10 disabled:bg-brand-300",
  secondary: "bg-surface text-brand-700 border-2 border-brand-200 hover:border-brand-500 hover:bg-brand-50 disabled:text-muted disabled:opacity-60 disabled:hover:border-brand-200 disabled:hover:bg-surface",
  ghost: "bg-transparent text-brand-700 hover:bg-brand-50 disabled:text-muted disabled:opacity-60 disabled:hover:bg-transparent",
  danger: "bg-surface text-danger border-2 border-danger/30 hover:bg-danger-bg",
};
const BASE_BTN =
  "inline-flex items-center justify-center gap-2 rounded-2xl font-semibold transition-colors disabled:cursor-not-allowed select-none";
const SIZES = { md: "min-h-11 px-4 text-base", lg: "min-h-14 px-6 text-lg" };

export function Button({
  variant = "primary",
  size = "md",
  className,
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; size?: keyof typeof SIZES }) {
  return <button type="button" className={cx(BASE_BTN, VARIANTS[variant], SIZES[size], className)} {...rest} />;
}

export function ButtonLink({
  href,
  variant = "primary",
  size = "md",
  className,
  children,
}: {
  href: string;
  variant?: Variant;
  size?: keyof typeof SIZES;
  className?: string;
  children: ReactNode;
}) {
  return (
    <Link href={href} className={cx(BASE_BTN, VARIANTS[variant], SIZES[size], className)}>
      {children}
    </Link>
  );
}

export function Card({
  className,
  children,
  as: As = "div",
  flush = false,
}: {
  className?: string;
  children: ReactNode;
  as?: "div" | "section" | "article" | "li";
  /** No inner padding (for media that should touch the card edges). */
  flush?: boolean;
}) {
  return (
    <As className={cx("rounded-[var(--radius-card)] border border-line bg-surface", !flush && "p-5 sm:p-6", className)}>{children}</As>
  );
}

type Tone = "info" | "warning" | "error" | "success";
const TONES: Record<Tone, { cls: string; Icon: typeof InfoIcon }> = {
  info: { cls: "bg-brand-50 border-brand-200 text-brand-900", Icon: InfoIcon },
  warning: { cls: "bg-warn-bg border-warn-line text-warn-ink", Icon: AlertIcon },
  error: { cls: "bg-danger-bg border-danger/40 text-danger", Icon: AlertIcon },
  success: { cls: "bg-ok-bg border-ok/30 text-ok", Icon: CheckIcon },
};

export function Notice({
  tone = "info",
  title,
  children,
  live,
  className,
}: {
  tone?: Tone;
  title?: string;
  children?: ReactNode;
  /** "polite" → role=status, "assertive" → role=alert. */
  live?: "polite" | "assertive";
  className?: string;
}) {
  const { cls, Icon } = TONES[tone];
  return (
    <div
      role={live === "assertive" ? "alert" : live === "polite" ? "status" : undefined}
      className={cx("flex gap-3 rounded-2xl border-2 p-4", cls, className)}
    >
      <Icon className="mt-0.5 shrink-0" />
      <div className="min-w-0 space-y-1">
        {title && <p className="font-bold">{title}</p>}
        {children && <div className="text-[0.95rem] leading-relaxed">{children}</div>}
      </div>
    </div>
  );
}

export function Badge({ tone = "info", children, className }: { tone?: Tone | "neutral"; children: ReactNode; className?: string }) {
  const map = {
    info: "bg-brand-100 text-brand-800",
    warning: "bg-warn-bg text-warn-ink ring-1 ring-warn-line",
    error: "bg-danger-bg text-danger",
    success: "bg-ok-bg text-ok",
    neutral: "bg-canvas text-muted ring-1 ring-line",
  } as const;
  return (
    <span className={cx("inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-0.5 text-sm font-bold whitespace-nowrap", map[tone], className)}>
      {children}
    </span>
  );
}

export function DemoBadge() {
  return <Badge tone="warning">DEMO · tasdiqlanmagan</Badge>;
}

/** Label attached to every AI- or rule-generated assistant output. */
export function GeneratedLabel({ source, model }: { source: "ai" | "rules"; model?: string }) {
  return source === "ai" ? (
    <Badge tone="info">
      <SparkIcon size={14} /> AI yaratgan{model ? ` · ${model}` : ""} — tekshirib koʻring
    </Badge>
  ) : (
    <Badge tone="neutral">Qoida asosida (AI emas)</Badge>
  );
}

export function PageHeader({ eyebrow, title, children }: { eyebrow?: string; title: string; children?: ReactNode }) {
  return (
    <header className="mb-6 sm:mb-8">
      {eyebrow && <p className="mb-1 text-sm font-bold tracking-wide text-brand-600 uppercase">{eyebrow}</p>}
      <h1 className="text-3xl font-extrabold tracking-tight text-ink sm:text-4xl">{title}</h1>
      {children && <div className="mt-3 max-w-3xl text-lg text-muted">{children}</div>}
    </header>
  );
}

export function Toggle({
  id,
  label,
  description,
  checked,
  onChange,
  disabled,
}: {
  id: string;
  label: string;
  description?: string;
  checked: boolean;
  onChange: (v: boolean) => void;
  disabled?: boolean;
}) {
  return (
    <div className="flex items-start justify-between gap-4 py-3">
      <div>
        <label htmlFor={id} className={cx("font-semibold", disabled && "text-muted")}>
          {label}
        </label>
        {description && (
          <p id={`${id}-desc`} className="text-sm text-muted">
            {description}
          </p>
        )}
      </div>
      <button
        id={id}
        type="button"
        role="switch"
        aria-checked={checked}
        aria-describedby={description ? `${id}-desc` : undefined}
        disabled={disabled}
        onClick={() => onChange(!checked)}
        className={cx(
          "relative mt-0.5 inline-flex h-8 w-14 shrink-0 items-center rounded-full border-2 transition-colors disabled:opacity-50",
          checked ? "border-brand-600 bg-brand-600" : "border-muted bg-line",
        )}
      >
        <span className="sr-only">{checked ? "Yoqilgan" : "Oʻchirilgan"}</span>
        <span
          aria-hidden="true"
          className={cx("inline-block h-6 w-6 rounded-full bg-white shadow ring-1 ring-black/10 transition-transform", checked ? "translate-x-6" : "translate-x-0.5")}
        />
      </button>
    </div>
  );
}

export function Spinner({ label }: { label: string }) {
  return (
    <span role="status" className="inline-flex items-center gap-2">
      <span aria-hidden="true" className="h-5 w-5 animate-spin rounded-full border-[3px] border-brand-200 border-t-brand-600" />
      <span>{label}</span>
    </span>
  );
}
