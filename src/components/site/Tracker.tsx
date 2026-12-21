"use client";

import { useEffect } from "react";

// One page view per page load, even if React runs the effect twice (dev mode).
let lastView = "";

/** Sends a cookie-free page view, and CTA clicks, to Work Office App analytics. */
export function Tracker({ siteId, path }: { siteId: string; path: string }) {
  useEffect(() => {
    const send = (event: string) => {
      const body = JSON.stringify({ siteId, path, referrer: document.referrer, event });
      if (navigator.sendBeacon) navigator.sendBeacon("/api/track", new Blob([body], { type: "application/json" }));
      else fetch("/api/track", { method: "POST", body, headers: { "content-type": "application/json" }, keepalive: true });
    };
    const key = siteId + path + location.href;
    if (lastView !== key) { lastView = key; send("pageview"); }
    const onClick = (e: MouseEvent) => { if ((e.target as HTMLElement).closest("[data-track=cta]")) send("cta_click"); };
    document.addEventListener("click", onClick);
    return () => document.removeEventListener("click", onClick);
  }, [siteId, path]);
  return null;
}
