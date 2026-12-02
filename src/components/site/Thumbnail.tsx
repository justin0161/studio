"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

/** Renders children at a fixed virtual width and scales them down to fit. */
export function Thumbnail({ children, width = 1280, aspect = 10 / 16, className }: { children: ReactNode; width?: number; aspect?: number; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => setScale(entry.contentRect.width / width));
    ro.observe(el);
    return () => ro.disconnect();
  }, [width]);
  return (
    <div ref={ref} className={"relative w-full overflow-hidden " + (className ?? "")} style={{ aspectRatio: String(1 / aspect) }} aria-hidden>
      {scale > 0 && (
        <div className="pointer-events-none absolute left-0 top-0 origin-top-left select-none" style={{ width, transform: `scale(${scale})` }} inert>
          {children}
        </div>
      )}
    </div>
  );
}
