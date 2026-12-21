import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Globe, Lock, Server, Sparkles, Zap } from "lucide-react";
import { ButtonLink, Card, EmptyState, PageHeader } from "@/components/ui";
import { Thumbnail } from "@/components/site/Thumbnail";
import { SiteRenderer } from "@/components/site/SiteRenderer";
import { getContext } from "@/lib/data";
import { createClient } from "@/lib/supabase/server";
import { normalizeDoc } from "@/lib/site/schema";
import { daysAgo, timeAgo } from "@/lib/utils";
import { siteAddress } from "@/lib/domains";
import { redirect } from "next/navigation";
import { getCurrentSite } from "@/lib/current-site";

export const metadata: Metadata = { title: "Server" };

export default async function HostingPage() {
  // The server page is about the website picked in the switcher.
  const current = await getCurrentSite();
  if (current) redirect(`/app/hosting/${current.id}`);
  const ctx = await getContext();
  const supabase = await createClient();
  const [{ data: sites }, { data: domains }] = await Promise.all([
    supabase.from("sites").select("id,name,slug,status,draft,published,published_at,updated_at").eq("workspace_id", ctx.workspace.id).neq("status", "archived").order("updated_at", { ascending: false }),
    supabase.from("domains").select("site_id,hostname,status").eq("workspace_id", ctx.workspace.id),
  ]);
  const since = daysAgo(30).toISOString();
  const views = await Promise.all((sites ?? []).map((s) =>
    supabase.from("page_views").select("id", { count: "exact", head: true }).eq("site_id", s.id).eq("event", "pageview").gte("created_at", since).then((r) => r.count ?? 0)));
  const live = (sites ?? []).filter((s) => s.status === "published").length;

  return (
    <div className="animate-fade-up">
      <PageHeader icon={<Server />} title="Your server" description="This is where your websites live online. Put them live, add your own domain, and look after files and backups."
        actions={
          <div className="flex flex-wrap gap-2 text-[12.5px]">
            {[{ icon: Globe, t: `${live} of ${(sites ?? []).length} online` }, { icon: Lock, t: "HTTPS everywhere" }, { icon: Zap, t: "Global CDN" }].map((x) => (
              <span key={x.t} className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-soft px-2.5 font-medium text-ink-2"><x.icon className="size-3.5 text-ink-3" />{x.t}</span>
            ))}
          </div>
        } />

      {(sites ?? []).length === 0 ? (
        <Card><EmptyState icon={<Globe className="size-5" />} title="Your server is empty" description="Create a website first. It gets a home on your server the moment you make it." action={<ButtonLink href="/app/website/new">Create a website</ButtonLink>} /></Card>
      ) : (
        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {(sites ?? []).map((s, i) => {
            const doc = normalizeDoc(s.published ?? s.draft);
            const online = s.status === "published";
            const siteDomains = (domains ?? []).filter((d) => d.site_id === s.id);
            return (
              <Link key={s.id} href={`/app/hosting/${s.id}`} className="group overflow-hidden rounded-[18px] bg-panel shadow-card transition hover:-translate-y-0.5 hover:shadow-lift">
                <div className="relative p-2 pb-0">
                  <div className="overflow-hidden rounded-[12px] bg-white ring-1 ring-ink/[.06]">
                    <div className="flex items-center gap-1.5 border-b border-line px-3 py-2"><span className="size-2 rounded-full bg-[#ff5f57]" /><span className="size-2 rounded-full bg-[#febc2e]" /><span className="size-2 rounded-full bg-[#28c840]" /><span className="ms-2 truncate text-[11px] text-ink-3">{siteAddress(s.slug)}</span></div>
                    <Thumbnail aspect={0.5} scroll><SiteRenderer doc={doc} page={doc.pages[0]} basePath="#" mode="thumb" /></Thumbnail>
                  </div>
                </div>
                <div className="p-5">
                  <div className="flex items-center justify-between gap-3">
                    <p className="truncate text-[16px] font-semibold">{s.name}</p>
                    <span className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-[12px] font-semibold ${online ? "bg-good-soft text-good" : "bg-soft text-ink-3"}`}>
                      <span className="relative flex size-2">{online && <span className="absolute inline-flex size-full animate-ping rounded-full bg-good opacity-60" />}<span className={`relative inline-flex size-2 rounded-full ${online ? "bg-good" : "bg-ink-3"}`} /></span>
                      {online ? "Online" : "Offline"}
                    </span>
                  </div>
                  <p className="mt-1 truncate text-[13px] text-ink-3">{siteDomains[0]?.hostname ?? `Free address · ${siteAddress(s.slug)}`}</p>
                  <div className="mt-4 grid grid-cols-3 gap-2 text-center">
                    {[{ v: views[i].toLocaleString("en-GB"), l: "Visits (30d)" }, { v: doc.pages.length, l: "Pages" }, { v: siteDomains.length, l: siteDomains.length === 1 ? "Domain" : "Domains" }].map((x) => (
                      <div key={x.l} className="rounded-xl bg-soft px-2 py-2.5"><p className="text-[17px] font-semibold tabular-nums">{x.v}</p><p className="text-[11.5px] text-ink-3">{x.l}</p></div>
                    ))}
                  </div>
                  <div className="mt-4 flex items-center justify-between text-[13px]">
                    <span className="text-ink-3">{online && s.published_at ? `Published ${timeAgo(s.published_at)}` : `Edited ${timeAgo(s.updated_at)}`}</span>
                    <span className="inline-flex items-center gap-1 font-semibold text-accent">Manage<ArrowRight className="size-3.5 transition group-hover:translate-x-0.5" /></span>
                  </div>
                </div>
              </Link>
            );
          })}
          <Link href="/app/website/new" className="flex min-h-[260px] flex-col items-center justify-center gap-3 rounded-[18px] border border-dashed border-line-2 p-6 text-center text-ink-3 transition hover:border-accent/50 hover:text-accent">
            <span className="flex size-12 items-center justify-center rounded-2xl bg-soft"><Sparkles className="size-5" /></span>
            <span className="text-[15px] font-semibold">Host another website</span>
            <span className="text-[13px]">Create one with AI in under a minute</span>
          </Link>
        </div>
      )}
    </div>
  );
}
