import type { CSSProperties, ReactNode } from "react";
import { Check, Heart, Mail, MousePointerClick, Phone, PhoneMissed, Search, Star } from "lucide-react";
import type { MemberId } from "@/lib/employees/roster";
import { cn } from "@/lib/utils";

/**
 * Little live scenes, one per teammate, that show their job happening: Pip replying to an
 * enquiry, Scout's radar sweeping, Ace hitting the bullseye. Pure CSS loops (see .tw-* in
 * globals.css); they pause when the teammate is fired and sit still for reduced motion.
 * They illustrate the job: nothing in them is real data apart from the business's name.
 */
export type SceneProps = { name: string; host: string };

const card = "rounded-xl bg-panel shadow-[0_1px_2px_rgba(9,9,11,.06),0_6px_16px_-8px_rgba(9,9,11,.18)] ring-1 ring-ink/[.05]";
const bubble = "max-w-[78%] rounded-2xl px-2.5 py-1.5 text-[10.5px] leading-snug";
const chip = "inline-flex items-center gap-1 rounded-full bg-[var(--c2)] px-2 py-0.5 text-[10px] font-semibold text-white shadow-sm";
const d = (s: number): CSSProperties => ({ animationDelay: `${s}s` });

/** Pip: an enquiry comes in, Pip types, a friendly reply is ready. */
function Pip({ name }: SceneProps) {
  return (
    <div className="absolute inset-0 flex flex-col justify-center gap-1.5 px-4">
      <p className={cn(bubble, "tw-s1 self-start rounded-bl-md bg-panel text-ink-2 shadow-sm")}>Hi! Are you free on Saturday morning?</p>
      <p className="tw-mid flex w-fit gap-1 self-end rounded-2xl rounded-br-md bg-[var(--c2)] px-3 py-2">
        {[0, 0.15, 0.3].map((t) => <span key={t} className="tw-dot size-1.5 rounded-full bg-white" style={d(t)} />)}
      </p>
      <p className={cn(bubble, "tw-s3 self-end rounded-br-md bg-[var(--c2)] text-white")}>{`Yes! 10am works. Thanks for choosing ${name} 😊`}</p>
      <span className={cn(chip, "tw-s4 self-end")}><Check className="size-3" />Reply ready to send</span>
    </div>
  );
}

/** Bruno: a workflow runs, step by step, a spark travelling along the line. */
function Bruno() {
  const steps = ["New enquiry", "Wait 1 day", "Send follow-up"];
  return (
    <div className="absolute inset-0 flex items-center px-3">
      <div className="relative flex w-full items-center justify-between">
        <span aria-hidden className="absolute inset-x-8 top-1/2 h-0.5 -translate-y-1/2 rounded-full bg-[color-mix(in_oklab,var(--c1)_35%,transparent)]" />
        <span aria-hidden className="tw-travel absolute top-1/2 size-3 -translate-y-1/2 rounded-full bg-[var(--c2)] shadow-[0_0_0_4px_color-mix(in_oklab,var(--c1)_35%,transparent),0_0_14px_var(--c1)]" />
        {steps.map((s, i) => (
          <div key={s} className={cn(card, "relative z-10 flex w-[30%] flex-col items-center gap-1 px-1.5 py-2 text-center")}>
            <span className={cn("flex size-5 items-center justify-center rounded-full bg-[var(--soft)] text-[var(--c2)]", i === 0 ? "tw-glow1" : i === 1 ? "tw-glow2" : "tw-glow3")}>
              <Check className="size-3" />
            </span>
            <span className="text-[9.5px] font-medium leading-tight text-ink-2">{s}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

/** Millie: five stars fill in, then a warm reply is written. */
function Millie({ name }: SceneProps) {
  return (
    <div className="absolute inset-0 flex flex-col justify-center gap-2 px-4">
      <div className={cn(card, "tw-s1 px-3 py-2")}>
        <div className="relative inline-flex">
          <span className="flex gap-0.5 text-ink/15">{[0, 1, 2, 3, 4].map((i) => <Star key={i} className="size-3.5 fill-current" />)}</span>
          <span className="tw-fill absolute inset-y-0 start-0 flex gap-0.5 overflow-hidden text-amber-400">{[0, 1, 2, 3, 4].map((i) => <Star key={i} className="size-3.5 shrink-0 fill-current" />)}</span>
        </div>
        <p className="mt-1 text-[10.5px] text-ink-2">“Lovely service, will be back!” <span className="text-ink-3">· Sarah</span></p>
      </div>
      <p className={cn(bubble, "tw-s3 flex items-start gap-1.5 self-end rounded-br-md bg-[var(--c2)] text-white")}><Heart className="mt-px size-3 shrink-0 fill-current" />{`Thank you, Sarah! Everyone at ${name} loved having you.`}</p>
      <span className={cn(chip, "tw-s4 self-end")}><Check className="size-3" />Reply ready</span>
    </div>
  );
}

/** Dex: a scan line runs down a page, checks tick, the score ring fills. */
function Dex({ host }: SceneProps) {
  const checks = ["Page title", "Description", "Headings"];
  return (
    <div className="absolute inset-0 flex items-center gap-3 px-4">
      <div className={cn(card, "relative h-[84%] flex-1 overflow-hidden px-2.5 py-2")}>
        <p className="flex items-center gap-1 truncate text-[9.5px] text-ink-3"><Search className="size-2.5 shrink-0" />{host}</p>
        <div className="mt-1.5 space-y-1">
          {checks.map((c, i) => (
            <p key={c} className="flex items-center justify-between gap-1 text-[10px] text-ink-2">
              <span className="truncate">{c}</span>
              <span className={cn("flex size-3.5 items-center justify-center rounded-full bg-[var(--c2)] text-white", ["tw-s2", "tw-s3", "tw-s4"][i])}><Check className="size-2.5" /></span>
            </p>
          ))}
        </div>
        <span aria-hidden className="tw-scan pointer-events-none absolute inset-x-0 h-6 bg-[linear-gradient(180deg,transparent,color-mix(in_oklab,var(--c1)_45%,transparent))] after:absolute after:inset-x-0 after:bottom-0 after:h-px after:bg-[var(--c2)]" />
      </div>
      <div className="relative size-[68px] shrink-0">
        <svg viewBox="0 0 36 36" className="size-full -rotate-90">
          <circle cx="18" cy="18" r="15.5" fill="none" stroke="currentColor" strokeWidth="3.5" className="text-ink/10" />
          <circle cx="18" cy="18" r="15.5" fill="none" stroke="var(--c2)" strokeWidth="3.5" strokeLinecap="round" pathLength={100} strokeDasharray="100" className="tw-ring" />
        </svg>
        <span className="absolute inset-0 flex flex-col items-center justify-center">
          <Search className="size-3.5 text-[var(--c2)]" />
          <span className="text-[8.5px] font-semibold text-ink-3">Google</span>
        </span>
      </div>
    </div>
  );
}

/** Ziggy: posts slide up a phone screen while likes float away. */
function Ziggy({ name }: SceneProps) {
  const posts = [
    { bg: "linear-gradient(135deg,var(--c1),var(--c2))", text: "New this week" },
    { bg: "linear-gradient(135deg,#fbbf24,#f472b6)", text: "Behind the scenes" },
    { bg: "linear-gradient(135deg,#60a5fa,#a78bfa)", text: "Customer favourite" },
  ];
  return (
    <div className="absolute inset-0 flex items-center justify-center">
      <div className="relative h-[88%] w-[96px] overflow-hidden rounded-[16px] bg-panel p-1.5 shadow-[0_0_0_3px_rgba(9,9,11,.85),0_10px_24px_-10px_rgba(9,9,11,.5)]">
        <div className="tw-slide flex flex-col gap-1.5">
          {[...posts, posts[0]].map((p, i) => (
            <div key={i} className="shrink-0">
              <div className="flex h-[58px] items-end rounded-lg p-1.5" style={{ background: p.bg }}>
                <span className="text-[8.5px] font-bold leading-tight text-white drop-shadow">{p.text}</span>
              </div>
              <p className="mt-0.5 truncate text-[7.5px] font-semibold text-ink-2">{name}</p>
            </div>
          ))}
        </div>
      </div>
      {[[-62, 0], [58, 0.9], [-40, 1.8], [70, 2.5]].map(([x, t]) => (
        <Heart key={x} aria-hidden className="tw-rise absolute bottom-3 size-4 fill-[var(--c2)] text-[var(--c2)]" style={{ insetInlineStart: `calc(50% + ${x}px)`, ...d(t) }} />
      ))}
    </div>
  );
}

/** Scout: a radar sweeps and competitors ping up, each with a price. */
function Scout() {
  const blips: [number, number, string, number][] = [[24, 30, "£45", 0.2], [68, 24, "£60", 1.1], [60, 70, "£38", 1.9]];
  return (
    <div className="absolute inset-0 flex items-center justify-center">
      <div className="relative size-[108px] rounded-full bg-[radial-gradient(circle,color-mix(in_oklab,var(--c1)_18%,var(--color-panel))_0%,var(--color-panel)_70%)] ring-1 ring-[color-mix(in_oklab,var(--c1)_45%,transparent)]">
        <span aria-hidden className="absolute inset-[22%] rounded-full ring-1 ring-[color-mix(in_oklab,var(--c1)_35%,transparent)]" />
        <span aria-hidden className="absolute inset-[44%] rounded-full bg-[var(--c2)]" />
        <span aria-hidden className="tw-sweep absolute inset-0 rounded-full bg-[conic-gradient(from_0deg,color-mix(in_oklab,var(--c2)_55%,transparent),transparent_28%)]" />
        {blips.map(([x, y, price, t]) => (
          <span key={price} className="absolute" style={{ insetInlineStart: `${x}%`, top: `${y}%` }}>
            <span aria-hidden className="tw-ping absolute -inset-1 rounded-full bg-[var(--c2)]" style={d(t)} />
            <span className="relative block size-2 rounded-full bg-[var(--c2)] ring-2 ring-panel" />
            <span className="tw-tag absolute start-2.5 -top-1 whitespace-nowrap rounded-md bg-panel px-1 text-[9px] font-semibold text-ink shadow-sm" style={d(t)}>{price}</span>
          </span>
        ))}
      </div>
    </div>
  );
}

/** Dot: a missed call, an instant text back, a lead saved. */
function Dot({ name }: SceneProps) {
  return (
    <div className="absolute inset-0 flex flex-col justify-center gap-1.5 px-4">
      <div className={cn(card, "tw-s1 flex items-center gap-2 self-start px-2.5 py-1.5")}>
        <span className="tw-shake flex size-6 items-center justify-center rounded-full bg-[var(--c2)] text-white"><PhoneMissed className="size-3.5" /></span>
        <span className="text-[10.5px] font-medium text-ink-2">Missed call · 07700 900123</span>
      </div>
      <p className={cn(bubble, "tw-s2 self-end rounded-br-md bg-[var(--c2)] text-white")}>{`Sorry we missed you! This is ${name}. How can we help?`}</p>
      <p className={cn(bubble, "tw-s3 self-start rounded-bl-md bg-panel text-ink-2 shadow-sm")}>Boiler repair, tomorrow if you can?</p>
      <span className={cn(chip, "tw-s4 self-end")}><Phone className="size-3" />Lead saved for you</span>
    </div>
  );
}

/** Ace: the arrow flies in and hits the bullseye; the ad goes out to the right people. */
function Ace({ name }: SceneProps) {
  return (
    <div className="absolute inset-0 flex items-center gap-3 px-4">
      <div className="relative size-[92px] shrink-0">
        {[0, 18, 34].map((inset, i) => (
          <span key={inset} aria-hidden className={cn("absolute rounded-full", i % 2 ? "bg-panel" : "bg-[var(--c2)]")} style={{ inset: `${inset}%` }} />
        ))}
        <span aria-hidden className="tw-hit absolute inset-[34%] rounded-full ring-4 ring-[var(--c1)]" />
        <span aria-hidden className="tw-arrow absolute start-1/2 top-1/2 flex h-1 w-[78px] -translate-y-1/2 items-center">
          <span className="size-0 border-y-[5px] border-e-[8px] border-y-transparent border-e-ink" />
          <span className="h-[3px] flex-1 bg-ink" />
          <span className="h-2.5 w-2 rounded-sm bg-[var(--c2)]" />
        </span>
      </div>
      <div className={cn(card, "tw-s3 min-w-0 flex-1 px-2.5 py-2")}>
        <p className="text-[8.5px] font-medium text-ink-3">Sponsored</p>
        <p className="truncate text-[11px] font-semibold">{name}</p>
        <p className="text-[10px] leading-snug text-ink-2">Book this week and get seen first.</p>
        <span className="tw-s4 mt-1 inline-flex items-center gap-1 rounded-md bg-[var(--c2)] px-1.5 py-0.5 text-[9.5px] font-semibold text-white"><MousePointerClick className="size-3" />Book now</span>
      </div>
    </div>
  );
}

/** Penny: an email flies into the inbox, one after another. */
function Penny({ name }: SceneProps) {
  const rows = [`News from ${name}`, "A little thank you", "We've missed you!"];
  return (
    <div className="absolute inset-0 flex items-center px-4">
      <div className={cn(card, "relative w-full overflow-hidden px-2.5 py-2")}>
        <p className="mb-1 flex items-center gap-1 text-[9.5px] font-semibold text-ink-3"><Mail className="size-3" />Inbox</p>
        {rows.map((r, i) => (
          <p key={r} className={cn("flex items-center gap-1.5 border-t border-line/70 py-1 text-[10.5px]", ["tw-s1", "tw-s2", "tw-s3"][i])}>
            <span className="size-1.5 shrink-0 rounded-full bg-[var(--c2)]" />
            <span className="truncate font-semibold text-ink">{r}</span>
          </p>
        ))}
      </div>
      <span aria-hidden className="tw-fly absolute start-2 top-3 flex size-7 items-center justify-center rounded-lg bg-[var(--c2)] text-white shadow-md"><Mail className="size-4" /></span>
    </div>
  );
}

const SCENES: Record<Exclude<MemberId, "caspa">, (p: SceneProps) => ReactNode> = {
  pip: Pip, bruno: Bruno, millie: Millie, dex: Dex, ziggy: Ziggy, scout: Scout, dot: Dot, ace: Ace, penny: Penny,
};

export function TeamScene({ id, ...p }: SceneProps & { id: Exclude<MemberId, "caspa"> }) {
  const S = SCENES[id];
  return <S {...p} />;
}
