import Link from "next/link";
import { type ComponentProps, type ReactNode } from "react";
import { cn } from "@/lib/utils";

type Variant = "primary" | "secondary" | "ghost" | "danger" | "dark" | "accent";
type Size = "sm" | "md" | "lg";

const variants: Record<Variant, string> = {
  primary: "bg-ink text-on-ink hover:bg-ink-hover shadow-[0_1px_0_rgba(255,255,255,.12)_inset,0_1px_2px_rgba(17,17,24,.3)]",
  secondary: "bg-panel text-ink shadow-card hover:bg-soft",
  ghost: "text-ink-2 hover:bg-soft hover:text-ink",
  danger: "bg-bad text-white hover:opacity-90",
  dark: "bg-ink text-on-ink hover:bg-ink-hover",
  accent: "bg-ink text-on-ink hover:bg-ink-hover shadow-[0_1px_0_rgba(255,255,255,.12)_inset,0_1px_2px_rgba(17,17,24,.3)]",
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
  return <select className={cn(fieldBase, "h-10 pe-8", className)} {...props} />;
}
export function Label({ className, ...props }: ComponentProps<"label">) {
  return <label className={cn("mb-1.5 block text-[13px] font-medium text-ink-2", className)} {...props} />;
}

export function PageHeader({ title, description, actions, sub, icon, eyebrow }: { title: string; description?: ReactNode; actions?: ReactNode; sub?: boolean; icon?: ReactNode; eyebrow?: string }) {
  const H = sub ? "h2" : "h1";
  return (
    <div className={cn("flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between", sub ? "mb-6" : "mb-8")}>
      <div className="flex items-center gap-4">
        {icon && !sub && (
          <span className="hidden size-11 shrink-0 items-center justify-center rounded-xl bg-panel text-ink-2 shadow-card sm:flex [&>svg]:size-5">{icon}</span>
        )}
        <div>
          {eyebrow && !sub && <p className="mb-1 text-[12px] font-semibold uppercase tracking-[0.1em] text-accent">{eyebrow}</p>}
          <H className={sub ? "text-xl font-semibold tracking-tight" : "text-[1.6rem] font-semibold leading-tight tracking-[-0.03em] sm:text-[1.75rem]"}>{title}</H>
          {description && <p className={cn("max-w-2xl text-ink-3", sub ? "mt-1 text-[14px]" : "mt-1 text-[14.5px]")}>{description}</p>}
        </div>
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

export function EmptyState({ icon, title, description, action }: { icon?: ReactNode; title: string; description?: string; action?: ReactNode }) {
  return (
    <div className="relative flex flex-col items-center overflow-hidden px-6 py-16 text-center">
      <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-48 bg-[radial-gradient(50%_70%_at_50%_0%,rgba(114,104,205,.09),transparent)]" />
      {icon && (
        <div className="relative mb-5">
          <span aria-hidden className="absolute -inset-3 rounded-[22px] border border-dashed border-accent/20" />
          <div className="relative flex size-14 items-center justify-center rounded-2xl bg-gradient-to-b from-panel to-accent-soft text-accent shadow-card [&>svg]:size-6">{icon}</div>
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
  const dot = { accent: "bg-accent", warn: "bg-[#f59e0b]", bad: "bg-bad", good: "bg-good" }[tone];
  return (
    <div role={tone === "bad" ? "alert" : undefined} className={cn("flex gap-3 rounded-xl bg-soft/70 px-4 py-3 text-[13.5px] leading-relaxed text-ink-2 ring-1 ring-inset ring-line/80 [&_strong]:font-semibold [&_strong]:text-ink", tone === "bad" && "bg-bad-soft text-bad ring-bad/15", className)}>
      <span aria-hidden className={cn("mt-[7px] size-1.5 shrink-0 rounded-full", dot)} />
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  );
}

export function Meter({ value, max }: { value: number; max: number }) {
  const pct = max > 0 ? Math.min(100, Math.round((value / max) * 100)) : 0;
  return (
    <div className="h-1.5 w-full overflow-hidden rounded-full bg-ink/[.07]">
      <div className={cn("h-full rounded-full transition-all", pct >= 100 ? "bg-[#f59e0b]" : "bg-gradient-to-r from-accent to-[#8478ea]")} style={{ width: `${pct}%` }} />
    </div>
  );
}

/**
 * The Caspa mark: a friendly ghost on a violet tile. It floats, its hem ripples and it blinks now and then;
 * hovering the logo makes it do a little "boo". Every movement is CSS, and stops for reduced-motion visitors.
 */
/** The Caspa ghost, traced from the brand artwork. Drawn in source units and scaled into a 32-unit box so the CSS motion stays subtle. */
export const GHOST_PATH = "M895 142C1060 142 1195 270 1195 460C1195 640 1050 823 860 823C800 823 765 808 728 808C650 808 590 832 534 862C540 795 600 755 645 720C680 692 708 676 726 648C690 672 640 695 590 695C520 695 480 640 430 605C390 580 360 575 318 588C330 515 410 495 470 482C540 468 575 440 610 360C660 245 740 142 895 142Z";
/** Deep brand purple for Caspa's body, a slightly lighter rim so it stays crisp on dark backgrounds, and white features. */
export const GHOST_VIOLET = "#2a1a86";
export const GHOST_RIM = "#4b37d2";
export const GHOST_FACE = "#ffffff";
/** Eyes and a small, easy smile, in the artwork's source units (shared by every drawing of the ghost). */
export const GHOST_EYES = [{ cx: 892, cy: 372, rx: 46, ry: 60, r: 0 }, { cx: 1062, cy: 352, rx: 43, ry: 57, r: 0 }];
export const GHOST_SMILE = "M940 484Q1000 506 1050 470";
const GHOST_FIT = "scale(0.0333333) translate(-277 -22)";

export function LogoMark({ className }: { className?: string; light?: boolean }) {
  return (
    <svg viewBox="0 0 32 32" className={cn("caspa-ghost size-8 shrink-0 overflow-visible", className)} aria-hidden>
      <g className="gh-float">
        <g className="gh-body">
          <path transform={GHOST_FIT} d={GHOST_PATH} fill={GHOST_VIOLET} stroke={GHOST_RIM} strokeWidth="40" strokeLinejoin="round" strokeLinecap="round" />
          <g className="gh-look">
            <g className="gh-eyes" fill={GHOST_FACE}>
              <g transform={GHOST_FIT}>
                {GHOST_EYES.map((e) => <ellipse key={e.cx} cx={e.cx} cy={e.cy} rx={e.rx} ry={e.ry} transform={`rotate(${e.r} ${e.cx} ${e.cy})`} />)}
              </g>
            </g>
          </g>
          <path transform={GHOST_FIT} d={GHOST_SMILE} fill="none" stroke={GHOST_FACE} strokeWidth="34" strokeLinecap="round" />
        </g>
      </g>
    </svg>
  );
}

/** The brand tile: a solid rounded square with Caspa's ghost cut out of it. */
export function BrandTile({ className, light }: { className?: string; light?: boolean }) {
  return (
    <svg viewBox="0 0 32 32" className={cn("size-[1.15em] shrink-0", light ? "text-white" : "text-black dark:text-white", className)} aria-hidden>
      <rect width="32" height="32" rx="9" fill="currentColor" />
      <g transform="translate(5.2 5.6) scale(0.7)" className={light ? "fill-black" : "fill-white dark:fill-black"}>
        <path transform={GHOST_FIT} d={GHOST_PATH} />
      </g>
      <g transform="translate(5.2 5.6) scale(0.7)" className={light ? "fill-white" : "fill-black dark:fill-white"}>
        <g transform={GHOST_FIT}>{GHOST_EYES.map((e) => <ellipse key={e.cx} cx={e.cx} cy={e.cy} rx={e.rx} ry={e.ry} transform={`rotate(${e.r} ${e.cx} ${e.cy})`} />)}</g>
      </g>
    </svg>
  );
}

export function Logo({ className, light, stacked, noIcon }: { className?: string; light?: boolean; stacked?: boolean; noIcon?: boolean }) {
  const tone = light ? "text-white" : "text-black dark:text-white";
  // Narrow spaces (the app's icon rail): just the tile.
  if (stacked) return (
    <span dir="ltr" className={cn("caspa-logo inline-flex items-center", tone, className)}>
      <span className="sr-only">Caspa Studio</span>
      <BrandTile light={light} className="size-[1.6em]" />
    </span>
  );
  return (
    <span dir="ltr" className={cn("caspa-logo inline-flex items-center gap-[0.45em] whitespace-nowrap", tone, className)}>
      {!noIcon && <BrandTile light={light} />}
      <span className="caspa-word text-[1.12em] leading-none tracking-[-0.03em]">
        <span className="font-semibold">Caspa</span><span className="font-normal opacity-60"> Studio</span>
      </span>
    </span>
  );
}
