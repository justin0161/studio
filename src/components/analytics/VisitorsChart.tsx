"use client";

import { useId, useMemo, useRef, useState } from "react";

const fmtDay = (d: string, long = false) =>
  new Date(`${d}T12:00:00Z`).toLocaleDateString("en-GB", long ? { weekday: "short", day: "numeric", month: "short" } : { day: "numeric", month: "short" });

/** A round, even top for the scale so the middle line is a whole number: 7 -> 8, 23 -> 30, 140 -> 200. */
function niceMax(n: number) {
  if (n <= 4) return 4;
  const p = 10 ** Math.floor(Math.log10(n));
  const m = ([1, 2, 3, 4, 5, 6, 8, 10].find((s) => s * p >= n) ?? 10) * p;
  return m % 2 ? m + 1 : m;
}

/**
 * Visitors per day as one calm line with a soft wash under it. Hover or tap anywhere
 * to read a day; a table view below carries the same numbers for screen readers.
 */
export function VisitorsChart({ data }: { data: [string, number][] }) {
  const W = 1000, H = 220;
  const id = useId();
  const box = useRef<HTMLDivElement>(null);
  const [hover, setHover] = useState<number | null>(null);
  const max = niceMax(Math.max(0, ...data.map(([, n]) => n)));
  const pts = useMemo(() => data.map(([, n], i) => [data.length === 1 ? W / 2 : (i / (data.length - 1)) * W, H - (n / max) * H] as const), [data, max]);
  const line = pts.map(([x, y], i) => `${i ? "L" : "M"}${x.toFixed(1)},${y.toFixed(1)}`).join(" ");
  const area = `${line} L${W},${H} L0,${H} Z`;
  const ticks = [max, max / 2, 0];
  // Label a handful of dates along the bottom, never all of them.
  const every = Math.max(1, Math.ceil(data.length / 6));
  const labels = data.map(([d], i) => ({ d, i })).filter(({ i }) => i % every === 0 && data.length - 1 - i >= every / 2).concat({ d: data[data.length - 1][0], i: data.length - 1 });

  const pick = (clientX: number) => {
    const r = box.current?.getBoundingClientRect();
    if (!r || !data.length) return;
    const t = Math.min(1, Math.max(0, (clientX - r.left) / r.width));
    setHover(Math.round(t * (data.length - 1)));
  };

  const h = hover !== null ? { d: data[hover][0], n: data[hover][1], x: (pts[hover][0] / W) * 100, y: (pts[hover][1] / H) * 100 } : null;

  return (
    <div>
      <div className="flex">
        {/* Scale */}
        <div className="relative w-9 shrink-0 text-[11px] tabular-nums text-ink-3" style={{ height: H }} aria-hidden>
          {ticks.map((t, i) => (
            <span key={t} className="absolute end-2 -translate-y-1/2" style={{ top: `${(i / (ticks.length - 1)) * 100}%` }}>{t.toLocaleString("en-GB")}</span>
          ))}
        </div>
        <div ref={box} className="relative min-w-0 flex-1 touch-pan-y" style={{ height: H }}
          onPointerMove={(e) => pick(e.clientX)} onPointerDown={(e) => pick(e.clientX)} onPointerLeave={() => setHover(null)}
          role="img" aria-label={`Visitors per day, from ${fmtDay(data[0][0], true)} to ${fmtDay(data[data.length - 1][0], true)}. Highest day: ${Math.max(...data.map(([, n]) => n)).toLocaleString("en-GB")} visitors.`}>
          <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" className="absolute inset-0 size-full overflow-visible text-accent">
            <defs>
              <linearGradient id={`${id}-wash`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="currentColor" stopOpacity="0.16" />
                <stop offset="100%" stopColor="currentColor" stopOpacity="0.02" />
              </linearGradient>
            </defs>
            {ticks.map((t, i) => (
              <line key={t} x1="0" x2={W} y1={(i / (ticks.length - 1)) * H} y2={(i / (ticks.length - 1)) * H} className="stroke-line" strokeWidth="1" vectorEffect="non-scaling-stroke" />
            ))}
            <path d={area} fill={`url(#${id}-wash)`} />
            <path d={line} fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
            {h && <line x1={(h.x / 100) * W} x2={(h.x / 100) * W} y1="0" y2={H} className="stroke-ink-3/40" strokeWidth="1" vectorEffect="non-scaling-stroke" />}
          </svg>
          {h && (
            <>
              <span aria-hidden className="pointer-events-none absolute size-[11px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-accent ring-2 ring-panel" style={{ left: `${h.x}%`, top: `${h.y}%` }} />
              <div role="status" className={`pointer-events-none absolute z-10 whitespace-nowrap ${h.y < 50 ? "bottom-2" : "top-2"} rounded-lg bg-ink px-2.5 py-1.5 text-[12px] text-on-ink shadow-pop`}
                style={{ left: `${Math.min(88, Math.max(12, h.x))}%`, transform: "translateX(-50%)" }}>
                <span className="font-semibold">{h.n === 1 ? "1 visitor" : `${h.n.toLocaleString("en-GB")} visitors`}</span>
                <span className="ms-1.5 text-on-ink/70">{fmtDay(h.d, true)}</span>
              </div>
            </>
          )}
        </div>
      </div>
      {/* Dates */}
      <div className="relative ms-9 mt-2 h-4 text-[11px] text-ink-3" aria-hidden>
        {labels.map(({ d, i }, k) => (
          <span key={d} className={`absolute -translate-x-1/2 whitespace-nowrap first:translate-x-0 last:-translate-x-full ${k % 2 && k < labels.length - 1 ? "hidden sm:block" : ""}`} style={{ left: `${data.length === 1 ? 50 : (i / (data.length - 1)) * 100}%` }}>
            {i === data.length - 1 ? "Today" : fmtDay(d)}
          </span>
        ))}
      </div>
      <details className="group mt-4">
        <summary className="cursor-pointer list-none text-[12.5px] font-medium text-ink-3 hover:text-ink [&::-webkit-details-marker]:hidden">
          <span className="group-open:hidden">Show the numbers as a table</span><span className="hidden group-open:inline">Hide the table</span>
        </summary>
        <div className="mt-3 max-h-64 overflow-auto rounded-xl ring-1 ring-line">
          <table className="w-full text-[13px]">
            <thead className="sticky top-0 bg-panel text-start text-ink-3"><tr><th className="px-3 py-2 text-start font-medium">Day</th><th className="px-3 py-2 text-end font-medium">Visitors</th></tr></thead>
            <tbody>
              {[...data].reverse().map(([d, n]) => (
                <tr key={d} className="border-t border-line"><td className="px-3 py-1.5">{fmtDay(d, true)}</td><td className="px-3 py-1.5 text-end tabular-nums">{n.toLocaleString("en-GB")}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </div>
  );
}
