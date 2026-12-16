import Link from "next/link";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { ArrowRight, ArrowUpRight, Blocks, Code2, Eye, Inbox, LayoutTemplate, Link2, Pencil, Server, TrendingDown, TrendingUp } from "lucide-react";
import { canEdit, getContext } from "@/lib/data";
import { getCurrentSite } from "@/lib/current-site";
import { createClient } from "@/lib/supabase/server";
import { cn, daysAgo, timeAgo } from "@/lib/utils";
import { normalizeDoc } from "@/lib/site/schema";
import { SiteRenderer } from "@/components/site/SiteRenderer";
import { Thumbnail } from "@/components/site/Thumbnail";
import { ScanOverlay } from "@/components/app/ScanOverlay";
import { Sparkline } from "@/components/app/Sparkline";
import { SiteMark } from "@/components/app/SiteSwitcher";
import { FirstRun } from "@/components/app/FirstRun";
import { ManagerHome, type ManagerStep } from "@/components/app/ManagerHome";
import { appById } from "@/lib/apps/catalog";
import { normalizeAutomations } from "@/lib/apps/automations";
import { AI_TEAM_PLAN, employeeById, hasAiTeam, type MemberId } from "@/lib/employees/roster";
import { loadFired } from "@/lib/employees/hires";
import { TeamWidgets } from "@/components/app/team/TeamWidgets";
import { siteAddress, siteHref } from "@/lib/domains";
import { siteHost } from "@/lib/connect";

export const metadata: Metadata = { title: "Home" };

function Metric({ label, value, points, delta, foot, href, id }: { label: string; value: string; points?: number[]; delta?: number | null; foot?: string; href: string; id: string }) {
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

function Panel({ title, icon: Icon, href, cta, children }: { title: string; icon: typeof Inbox; href: string; cta: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-col rounded-2xl bg-panel shadow-card">
      <div className="flex items-center justify-between gap-3 px-5 pb-3 pt-4">
        <h2 className="flex items-center gap-2 text-[14.5px] font-semibold tracking-[-0.01em]"><Icon className="size-4 text-ink-3" />{title}</h2>
        <Link href={href} className="inline-flex items-center gap-1 text-[12.5px] font-medium text-ink-3 transition hover:text-ink">{cta}<ArrowRight className="size-3.5" /></Link>
      </div>
      <div className="flex-1 px-2 pb-2">{children}</div>
    </section>
  );
}

/** The dashboard for the website picked in the switcher: how it's doing and what needs you. */
export default async function Home({ searchParams }: { searchParams: Promise<{ view?: string }> }) {
  const { view } = await searchParams;
  // The list of websites moved to its own page.
  if (view) redirect(`/app/sites?view=${encodeURIComponent(view)}`);
  const ctx = await getContext();
  const current = await getCurrentSite();
  const firstName = ctx.isGuest ? "" : (ctx.profile.full_name ?? "").split(" ")[0];
  if (!current) return <FirstRun firstName={firstName} />;

  const supabase = await createClient();
  const id = current.id;
  const [siteQ, viewsQ, unreadQ, totalQ, latestQ, domainsQ, appsQ, draftsQ, brainQ, socialQ, readQ, readyQ, fired] = await Promise.all([
    supabase.from("sites").select("draft,published_at").eq("id", id).single(),
    supabase.from("page_views").select("visitor_hash,created_at").eq("site_id", id).eq("event", "pageview").gte("created_at", daysAgo(60).toISOString()).limit(50000),
    supabase.from("leads").select("id", { count: "exact", head: true }).eq("site_id", id).is("read_at", null),
    supabase.from("leads").select("id", { count: "exact", head: true }).eq("site_id", id),
    supabase.from("leads").select("id,name,email,message,read_at,created_at").eq("site_id", id).order("created_at", { ascending: false }).limit(5),
    supabase.from("domains").select("hostname,status").eq("site_id", id),
    supabase.from("site_apps").select("app_id,enabled,settings").eq("site_id", id).order("installed_at"),
    supabase.from("employee_work").select("id", { count: "exact", head: true }).eq("site_id", id).eq("status", "ready"),
    supabase.from("business_brain").select("id", { count: "exact", head: true }).eq("workspace_id", ctx.workspace.id),
    // A saved week of social posts (trend reports are kept in the same table).
    supabase.from("employee_work").select("id", { count: "exact", head: true }).eq("site_id", id).eq("employee", "social").not("title", "like", "Trends for%"),
    // When Ghozio last read this website (for the badge on its picture).
    supabase.from("business_brain").select("updated_at").eq("workspace_id", ctx.workspace.id).eq("site_id", id).eq("kind", "website").order("updated_at", { ascending: false }).limit(1),
    // Drafts waiting, per job, for the team widgets.
    supabase.from("employee_work").select("employee").eq("site_id", id).eq("status", "ready").limit(1000),
    loadFired(supabase, ctx.workspace.id),
  ]);
  const lastRead = readQ.data?.[0]?.updated_at as string | undefined;
  const scanLabel = lastRead ? `Read by Ghozio · ${new Date(lastRead).toLocaleDateString("en-GB", { day: "numeric", month: "short" })}` : "Ghozio's view";

  const doc = normalizeDoc(siteQ.data?.draft);
  const live = current.status === "published";
  const domain = (domainsQ.data ?? []).find((d) => d.status === "active");
  // A connected website was built elsewhere: it lives at its own address and is edited there.
  const ext = current.external;
  const liveUrl = ext ?? (domain ? `https://${domain.hostname}` : siteHref(current.slug));
  const address = ext ? siteHost(ext) : domain?.hostname ?? siteAddress(current.slug);
  const setup = `/app/connect/${id}`;

  // This 30 days against the 30 before, with a daily series for the sparklines.
  const cut = daysAgo(30).toISOString();
  const all = viewsQ.data ?? [];
  const views = all.filter((v) => v.created_at >= cut);
  const prev = all.filter((v) => v.created_at < cut);
  const visitors = new Set(views.map((v) => v.visitor_hash)).size;
  const prevVisitors = new Set(prev.map((v) => v.visitor_hash)).size;
  const delta = (now: number, before: number) => (before === 0 ? null : Math.round(((now - before) / before) * 100));
  const days = new Map<string, { views: number; visitors: Set<string> }>();
  for (let i = 29; i >= 0; i--) days.set(daysAgo(i).toISOString().slice(0, 10), { views: 0, visitors: new Set() });
  views.forEach((v) => { const d = days.get(v.created_at.slice(0, 10)); if (d) { d.views++; if (v.visitor_hash) d.visitors.add(v.visitor_hash); } });

  const unread = unreadQ.count ?? 0;
  const totalLeads = totalQ.count ?? 0;
  const installs = (appsQ.data ?? []).map((a) => ({ app: appById(a.app_id as string), on: a.enabled !== false, settings: a.settings })).filter((a) => a.app);
  const automations = installs.find((a) => a.app!.id === "automations");
  const workflows = automations ? normalizeAutomations(automations.settings).rules : [];
  const activeWorkflows = automations?.on ? workflows.filter((r) => r.enabled).length : 0;
  const drafts = draftsQ.count ?? 0;
  const brainNotes = brainQ.count ?? 0;
  const appsOn = installs.filter((a) => a.on).length;
  const team = hasAiTeam(ctx.plan);
  const nf = (n: number) => n.toLocaleString("en-GB");
  const readyBy: Partial<Record<MemberId, number>> = {};
  for (const r of readyQ.data ?? []) {
    const who = employeeById(r.employee as string)?.member;
    if (who) readyBy[who] = (readyBy[who] ?? 0) + 1;
  }

  // Ghozio's plan: the jobs that get the website live and win customers, in the order a beginner should do them.
  const appOn = (appId: string) => installs.some((a) => a.app!.id === appId && a.on);
  const appHref = (appId: string) => (installs.some((a) => a.app!.id === appId) ? `/app/apps/${appId}/${id}` : `/app/apps/${appId}`);
  const plan: ManagerStep[] = [
    ext
      ? { id: "live", title: "Finish connecting your website", why: "Add the install code to your website so Ghozio can see your visitors and your messages arrive here.", minutes: 5, href: setup, cta: "Get the code", ask: "How do I connect my website?", done: live }
      : { id: "live", title: "Put your website online", why: "People can only find you and send you messages once your website is live. Open the editor and press Publish.", minutes: 2, href: `/editor/${id}`, cta: "Open the editor", ask: "How do I put my website online?", done: live },
    { id: "brain", title: "Tell Ghozio about your business", why: "Add your web address and Ghozio reads your website for you: your services, prices, opening hours and contact details. Everything your team writes uses them.", minutes: 1, href: "/app/brain#scan", cta: "Scan my website", ask: "How do I teach Ghozio about my business?", done: brainNotes > 0, scan: ext ? current.external ?? "" : "" },
    { id: "seo", title: "Get found on Google", why: "SEO Booster sets up every page for search in one click, so local customers can find you.", minutes: 2, href: appHref("seo"), cta: "Set up SEO Booster", ask: "How do I show up on Google?", done: appOn("seo") },
    { id: "reviews", title: "Add a reviews button to your website", why: "Reviews are what make new customers trust you. Happy customers can leave one straight from your website.", minutes: 3, href: appHref("reviews"), cta: "Add Reviews", ask: "How do I collect customer reviews?", done: appOn("reviews") },
    { id: "social", title: "Plan this week's social posts", why: "Get a week of posts, carousels and short videos for your business, ready to download and post.", minutes: 5, href: "/app/employees/social", cta: "Make my week", ask: "How do I plan my social media posts?", done: (socialQ.count ?? 0) > 0, locked: team ? undefined : AI_TEAM_PLAN },
    { id: "follow", title: "Never miss a follow-up", why: "Make a workflow that thanks people for their message and reminds you to reply.", minutes: 3, href: "/app/workflows/new", cta: "Create a workflow", ask: "How do I automate the follow-up?", done: activeWorkflows > 0 },
  ];

  // The website, always being scanned: a picture that pans down the page with a scan line over it.
  const frame = "group relative m-2 block overflow-hidden rounded-xl bg-soft ring-1 ring-ink/[.06]";
  const scanning = ext
    ? (current.look.photo ? (
      <a href={ext} target="_blank" rel="noopener" aria-label={`Visit ${current.name}`} className={cn(frame, "aspect-[1.6]")}>
        {/* eslint-disable-next-line @next/next/no-img-element -- the photo from the owner's own website */}
        <img src={current.look.photo} alt="" referrerPolicy="no-referrer" className="size-full object-cover transition duration-700 group-hover:scale-[1.03]" />
        <ScanOverlay label={scanLabel} />
      </a>
    ) : null)
    : (
      <Link href={`/editor/${id}`} aria-label={`Edit ${current.name}`} className={frame}>
        <Thumbnail aspect={0.625} scroll auto><SiteRenderer doc={doc} page={doc.pages[0]} basePath="#" mode="thumb" /></Thumbnail>
        <ScanOverlay label={scanLabel} />
        <span className="absolute inset-0 z-10 flex items-center justify-center bg-black/0 opacity-0 transition duration-300 group-hover:bg-black/25 group-hover:opacity-100">
          <span className="inline-flex items-center gap-2 rounded-full bg-white px-4 py-2 text-[13px] font-semibold text-zinc-950 shadow-lg"><Pencil className="size-3.5" />Open editor</span>
        </span>
      </Link>
    );

  return (
    <div className="animate-fade-up">
      {/* Ghozio and the one thing to do next */}
      <ManagerHome firstName={firstName} siteName={current.name} steps={plan} unread={unread} drafts={team ? drafts : 0} preview={scanning}
        // The team, each acting out their job, with a switch to hire or fire them.
        team={<TeamWidgets fired={fired} unlocked={team} canEdit={canEdit(ctx.role)} ready={readyBy} siteName={current.name} host={address} />} />

      {/* Last 30 days */}
      <div className="mt-9 flex items-end justify-between">
        <h2 className="text-[1.15rem] font-semibold tracking-[-0.02em]">Last 30 days</h2>
        <Link href="/app/analytics" className="inline-flex items-center gap-1 text-[13px] font-medium text-ink-3 hover:text-ink">Analytics<ArrowRight className="size-3.5" /></Link>
      </div>
      <div className="mt-4 grid grid-cols-2 overflow-hidden rounded-2xl bg-panel shadow-card xl:grid-cols-4 [&>*]:border-line/80 [&>*:nth-child(2n)]:border-s [&>*:nth-child(n+3)]:border-t xl:[&>*:nth-child(n)]:border-t-0 xl:[&>*:nth-child(n+2)]:border-s">
        <Metric id="visitors" label="Visitors" value={nf(visitors)} points={[...days.values()].map((d) => d.visitors.size)} delta={delta(visitors, prevVisitors)} href="/app/analytics" />
        <Metric id="views" label="Page views" value={nf(views.length)} points={[...days.values()].map((d) => d.views)} delta={delta(views.length, prev.length)} href="/app/analytics" />
        <Metric id="leads" label="New enquiries" value={nf(unread)} href="/app/leads" foot={`${nf(totalLeads)} received in total`} />
        {team
          ? <Metric id="drafts" label="Drafts to check" value={nf(drafts)} href="/app/employees" foot="Written by your AI team" />
          : <Metric id="apps" label="Apps" value={nf(appsOn)} href="/app/apps" foot={installs.length ? `${nf(installs.length)} added to this website` : "None added yet"} />}
      </div>

      <div className="mt-9 grid gap-5 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
        {/* Messages from customers */}
        <Panel title="Latest enquiries" icon={Inbox} href="/app/leads" cta={unread ? `${unread} new` : "All enquiries"}>
          {(latestQ.data ?? []).length === 0 ? (
            <div className="px-3 pb-6 pt-4 text-center">
              <p className="text-[14px] font-medium">No enquiries yet</p>
              <p className="mx-auto mt-1 max-w-xs text-[13px] text-ink-3">{ext ? (live ? "When visitors use the Message us button on your website, their messages land here." : "Add the install code to your website so visitors can send you messages.") : live ? "When visitors use the contact form, their messages land here." : "Publish your website so visitors can send you messages."}</p>
            </div>
          ) : (
            <ul>
              {(latestQ.data ?? []).map((l) => (
                <li key={l.id}>
                  <Link href="/app/leads" className="flex items-start gap-3 rounded-xl p-3 transition hover:bg-soft">
                    <span className={cn("mt-1.5 size-2 shrink-0 rounded-full", l.read_at ? "bg-transparent" : "bg-accent")} aria-label={l.read_at ? undefined : "New"} />
                    <span className="min-w-0 flex-1">
                      <span className="flex items-baseline justify-between gap-3">
                        <span className={cn("truncate text-[13.5px]", l.read_at ? "font-medium" : "font-semibold")}>{l.name || l.email || "Visitor"}</span>
                        <span className="shrink-0 text-[11.5px] text-ink-3">{timeAgo(l.created_at)}</span>
                      </span>
                      <span className="mt-0.5 line-clamp-1 block text-[13px] text-ink-3">{l.message}</span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Panel>

        {/* The website this dashboard is about */}
        <section className="overflow-hidden rounded-2xl bg-panel shadow-card">
          {/* On wide screens the website is shown, being scanned, in Ghozio's card at the top instead. */}
          {scanning ? <div className="lg:hidden">{scanning}</div> : ext ? (
            <Link href={setup} aria-label={`Set up ${current.name}`} className="m-2 flex flex-col items-center justify-center gap-2 rounded-xl bg-soft p-6 text-center">
              <span className="flex size-11 items-center justify-center rounded-2xl bg-accent-soft text-accent"><Link2 className="size-5" /></span>
              <span className="max-w-full truncate text-[14px] font-semibold">{address}</span>
            </Link>
          ) : null}
          <div className="px-4 pb-4 pt-2">
            <div className="flex items-center gap-2.5">
              <SiteMark site={current} size={32} />
              <div className="min-w-0">
                <p className="truncate text-[15px] font-semibold">{current.name}</p>
                <p className="flex min-w-0 items-center gap-1.5 text-[12.5px] text-ink-3">
                  <span className={cn("inline-flex shrink-0 items-center gap-1 rounded-full px-1.5 py-px text-[11px] font-semibold", live ? "bg-good-soft text-good" : "bg-warn-soft text-warn")}>
                    <span className={cn("size-1.5 rounded-full", live ? "bg-good" : "bg-[#f59e0b]")} />{ext ? (live ? "Connected" : "Not connected") : live ? "Live" : "Draft"}
                  </span>
                  {live ? <a href={liveUrl} target="_blank" rel="noopener" className="truncate hover:text-ink hover:underline">{address}</a> : <span className="truncate">{address}</span>}
                </p>
              </div>
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              {ext ? <>
                <Link href={setup} className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-ink px-3.5 text-[13px] font-semibold text-on-ink transition hover:bg-ink-hover"><Code2 className="size-4" />{live ? "Install code" : "Finish connecting"}</Link>
                <a href={ext} target="_blank" rel="noopener" className="inline-flex h-9 items-center gap-1.5 rounded-xl px-3 text-[13px] font-medium ring-1 ring-inset ring-line transition hover:bg-soft"><ArrowUpRight className="size-4" />Visit</a>
              </> : <>
                <Link href={`/editor/${id}`} className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-ink px-3.5 text-[13px] font-semibold text-on-ink transition hover:bg-ink-hover"><Pencil className="size-4" />Edit website</Link>
                {live
                  ? <a href={liveUrl} target="_blank" rel="noopener" className="inline-flex h-9 items-center gap-1.5 rounded-xl px-3 text-[13px] font-medium ring-1 ring-inset ring-line transition hover:bg-soft"><ArrowUpRight className="size-4" />View live</a>
                  : <a href={`/preview/${id}`} target="_blank" rel="noopener" className="inline-flex h-9 items-center gap-1.5 rounded-xl px-3 text-[13px] font-medium ring-1 ring-inset ring-line transition hover:bg-soft"><Eye className="size-4" />Preview</a>}
              </>}
            </div>
            <ul className="mt-3 border-t border-line/80 pt-2">
              {[
                { href: "/app/templates", icon: LayoutTemplate, title: "Themes Library", text: "Try a new look" },
                { href: "/app/apps", icon: Blocks, title: "Apps", text: appsOn ? `${nf(appsOn)} switched on` : "Shop, bookings, reviews and more" },
                ...(ext ? [] : [{ href: `/app/hosting/${id}`, icon: Server, title: "Server & domains", text: "Your address and backups" }]),
              ].map((q) => (
                <li key={q.title}>
                  <Link href={q.href} className="group flex items-center gap-3 rounded-xl px-1.5 py-2 transition hover:bg-soft">
                    <q.icon className="size-4 shrink-0 text-ink-3" />
                    <span className="min-w-0 flex-1 truncate text-[13px]"><span className="font-medium">{q.title}</span><span className="text-ink-3">{` · ${q.text}`}</span></span>
                    <ArrowRight className="size-3.5 text-ink-3 transition group-hover:translate-x-0.5" />
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </section>
      </div>
    </div>
  );
}
