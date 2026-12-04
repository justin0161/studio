"use client";

import { useEffect, useRef, type CSSProperties, type ReactNode } from "react";

/** The nearest ancestor that scrolls (template previews scroll inside a box), or null for the page itself. */
function scrollerOf(el: HTMLElement): HTMLElement | null {
  for (let n = el.parentElement; n; n = n.parentElement) {
    const oy = getComputedStyle(n).overflowY;
    if ((oy === "auto" || oy === "scroll") && n.scrollHeight > n.clientHeight) return n;
  }
  return null;
}

/**
 * Pins its stage to the screen while visitors scroll through `length` screens of page,
 * and publishes how far they are as CSS variables on the wrapper:
 *   --p  progress through the section, 0 to 1
 *   --s  the same as a step position, 0 to steps - 1 (step 1.5 = halfway between the 2nd and 3rd)
 *   --vh the height of the visible area, so it also works inside scrolling previews.
 * All the movement itself lives in CSS (globals.css, "scroll stages"), so this only does arithmetic.
 * Buttons inside with data-goto="n" scroll smoothly to step n.
 */
export function ScrollStage({ steps, length, className, label, children }: { steps: number; length: number; className?: string; label?: string; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const scroller = scrollerOf(el);
    const viewH = () => (scroller ? scroller.clientHeight : window.innerHeight);
    const viewTop = () => (scroller ? scroller.getBoundingClientRect().top : 0);
    let raf = 0;
    const update = () => {
      raf = 0;
      const vh = viewH();
      const r = el.getBoundingClientRect();
      const p = Math.min(1, Math.max(0, (viewTop() - r.top) / Math.max(1, r.height - vh)));
      el.style.setProperty("--vh", `${vh}px`);
      el.style.setProperty("--p", p.toFixed(4));
      // Each step holds still for a moment before easing into the next, so every scene gets its moment.
      const raw = p * Math.max(0, steps - 1);
      const base = Math.min(Math.floor(raw), Math.max(0, steps - 1));
      const t = Math.min(1, Math.max(0, (raw - base - 0.18) / 0.64));
      el.style.setProperty("--s", (base + t * t * (3 - 2 * t)).toFixed(4));
      el.dataset.step = String(Math.round(p * Math.max(0, steps - 1)));
    };
    const queue = () => { if (!raf) raf = requestAnimationFrame(update); };
    const target: HTMLElement | Window = scroller ?? window;
    const go = (e: MouseEvent) => {
      const b = (e.target as HTMLElement).closest<HTMLElement>("[data-goto]");
      if (!b || !el.contains(b)) return;
      e.preventDefault();
      const step = Number(b.dataset.goto) || 0;
      const total = el.offsetHeight - viewH();
      const y = (el.getBoundingClientRect().top - viewTop()) + (steps > 1 ? (step / (steps - 1)) * total : 0);
      if (scroller) scroller.scrollBy({ top: y, behavior: "smooth" }); else window.scrollBy({ top: y, behavior: "smooth" });
    };
    update();
    target.addEventListener("scroll", queue, { passive: true });
    window.addEventListener("resize", queue);
    el.addEventListener("click", go);
    return () => {
      cancelAnimationFrame(raf);
      target.removeEventListener("scroll", queue);
      window.removeEventListener("resize", queue);
      el.removeEventListener("click", go);
    };
  }, [steps]);

  return (
    <div ref={ref} role="group" aria-label={label} className={`s-stage relative ${className ?? ""}`}
      style={{ height: `calc(var(--vh, 100vh) * ${length})`, "--p": 0, "--s": 0 } as CSSProperties}>
      <div className="sticky top-0 h-[var(--vh,100vh)] overflow-hidden">{children}</div>
    </div>
  );
}
