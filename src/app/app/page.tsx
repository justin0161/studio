import Link from "next/link";
import type { Metadata } from "next";
import { ArrowRight, ArrowUpRight, Check, Eye, FileText, Globe, ImageIcon, Inbox, LayoutTemplate, Pencil, Plus, Sparkles, TrendingDown, TrendingUp, Users } from "lucide-react";
import { SiteActions, type SiteRow } from "@/components/app/SiteActions";
import { canManage, getContext } from "@/lib/data";
import { createClient } from "@/lib/supabase/server";
import { cn, daysAgo, timeAgo } from "@/lib/utils";
import { normalizeDoc } from "@/lib/site/schema";
import { SiteRenderer } from "@/components/site/SiteRenderer";
import { Thumbnail } from "@/components/site/Thumbnail";
import { Showcase } from "@/components/app/Showcase";
import { Sparkline } from "@/components/app/Sparkline";
import { ButtonLink } from "@/components/ui";
import { siteAddress, siteHref } from "@/lib/domains";

export const metadata: Metadata = { title: "My websites" };

const IDEAS = [
  "A cosy coffee shop in Bristol",
  "A personal trainer in Leeds",
  "A wedding photographer",
  "A dental clinic in London",
];

function PromptBar({ hero }: { hero?: boolean }) {
  return (
    <form action="/app/create" method="get"
      className={cn("group relative flex w-full items-center gap-2 rounded-2xl bg-panel p-1.5 shadow-[0_0_0_1px_rgba(9,9,11,.09),0_1px_2px_rgba(9,9,11,.05),0_12px_32px_-16px_rgba(90,72,224,.35)] transition focus-within:shadow-[0_0_0_1px_rgba(90,72,224,.55),0_0_0_4px_rgba(90,72,224,.12),0_12px_32px_-16px_rgba(90,72,224,.45)]")}>
      <Sparkles className={cn("ms-2.5 shrink-0 text-accent", hero ? "size-5" : "size-[18px]")} />
      <label htmlFor="home-prompt" className="sr-only">Describe the website you want</label>
      <input id="home-prompt" name="prompt" required minLength={8} maxLength={4000} autoComplete="off"
        placeholder={hero ? "Describe your business, e.g. a florist in Bath…" : "Describe a business, e.g. a florist in Bath…"}
        className={cn("min-w-0 flex-1 bg-transparent px-1 text-ink outline-none placeholder:text-ink-3", hero ? "py-3 text-[16px]" : "py-2 text-[14.5px]")} />
      <button className={cn("inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-ink font-medium text-on-ink transition hover:bg-ink-hover", hero ? "h-11 px-5 text-[14.5px]" : "h-9 px-3.5 text-[13.5px]")}>
        <span className="hidden sm:inline">{hero ? "Build my website" : "Build"}</span><ArrowRight className="size-4" />
      </button>
    </form>
  );
}

const START = [
  { href: "/app/create?mode=url", icon: Globe, title: "Redesign my website", text: "Paste your current address and we rebuild it, modern and fast." },
  { href: "/app/create?mode=image", icon: ImageIcon, title: "Match a look I like", text: "Upload a screenshot and we match its colours and feel." },
  { href: "/app/templates", icon: LayoutTemplate, title: "Start from a template", text: "Pick a finished design made for your kind of business." },
];

function StartOptions() {
  return (
    <div className="grid gap-3 sm:grid-cols-3">
      {START.map((o) => (
        <Link key={o.href} href={o.href} className="group flex items-start gap-3.5 rounded-2xl bg-panel p-4 shadow-card transition duration-200 hover:-translate-y-0.5 hover:shadow-lift">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-[10px] bg-soft text-ink-2 transition group-hover:bg-accent-soft group-hover:text-accent"><o.icon className="size-[17px]" /></span>
          <span>
            <span className="flex items-center gap-1 text-[14px] font-medium">{o.title}<ArrowRight className="size-3.5 -translate-x-1 opacity-0 transition group-hover:translate-x-0 group-hover:opacity-100" /></span>
            <span className="mt-0.5 block text-[13px] leading-snug text-ink-3">{o.text}</span>
          </span>
        </Link>
      ))}
    </div>
  );
}

type Filter = "all" | "live" | "draft" | "archived";

function Metric({ label, value, points, delta, foot, href, id }: { label: React.ReactNode; value: string; points?: number[]; delta?: number | null; foot?: React.ReactNode; href: string; id: string }) {
  return (
    <Link href={href} className="group relative flex flex-col px-5 pb-4 pt-5 transition-colors hover:bg-soft/60 sm:px-6">
      <span className="flex items-center justify-between text-[13px] text-ink-3">{label}<ArrowUpRight className="size-3.5 opacity-0 transition group-hover:opacity-100" /></span>
      <span className="mt-2 flex items-baseline gap-2">
        <span className="text-[28px] font-semibold leading-none tracking-[-0.035em] tabular-nums">{value}</span>
        {typeof delta === "number" && (
          <span className={cn("inline-flex items-center gap-0.5 text-[12px] font-medium", delta >= 0 ? "text-good" : "text-bad")}>
            {delta >= 0 ? <TrendingUp className="size-3" /> : <TrendingDown className="size-3" />}{delta >= 0 ? "+" : ""}{delta}%
          </span>
        )}
      </span>
      <span className="mt-1.5 min-h-[18px] text-[12px] text-ink-3">{foot ?? (delta === null ? (value === "0" ? "No visits yet" : "New this month") : "vs previous 30 days")}</span>
      {points && <Sparkline id={id} points={points} className="mt-3 hidden h-9 w-full sm:block" />}
    </Link>
  );
}

/** Getting started, as one slim row of steps with the next one highlighted. */
function SetupStrip({ steps }: { steps: { done: boolean; title: string; text: string; href: string; cta: string }[] }) {
  const done = steps.filter((x) => x.done).length;
  const next = steps.findIndex((x) => !x.done);
  return (
    <div className="mt-7 rounded-2xl bg-panel p-2 shadow-card">
      <div className="flex items-center justify-between gap-3 px-3 pb-2 pt-2">
        <p className="text-[14px] font-semibold tracking-[-0.01em]">Get your business online</p>
        <span className="flex items-center gap-2 text-[12.5px] text-ink-3">{`${done} of ${steps.length} done`}
          <span className="h-1.5 w-20 overflow-hidden rounded-full bg-ink/[.07]"><span className="block h-full rounded-full bg-accent" style={{ width: `${(done / steps.length) * 100}%` }} /></span>
        </span>
      </div>
      <ol className="grid gap-1.5 sm:grid-cols-2 xl:grid-cols-4">
        {steps.map((x, i) => (
          <li key={x.title}>
            <Link href={x.href} className={cn("group flex h-full items-start gap-3 rounded-xl p-3 transition", i === next ? "bg-accent-soft/60 ring-1 ring-inset ring-accent/20" : "hover:bg-soft")}>
              <span className={cn("mt-px flex size-6 shrink-0 items-center justify-center rounded-full text-[11.5px] font-semibold",
                x.done ? "bg-accent text-white" : i === next ? "bg-panel text-accent ring-[1.5px] ring-accent" : "bg-soft text-ink-3")}>
                {x.done ? <Check className="size-3.5" strokeWidth={3} /> : i + 1}
              </span>
              <span className="min-w-0">
                <span className={cn("block text-[13.5px] font-medium", x.done && "text-ink-3 line-through decoration-ink-3/40")}>{x.title}</span>
                {i === next && <span className="mt-1 inline-flex items-center gap-1 text-[12.5px] font-semibold text-accent">{x.cta}<ArrowRight className="size-3 transition group-hover:translate-x-0.5" /></span>}
              </span>
            </Link>
          </li>
        ))}
      </ol>
    </div>
  );
}

function greeting() {
  const h = Number(new Intl.DateTimeFormat("en-GB", { hour: "numeric", hour12: false, timeZone: "Europe/London" }).format(new Date()));
  return h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening";
}

export default async function Home({ searchParams }: { searchParams: Promise<{ view?: string }> }) {
  const { view } = await searchParams;
  const ctx = await getContext();
  const supabase = await createClient();
  const since = daysAgo(60).toISOString();
  const [sitesQ, viewsQ, leadsQ, leadsAllQ, domainsQ] = await Promise.all([
    supabase.from("sites").select("id,name,slug,status,updated_at,draft").eq("workspace_id", ctx.workspace.id).order("updated_at", { ascending: false }),
    supabase.from("page_views").select("site_id,visitor_hash,created_at").eq("workspace_id", ctx.workspace.id).eq("event", "pageview").gte("created_at", since).limit(50000),
    supabase.from("leads").select("id", { count: "exact", head: true }).eq("workspace_id", ctx.workspace.id).is("read_at", null),
    supabase.from("leads").select("id", { count: "exact", head: true }).eq("workspace_id", ctx.workspace.id),
    supabase.from("domains").select("site_id,hostname,status").eq("workspace_id", ctx.workspace.id),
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

  // Split the last 60 days into "this 30" and "previous 30", with a daily series for the sparklines.
  const cut = daysAgo(30).toISOString();
  const allViews = viewsQ.data ?? [];
  const views = allViews.filter((v) => v.created_at >= cut);
  const prev = allViews.filter((v) => v.created_at < cut);
  const visitors = new Set(views.map((v) => v.visitor_hash)).size;
  const prevVisitors = new Set(prev.map((v) => v.visitor_hash)).size;
  const delta = (now: number, before: number) => (before === 0 ? null : Math.round(((now - before) / before) * 100));
  const days = new Map<string, { views: number; visitors: Set<string> }>();
  for (let i = 29; i >= 0; i--) days.set(daysAgo(i).toISOString().slice(0, 10), { views: 0, visitors: new Set() });
  views.forEach((v) => { const d = days.get(v.created_at.slice(0, 10)); if (d) { d.views++; if (v.visitor_hash) d.visitors.add(v.visitor_hash); } });
  const viewSeries = [...days.values()].map((d) => d.views);
  const visitorSeries = [...days.values()].map((d) => d.visitors.size);
  const viewsBySite = new Map<string, number>();
  views.forEach((v) => viewsBySite.set(v.site_id, (viewsBySite.get(v.site_id) ?? 0) + 1));

  const unread = leadsQ.count ?? 0;
  const totalLeads = leadsAllQ.count ?? 0;
  const domains = domainsQ.data ?? [];
  const domainCount = domains.length;
  const firstName = ctx.isGuest ? "" : (ctx.profile.full_name ?? "").split(" ")[0];
  const manage = canManage(ctx.role);
  const nf = (n: number) => n.toLocaleString("en-GB");

  // First run: one clear thing to do.
  if (sites.length === 0) {
    return (
      <div className="animate-fade-up">
        <div className="relative overflow-hidden rounded-3xl bg-[linear-gradient(180deg,#f6f5ff_0%,#ffffff_100%)] px-5 pb-12 pt-14 text-center ring-1 ring-inset ring-accent/10 sm:px-10 sm:pb-16 sm:pt-20">
          <div aria-hidden className="pointer-events-none absolute inset-0 bg-[radial-gradient(40%_50%_at_50%_0%,rgba(130,121,210,.22),transparent),radial-gradient(30%_40%_at_85%_10%,rgba(195,190,233,.18),transparent),radial-gradient(30%_40%_at_15%_15%,rgba(125,211,252,.16),transparent)]" />
          <div aria-hidden className="pointer-events-none absolute inset-0 bg-[linear-gradient(rgba(90,72,224,.06)_1px,transparent_1px),linear-gradient(90deg,rgba(90,72,224,.06)_1px,transparent_1px)] bg-[size:40px_40px] [mask-image:radial-gradient(60%_60%_at_50%_30%,black,transparent)]" />
          <div className="relative mx-auto max-w-2xl">
            <span className="inline-flex items-center gap-2 rounded-full bg-panel px-3 py-1 text-[12.5px] font-medium text-ink-2 shadow-card">
              <span className="size-1.5 rounded-full bg-accent" />Your website, ready in under a minute
            </span>
            <h1 className="mt-6 text-[2.4rem] font-semibold leading-[1.04] tracking-[-0.045em] sm:text-[3.4rem]">
              {firstName ? <>Hi {firstName}, what are we building today?</> : <>What are we building today?</>}
            </h1>
            <p className="mx-auto mt-4 max-w-lg text-[16px] leading-relaxed text-ink-3">Describe your business in a sentence. We design the pages, write the words and choose the photos.</p>
            <div className="mt-8 text-start"><PromptBar hero /></div>
            <div className="mt-4 flex flex-wrap justify-center gap-2">
              {IDEAS.map((i) => (
                <Link key={i} href={`/app/create?prompt=${encodeURIComponent(i)}`} className="rounded-full bg-panel px-3 py-1.5 text-[12.5px] text-ink-2 shadow-card transition hover:text-ink hover:shadow-lift">{i}</Link>
              ))}
            </div>
          </div>
        </div>
        <div className="mt-6"><StartOptions /></div>
        <Showcase />
      </div>
    );
  }

  const firstLive = sites.find((s) => s.status === "published");
  const firstDraft = sites.find((s) => s.status === "draft") ?? sites[0];
  const steps = [
    { done: true, title: "Create your website", text: "", href: "/app/create", cta: "Create" },
    { done: liveCount > 0, title: "Publish it", text: "Open the editor and press Publish. You get a free yourname.caspa.website address with HTTPS straight away.", href: `/editor/${firstDraft.id}`, cta: "Open editor" },
    { done: domainCount > 0, title: "Connect your own domain", text: "Use an address like yourbusiness.co.uk. We walk you through the DNS settings.", href: `/app/hosting/${(firstLive ?? firstDraft).id}`, cta: "Add domain" },
    { done: totalLeads > 0, title: "Get your first enquiry", text: "Share your link on social media and Google so customers can reach you.", href: "/app/leads", cta: "View enquiries" },
  ];
  const setupDone = steps.every((s) => s.done);
  const tabs: { key: Filter; label: string }[] = [{ key: "all", label: "All" }, { key: "live", label: "Live" }, { key: "draft", label: "Drafts" }, { key: "archived", label: "Archived" }];

  return (
    <div className="animate-fade-up">
      {/* Greeting */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-[1.75rem] font-semibold leading-tight tracking-[-0.035em] sm:text-[2rem]">{firstName ? `${greeting()}, ${firstName}` : "Your websites"}</h1>
          <p className="mt-1 text-[14.5px] text-ink-3">
            {liveCount > 0 ? `${liveCount} of ${counts.all} website${counts.all === 1 ? " is" : "s are"} live` : "Nothing is live yet. Publish a website to start getting visitors."}
            {unread > 0 && <> · <Link href="/app/leads" className="font-medium text-accent hover:underline">{unread} new enquir{unread === 1 ? "y" : "ies"}</Link></>}
          </p>
        </div>
        <div className="flex gap-2">
          <ButtonLink href="/app/templates" variant="secondary" size="sm" className="h-9 px-3.5"><LayoutTemplate className="size-4" />Themes Library</ButtonLink>
          <ButtonLink href="/app/create" size="sm" className="h-9 px-3.5"><Plus className="size-4" strokeWidth={2.5} />New website</ButtonLink>
        </div>
      </div>

      {!setupDone && <SetupStrip steps={steps} />}

      {/* Websites */}
      <div className="mt-9 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h2 className="text-[1.15rem] font-semibold tracking-[-0.02em]">Websites <span className="ms-1 font-normal text-ink-3 tabular-nums">{list.length}</span></h2>
        <div role="tablist" aria-label="Filter websites" className="flex w-fit gap-0.5 rounded-[10px] bg-soft p-[3px]">
          {tabs.filter((t) => t.key !== "archived" || counts.archived > 0 || filter === "archived").map((t) => (
            <Link key={t.key} role="tab" aria-selected={filter === t.key} href={t.key === "all" ? "/app" : `/app?view=${t.key}`}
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
          const domain = domains.find((d) => d.site_id === s.id && d.status === "active") ?? domains.find((d) => d.site_id === s.id);
          const address = domain?.hostname ?? siteAddress(s.slug);
          const stats = [
            { icon: Users, value: nf(viewsBySite.get(s.id) ?? 0), label: "Visits · 30 days" },
            { icon: FileText, value: nf(doc.pages.length), label: doc.pages.length === 1 ? "Page" : "Pages" },
            { icon: Inbox, value: nf(leadsBySite.get(s.id) ?? 0), label: "Enquiries" },
          ];
          return (
            <article key={s.id} className={cn("group/card flex flex-col overflow-hidden rounded-[20px] bg-panel shadow-card transition duration-300 hover:-translate-y-0.5 hover:shadow-lift", archived && "opacity-75")}>
              <Link href={archived ? "#" : `/editor/${s.id}`} aria-label={`Edit ${s.name}`} aria-disabled={archived} tabIndex={archived ? -1 : undefined}
                className={cn("relative m-2 mb-0 block overflow-hidden rounded-[14px] bg-soft ring-1 ring-ink/[.06]", archived && "pointer-events-none grayscale")}>
                <div className="flex items-center gap-1.5 border-b border-ink/[.06] bg-panel px-3 py-2">
                  <span className="size-2 rounded-full bg-[#ff5f57]" /><span className="size-2 rounded-full bg-[#febc2e]" /><span className="size-2 rounded-full bg-[#28c840]" />
                  <span className="ms-2 flex min-w-0 flex-1 items-center justify-center gap-1 truncate rounded-md bg-soft px-2 py-0.5 text-[11px] text-ink-3">
                    {domain && <Globe className="size-3 shrink-0" />}<span className="truncate">{address}</span>
                  </span>
                  <span className={cn("ms-2 inline-flex shrink-0 items-center gap-1.5 rounded-full px-2 py-0.5 text-[11px] font-semibold",
                    live ? "bg-good-soft text-good" : archived ? "bg-soft text-ink-3" : "bg-warn-soft text-warn")}>
                    <span className="relative flex size-1.5">{live && <span className="absolute inline-flex size-full animate-ping rounded-full bg-good opacity-60" />}<span className={cn("relative inline-flex size-1.5 rounded-full", live ? "bg-good" : archived ? "bg-ink-3" : "bg-[#f59e0b]")} /></span>
                    {live ? "Live" : archived ? "Archived" : "Draft"}
                  </span>
                </div>
                <Thumbnail aspect={0.56} scroll={!archived}><SiteRenderer doc={doc} page={doc.pages[0]} basePath="#" mode="thumb" /></Thumbnail>
                {!archived && (
                  <span className="absolute inset-x-0 bottom-0 top-9 flex items-center justify-center bg-black/0 opacity-0 transition duration-300 group-hover/card:bg-black/25 group-hover/card:opacity-100">
                    <span className="inline-flex items-center gap-2 rounded-full bg-white px-4 py-2 text-[13px] font-semibold text-zinc-950 shadow-lg"><Pencil className="size-3.5" />Open editor</span>
                  </span>
                )}
              </Link>
              <div className="flex flex-1 flex-col p-4 pt-3.5">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="truncate text-[16px] font-semibold tracking-[-0.015em]">{s.name}</p>
                    <p className="mt-0.5 truncate text-[12.5px] text-ink-3">Edited {timeAgo(s.updated_at)}</p>
                  </div>
                  <SiteActions site={s as SiteRow} canManage={manage} compact />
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
                    <Link href={`/editor/${s.id}`} className="inline-flex h-9 items-center justify-center gap-1.5 rounded-[10px] bg-ink text-[13px] font-semibold text-on-ink transition hover:bg-ink-hover"><Pencil className="size-3.5" />Edit website</Link>
                    {live
                      ? <a href={domain?.status === "active" ? `https://${domain.hostname}` : siteHref(s.slug)} target="_blank" rel="noopener" className="inline-flex h-9 items-center justify-center gap-1.5 rounded-[10px] bg-panel text-[13px] font-medium shadow-card transition hover:bg-soft"><ArrowUpRight className="size-3.5" />View live</a>
                      : <a href={`/preview/${s.id}`} target="_blank" rel="noopener" className="inline-flex h-9 items-center justify-center gap-1.5 rounded-[10px] bg-panel text-[13px] font-medium shadow-card transition hover:bg-soft"><Eye className="size-3.5" />Preview</a>}
                  </div>
                )}
              </div>
            </article>
          );
        })}

        {filter !== "archived" && filter !== "live" && (
          <Link href="/app/create" className="group flex min-h-[300px] flex-col items-center justify-center rounded-[20px] border border-dashed border-line-2 p-6 text-center transition hover:border-accent/50 hover:bg-accent-soft/30">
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
            {filter === "live" && <Link href={`/editor/${firstDraft.id}`} className="mt-4 inline-flex items-center gap-1.5 text-[13.5px] font-medium text-accent hover:underline">Open {firstDraft.name}<ArrowRight className="size-3.5" /></Link>}
          </div>
        )}
      </div>

      {/* Performance */}
      <div className="mt-12 flex items-end justify-between">
        <h2 className="text-[1.15rem] font-semibold tracking-[-0.02em]">Last 30 days</h2>
        <Link href="/app/analytics" className="inline-flex items-center gap-1 text-[13px] font-medium text-ink-3 hover:text-ink">Analytics<ArrowRight className="size-3.5" /></Link>
      </div>
      <div className="mt-4 grid grid-cols-2 overflow-hidden rounded-2xl bg-panel shadow-card xl:grid-cols-4 [&>*]:border-line/80 [&>*:nth-child(2n)]:border-s [&>*:nth-child(n+3)]:border-t xl:[&>*:nth-child(n)]:border-t-0 xl:[&>*:nth-child(n+2)]:border-s">
        <Metric id="visitors" label="Visitors" value={nf(visitors)} points={visitorSeries} delta={delta(visitors, prevVisitors)} href="/app/analytics" />
        <Metric id="views" label="Page views" value={nf(views.length)} points={viewSeries} delta={delta(views.length, prev.length)} href="/app/analytics" />
        <Metric id="leads" label="New enquiries" value={nf(unread)} href="/app/leads" foot={`${nf(totalLeads)} received in total`} />
        <Metric id="live" label="Live websites" value={`${liveCount}`} href="/app/hosting" foot={`${counts.draft} draft${counts.draft === 1 ? "" : "s"} · ${counts.all} in total`} />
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

      {filter === "all" && <Showcase />}
    </div>
  );
}
