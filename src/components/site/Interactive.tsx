"use client";

import { useRef, useState, type ReactNode } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

/**
 * Two photos on top of each other with a handle to drag between them.
 * The handle is a real range input, so it works with touch, mouse and the keyboard.
 */
export function CompareSlider({ before, after, beforeLabel, afterLabel, still, children }: {
  before: ReactNode; after: ReactNode; beforeLabel: string; afterLabel: string; still?: boolean; children?: ReactNode;
}) {
  const [pos, setPos] = useState(50);
  return (
    <div className="s-compare relative isolate overflow-hidden rounded-[calc(var(--s-radius)*1.4)] shadow-[0_40px_90px_-40px_rgba(0,0,0,.5)]" style={{ ["--pos" as string]: `${pos}%` }}>
      <div className="aspect-[4/3] w-full @3xl:aspect-[16/9]">{after}</div>
      <div className="absolute inset-0" style={{ clipPath: `inset(0 calc(100% - var(--pos)) 0 0)` }}>{before}</div>
      <span className="pointer-events-none absolute start-4 top-4 rounded-full bg-black/55 px-3 py-1.5 text-[12px] font-semibold uppercase tracking-[0.12em] text-white backdrop-blur">{beforeLabel}</span>
      <span className="pointer-events-none absolute end-4 top-4 rounded-full bg-white/85 px-3 py-1.5 text-[12px] font-semibold uppercase tracking-[0.12em] text-black backdrop-blur">{afterLabel}</span>
      <span className="pointer-events-none absolute inset-y-0 w-[3px] -translate-x-1/2 bg-white shadow-[0_0_20px_rgba(0,0,0,.35)]" style={{ left: "var(--pos)" }}>
        <span className="absolute left-1/2 top-1/2 grid size-12 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-white text-black shadow-[0_10px_30px_rgba(0,0,0,.35)]">
          <ChevronLeft className="-me-1 size-4" /><ChevronRight className="-ms-1 size-4" />
        </span>
      </span>
      {!still && (
        <input type="range" min={0} max={100} step={0.5} value={pos} onChange={(e) => setPos(Number(e.target.value))}
          aria-label={`Drag to compare ${beforeLabel.toLowerCase()} and ${afterLabel.toLowerCase()}`}
          className="absolute inset-0 h-full w-full cursor-ew-resize opacity-0" />
      )}
      {children}
    </div>
  );
}

/** A row of cards that scrolls sideways, with arrow buttons for mouse users. */
export function SnapRail({ children, still }: { children: ReactNode; still?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  const go = (d: number) => { const el = ref.current; if (el) el.scrollBy({ left: d * el.clientWidth * 0.8, behavior: "smooth" }); };
  return (
    <div className="relative">
      <div ref={ref} className="s-rail flex snap-x snap-mandatory gap-4 overflow-x-auto scroll-smooth pb-2 [scrollbar-width:none] @3xl:gap-6 [&::-webkit-scrollbar]:hidden">
        {children}
      </div>
      {!still && (
        <div className="mt-6 flex justify-end gap-2">
          <button type="button" onClick={() => go(-1)} aria-label="Previous" className="grid size-12 place-items-center rounded-full border border-[var(--t-border)] transition hover:bg-[var(--t-card)]"><ChevronLeft className="size-5" /></button>
          <button type="button" onClick={() => go(1)} aria-label="Next" className="grid size-12 place-items-center rounded-full bg-[var(--t-fg)] text-[var(--t-bg)] transition hover:opacity-85"><ChevronRight className="size-5" /></button>
        </div>
      )}
    </div>
  );
}
