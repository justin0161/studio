"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

/**
 * Makes moving around the app feel instant: the moment a pointer rests on, or a finger touches,
 * any link to another app page, that page starts loading in full, so it's usually ready by
 * the time the click lands. Each page is fetched at most once every 30 seconds.
 */
export function HoverPrefetch() {
  const router = useRouter();
  useEffect(() => {
    const seen = new Map<string, number>();
    const warm = (e: Event) => {
      const a = (e.target as Element | null)?.closest?.("a[href]");
      if (!(a instanceof HTMLAnchorElement) || a.target === "_blank" || a.origin !== location.origin) return;
      const href = a.pathname + a.search;
      if (!href.startsWith("/app") || href === location.pathname + location.search) return;
      const now = Date.now();
      if (now - (seen.get(href) ?? 0) < 30_000) return;
      seen.set(href, now);
      router.prefetch(href);
    };
    document.addEventListener("pointerover", warm, { passive: true });
    document.addEventListener("touchstart", warm, { passive: true });
    document.addEventListener("focusin", warm);
    return () => {
      document.removeEventListener("pointerover", warm);
      document.removeEventListener("touchstart", warm);
      document.removeEventListener("focusin", warm);
    };
  }, [router]);
  return null;
}
