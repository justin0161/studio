import Link from "next/link";
import { Eye, Inbox, Sparkles, TrendingDown, TrendingUp } from "lucide-react";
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

/** A smooth area chart: the shape of the period at a glance, latest point marked. Empty periods show a calm dashed baseline. */
function Area({ bars, tint, id, label }: { bars: number[]; tint: string; id: string; label: string }) {
  const W = 240, H = 56, n = Math.max(2, bars.length);
  const max = Math.max(1, ...bars);
  const empty = bars.every((b) => b === 0);
  if (empty) return <div aria-hidden className="mt-3 h-10 border-b-2 border-dashed border-line" />;
  const pts = (bars.length > 1 ? bars : [bars[0] ?? 0, bars[0] ?? 0]).map((b, i) => [(i / (n - 1)) * W, H - 4 - (b / max) * (H - 12)] as const);
  // Catmull-Rom to Bezier, for a soft line.
  let d = `M${pts[0][0]},${pts[0][1]}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] ?? pts[i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] ?? p2;
    d += ` C${p1[0] + (p2[0] - p0[0]) / 6},${p1[1] + (p2[1] - p0[1]) / 6} ${p2[0] - (p3[0] - p1[0]) / 6},${p2[1] - (p3[1] - p1[1]) / 6} ${p2[0]},${p2[1]}`;
  }
  const last = pts[pts.length - 1];
  return (
    <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" role="img" aria-label={label} className="mt-3 h-10 w-full overflow-visible">
      <defs>
        <linearGradient id={`area-${id}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={tint} stopOpacity=".28" />
          <stop offset="100%" stopColor={tint} stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={`${d} L${W},${H} L0,${H} Z`} fill={`url(#area-${id})`} />
      <path d={d} fill="none" stroke={tint} strokeWidth="2" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
      <circle cx={last[0]} cy={last[1]} r="3.5" fill="var(--panel)" stroke={tint} strokeWidth="2" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

function Cell({ c }: { c: StatCell }) {
  const Icon = ICONS[c.icon];
  const total = c.bars.reduce((a, b) => a + b, 0);
  return (
    <Link href={c.href} title={c.foot} className="group relative flex min-w-0 flex-1 flex-col justify-between overflow-hidden rounded-[22px] border border-line bg-panel p-3.5 shadow-card transition duration-300 hover:-translate-y-0.5 hover:border-line-2 hover:shadow-lift sm:p-5">
      <span className="flex items-center justify-between gap-2">
        <span className="truncate text-[12.5px] font-medium text-ink-3">{c.label}<span className="hidden font-normal text-ink-3/70 xl:inline"> · {c.span[0] === "Midnight" ? "since midnight" : "30 days"}</span></span>
        <span className="grid size-7 shrink-0 place-items-center rounded-lg" style={{ background: `color-mix(in srgb, ${c.tint} 12%, transparent)`, color: c.tint }}><Icon className="size-3.5" /></span>
      </span>
      <span className="mt-1.5 flex flex-wrap items-baseline gap-x-2 gap-y-1">
        <span className={cn("text-[26px] font-semibold leading-none tracking-[-0.04em] tabular-nums sm:text-[30px]", c.value === 0 && "text-ink-3/60")}>{nf(c.value)}</span>
        {typeof c.delta === "number" && (
          <span className={cn("inline-flex items-center gap-0.5 rounded-md px-1.5 py-0.5 text-[11px] font-semibold", c.delta >= 0 ? "bg-good-soft text-good" : "bg-bad-soft text-bad")}>
            {c.delta >= 0 ? <TrendingUp className="size-3" /> : <TrendingDown className="size-3" />}{`${c.delta >= 0 ? "+" : ""}${c.delta}%`}
          </span>
        )}
        {c.badge && !c.badge.pulse && <span className="text-[11.5px] font-medium text-ink-3">{c.badge.text}</span>}
      </span>
      {total === 0 && c.value === 0 && <span className="mt-2 hidden line-clamp-2 text-[12.5px] leading-snug text-ink-3 sm:block">{c.foot}</span>}
      <span className="hidden sm:block"><Area bars={c.bars} tint={c.tint} id={c.id} label={`${c.label}: ${nf(total)} ${total === 1 ? c.unit[0] : c.unit[1]} from ${c.span[0].toLowerCase()} to ${c.span[1].toLowerCase()}`} /></span>
    </Link>
  );
}

/** How the website is doing: three cards, each with a smooth little chart. Side by side on phones, stacked beside the globe on big screens. */
export function StatsBoard({ cells, row }: { cells: StatCell[]; period?: string; row?: boolean }) {
  return (
    <section aria-label="How it's doing" className={row ? "grid grid-cols-3 gap-2.5 sm:gap-4" : "grid grid-cols-3 gap-2.5 sm:gap-3 lg:flex lg:h-full lg:flex-col"}>
      {cells.map((c) => <Cell key={c.id} c={c} />)}
    </section>
  );
}
