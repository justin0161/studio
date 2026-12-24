"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

/** A row of cards you swipe on a phone; on a computer, round arrow buttons move it one card at a time. */
export function CardScroller({ children, label }: { children: ReactNode; label: string }) {
  const row = useRef<HTMLUListElement>(null);
  const [edge, setEdge] = useState({ start: true, end: false });

  useEffect(() => {
    const el = row.current;
    if (!el) return;
    const check = () => setEdge({ start: el.scrollLeft < 8, end: el.scrollLeft + el.clientWidth > el.scrollWidth - 8 });
    check();
    el.addEventListener("scroll", check, { passive: true });
    window.addEventListener("resize", check);
    return () => { el.removeEventListener("scroll", check); window.removeEventListener("resize", check); };
  }, []);

  const move = (dir: 1 | -1) => {
    const el = row.current;
    const card = el?.querySelector("li");
    if (!el || !card) return;
    el.scrollBy({ left: dir * (card.getBoundingClientRect().width + 16), behavior: "smooth" });
  };

  const btn = "grid size-11 place-items-center rounded-full bg-white text-[#0f172a] shadow-[0_8px_24px_-10px_rgba(15,23,42,.35)] ring-1 ring-black/[.06] transition hover:scale-105 hover:shadow-[0_12px_30px_-10px_rgba(15,23,42,.45)] disabled:pointer-events-none disabled:opacity-35";
  return (
    <div className="relative">
      <ul ref={row} aria-label={label} className="flex snap-x snap-mandatory gap-4 overflow-x-auto scroll-px-5 px-5 pb-6 pt-2 [scrollbar-width:none] sm:scroll-px-8 sm:px-8 lg:scroll-px-0 lg:px-0 [&::-webkit-scrollbar]:hidden">
        {children}
      </ul>
      <div className="mt-1 hidden justify-end gap-2 lg:flex">
        <button type="button" onClick={() => move(-1)} disabled={edge.start} aria-label="Previous" className={btn}><ChevronLeft className="size-5" /></button>
        <button type="button" onClick={() => move(1)} disabled={edge.end} aria-label="Next" className={btn}><ChevronRight className="size-5" /></button>
      </div>
    </div>
  );
}
