"use client";

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";

/**
 * Renders children at a fixed virtual width and scales them down to fit.
 * With `scroll`, hovering the nearest `.group` pans slowly down the whole page.
 * With `auto` as well, it keeps panning down and back up on its own (unless motion is reduced).
 */
export function Thumbnail({ children, width = 1280, aspect = 10 / 16, className, scroll, auto }: { children: ReactNode; width?: number; aspect?: number; className?: string; scroll?: boolean; auto?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  const inner = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0);
  const [pan, setPan] = useState(0);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => setScale(entry.contentRect.width / width));
    ro.observe(el);
    return () => ro.disconnect();
  }, [width]);
  useEffect(() => {
    const box = ref.current, content = inner.current;
    if (!scroll || !scale || !box || !content) return;
    const measure = () => setPan(Math.max(0, content.scrollHeight * scale - box.clientHeight));
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(content);
    return () => ro.disconnect();
  }, [scroll, scale]);
  return (
    <div ref={ref} translate="no" dir="ltr" className={"theme-light relative w-full overflow-hidden " + (className ?? "")} style={{ aspectRatio: String(1 / aspect) }} aria-hidden>
      {scale > 0 && (
        <div className={scroll ? (auto && pan > 0 ? "thumb-pan thumb-auto" : "thumb-pan") : undefined}
          style={{ "--thumb-pan": `-${pan}px`, "--thumb-time": `${Math.min(9, Math.max(2, pan / 220))}s`, "--thumb-cycle": `${Math.min(48, Math.max(16, pan / 18))}s` } as CSSProperties}>
          <div ref={inner} className="pointer-events-none absolute left-0 top-0 origin-top-left select-none" style={{ width, transform: `scale(${scale})` }} inert>
            {children}
          </div>
        </div>
      )}
    </div>
  );
}
