import Link from "next/link";
import { type ComponentProps, type ReactNode } from "react";
import { cn } from "@/lib/utils";

type Variant = "primary" | "secondary" | "ghost" | "danger" | "dark" | "accent";
type Size = "sm" | "md" | "lg";

const variants: Record<Variant, string> = {
  primary: "bg-accent text-white hover:bg-accent-strong",
  secondary: "btn-soft text-ink hover:bg-soft/60",
  ghost: "text-ink-2 hover:bg-soft hover:text-ink",
  danger: "bg-bad text-white hover:opacity-90",
  dark: "bg-ink text-on-ink hover:bg-ink-hover",
  accent: "bg-accent text-white hover:bg-accent-strong",
};
const sizes: Record<Size, string> = {
  sm: "h-8 px-3.5 text-[13px] gap-1.5 rounded-[10px]",
  md: "h-10 px-4.5 text-sm gap-2 rounded-xl",
  lg: "h-12 px-6 text-[15px] gap-2 rounded-[14px]",
};

export function buttonClass(variant: Variant = "primary", size: Size = "md", className?: string) {
  return cn(
    "inline-flex shrink-0 items-center justify-center font-semibold whitespace-nowrap transition-[color,background-color,box-shadow,transform] duration-150 disabled:pointer-events-none disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent",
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
  return <div className={cn("rounded-[22px] bg-panel shadow-card", className)} {...props} />;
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
  "w-full rounded-xl border border-line-2 bg-panel px-3.5 text-sm text-ink placeholder:text-ink-3 outline-none transition focus:border-accent focus:ring-3 focus:ring-accent/15 disabled:bg-soft";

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

export function PageHeader({ title, description, actions, sub, icon, art, eyebrow }: { title: string; description?: ReactNode; actions?: ReactNode; sub?: boolean; icon?: ReactNode; /** A drawn picture shown as it is, in place of an icon tile. */ art?: ReactNode; eyebrow?: string }) {
  const H = sub ? "h2" : "h1";
  return (
    <div className={cn("flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between", sub ? "mb-6" : "mb-6 sm:mb-8")}>
      <div className="flex items-center gap-3.5 sm:gap-4">
        {art && !sub && <span className="group shrink-0">{art}</span>}
        {icon && !art && !sub && (
          <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-b from-accent-soft to-accent-soft/40 text-accent shadow-[inset_0_0_0_1px_rgba(108,71,255,.12)] sm:size-12 [&>svg]:size-5 sm:[&>svg]:size-[22px]">{icon}</span>
        )}
        <div>
          {eyebrow && !sub && <p className="mb-1 text-[12px] font-semibold uppercase tracking-[0.1em] text-accent">{eyebrow}</p>}
          <H className={sub ? "text-xl font-semibold tracking-tight" : "text-[1.5rem] font-bold leading-tight tracking-[-0.025em] sm:text-[1.85rem]"}>{title}</H>
          {description && <p className={cn("max-w-2xl text-ink-3", sub ? "mt-1 text-[14px]" : "mt-1 text-[14px] leading-relaxed sm:mt-1.5 sm:text-[15px]")}>{description}</p>}
        </div>
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

export function EmptyState({ icon, title, description, action }: { icon?: ReactNode; title: string; description?: string; action?: ReactNode }) {
  return (
    <div className="relative flex flex-col items-center overflow-hidden px-6 py-16 text-center">
      <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-48 bg-[radial-gradient(50%_70%_at_50%_0%,rgba(108,71,255,.09),transparent)]" />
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
      <div className={cn("h-full rounded-full transition-all", pct >= 100 ? "bg-[#f59e0b]" : "bg-gradient-to-r from-accent to-[#a594ff]")} style={{ width: `${pct}%` }} />
    </div>
  );
}

/**
 * The Maxxe mark: a friendly ghost on a violet tile. It floats, its hem ripples and it blinks now and then;
 * hovering the logo makes it do a little "boo". Every movement is CSS, and stops for reduced-motion visitors.
 */
/** The Maxxe ghost, traced from the brand artwork. Drawn in source units and scaled into a 32-unit box so the CSS motion stays subtle. */
export const GHOST_PATH = "M895 142C1060 142 1195 270 1195 460C1195 640 1050 823 860 823C800 823 765 808 728 808C650 808 590 832 534 862C540 795 600 755 645 720C680 692 708 676 726 648C690 672 640 695 590 695C520 695 480 640 430 605C390 580 360 575 318 588C330 515 410 495 470 482C540 468 575 440 610 360C660 245 740 142 895 142Z";
/** The Maxxe logo: a white ghost with a bright purple outline and purple eyes. */
export const LOGO_PURPLE = "#6c47ff";
/** Maxxe the mascot matches the logo: a white body, the logo purple for the outline and the face. */
export const GHOST_VIOLET = "#ffffff";
export const GHOST_RIM = LOGO_PURPLE;
export const GHOST_FACE = LOGO_PURPLE;
/** Eyes and a small, easy smile, in the artwork's source units (shared by every drawing of the ghost). */
export const GHOST_EYES = [{ cx: 892, cy: 372, rx: 46, ry: 60, r: 0 }, { cx: 1062, cy: 352, rx: 43, ry: 57, r: 0 }];
export const GHOST_SMILE = "M940 484Q1000 506 1050 470";
const GHOST_FIT = "scale(0.0333333) translate(-277 -22)";

export function LogoMark({ className }: { className?: string; light?: boolean }) {
  return (
    <svg viewBox="0 0 32 32" className={cn("caspa-ghost size-8 shrink-0 overflow-visible", className)} aria-hidden>
      <g className="gh-float">
        <g className="gh-body">
          <path transform={GHOST_FIT} d={GHOST_PATH} fill={GHOST_VIOLET} stroke={GHOST_RIM} strokeWidth="52" strokeLinejoin="round" strokeLinecap="round" />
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

/** The brand tile: a solid rounded square with Maxxe's ghost cut out of it. */
export function BrandTile({ className }: { className?: string; light?: boolean }) {
  return (
    <svg viewBox="0 0 32 32" className={cn("size-[1.5em] shrink-0 overflow-visible", className)} aria-hidden>
      <g transform={GHOST_FIT}>
        <path d={GHOST_PATH} fill="#ffffff" stroke={LOGO_PURPLE} strokeWidth="58" strokeLinejoin="round" strokeLinecap="round" />
        <g fill={LOGO_PURPLE}>{GHOST_EYES.map((e) => <ellipse key={e.cx} cx={e.cx} cy={e.cy} rx={e.rx} ry={e.ry} transform={`rotate(${e.r} ${e.cx} ${e.cy})`} />)}</g>
      </g>
    </svg>
  );
}

/** The purple folded-ribbon M, drawn so it stays sharp at any size. Sized to the text's capital height. */
export function MaxxeM({ className }: { className?: string }) {
  // Flat colours (no gradients), so many copies on one page never clash and it works in server and client code.
  return (
    <svg viewBox="0 0 120 97" aria-hidden className={className}>
      <g strokeLinejoin="round" strokeWidth="3">
        <path d="M1.5 1.5H34.5V95.5H1.5Z M85.5 1.5H118.5V95.5H85.5Z" fill="#5d3af3" stroke="#5d3af3" />
        <path d="M1.5 26 L34.5 59 V68 L1.5 35Z M118.5 26 L85.5 59 V68 L118.5 35Z" fill="#3f1fc4" opacity=".4" />
        <path d="M118.5 1.5 H94 L60 33 V85 L118.5 26.5Z" fill="#6f52ff" stroke="#6f52ff" />
        <path d="M1.5 1.5 H26 L60 33 V85 L1.5 26.5Z" fill="#8a6fff" stroke="#8a6fff" />
      </g>
    </svg>
  );
}

/**
 * The Maxxe wordmark: the purple M is the first letter, followed by "axxe", so it reads as one word.
 * `stacked` is the M on its own, for narrow spaces like the icon rail.
 */
export function Logo({ className, light, stacked, noIcon, mark, plain }: { className?: string; light?: boolean; stacked?: boolean; noIcon?: boolean; mark?: boolean; /** The name in letters only, no purple M. */ plain?: boolean }) {
  const tone = light ? "text-white" : "text-black dark:text-white";
  void noIcon; void mark;
  if (stacked) return <span role="img" aria-label="Maxxe" className={cn("caspa-logo inline-grid size-[2.6em] shrink-0 place-items-center", className)}><MaxxeM className="w-[1.9em]" /></span>;
  if (plain) return <span dir="ltr" className={cn("caspa-logo inline-flex whitespace-nowrap", tone, className)}><span className="caspa-word text-[1.18em] font-extrabold leading-none tracking-[-0.045em]">Maxxe</span></span>;
  return (
    <span dir="ltr" role="img" aria-label="Maxxe" className={cn("caspa-logo inline-flex items-baseline whitespace-nowrap", tone, className)}>
      <span aria-hidden className="caspa-word inline-flex items-baseline text-[1.18em] font-extrabold leading-none tracking-[-0.045em]">
        <MaxxeM className="me-[0.035em] h-[0.715em] w-[0.885em] shrink-0 self-baseline" />axxe
      </span>
    </span>
  );
}
