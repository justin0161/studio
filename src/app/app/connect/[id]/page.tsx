import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { getContext, canEdit } from "@/lib/data";
import { getWorkspaceSites } from "@/lib/current-site";
import { createClient } from "@/lib/supabase/server";
import { DOMAINS, siteAddress, siteHref } from "@/lib/domains";
import { requestOrigin } from "@/lib/apps/public";
import { siteHost } from "@/lib/connect";
import { daysAgo } from "@/lib/utils";
import { InstallGuide } from "./InstallGuide";

export const metadata: Metadata = { title: "Connect your website" };

export default async function ConnectSitePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const site = (await getWorkspaceSites()).find((s) => s.id === id);
  if (!site) notFound();
  if (!site.external) redirect(`/app/edit/${id}`);
  const ctx = await getContext();
  const connected = Boolean(site.connected_at) && site.status === "published";

  // Once connected, show that it really works: the last visit and enquiry that came in.
  let lastVisit: string | null = null, visits = 0, leads = 0;
  if (connected) {
    const supabase = await createClient();
    const since = daysAgo(30).toISOString();
    const [v, last, l] = await Promise.all([
      supabase.from("page_views").select("id", { count: "exact", head: true }).eq("site_id", id).eq("event", "pageview").gte("created_at", since),
      supabase.from("page_views").select("created_at").eq("site_id", id).eq("event", "pageview").order("created_at", { ascending: false }).limit(1).maybeSingle(),
      supabase.from("leads").select("id", { count: "exact", head: true }).eq("site_id", id).gte("created_at", since),
    ]);
    visits = v.count ?? 0; leads = l.count ?? 0; lastVisit = (last.data?.created_at as string | undefined) ?? null;
  }

  return (
    <InstallGuide
      siteId={site.id} name={site.name} url={site.external} host={siteHost(site.external)}
      appOrigin={DOMAINS?.app.origin ?? await requestOrigin()}
      address={siteAddress(site.slug)} addressHref={siteHref(site.slug)}
      connected={connected} canEdit={canEdit(ctx.role)}
      stats={{ visits, leads, lastVisit }}
    />
  );
}
