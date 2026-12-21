"use client";

import { useEffect } from "react";

/** Records one visit to this page of Work Office App's own site (no cookies). Shown on the admin page. */
export function VisitBeacon() {
  useEffect(() => {
    const body = JSON.stringify({ path: location.pathname, referrer: document.referrer });
    fetch("/api/visit", { method: "POST", body, keepalive: true, headers: { "content-type": "text/plain" } }).catch(() => {});
  }, []);
  return null;
}
