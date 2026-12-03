import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/lib/utils";

type Variant = "primary" | "secondary" | "ghost" | "danger" | "dark" | "accent";
type Size = "sm" | "md" | "lg";

const variants: Record<Variant, string> = {
  primary: "bg-ink text-white hover:bg-[#272633] shadow-[0_1px_0_rgba(255,255,255,.12)_inset,0_1px_2px_rgba(17,17,24,.3)]",
  secondary: "bg-panel text-ink shadow-card hover:bg-soft",
  ghost: "text-ink-2 hover:bg-soft hover:text-ink",
  danger: "bg-bad text-white hover:opacity-90",
  dark: "bg-ink text-white hover:bg-black",
  accent: "bg-accent text-white hover:bg-accent-ink shadow-[0_1px_0_rgba(255,255,255,.18)_inset,0_6px_16px_-8px_rgba(75,63,209,.7)]",
};
const sizes: Record<Size, string> = {
  sm: "h-8 px-3 text-[13px] gap-1.5 rounded-lg",
  md: "h-10 px-4 text-sm gap-2 rounded-[10px]",
  lg: "h-12 px-6 text-[15px] gap-2 rounded-xl",
};

export function buttonClass(variant: Variant = "primary", size: Size = "md", className?: string) {
  return cn(
    "inline-flex shrink-0 items-center justify-center font-medium whitespace-nowrap transition-[color,background-color,box-shadow,transform] duration-150 active:translate-y-px disabled:pointer-events-none disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent",
    variants[variant], sizes[size], className,
  );
}

export function Button({ variant, size, className, ...props }: ComponentProps<"button"> & { variant?: Variant; size?: Size }) {
  return <button className={buttonClass(variant, size, className)} {...props} />;
}

export function ButtonLink({ variant, size, className, ...props }: ComponentProps<typeof Link> & { variant?: Variant; size?: Size }) {
  return <Link className={buttonClass(variant, size, className)} {...props} />;
}

export function Card({ className, ...props }: ComponentProps<"div">) {
  return <div className={cn("rounded-[18px] bg-panel shadow-card", className)} {...props} />;
}

export function CardHeader({ title, description, action }: { title: ReactNode; description?: ReactNode; action?: ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-4 border-b border-line/80 px-5 py-4 sm:px-6">
      <div>
        <h2 className="text-[14.5px] font-semibold tracking-[-0.01em]">{title}</h2>
        {description && <p className="mt-0.5 text-[13px] text-ink-3">{description}</p>}
      </div>
      {action}
    </div>
  );
}

const badgeTones = {
  neutral: "bg-soft text-ink-2 ring-ink/[.06]",
  good: "bg-good-soft text-good ring-good/15",
  warn: "bg-warn-soft text-warn ring-warn/15",
  bad: "bg-bad-soft text-bad ring-bad/15",
  accent: "bg-accent-soft text-accent-ink ring-accent/15",
};
export function Badge({ tone = "neutral", className, children, dot }: { tone?: keyof typeof badgeTones; className?: string; children: ReactNode; dot?: boolean }) {
  return (
    <span className={cn("inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-xs font-medium ring-1 ring-inset", badgeTones[tone], className)}>
      {dot && <span className="size-1.5 rounded-full bg-current" />}
      {children}
    </span>
  );
}

const fieldBase =
  "w-full rounded-[10px] border border-line-2 bg-panel px-3 text-sm text-ink placeholder:text-ink-3 outline-none transition focus:border-accent focus:ring-3 focus:ring-accent/15 disabled:bg-soft";

export function Input({ className, ...props }: ComponentProps<"input">) {
  return <input className={cn(fieldBase, "h-10", className)} {...props} />;
}
export function Textarea({ className, ...props }: ComponentProps<"textarea">) {
  return <textarea className={cn(fieldBase, "min-h-24 py-2.5 leading-relaxed", className)} {...props} />;
}
export function Select({ className, ...props }: ComponentProps<"select">) {
  return <select className={cn(fieldBase, "h-10 pr-8", className)} {...props} />;
}
export function Label({ className, ...props }: ComponentProps<"label">) {
  return <label className={cn("mb-1.5 block text-[13px] font-medium text-ink-2", className)} {...props} />;
}

export function PageHeader({ title, description, actions, sub, icon, eyebrow }: { title: string; description?: ReactNode; actions?: ReactNode; sub?: boolean; icon?: ReactNode; eyebrow?: string }) {
  const H = sub ? "h2" : "h1";
  return (
    <div className={cn("flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between", sub ? "mb-6" : "mb-8")}>
      <div className="flex items-start gap-4">
        {icon && !sub && (
          <span className="hidden size-12 shrink-0 items-center justify-center rounded-[14px] bg-gradient-to-b from-white to-soft text-accent shadow-card sm:flex [&>svg]:size-[22px]">{icon}</span>
        )}
        <div>
          {eyebrow && !sub && <p className="mb-1 text-[12px] font-semibold uppercase tracking-[0.1em] text-accent">{eyebrow}</p>}
          <H className={sub ? "text-xl font-semibold tracking-tight" : "text-[1.75rem] font-semibold leading-tight tracking-[-0.032em] sm:text-[2rem]"}>{title}</H>
          {description && <p className={cn("text-ink-3", sub ? "mt-1 text-[14px]" : "mt-1 text-[15px]")}>{description}</p>}
        </div>
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

export function EmptyState({ icon, title, description, action }: { icon?: ReactNode; title: string; description?: string; action?: ReactNode }) {
  return (
    <div className="relative flex flex-col items-center overflow-hidden px-6 py-16 text-center">
      <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-48 bg-[radial-gradient(50%_70%_at_50%_0%,rgba(108,92,240,.09),transparent)]" />
      {icon && (
        <div className="relative mb-5">
          <span aria-hidden className="absolute -inset-3 rounded-[22px] border border-dashed border-accent/20" />
          <div className="relative flex size-14 items-center justify-center rounded-2xl bg-gradient-to-b from-white to-accent-soft text-accent shadow-card [&>svg]:size-6">{icon}</div>
        </div>
      )}
      <p className="relative text-[16px] font-semibold tracking-[-0.01em]">{title}</p>
      {description && <p className="relative mt-1.5 max-w-sm text-[14px] leading-relaxed text-ink-3">{description}</p>}
      {action && <div className="relative mt-6">{action}</div>}
    </div>
  );
}

export function Stat({ label, value, hint, icon, children }: { label: string; value: ReactNode; hint?: ReactNode; icon?: ReactNode; children?: ReactNode }) {
  return (
    <Card className="relative overflow-hidden p-5">
      <div className="flex items-center justify-between text-[13px] font-medium text-ink-3">
        <span>{label}</span>
        {icon && <span className="flex size-8 items-center justify-center rounded-[10px] bg-soft text-ink-2 [&>svg]:size-4">{icon}</span>}
      </div>
      <p className="mt-2 text-[30px] font-semibold leading-none tracking-[-0.035em] tabular-nums">{value}</p>
      {hint && <p className="mt-2 text-xs text-ink-3">{hint}</p>}
      {children}
    </Card>
  );
}

export function Alert({ tone = "accent", children, className }: { tone?: "accent" | "warn" | "bad" | "good"; children: ReactNode; className?: string }) {
  const t = { accent: "bg-accent-soft text-accent-ink border-accent/15", warn: "bg-warn-soft text-warn border-warn/20", bad: "bg-bad-soft text-bad border-bad/20", good: "bg-good-soft text-good border-good/20" }[tone];
  return <div className={cn("rounded-xl border px-4 py-3 text-sm", t, className)}>{children}</div>;
}

export function Meter({ value, max }: { value: number; max: number }) {
  const pct = max > 0 ? Math.min(100, Math.round((value / max) * 100)) : 0;
  return (
    <div className="h-1.5 w-full overflow-hidden rounded-full bg-ink/[.07]">
      <div className={cn("h-full rounded-full transition-all", pct >= 90 ? "bg-bad" : pct >= 70 ? "bg-warn" : "bg-gradient-to-r from-accent to-[#8b7bff]")} style={{ width: `${pct}%` }} />
    </div>
  );
}

/**
 * The Caspa Studio mark: an open "C" drawn as a single arc (a page taking shape),
 * finished with a violet full stop in its opening. Pure SVG, so it is crisp at every size.
 */
export function LogoMark({ className, light }: { className?: string; light?: boolean }) {
  return (
    <svg viewBox="0 0 32 32" className={cn("size-8 shrink-0", className)} aria-hidden>
      <rect width="32" height="32" rx="9" fill={light ? "#f6f6f8" : "#111118"} />
      <path d="M21.4 10.6A7.6 7.6 0 1 0 21.4 21.4" fill="none" stroke={light ? "#111118" : "#f6f6f8"} strokeWidth="2.7" strokeLinecap="round" />
      <circle cx="22.4" cy="16" r="2" fill="#8b7bff" />
    </svg>
  );
}

export function Logo({ className, light }: { className?: string; light?: boolean }) {
  return (
    <span className={cn("inline-flex items-center gap-2.5", light ? "text-white" : "text-ink", className)}>
      <LogoMark light={light} className="size-[30px]" />
      <span className="font-serif text-[1.55em] leading-none tracking-[-0.01em]">Caspa <span className={light ? "italic text-white/70" : "italic text-ink-2"}>Studio</span></span>
    </span>
  );
}
