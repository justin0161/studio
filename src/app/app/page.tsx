import Link from "next/link";
import type { Metadata } from "next";
import {
  ArrowRight, ArrowUpRight, Check, Eye, Globe, ImageIcon, Inbox, LayoutTemplate, MousePointerClick, Pencil, Rocket, Sparkles, TrendingDown, TrendingUp, Users,
} from "lucide-react";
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

function Orbs() {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
      <div className="studio-orb absolute -right-24 -top-32 size-[520px] rounded-full bg-[radial-gradient(circle,rgba(108,92,240,.6),transparent_62%)]" />
      <div className="studio-orb absolute -bottom-48 -left-24 size-[460px] rounded-full bg-[radial-gradient(circle,rgba(192,132,252,.32),transparent_62%)] [animation-delay:-6s]" />
      <div className="studio-orb absolute -bottom-40 right-1/4 size-[380px] rounded-full bg-[radial-gradient(circle,rgba(125,211,252,.22),transparent_62%)] [animation-delay:-11s]" />
      <div className="absolute inset-0 bg-[linear-gradient(rgba(255,255,255,.04)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,.04)_1px,transparent_1px)] bg-[size:48px_48px] [mask-image:radial-gradient(70%_60%_at_50%_40%,black,transparent)]" />
    </div>
  );
}

export const metadata: Metadata = { title: "Websites" };

const IDEAS = [
  "A cosy coffee shop in Bristol",
  "A personal trainer in Leeds",
  "A wedding photographer",
  "A dental clinic in London",
];

function PromptBar({ hero }: { hero?: boolean }) {
  return (
    <form action="/app/create" method="get"
      className={cn("group relative flex w-full items-center gap-2 rounded-[18px] bg-white p-2 ring-1 transition focus-within:ring-2 focus-within:ring-accent/50",
        hero ? "ring-black/[.06] shadow-[0_30px_80px_-24px_rgba(75,63,209,.45)]" : "ring-line shadow-[0_8px_30px_-12px_rgba(17,17,24,.12)]")}>
      <span className={cn("ml-1.5 flex shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-accent to-[#8b7bff] text-white", hero ? "size-11" : "size-9")}>
        <Sparkles className={hero ? "size-5" : "size-4"} />
      </span>
      <label htmlFor="home-prompt" className="sr-only">Describe the website you want</label>
      <input id="home-prompt" name="prompt" required minLength={8} maxLength={4000} autoComplete="off"
        placeholder={hero ? "Describe your business, e.g. a florist in Bath…" : "Describe a new website and AI will build it…"}
        className={cn("min-w-0 flex-1 bg-transparent px-2 text-ink outline-none placeholder:text-ink-3", hero ? "py-3 text-[17px]" : "py-2 text-[15px]")} />
      <button className={cn("inline-flex shrink-0 items-center gap-2 rounded-[14px] bg-ink font-semibold text-white transition hover:bg-accent", hero ? "h-12 px-6 text-[15px]" : "h-10 px-4 text-sm")}>
        <span className="hidden sm:inline">{hero ? "Build my website" : "Build"}</span><ArrowRight className="size-4" />
      </button>
    </form>
  );
}

function StartOptions() {
  const opts = [
    { href: "/app/create?mode=url", icon: Globe, title: "Redesign my website", text: "Paste your current address. We'll rebuild it, modern and fast." },
    { href: "/app/create?mode=image", icon: ImageIcon, title: "Copy a look I like", text: "Upload a screenshot and we'll match its colours and feel." },
    { href: "/app/templates", icon: LayoutTemplate, title: "Pick a template", text: "Start from a finished design for your kind of business." },
  ];
  return (
    <div className="grid gap-3 sm:grid-cols-3">
      {opts.map((o) => (
        <Link key={o.href} href={o.href} className="group flex items-start gap-3.5 rounded-2xl border border-line bg-white p-4 transition hover:-translate-y-0.5 hover:border-line-2 hover:shadow-[0_12px_30px_-14px_rgba(17,17,24,.2)]">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-soft text-ink-2 transition group-hover:bg-accent-soft group-hover:text-accent"><o.icon className="size-[18px]" /></span>
          <span>
            <span className="flex items-center gap-1 text-[14px] font-semibold">{o.title}<ArrowRight className="size-3.5 -translate-x-1 opacity-0 transition group-hover:translate-x-0 group-hover:opacity-100" /></span>
            <span className="mt-0.5 block text-[13px] leading-snug text-ink-3">{o.text}</span>
          </span>
        </Link>
      ))}
    </div>
  );
}

type Filter = "all" | "live" | "draft" | "archived";

function Kpi({ label, value, icon: I, points, delta, href, foot, id }: {
  label: string; value: string; icon: typeof Eye; points?: number[]; delta?: number | null; href: string; foot?: React.ReactNode; id: string;
}) {
  return (
    <Link href={href} className="group relative flex flex-col overflow-hidden rounded-[18px] bg-panel p-4 shadow-card sm:p-5 transition duration-200 hover:-translate-y-0.5 hover:shadow-lift">
      <div className="flex items-center gap-2.5 text-[13px] font-medium text-ink-3">
        <span className="flex size-7 items-center justify-center rounded-lg bg-soft text-ink-2 transition group-hover:bg-accent-soft group-hover:text-accent"><I className="size-[15px]" /></span>
        {label}
        <ArrowUpRight className="ml-auto size-4 text-ink-3 opacity-0 transition group-hover:opacity-100" />
      </div>
      <div className="mt-4 flex items-end justify-between gap-3">
        <div>
          <p className="text-[26px] font-semibold leading-none tracking-[-0.04em] tabular-nums sm:text-[30px]">{value}</p>
          <div className="mt-2 min-h-[18px] text-[12px] text-ink-3">
            {delta === undefined ? foot : delta === null ? <span>{value === "0" ? "No visits yet" : "New this month"}</span> : (
              <span className={cn("inline-flex items-center gap-1 rounded-full px-1.5 py-px font-medium", delta >= 0 ? "bg-good-soft text-good" : "bg-bad-soft text-bad")}>
                {delta >= 0 ? <TrendingUp className="size-3" /> : <TrendingDown className="size-3" />}{delta >= 0 ? "+" : ""}{delta}%
                <span className="hidden font-normal text-ink-3 sm:inline">vs last 30 days</span>
              </span>
            )}
          </div>
        </div>
        {points && <Sparkline id={id} points={points} className="hidden h-10 w-[42%] max-w-[130px] shrink-0 sm:block" />}
      </div>
    </Link>
  );
}

function Checklist({ steps }: { steps: { done: boolean; title: string; text: string; href: string; cta: string }[] }) {
  const done = steps.filter((s) => s.done).length;
  const pct = done / steps.length;
  const r = 20, c = 2 * Math.PI * r;
  const next = steps.findIndex((s) => !s.done);
  return (
    <div className="rounded-[18px] bg-panel p-5 shadow-card">
      <div className="flex items-center gap-4">
        <svg viewBox="0 0 48 48" className="size-12 shrink-0 -rotate-90" aria-hidden>
          <circle cx="24" cy="24" r={r} fill="none" stroke="currentColor" strokeWidth="4.5" className="text-ink/[.07]" />
          <circle cx="24" cy="24" r={r} fill="none" stroke="url(#ring)" strokeWidth="4.5" strokeLinecap="round" strokeDasharray={`${c * pct} ${c}`} />
          <defs><linearGradient id="ring" x1="0" x2="1"><stop offset="0" stopColor="#4b3fd1" /><stop offset="1" stopColor="#8b7bff" /></linearGradient></defs>
        </svg>
        <div>
          <p className="text-[15px] font-semibold tracking-[-0.01em]">Get your business online</p>
          <p className="text-[13px] text-ink-3">{done} of {steps.length} steps done</p>
        </div>
      </div>
      <ol className="mt-4 space-y-1">
        {steps.map((s, i) => (
          <li key={s.title}>
            <Link href={s.href} className={cn("group flex items-start gap-3 rounded-xl px-2.5 py-2.5 transition", i === next ? "bg-accent-soft/60 ring-1 ring-inset ring-accent/15" : "hover:bg-soft")}>
              <span className={cn("mt-px flex size-5 shrink-0 items-center justify-center rounded-full text-[11px] font-semibold",
                s.done ? "bg-good text-white" : i === next ? "bg-accent text-white shadow-[0_0_0_4px_rgba(75,63,209,.15)]" : "border border-line-2 text-ink-3")}>
                {s.done ? <Check className="size-3" strokeWidth={3} /> : i + 1}
              </span>
              <span className="min-w-0 flex-1">
                <span className={cn("block text-[13.5px] font-medium", s.done && "text-ink-3 line-through decoration-ink-3/40")}>{s.title}</span>
                {i === next && <span className="mt-0.5 block text-[12.5px] leading-snug text-ink-2">{s.text}</span>}
                {i === next && <span className="mt-2 inline-flex items-center gap-1 text-[12.5px] font-semibold text-accent">{s.cta}<ArrowRight className="size-3.5 transition group-hover:translate-x-0.5" /></span>}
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
    supabase.from("domains").select("id", { count: "exact", head: true }).eq("workspace_id", ctx.workspace.id),
  ]);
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
  const domainCount = domainsQ.count ?? 0;
  const firstName = ctx.isGuest ? "" : (ctx.profile.full_name ?? "").split(" ")[0];
  const manage = canManage(ctx.role);
  const nf = (n: number) => n.toLocaleString("en-GB");

  // First run: one clear thing to do.
  if (sites.length === 0) {
    return (
      <div className="animate-fade-up">
        <div className="relative overflow-hidden rounded-[32px] bg-[#0d0c17] px-5 pb-14 pt-12 text-center text-white sm:px-10 sm:pb-20 sm:pt-20">
          <Orbs />
          <div className="relative mx-auto max-w-3xl">
            <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3 py-1 text-[13px] font-medium text-white/85 backdrop-blur">
              <Sparkles className="size-3.5" /> Your website, ready in under a minute
            </span>
            <h1 className="mt-6 text-[2.6rem] font-semibold leading-[1.02] tracking-[-0.04em] sm:text-[4rem]">
              {firstName ? <>Hi {firstName}, what are<br className="hidden sm:block" /> we <em className="bg-gradient-to-r from-[#e4dfff] via-[#a99bff] to-[#8b7bff] bg-clip-text font-serif font-normal italic tracking-[-0.01em] text-transparent pr-1">building</em> today?</> : <>What are we<br className="hidden sm:block" /> <em className="bg-gradient-to-r from-[#e4dfff] via-[#a99bff] to-[#8b7bff] bg-clip-text font-serif font-normal italic tracking-[-0.01em] text-transparent pr-1">building</em> today?</>}
            </h1>
            <p className="mx-auto mt-5 max-w-xl text-[17px] text-white/70">Tell us about your business in a sentence. We&apos;ll design the pages, write the words and pick the photos.</p>
            <div className="mt-9 text-left"><PromptBar hero /></div>
            <div className="mt-5 flex flex-wrap justify-center gap-2">
              {IDEAS.map((i) => (
                <Link key={i} href={`/app/create?prompt=${encodeURIComponent(i)}`} className="rounded-full border border-white/15 bg-white/5 px-3.5 py-1.5 text-[13px] text-white/80 transition hover:border-white/40 hover:text-white">{i}</Link>
              ))}
            </div>
          </div>
        </div>
        <Showcase />
        <div className="mx-auto mt-12 max-w-4xl">
          <p className="mb-3 text-center text-[13px] font-medium text-ink-3">Or start another way</p>
          <StartOptions />
        </div>
      </div>
    );
  }

  const firstLive = sites.find((s) => s.status === "published");
  const firstDraft = sites.find((s) => s.status === "draft") ?? sites[0];
  const steps = [
    { done: true, title: "Create your website", text: "", href: "/app/create", cta: "Create" },
    { done: liveCount > 0, title: "Publish it", text: "Open the editor and press Publish. You get a free address with HTTPS straight away.", href: `/editor/${firstDraft.id}`, cta: "Open editor" },
    { done: domainCount > 0, title: "Connect your own domain", text: "Use an address like yourbusiness.co.uk. We'll walk you through the DNS settings.", href: `/app/hosting/${(firstLive ?? firstDraft).id}`, cta: "Add domain" },
    { done: totalLeads > 0, title: "Get your first enquiry", text: "Share your link on social media and Google so customers can reach you.", href: "/app/leads", cta: "Enquiries" },
  ];
  const setupDone = steps.every((s) => s.done);
  const today = new Intl.DateTimeFormat("en-GB", { weekday: "long", day: "numeric", month: "long", timeZone: "Europe/London" }).format(new Date());
  const tabs: { key: Filter; label: string }[] = [{ key: "all", label: "All" }, { key: "live", label: "Live" }, { key: "draft", label: "Drafts" }, { key: "archived", label: "Archived" }];

  return (
    <div className="animate-fade-up">
      {/* Greeting */}
      <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-[13px] font-medium text-ink-3">{today}</p>
          <h1 className="mt-1 text-[1.9rem] font-semibold leading-tight tracking-[-0.035em] sm:text-[2.25rem]">
            {firstName ? <>{greeting()}, <span className="bg-gradient-to-r from-accent to-[#8b7bff] bg-clip-text text-transparent">{firstName}</span></> : "Your websites"}
          </h1>
          <p className="mt-1 text-[15px] text-ink-3">
            {liveCount > 0 ? `${liveCount} of ${counts.all} website${counts.all === 1 ? " is" : "s are"} live` : "Nothing is live yet. Publish a website to start getting visitors."}
            {unread > 0 && <> · <Link href="/app/leads" className="font-medium text-accent hover:underline">{unread} new enquir{unread === 1 ? "y" : "ies"}</Link></>}
          </p>
        </div>
        <div className="flex gap-2">
          <ButtonLink href="/app/templates" variant="secondary"><LayoutTemplate className="size-4" />Templates</ButtonLink>
          <ButtonLink href="/app/create" variant="accent"><Sparkles className="size-4" />New website</ButtonLink>
        </div>
      </div>

      {/* Key numbers */}
      <div className="mt-8 grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <Kpi id="visitors" label="Visitors" value={nf(visitors)} icon={Users} points={visitorSeries} delta={delta(visitors, prevVisitors)} href="/app/analytics" />
        <Kpi id="views" label="Page views" value={nf(views.length)} icon={Eye} points={viewSeries} delta={delta(views.length, prev.length)} href="/app/analytics" />
        <Kpi id="leads" label="New enquiries" value={nf(unread)} icon={Inbox} href="/app/leads" foot={<span>{nf(totalLeads)} received in total</span>} />
        <Kpi id="live" label="Live websites" value={`${liveCount}`} icon={Globe} href="/app/hosting"
          foot={<span className="flex items-center gap-1.5">{sites.filter((s) => s.status !== "archived").slice(0, 12).map((s) => <span key={s.id} title={s.name} className={cn("size-2 rounded-full", s.status === "published" ? "bg-good" : "bg-ink/15")} />)}<span className="ml-0.5">of {counts.all}</span></span>} />
      </div>

      {/* Build + setup */}
      <div className={cn("mt-4 grid grid-cols-1 gap-4", !setupDone && "lg:grid-cols-[minmax(0,1fr)_380px]")}>
        <div className="relative overflow-hidden rounded-[18px] bg-[#0d0c17] p-6 text-white sm:p-8">
          <Orbs />
          <div className="relative flex h-full flex-col">
            <span className="inline-flex w-fit items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3 py-1 text-[12.5px] font-medium text-white/80 backdrop-blur"><Sparkles className="size-3.5" />AI website builder</span>
            <h2 className="mt-4 text-[1.6rem] font-semibold leading-tight tracking-[-0.03em] sm:text-[2rem]">Build another website <em className="bg-gradient-to-r from-[#e4dfff] to-[#8b7bff] bg-clip-text pr-1 font-serif font-normal italic tracking-[-0.01em] text-transparent">in seconds</em></h2>
            <p className="mt-1.5 max-w-lg text-[14.5px] text-white/60">Describe the business in a sentence. We design the pages, write the words and choose the photos.</p>
            <div className="mt-auto pt-6"><PromptBar /></div>
            <div className="mt-3 flex flex-wrap gap-2">
              {[{ href: "/app/create?mode=url", icon: Globe, label: "Redesign a website" }, { href: "/app/create?mode=image", icon: ImageIcon, label: "Match a screenshot" }, { href: "/app/templates", icon: LayoutTemplate, label: "Browse templates" }].map((o) => (
                <Link key={o.href} href={o.href} className="inline-flex items-center gap-1.5 rounded-full border border-white/12 bg-white/[.04] px-3 py-1.5 text-[12.5px] text-white/75 transition hover:border-white/30 hover:text-white"><o.icon className="size-3.5" />{o.label}</Link>
              ))}
            </div>
          </div>
        </div>
        {!setupDone && <Checklist steps={steps} />}
      </div>

      {/* Websites */}
      <div className="mt-12 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h2 className="text-[1.2rem] font-semibold tracking-[-0.02em]">Websites</h2>
        <div role="tablist" aria-label="Filter websites" className="flex w-fit gap-1 rounded-xl bg-soft p-1 ring-1 ring-inset ring-ink/[.04]">
          {tabs.filter((t) => t.key !== "archived" || counts.archived > 0 || filter === "archived").map((t) => (
            <Link key={t.key} role="tab" aria-selected={filter === t.key} href={t.key === "all" ? "/app" : `/app?view=${t.key}`}
              className={cn("flex h-8 items-center gap-1.5 rounded-lg px-3 text-[13px] font-medium transition", filter === t.key ? "bg-panel text-ink shadow-card" : "text-ink-3 hover:text-ink")}>
              {t.label}<span className={cn("tabular-nums text-[11.5px]", filter === t.key ? "text-ink-3" : "text-ink-3/70")}>{counts[t.key]}</span>
            </Link>
          ))}
        </div>
      </div>

      <div className="mt-5 grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
        {list.map((s) => {
          const doc = normalizeDoc(s.draft);
          const live = s.status === "published";
          const archived = s.status === "archived";
          const frame = (
            <>
              <Thumbnail aspect={0.62} scroll={!archived}><SiteRenderer doc={doc} page={doc.pages[0]} basePath="#" mode="thumb" /></Thumbnail>
              {!archived && (
                <span className="absolute inset-0 flex items-end justify-center bg-gradient-to-t from-ink/45 via-ink/0 to-transparent pb-4 opacity-0 transition duration-300 group-hover:opacity-100">
                  <span className="inline-flex translate-y-2 items-center gap-2 rounded-full bg-white px-4 py-2 text-[13px] font-semibold text-ink shadow-lg transition duration-300 group-hover:translate-y-0"><Pencil className="size-3.5" />Open editor</span>
                </span>
              )}
            </>
          );
          const frameClass = "group relative block overflow-hidden rounded-[12px] bg-soft ring-1 ring-ink/[.06]";
          return (
            <div key={s.id} className="group/card rounded-[18px] bg-panel p-2 shadow-card transition duration-300 hover:shadow-lift">
              {archived
                ? <div className={cn(frameClass, "opacity-70 grayscale")}>{frame}</div>
                : <Link href={`/editor/${s.id}`} aria-label={`Edit ${s.name}`} className={frameClass}>{frame}</Link>}
              <div className="flex items-center justify-between gap-3 px-2.5 pb-1.5 pt-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <p className="truncate text-[15px] font-semibold tracking-[-0.01em]">{s.name}</p>
                    <span className={cn("inline-flex shrink-0 items-center gap-1 rounded-full px-1.5 py-px text-[11px] font-medium ring-1 ring-inset",
                      live ? "bg-good-soft text-good ring-good/15" : archived ? "bg-soft text-ink-3 ring-ink/[.06]" : "bg-warn-soft text-warn ring-warn/15")}>
                      <span className={cn("size-1.5 rounded-full", live ? "bg-good" : archived ? "bg-ink-3" : "bg-warn")} />{live ? "Live" : archived ? "Archived" : "Draft"}
                    </span>
                  </div>
                  <p className="mt-0.5 truncate text-[12.5px] text-ink-3">
                    Edited {timeAgo(s.updated_at)}
                    {live && <> · <MousePointerClick className="inline size-3 -translate-y-px" /> {nf(viewsBySite.get(s.id) ?? 0)} views</>}
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-1.5">
                  {live && (
                    <a href={`/s/${s.slug}`} target="_blank" rel="noopener" title="Visit live website" aria-label="Visit live website"
                      className="inline-flex size-8 items-center justify-center rounded-lg text-ink-2 shadow-card transition hover:bg-soft"><ArrowUpRight className="size-4" /></a>
                  )}
                  <SiteActions site={s as SiteRow} canManage={manage} compact />
                </div>
              </div>
            </div>
          );
        })}

        {filter !== "archived" && filter !== "live" && (
          <Link href="/app/create" className="group relative flex min-h-[240px] flex-col items-center justify-center overflow-hidden rounded-[18px] border border-dashed border-line-2 p-6 text-center transition hover:border-accent/40 hover:bg-accent-soft/30">
            <span className="relative flex size-12 items-center justify-center rounded-2xl bg-gradient-to-br from-accent to-[#8b7bff] text-white shadow-[0_10px_24px_-8px_rgba(75,63,209,.6)] transition duration-300 group-hover:scale-105 group-hover:rotate-3"><Sparkles className="size-5" /></span>
            <span className="relative mt-4 font-semibold">Create a new website</span>
            <span className="relative mt-1 text-[13px] text-ink-3">Describe it, and AI builds it in seconds</span>
          </Link>
        )}
        {list.length === 0 && filter !== "all" && filter !== "draft" && (
          <div className="col-span-full rounded-[18px] border border-dashed border-line-2 px-6 py-12 text-center">
            <p className="font-semibold">{filter === "live" ? "No live websites yet" : "No archived websites"}</p>
            <p className="mt-1 text-[13.5px] text-ink-3">{filter === "live" ? "Open a website and press Publish to put it online." : "Websites you archive appear here."}</p>
            {filter === "live" && <Link href={`/editor/${firstDraft.id}`} className="mt-4 inline-flex items-center gap-1.5 text-[13.5px] font-semibold text-accent hover:underline"><Rocket className="size-4" />Open {firstDraft.name}</Link>}
          </div>
        )}
      </div>

      {filter === "all" && <Showcase />}
    </div>
  );
}
