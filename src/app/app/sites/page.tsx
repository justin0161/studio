import { redirect } from "next/navigation";
import { ONE_WEBSITE } from "@/lib/features";
import { leaveIfHasWebsite } from "@/lib/one-website";
import Link from "next/link";
import type { Metadata } from "next";
import { ArrowRight, ArrowUpRight, Code2, Eye, FileText, Globe, Inbox, LayoutTemplate, Link2, Pencil, Plus, Sparkles, Users } from "lucide-react";
import { SiteActions, type SiteRow } from "@/components/app/SiteActions";
import { canManage, getContext } from "@/lib/data";
import { createClient } from "@/lib/supabase/server";
import { cn, daysAgo, timeAgo } from "@/lib/utils";
import { normalizeDoc } from "@/lib/site/schema";
import { SiteRenderer } from "@/components/site/SiteRenderer";
import { Thumbnail } from "@/components/site/Thumbnail";
import { ButtonLink } from "@/components/ui";
import { FirstRun, PromptBar, START } from "@/components/app/FirstRun";
import { OpenDashboard } from "@/components/app/OpenDashboard";
import { getCurrentSite } from "@/lib/current-site";
import { siteAddress, siteHref } from "@/lib/domains";
import { siteHost } from "@/lib/connect";

export const metadata: Metadata = { title: "All websites" };

type Filter = "all" | "live" | "draft" | "archived";

export default async function AllWebsites({ searchParams }: { searchParams: Promise<{ view?: string }> }) {
  await leaveIfHasWebsite();
  const { view } = await searchParams;
  const ctx = await getContext();
  const supabase = await createClient();
  const since = daysAgo(30).toISOString();
  const [sitesQ, viewsQ, domainsQ, current] = await Promise.all([
    supabase.from("sites").select("id,name,slug,status,updated_at,draft,source_type,source_url,connected_at").eq("workspace_id", ctx.workspace.id).order("updated_at", { ascending: false }),
    supabase.from("page_views").select("site_id,visitor_hash,created_at").eq("workspace_id", ctx.workspace.id).eq("event", "pageview").gte("created_at", since).limit(50000),
    supabase.from("domains").select("site_id,hostname,status").eq("workspace_id", ctx.workspace.id),
    getCurrentSite(),
  ]);
  const { data: leadRows } = await supabase.from("leads").select("site_id").eq("workspace_id", ctx.workspace.id).limit(10000);
  const leadsBySite = new Map<string, number>();
  (leadRows ?? []).forEach((l) => leadsBySite.set(l.site_id, (leadsBySite.get(l.site_id) ?? 0) + 1));
  const sites = sitesQ.data ?? [];
  const filter: Filter = view === "archived" || view === "live" || view === "draft" ? view : "all";
  const counts = {
    all: sites.filter((s) => s.status !== "archived").length,
    live: sites.filter((s) => s.status === "published").length,
    draft: sites.filter((s) => s.status === "draft").length,
    archived: sites.filter((s) => s.status === "archived").length,
  };
  const list = sites.filter((s) => filter === "all" ? s.status !== "archived" : filter === "live" ? s.status === "published" : s.status === filter);
  const liveCount = counts.live;

  const viewsBySite = new Map<string, number>();
  (viewsQ.data ?? []).forEach((v) => viewsBySite.set(v.site_id, (viewsBySite.get(v.site_id) ?? 0) + 1));

  const domains = domainsQ.data ?? [];
  const firstName = ctx.isGuest ? "" : (ctx.profile.full_name ?? "").split(" ")[0];
  const manage = canManage(ctx.role);
  const nf = (n: number) => n.toLocaleString("en-GB");

  // First run: one clear thing to do.
  // With one website per account, Home is where the first one is made.
  if (sites.length === 0) { if (ONE_WEBSITE) redirect("/app"); return <FirstRun firstName={firstName} />; }

  const firstDraft = sites.find((s) => s.status === "draft") ?? sites[0];
  const tabs: { key: Filter; label: string }[] = [{ key: "all", label: "All" }, { key: "live", label: "Live" }, { key: "draft", label: "Drafts" }, { key: "archived", label: "Archived" }];

  return (
    <div className="animate-fade-up">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-[1.75rem] font-semibold leading-tight tracking-[-0.035em] sm:text-[2rem]">All websites</h1>
          <p className="mt-1 max-w-xl text-[14.5px] text-ink-3">
            {liveCount > 0 ? (counts.all === 1 ? "Your website is live." : `${liveCount} of ${counts.all} websites are live.`) : "Nothing is live yet."}{" "}
            Each website has its own dashboard, apps, workflows and AI team. Open one to work on it.
          </p>
        </div>
        <div className="flex gap-2">
          <ButtonLink href="/app/templates" variant="secondary" size="sm" className="h-9 px-3.5"><LayoutTemplate className="size-4" />Themes Library</ButtonLink>
          <ButtonLink href="/app/website/new" size="sm" className="h-9 px-3.5"><Plus className="size-4" strokeWidth={2.5} />New website</ButtonLink>
        </div>
      </div>

      {/* Websites */}
      <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h2 className="text-[1.15rem] font-semibold tracking-[-0.02em]">Websites <span className="ms-1 font-normal text-ink-3 tabular-nums">{list.length}</span></h2>
        <div role="tablist" aria-label="Filter websites" className="flex w-fit gap-0.5 rounded-[10px] bg-soft p-[3px]">
          {tabs.filter((t) => t.key !== "archived" || counts.archived > 0 || filter === "archived").map((t) => (
            <Link key={t.key} role="tab" aria-selected={filter === t.key} href={t.key === "all" ? "/app/sites" : `/app/sites?view=${t.key}`}
              className={cn("flex h-7 items-center gap-1.5 rounded-[8px] px-2.5 text-[12.5px] font-medium transition", filter === t.key ? "bg-panel text-ink shadow-card" : "text-ink-3 hover:text-ink")}>
              {t.label}<span className="tabular-nums text-ink-3/80">{counts[t.key]}</span>
            </Link>
          ))}
        </div>
      </div>

      <div className="mt-4 grid grid-cols-1 gap-5 md:grid-cols-2 2xl:grid-cols-3">
        {list.map((s) => {
          const doc = normalizeDoc(s.draft);
          const live = s.status === "published";
          const archived = s.status === "archived";
          // A connected website was built elsewhere: it has no pages here to edit or preview.
          const ext = s.source_type === "connected" ? (s.source_url as string) : null;
          const edit = ext ? `/app/connect/${s.id}` : `/app/edit/${s.id}`;
          const domain = domains.find((d) => d.site_id === s.id && d.status === "active") ?? domains.find((d) => d.site_id === s.id);
          const address = ext ? siteHost(ext) : domain?.hostname ?? siteAddress(s.slug);
          const stats = [
            { icon: Users, value: nf(viewsBySite.get(s.id) ?? 0), label: "Visits · 30 days" },
            ext ? { icon: Link2, value: live ? "On" : "Off", label: "Connected" } : { icon: FileText, value: nf(doc.pages.length), label: doc.pages.length === 1 ? "Page" : "Pages" },
            { icon: Inbox, value: nf(leadsBySite.get(s.id) ?? 0), label: "Enquiries" },
          ];
          return (
            <article key={s.id} className={cn("group/card flex flex-col overflow-hidden rounded-[20px] bg-panel shadow-card transition duration-300 hover:-translate-y-0.5 hover:shadow-lift", archived && "opacity-75")}>
              <Link href={archived ? "#" : edit} aria-label={ext ? `Set up ${s.name}` : `Edit ${s.name}`} aria-disabled={archived} tabIndex={archived ? -1 : undefined}
                className={cn("relative m-2 mb-0 block overflow-hidden rounded-[14px] bg-soft ring-1 ring-ink/[.06]", archived && "pointer-events-none grayscale")}>
                <div className="flex items-center gap-1.5 border-b border-ink/[.06] bg-panel px-3 py-2">
                  <span className="size-2 rounded-full bg-[#ff5f57]" /><span className="size-2 rounded-full bg-[#febc2e]" /><span className="size-2 rounded-full bg-[#28c840]" />
                  <span className="ms-2 flex min-w-0 flex-1 items-center justify-center gap-1 truncate rounded-md bg-soft px-2 py-0.5 text-[11px] text-ink-3">
                    {domain && <Globe className="size-3 shrink-0" />}<span className="truncate">{address}</span>
                  </span>
                  <span className={cn("ms-2 inline-flex shrink-0 items-center gap-1.5 rounded-full px-2 py-0.5 text-[11px] font-semibold",
                    live ? "bg-good-soft text-good" : archived ? "bg-soft text-ink-3" : "bg-warn-soft text-warn")}>
                    <span className="relative flex size-1.5">{live && <span className="absolute inline-flex size-full animate-ping rounded-full bg-good opacity-60" />}<span className={cn("relative inline-flex size-1.5 rounded-full", live ? "bg-good" : archived ? "bg-ink-3" : "bg-[#f59e0b]")} /></span>
                    {archived ? "Archived" : ext ? (live ? "Connected" : "Not connected") : live ? "Live" : "Draft"}
                  </span>
                </div>
                {ext
                  ? <div className="flex aspect-[1/0.56] flex-col items-center justify-center gap-2 bg-[linear-gradient(180deg,#f6f5ff,#fff)] px-4 text-center dark:bg-none">
                      <span className="flex size-11 items-center justify-center rounded-2xl bg-accent-soft text-accent"><Link2 className="size-5" /></span>
                      <span className="max-w-full truncate text-[14px] font-semibold">{siteHost(ext)}</span>
                      <span className="text-[12px] text-ink-3">Your own website, connected to Maxxe</span>
                    </div>
                  : <Thumbnail aspect={0.56} scroll={!archived}><SiteRenderer doc={doc} page={doc.pages[0]} basePath="#" mode="thumb" /></Thumbnail>}
                {!archived && (
                  <span className="absolute inset-x-0 bottom-0 top-9 flex items-center justify-center bg-black/0 opacity-0 transition duration-300 group-hover/card:bg-black/25 group-hover/card:opacity-100">
                    <span className="inline-flex items-center gap-2 rounded-full bg-white px-4 py-2 text-[13px] font-semibold text-zinc-950 shadow-lg">{ext ? <><Code2 className="size-3.5" />Install code</> : <><Pencil className="size-3.5" />Open editor</>}</span>
                  </span>
                )}
              </Link>
              <div className="flex flex-1 flex-col p-4 pt-3.5">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="flex items-center gap-2 truncate text-[16px] font-semibold tracking-[-0.015em]"><span className="truncate">{s.name}</span>{current?.id === s.id && <span className="shrink-0 rounded-full bg-accent-soft px-2 py-px text-[11px] font-semibold text-accent-ink">Open now</span>}</p>
                    <p className="mt-0.5 truncate text-[12.5px] text-ink-3">Edited {timeAgo(s.updated_at)}</p>
                  </div>
                  <SiteActions site={{ ...s, external: ext } as SiteRow} canManage={manage} compact />
                </div>
                <div className="mt-3.5 grid grid-cols-3 gap-1.5">
                  {stats.map((x) => (
                    <div key={x.label} className="rounded-xl bg-soft/80 px-2.5 py-2">
                      <p className="flex items-center gap-1.5 text-[15px] font-semibold tabular-nums"><x.icon className="size-3.5 text-ink-3" />{x.value}</p>
                      <p className="mt-0.5 truncate text-[11px] text-ink-3">{x.label}</p>
                    </div>
                  ))}
                </div>
                {!archived && (
                  <div className="mt-3.5 grid grid-cols-2 gap-2">
                    <OpenDashboard siteId={s.id} name={s.name} className="col-span-2" />
                    <Link href={edit} className="inline-flex h-9 items-center justify-center gap-1.5 rounded-[10px] bg-panel text-[13px] font-medium shadow-card transition hover:bg-soft">{ext ? <><Code2 className="size-3.5" />Install code</> : <><Pencil className="size-3.5" />Edit website</>}</Link>
                    {ext
                      ? <a href={ext} target="_blank" rel="noopener" className="inline-flex h-9 items-center justify-center gap-1.5 rounded-[10px] bg-panel text-[13px] font-medium shadow-card transition hover:bg-soft"><ArrowUpRight className="size-3.5" />Visit website</a>
                      : live
                      ? <a href={domain?.status === "active" ? `https://${domain.hostname}` : siteHref(s.slug)} target="_blank" rel="noopener" className="inline-flex h-9 items-center justify-center gap-1.5 rounded-[10px] bg-panel text-[13px] font-medium shadow-card transition hover:bg-soft"><ArrowUpRight className="size-3.5" />View live</a>
                      : <a href={`/preview/${s.id}`} target="_blank" rel="noopener" className="inline-flex h-9 items-center justify-center gap-1.5 rounded-[10px] bg-panel text-[13px] font-medium shadow-card transition hover:bg-soft"><Eye className="size-3.5" />Preview</a>}
                  </div>
                )}
              </div>
            </article>
          );
        })}

        {filter !== "archived" && filter !== "live" && (
          <Link href="/app/website/new" className="group flex min-h-[300px] flex-col items-center justify-center rounded-[20px] border border-dashed border-line-2 p-6 text-center transition hover:border-accent/50 hover:bg-accent-soft/30">
            <span className="flex size-12 items-center justify-center rounded-2xl bg-gradient-to-b from-panel to-accent-soft text-accent shadow-card transition group-hover:scale-105"><Sparkles className="size-5" /></span>
            <span className="mt-4 text-[15px] font-semibold">Create another website</span>
            <span className="mt-1 max-w-[16rem] text-[13px] leading-relaxed text-ink-3">Describe the business and AI builds it in under a minute.</span>
            <span className="mt-4 inline-flex items-center gap-1 text-[13px] font-semibold text-accent">Start<ArrowRight className="size-3.5 transition group-hover:translate-x-0.5" /></span>
          </Link>
        )}
        {list.length === 0 && filter !== "all" && filter !== "draft" && (
          <div className="col-span-full rounded-2xl border border-dashed border-line-2 px-6 py-12 text-center">
            <p className="font-medium">{filter === "live" ? "No live websites yet" : "No archived websites"}</p>
            <p className="mt-1 text-[13.5px] text-ink-3">{filter === "live" ? "Open a website and press Publish to put it online." : "Websites you archive appear here."}</p>
            {filter === "live" && <Link href={`/app/edit/${firstDraft.id}`} className="mt-4 inline-flex items-center gap-1.5 text-[13.5px] font-medium text-accent hover:underline">Open {firstDraft.name}<ArrowRight className="size-3.5" /></Link>}
          </div>
        )}
      </div>

      {/* Build another */}
      <div className="relative mt-12 overflow-hidden rounded-2xl bg-panel p-6 shadow-card sm:p-7">
        <div aria-hidden className="pointer-events-none absolute -end-24 -top-28 size-[340px] rounded-full bg-[radial-gradient(circle,rgba(130,121,210,.16),transparent_65%)]" />
        <div className="relative grid items-end gap-5 lg:grid-cols-[1fr_minmax(0,1.3fr)]">
          <div>
            <p className="inline-flex items-center gap-1.5 text-[12.5px] font-medium text-accent"><Sparkles className="size-3.5" />Build with AI</p>
            <h2 className="mt-2 text-[1.3rem] font-semibold tracking-[-0.025em]">Build another website in seconds</h2>
            <p className="mt-1 max-w-md text-[14px] text-ink-3">Describe the business in a sentence. We design the pages, write the words and choose the photos.</p>
          </div>
          <div>
            <PromptBar />
            <div className="mt-3 flex flex-wrap gap-x-5 gap-y-2">
              {START.map((o) => (
                <Link key={o.href} href={o.href} className="inline-flex items-center gap-1.5 text-[13px] text-ink-3 transition hover:text-ink"><o.icon className="size-4" />{o.title}</Link>
              ))}
            </div>
          </div>
        </div>
      </div>

    </div>
  );
}
