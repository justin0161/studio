"use client";

import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { switchSite } from "@/app/actions/current-site";

/**
 * Pages that open one website by its address (an app's dashboard, a workflow, the server page)
 * make that website the current one, so the switcher and the rest of the dashboard follow along.
 */
export function SiteSync({ siteId, refresh = true }: { siteId: string; refresh?: boolean }) {
  const router = useRouter();
  const done = useRef(false);
  useEffect(() => {
    if (done.current) return;
    done.current = true;
    switchSite(siteId).then((r) => { if (r.ok && refresh) router.refresh(); }).catch(() => {});
  }, [siteId, router, refresh]);
  return null;
}
