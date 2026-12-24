import Link from "next/link";
import { ArrowRight, Eye, Inbox, Sparkles, TrendingDown, TrendingUp } from "lucide-react";
import { cn } from "@/lib/utils";

export type StatCell = {
  id: string;
  label: string;
  value: number;
  /** What the number means, or what to do when it's zero. */
  foot: string;
  icon: "today" | "visitors" | "leads";
  tint: string;
  href: string;
  /** Bars, oldest first; the last one is "now". */
  bars: number[];
  /** Under the bars: where they start and end, e.g. ["Midnight", "Now"]. */
  span: [string, string];
  /** What each bar is, for its hover label, e.g. "Mon 21 Dec". */
  marks: string[];
  /** The counted thing, for the hover label, e.g. ["visitor", "visitors"]. */
  unit: [string, string];
  delta?: number | null;
  badge?: { text: string; pulse?: boolean };
};

const ICONS = { today: Sparkles, visitors: Eye, leads: Inbox } as const;
const nf = (n: number) => n.toLocaleString("en-GB");

/** A row of slim bars, the latest one solid, with empty days kept as faint stubs so the rhythm still reads. */
function Bars({ bars, tint, span, marks, unit }: { bars: number[]; tint: string; span: [string, string]; marks: string[]; unit: [string, string] }) {
  const max = Math.max(1, ...bars);
  const empty = bars.every((b) => b === 0);
  return (
    <div className="hidden w-[46%] shrink-0 sm:block" aria-hidden>
      <div className="flex h-10 items-end gap-[2px]" style={{ "--t": tint } as React.CSSProperties}>
        {bars.map((b, i) => {
          const last = i === bars.length - 1;
          return (
            <span key={i} title={`${marks[i] ?? ""}: ${b} ${b === 1 ? unit[0] : unit[1]}`} className="group/bar flex h-full min-w-0 flex-1 items-end">
              <span className={cn("w-full rounded-[2px] transition-[height,filter] duration-500 group-hover/bar:brightness-90", b ? (last ? "bg-[var(--t)]" : "bg-[color-mix(in_srgb,var(--t)_45%,transparent)]") : empty ? "bg-line" : "bg-[color-mix(in_srgb,var(--t)_14%,transparent)]")} style={{ height: b ? `${Math.max(10, (b / max) * 100)}%` : "3px" }} />
            </span>
          );
        })}
      </div>
      <div className="mt-1 flex justify-between text-[10.5px] font-medium text-ink-3"><span>{span[0]}</span><span>{span[1]}</span></div>
    </div>
  );
}

function Cell({ c }: { c: StatCell }) {
  const Icon = ICONS[c.icon];
  return (
    <Link href={c.href} title={c.foot} className="group relative flex min-w-0 flex-1 items-center gap-4 overflow-hidden p-3 transition-colors duration-300 hover:bg-soft/50 sm:px-5 sm:py-4">
      {/* A soft wash of the stat's colour that brightens on hover. */}
      <span aria-hidden className="pointer-events-none absolute inset-y-0 start-0 w-40 opacity-60 transition-opacity duration-300 group-hover:opacity-100" style={{ background: `radial-gradient(100% 100% at 0% 50%, color-mix(in srgb, ${c.tint} 10%, transparent), transparent 70%)` }} />
      <span className="relative min-w-0 flex-1">
        <span className="flex items-center gap-2">
          <span className="grid size-7 shrink-0 place-items-center rounded-[9px]" style={{ background: `color-mix(in srgb, ${c.tint} 12%, transparent)`, color: c.tint }}><Icon className="size-3.5" /></span>
          <span className="hidden truncate text-[13px] font-medium text-ink-2 sm:block">{c.label}</span>
        </span>
        <span className="mt-2 flex items-baseline gap-2">
          <span className={cn("text-[26px] font-semibold leading-none tracking-[-0.045em] tabular-nums sm:text-[32px]", c.value === 0 && "text-ink-3/70")}>{nf(c.value)}</span>
          {typeof c.delta === "number" && (
            <span className={cn("hidden items-center gap-0.5 rounded-full px-1.5 py-0.5 text-[11px] font-semibold sm:inline-flex", c.delta >= 0 ? "bg-good-soft text-good" : "bg-bad/10 text-bad")}>
              {c.delta >= 0 ? <TrendingUp className="size-3" /> : <TrendingDown className="size-3" />}{`${c.delta >= 0 ? "+" : ""}${c.delta}%`}
            </span>
          )}
          {c.badge && !c.badge.pulse && <span className="hidden truncate text-[11.5px] font-medium text-ink-3 sm:inline">{c.badge.text}</span>}
        </span>
        <span className="mt-1 block text-[12px] font-medium leading-tight text-ink-2 sm:hidden">{c.label}</span>
      </span>
      <Bars bars={c.bars} tint={c.tint} span={c.span} marks={c.marks} unit={c.unit} />
    </Link>
  );
}

/** How the website is doing: three compact numbers, each with its own little chart. Side by side on phones, stacked beside the globe on big screens. */
export function StatsBoard({ cells, period }: { cells: StatCell[]; period: string }) {
  return (
    <section aria-labelledby="stats-title" className="flex h-full flex-col overflow-hidden rounded-[24px] bg-panel shadow-card ring-1 ring-line sm:rounded-[26px]">
      <div className="flex items-center justify-between gap-3 border-b border-line/70 px-4 py-3 sm:px-5">
        <h2 id="stats-title" className="text-[13.5px] font-semibold tracking-[-0.01em]">How it&apos;s doing <span className="font-normal text-ink-3">· {period}</span></h2>
        <Link href="/app/analytics" className="inline-flex items-center gap-1 text-[12.5px] font-semibold text-ink-2 transition hover:text-ink">Full report<ArrowRight className="size-3.5 rtl:rotate-180" /></Link>
      </div>
      <div className="grid flex-1 grid-cols-3 divide-x divide-line/70 lg:flex lg:flex-col lg:divide-x-0 lg:divide-y rtl:divide-x-reverse">
        {cells.map((c) => <Cell key={c.id} c={c} />)}
      </div>
    </section>
  );
}
