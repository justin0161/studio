import Link from "next/link";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import { ArrowRight, ArrowUpRight, Blocks, Bot, Brain, Check, Clapperboard, Code2, Eye, FileText, Inbox, LayoutGrid, LayoutTemplate, Link2, MessageCircle, Pencil, Server, TrendingDown, TrendingUp, Workflow } from "lucide-react";
import { MODE_COOKIE, appMode, readMode } from "@/lib/modes";
import { getContext } from "@/lib/data";
import { getCurrentSite } from "@/lib/current-site";
import { createClient } from "@/lib/supabase/server";
import { cn, daysAgo, timeAgo } from "@/lib/utils";
import { normalizeDoc } from "@/lib/site/schema";
import { SiteRenderer } from "@/components/site/SiteRenderer";
import { Thumbnail } from "@/components/site/Thumbnail";
import { Sparkline } from "@/components/app/Sparkline";
import { AppIcon } from "@/components/app/AppIcon";
import { SiteMark } from "@/components/app/SiteSwitcher";
import { FirstRun } from "@/components/app/FirstRun";
import { appById } from "@/lib/apps/catalog";
import { normalizeAutomations } from "@/lib/apps/automations";
import { hasAiTeam } from "@/lib/employees/roster";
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
  // Website mode is about the website itself; Marketing mode about winning customers. Same data, different focus.
  const mode = readMode((await cookies()).get(MODE_COOKIE)?.value);
  const [siteQ, viewsQ, unreadQ, totalQ, latestQ, domainsQ, appsQ, draftsQ, brainQ] = await Promise.all([
    supabase.from("sites").select("draft,published_at").eq("id", id).single(),
    supabase.from("page_views").select("visitor_hash,created_at").eq("site_id", id).eq("event", "pageview").gte("created_at", daysAgo(60).toISOString()).limit(50000),
    supabase.from("leads").select("id", { count: "exact", head: true }).eq("site_id", id).is("read_at", null),
    supabase.from("leads").select("id", { count: "exact", head: true }).eq("site_id", id),
    supabase.from("leads").select("id,name,email,message,read_at,created_at").eq("site_id", id).order("created_at", { ascending: false }).limit(5),
    supabase.from("domains").select("hostname,status").eq("site_id", id),
    supabase.from("site_apps").select("app_id,enabled,settings").eq("site_id", id).order("installed_at"),
    supabase.from("employee_work").select("id", { count: "exact", head: true }).eq("site_id", id).eq("status", "ready"),
    supabase.from("business_brain").select("id", { count: "exact", head: true }).eq("workspace_id", ctx.workspace.id),
  ]);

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
  const modeApps = installs.filter((a) => appMode(a.app!) === mode);
  const team = hasAiTeam(ctx.plan);
  const nf = (n: number) => n.toLocaleString("en-GB");

  const steps = [
    ext ? { done: true, title: "Connect your website", href: setup, cta: "Open" } : { done: true, title: "Create your website", href: `/editor/${id}`, cta: "Edit" },
    ext ? { done: live, title: "Add the install code", href: setup, cta: "Get the code" } : { done: live, title: "Publish it", href: `/editor/${id}`, cta: "Open the editor" },
    { done: installs.length > 0, title: "Add your first app", href: "/app/apps", cta: "Browse apps" },
    { done: totalLeads > 0, title: "Get your first enquiry", href: "/app/leads", cta: "View enquiries" },
  ];
  const next = steps.findIndex((x) => !x.done);
  const setupDone = next === -1;

  return (
    <div className="animate-fade-up">
      {mode === "marketing" ? <MarketingHero name={current.name} siteMark={<SiteMark site={current} size={44} />} firstName={firstName} unread={unread} drafts={drafts} team={team} brainNotes={brainNotes} activeWorkflows={activeWorkflows} /> : <>
      {/* The website this dashboard is about */}
      <section className="overflow-hidden rounded-[22px] bg-panel shadow-card">
        <div className="grid gap-0 md:grid-cols-[minmax(0,1fr)_minmax(0,300px)]">
          <div className="flex flex-col justify-between gap-6 p-5 sm:p-7">
            <div>
              <div className="flex items-center gap-3">
                <SiteMark site={current} size={44} />
                <div className="min-w-0">
                  <h1 className="truncate text-[1.6rem] font-semibold leading-tight tracking-[-0.035em] sm:text-[1.9rem]">{current.name}</h1>
                  <p className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-[13px] text-ink-3">
                    <span className={cn("inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[11.5px] font-semibold", live ? "bg-good-soft text-good" : "bg-warn-soft text-warn")}>
                      <span className={cn("size-1.5 rounded-full", live ? "bg-good" : "bg-[#f59e0b]")} />{ext ? (live ? "Connected" : "Not connected") : live ? "Live" : "Draft"}
                    </span>
                    {live ? <a href={liveUrl} target="_blank" rel="noopener" className="truncate hover:text-ink hover:underline">{address}</a> : <span className="truncate">{address}</span>}
                    <span aria-hidden>·</span><span>{`Edited ${timeAgo(current.updated_at)}`}</span>
                  </p>
                </div>
              </div>
              <p className="mt-4 max-w-lg text-[14px] leading-relaxed text-ink-3">
                {firstName ? `Hi ${firstName}. ` : ""}{`Everything for building and running ${current.name}: its pages, design, apps and server. Your AI team, enquiries and workflows are in Marketing mode.`}
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              {ext ? <>
                <Link href={setup} className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-ink px-4 text-[13.5px] font-semibold text-on-ink transition hover:bg-ink-hover"><Code2 className="size-4" />{live ? "Install code" : "Finish connecting"}</Link>
                <a href={ext} target="_blank" rel="noopener" className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-panel px-4 text-[13.5px] font-medium shadow-card transition hover:bg-soft"><ArrowUpRight className="size-4" />Visit website</a>
              </> : <>
              <Link href={`/editor/${id}`} className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-ink px-4 text-[13.5px] font-semibold text-on-ink transition hover:bg-ink-hover"><Pencil className="size-4" />Edit website</Link>
              {live
                ? <a href={liveUrl} target="_blank" rel="noopener" className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-panel px-4 text-[13.5px] font-medium shadow-card transition hover:bg-soft"><ArrowUpRight className="size-4" />View live</a>
                : <a href={`/preview/${id}`} target="_blank" rel="noopener" className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-panel px-4 text-[13.5px] font-medium shadow-card transition hover:bg-soft"><Eye className="size-4" />Preview</a>}
              <Link href={`/app/hosting/${id}`} className="inline-flex h-10 items-center gap-1.5 rounded-xl px-3 text-[13.5px] font-medium text-ink-2 transition hover:bg-soft hover:text-ink"><Server className="size-4" />Server</Link>
              </>}
            </div>
          </div>
          {ext ? (
            <Link href={setup} aria-label={`Set up ${current.name}`} className="group m-2 hidden flex-col items-center justify-center gap-2 rounded-2xl bg-[linear-gradient(180deg,#f6f5ff,#fff)] p-6 text-center ring-1 ring-ink/[.06] md:flex dark:bg-none dark:bg-soft">
              <span className="flex size-12 items-center justify-center rounded-2xl bg-accent-soft text-accent"><Link2 className="size-5" /></span>
              <span className="max-w-full truncate text-[15px] font-semibold">{address}</span>
              <span className="text-[12.5px] text-ink-3">{live ? "Connected to Ghozio" : "Add the install code to finish connecting"}</span>
            </Link>
          ) : (
          <Link href={`/editor/${id}`} aria-label={`Edit ${current.name}`} className="group relative m-2 hidden overflow-hidden rounded-2xl bg-soft ring-1 ring-ink/[.06] md:block">
            <Thumbnail aspect={0.78} scroll><SiteRenderer doc={doc} page={doc.pages[0]} basePath="#" mode="thumb" /></Thumbnail>
            <span className="absolute inset-0 flex items-center justify-center bg-black/0 opacity-0 transition duration-300 group-hover:bg-black/25 group-hover:opacity-100">
              <span className="inline-flex items-center gap-2 rounded-full bg-white px-4 py-2 text-[13px] font-semibold text-zinc-950 shadow-lg"><Pencil className="size-3.5" />Open editor</span>
            </span>
          </Link>
          )}
        </div>
      </section>

      {/* Getting started, for this website */}
      {!setupDone && (
        <div className="mt-6 rounded-2xl bg-panel p-2 shadow-card">
          <div className="flex items-center justify-between gap-3 px-3 pb-2 pt-2">
            <p className="text-[14px] font-semibold tracking-[-0.01em]">Get {current.name} going</p>
            <span className="flex items-center gap-2 text-[12.5px] text-ink-3">{`${steps.filter((x) => x.done).length} of ${steps.length} done`}
              <span className="h-1.5 w-20 overflow-hidden rounded-full bg-ink/[.07]"><span className="block h-full rounded-full bg-accent" style={{ width: `${(steps.filter((x) => x.done).length / steps.length) * 100}%` }} /></span>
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
      )}

      </>}

      {/* Last 30 days */}
      <div className="mt-9 flex items-end justify-between">
        <h2 className="text-[1.15rem] font-semibold tracking-[-0.02em]">Last 30 days</h2>
        <Link href="/app/analytics" className="inline-flex items-center gap-1 text-[13px] font-medium text-ink-3 hover:text-ink">Analytics<ArrowRight className="size-3.5" /></Link>
      </div>
      <div className="mt-4 grid grid-cols-2 overflow-hidden rounded-2xl bg-panel shadow-card xl:grid-cols-4 [&>*]:border-line/80 [&>*:nth-child(2n)]:border-s [&>*:nth-child(n+3)]:border-t xl:[&>*:nth-child(n)]:border-t-0 xl:[&>*:nth-child(n+2)]:border-s">
        <Metric id="visitors" label="Visitors" value={nf(visitors)} points={[...days.values()].map((d) => d.visitors.size)} delta={delta(visitors, prevVisitors)} href="/app/analytics" />
        <Metric id="views" label="Page views" value={nf(views.length)} points={[...days.values()].map((d) => d.views)} delta={delta(views.length, prev.length)} href="/app/analytics" />
        {mode === "marketing" ? <>
          <Metric id="leads" label="New enquiries" value={nf(unread)} href="/app/leads" foot={`${nf(totalLeads)} received in total`} />
          <Metric id="drafts" label="Drafts to check" value={team ? nf(drafts) : "—"} href="/app/employees" foot={team ? "Written by your AI team" : "AI team comes with Business"} />
        </> : <>
        <Metric id="apps" label="Apps" value={nf(installs.filter((a) => a.on).length)} href="/app/apps" foot={installs.length ? `${nf(installs.length)} added to this website` : "None added yet"} />
        {ext
          ? <Metric id="pages" label="Install code" value={live ? "On" : "Off"} href={setup} foot={live ? `Working on ${address}` : "Not found on your website yet"} />
          : <Metric id="pages" label="Pages" value={nf(doc.pages.length)} href={`/editor/${id}`} foot={live ? "Published" : "Not published yet"} />}
        </>}
      </div>

      {mode === "marketing" ? <>
      {/* What needs you, and what's running */}
      <div className="mt-9 grid gap-5 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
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

        <div>
          <Panel title="Marketing apps" icon={Blocks} href="/app/apps" cta={modeApps.length ? "Add more" : "Browse apps"}>
            {modeApps.length === 0 ? (
              <p className="px-3 pb-4 pt-1 text-[13px] text-ink-3">Bookings, reviews, a newsletter, QR codes and more. Each app is added to this website only.</p>
            ) : (
              <ul className="grid grid-cols-1 gap-0.5 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
                {modeApps.slice(0, 8).map((a) => (
                  <li key={a.app!.id}>
                    <Link href={`/app/apps/${a.app!.id}/${id}`} className="flex items-center gap-2.5 rounded-xl p-2 transition hover:bg-soft">
                      <AppIcon app={a.app!} size={28} />
                      <span className="min-w-0 flex-1 truncate text-[13px] font-medium">{a.app!.name}</span>
                      <span className={cn("text-[11px] font-medium", a.on ? "text-good" : "text-ink-3")}>{a.on ? "On" : "Off"}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Panel>

        </div>
      </div>

      </> : <>
      {/* The website's tools */}
      <div className="mt-9 grid gap-5 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
        <Panel title="Apps on this website" icon={Blocks} href="/app/apps" cta={modeApps.length ? "Add more" : "Browse apps"}>
          {modeApps.length === 0 ? (
            <p className="px-3 pb-4 pt-1 text-[13px] text-ink-3">Turn this website into a shop, a directory, an events listing and more. Marketing apps like reviews and a newsletter are in Marketing mode.</p>
          ) : (
            <ul className="grid grid-cols-1 gap-0.5 sm:grid-cols-2">
              {modeApps.slice(0, 8).map((a) => (
                <li key={a.app!.id}>
                  <Link href={`/app/apps/${a.app!.id}/${id}`} className="flex items-center gap-2.5 rounded-xl p-2 transition hover:bg-soft">
                    <AppIcon app={a.app!} size={28} />
                    <span className="min-w-0 flex-1 truncate text-[13px] font-medium">{a.app!.name}</span>
                    <span className={cn("text-[11px] font-medium", a.on ? "text-good" : "text-ink-3")}>{a.on ? "On" : "Off"}</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Panel>
        <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-1">
          {[
            { href: "/app/templates", icon: LayoutTemplate, title: "Themes Library", text: "Try a new look for your website" },
            { href: ext ? setup : `/app/hosting/${id}`, icon: Server, title: "Server & domains", text: "Your address, files and backups" },
            { href: "/app/sites", icon: LayoutGrid, title: "All websites", text: "Switch to or start another website" },
          ].map((q) => (
            <Link key={q.title} href={q.href} className="group flex items-center gap-3 rounded-2xl bg-panel p-4 shadow-card transition hover:-translate-y-0.5 hover:shadow-lift">
              <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-soft text-ink-2"><q.icon className="size-[18px]" /></span>
              <span className="min-w-0 flex-1">
                <span className="block text-[13.5px] font-semibold">{q.title}</span>
                <span className="block truncate text-[12.5px] text-ink-3">{q.text}</span>
              </span>
              <ArrowRight className="size-4 text-ink-3 transition group-hover:translate-x-0.5" />
            </Link>
          ))}
        </div>
      </div>

      </>}

      <p className="mt-8 flex items-center justify-center gap-1.5 text-center text-[12.5px] text-ink-3">
        <FileText className="size-3.5" />Working on another business? <Link href="/app/sites" className="font-medium text-ink-2 hover:text-ink hover:underline">See all websites</Link>
      </p>
    </div>
  );
}

/** Marketing mode's welcome: the jobs that win customers, one tap each. */
function MarketingHero({ name, siteMark, firstName, unread, drafts, team, brainNotes, activeWorkflows }: { name: string; siteMark: React.ReactNode; firstName: string; unread: number; drafts: number; team: boolean; brainNotes: number; activeWorkflows: number }) {
  const tiles = [
    { href: "/app/employees?view=chat", icon: MessageCircle, title: "Chat with your team", text: team ? (drafts === 1 ? "1 draft waiting for you" : drafts ? `${drafts} drafts waiting for you` : "Ask them anything, or give them a job") : "Ghozio is here to help", tint: "from-violet-500 to-fuchsia-500" },
    { href: "/app/employees/social", icon: Clapperboard, title: "Social media", text: "Posts, carousels and videos for your week", tint: "from-pink-500 to-orange-400" },
    { href: "/app/leads", icon: Inbox, title: "Enquiries", text: unread === 1 ? "1 new message" : unread ? `${unread} new messages` : "You're all caught up", tint: "from-emerald-500 to-teal-500" },
    { href: "/app/brain", icon: Brain, title: "My business brain", text: brainNotes === 1 ? "1 note your team learns from" : brainNotes ? `${brainNotes} notes your team learns from` : "Teach your team your business", tint: "from-indigo-500 to-violet-500" },
    { href: "/app/workflows", icon: Workflow, title: "Workflows", text: activeWorkflows ? `${activeWorkflows} running for you` : "Follow-ups and reminders on autopilot", tint: "from-sky-500 to-indigo-500" },
    { href: "/app/employees", icon: Bot, title: "AI employees", text: team ? "See what each teammate is doing" : "Comes with the Business plan", tint: "from-amber-500 to-pink-500" },
  ];
  return (
    <section className="overflow-hidden rounded-[22px] bg-panel p-5 shadow-card sm:p-7">
      <div className="flex items-center gap-3">
        {siteMark}
        <div className="min-w-0">
          <h1 className="truncate text-[1.6rem] font-semibold leading-tight tracking-[-0.035em] sm:text-[1.9rem]">{`Marketing for ${name}`}</h1>
          <p className="mt-0.5 text-[13.5px] text-ink-3">{firstName ? `Hi ${firstName}. ` : ""}Win and keep customers. Building the website itself is in Website mode.</p>
        </div>
      </div>
      <div className="mt-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {tiles.map((t) => (
          <Link key={t.title} href={t.href} className="group flex items-center gap-3.5 rounded-2xl p-3.5 ring-1 ring-inset ring-line transition hover:-translate-y-0.5 hover:bg-soft/60 hover:shadow-card">
            <span className={cn("flex size-11 shrink-0 items-center justify-center rounded-[14px] bg-gradient-to-br text-white shadow-sm", t.tint)}><t.icon className="size-5" /></span>
            <span className="min-w-0 flex-1">
              <span className="block text-[14px] font-semibold">{t.title}</span>
              <span className="block truncate text-[12.5px] text-ink-3">{t.text}</span>
            </span>
            <ArrowRight className="size-4 shrink-0 text-ink-3 transition group-hover:translate-x-0.5" />
          </Link>
        ))}
      </div>
    </section>
  );
}
