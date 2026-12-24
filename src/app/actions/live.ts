"use server";

import { getWorkspaceSites } from "@/lib/current-site";
import { createClient } from "@/lib/supabase/server";
import { summariseLive, type LiveSnapshot, type ViewRow } from "@/lib/analytics/live";

/** Who's on the website now, and where today's visitors came from. Polled by the dashboard's live globe. */
export async function liveVisitors(siteId: string): Promise<LiveSnapshot | null> {
  const sites = await getWorkspaceSites();
  if (!sites.some((s) => s.id === siteId)) return null;
  const supabase = await createClient();
  const since = new Date(Date.now() - 24 * 3600_000).toISOString();
  const { data } = await supabase.from("page_views").select("visitor_hash,path,device,country,city,lat,lng,created_at")
    .eq("site_id", siteId).eq("event", "pageview").gte("created_at", since).order("created_at", { ascending: false }).limit(5000);
  return summariseLive((data ?? []) as ViewRow[]);
}
