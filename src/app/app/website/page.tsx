import Link from "next/link";
import type { Metadata } from "next";
import { ArrowRight, ArrowUpRight, BarChart3, Blocks, Code2, Eye, Globe, Inbox, Lightbulb, Link2, MessageCircle, Newspaper, Pencil, Rocket, Sparkles } from "lucide-react";
import { EmployeeAvatar } from "@/components/employees/EmployeeAvatar";
import { getContext } from "@/lib/data";
import { getCurrentSite } from "@/lib/current-site";
import { createClient } from "@/lib/supabase/server";
import { cn, daysAgo, timeAgo } from "@/lib/utils";
import { normalizeDoc } from "@/lib/site/schema";
import { SiteRenderer } from "@/components/site/SiteRenderer";
import { StatsBoard } from "@/components/app/website/StatsBoard";
import { LiveGlobe } from "@/components/app/website/LiveGlobe";
import { summariseLive, type ViewRow } from "@/lib/analytics/live";
import { SiteMark } from "@/components/app/SiteSwitcher";
import { MaxxeStart } from "@/components/app/website/MaxxeStart";
import { appById } from "@/lib/apps/catalog";
import { siteAddress, siteHref } from "@/lib/domains";
import { siteHost } from "@/lib/connect";
import { canEdit } from "@/lib/data";
import { SitePreview, CopyLink, ProgressRing } from "@/components/app/website/MaxxeBits";

export const metadata: Metadata = { title: "Dashboard" };

/** A small, useful tip that changes each day. */
const TIPS = [
  { text: "Add your opening hours so customers know when to call.", cta: "Open the editor", href: "edit" },
  { text: "A friendly photo of you or your team builds trust. Swap one in with a click.", cta: "Open the editor", href: "edit" },
  { text: "Put your website link on your Google Business Profile and social pages.", cta: "Copy your link", href: "visit" },
  { text: "Reply to new enquiries within a day. Quick replies win more work.", cta: "See enquiries", href: "/app/leads" },
  { text: "Ask happy customers for a review, then show them off with the Reviews app.", cta: "See apps", href: "/app/apps" },
  { text: "Write a short blog post answering a question customers often ask.", cta: "Write a post", href: "/app/blog" },
  { text: "Check your website on your phone. Most visitors will see it there first.", cta: "Preview it", href: "visit" },
] as const;

function Panel({ title, icon: Icon, href, cta, children }: { title: string; icon: typeof Inbox; href: string; cta: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-col rounded-[22px] bg-panel shadow-card ring-1 ring-line">
      <div className="flex items-center justify-between gap-3 px-5 pb-3 pt-4">
        <h2 className="flex items-center gap-2 text-[14.5px] font-semibold tracking-[-0.01em]"><Icon className="size-4 text-ink-3" />{title}</h2>
        <Link href={href} className="inline-flex items-center gap-1 text-[12.5px] font-medium text-ink-3 transition hover:text-ink">{cta}<ArrowRight className="size-3.5" /></Link>
      </div>
      <div className="flex-1 px-2 pb-2">{children}</div>
    </section>
  );
}

/** My website: your websites, how they're doing, and what's waiting for you. */
export default async function WebsiteHome() {
  const ctx = await getContext();
  const current = await getCurrentSite();
  const firstName = ctx.isGuest ? "" : (ctx.profile.full_name ?? "").split(" ")[0];
  if (!current) return <MaxxeStart firstName={firstName} canCreate={canEdit(ctx.role)} />;

  const supabase = await createClient();
  const id = current.id;
  const [siteQ, viewsQ, unreadQ, totalQ, latestQ, domainsQ, appsQ, leads30Q, liveQ] = await Promise.all([
    supabase.from("sites").select("draft,published_at").eq("id", id).single(),
    supabase.from("page_views").select("visitor_hash,created_at").eq("site_id", id).eq("event", "pageview").gte("created_at", daysAgo(60).toISOString()).limit(50000),
    supabase.from("leads").select("id", { count: "exact", head: true }).eq("site_id", id).is("read_at", null),
    supabase.from("leads").select("id", { count: "exact", head: true }).eq("site_id", id),
    supabase.from("leads").select("id,name,email,message,read_at,created_at").eq("site_id", id).order("created_at", { ascending: false }).limit(5),
    supabase.from("domains").select("hostname,status").eq("site_id", id),
    supabase.from("site_apps").select("app_id,enabled,settings").eq("site_id", id).order("installed_at"),
    supabase.from("leads").select("created_at").eq("site_id", id).gte("created_at", daysAgo(30).toISOString()).limit(5000),
    supabase.from("page_views").select("visitor_hash,path,device,country,city,lat,lng,created_at").eq("site_id", id).eq("event", "pageview").gte("created_at", new Date(Date.now() - 24 * 3600_000).toISOString()).order("created_at", { ascending: false }).limit(5000),
  ]);
  const liveNow = summariseLive((liveQ.data ?? []) as ViewRow[]);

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

  // Today hour by hour, and enquiries day by day, for the little charts.
  const dayStart = new Date(); dayStart.setUTCHours(0, 0, 0, 0);
  const hourSets = Array.from({ length: new Date().getUTCHours() + 1 }, () => new Set<string>());
  views.forEach((v) => { const t = new Date(v.created_at); if (t >= dayStart && v.visitor_hash) hourSets[t.getUTCHours()]?.add(v.visitor_hash); });
  const hourly = hourSets.map((h) => h.size);
  const leadByDay = new Map([...days.keys()].map((k) => [k, 0]));
  (leads30Q.data ?? []).forEach((l) => { const k = (l.created_at as string).slice(0, 10); if (leadByDay.has(k)) leadByDay.set(k, leadByDay.get(k)! + 1); });
  const leadDays = [...leadByDay.values()];
  const dayMarks = [...days.keys()].map((k) => new Date(`${k}T12:00:00Z`).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" }));
  const leads30 = leadDays.reduce((a, b) => a + b, 0);

  const unread = unreadQ.count ?? 0;
  const totalLeads = totalQ.count ?? 0;
  const installs = (appsQ.data ?? []).map((a) => ({ app: appById(a.app_id as string), on: a.enabled !== false, settings: a.settings })).filter((a) => a.app);
  const nf = (n: number) => n.toLocaleString("en-GB");

  // The website as visitors see it, on a computer or a phone.
  const preview = ext
    ? (
      <a href={ext} target="_blank" rel="noopener" aria-label={`Visit ${current.name}`} className="group flex h-full flex-col">
        <p className="mb-3 text-[12.5px] font-semibold uppercase tracking-[.08em] text-ink-3">Your website</p>
        <span className="flex flex-1 items-center justify-center rounded-[20px] bg-[radial-gradient(120%_90%_at_20%_0%,#dbe8fe,transparent_60%)] p-3 dark:bg-[radial-gradient(120%_90%_at_20%_0%,#172554,transparent_60%)] sm:p-6">
          <span className="block w-full overflow-hidden rounded-xl bg-white shadow-[0_30px_60px_-24px_rgba(15,23,42,.4)] ring-1 ring-black/[.08]">
            <span className="flex h-8 items-center gap-1.5 border-b border-black/[.06] bg-zinc-50 px-3">
              <span className="size-2.5 rounded-full bg-[#ff5f57]" /><span className="size-2.5 rounded-full bg-[#febc2e]" /><span className="size-2.5 rounded-full bg-[#28c840]" />
              <span className="mx-auto max-w-[60%] truncate rounded-md bg-white px-3 py-0.5 text-[11px] text-zinc-500 ring-1 ring-black/[.06]">{address}</span>
            </span>
            {current.look.photo
              // eslint-disable-next-line @next/next/no-img-element -- the photo from the owner's own website
              ? <img src={current.look.photo} alt="" referrerPolicy="no-referrer" className="aspect-[1.6] w-full object-cover transition duration-700 group-hover:scale-[1.02]" />
              : <span className="flex aspect-[1.6] items-center justify-center bg-soft"><Link2 className="size-8 text-ink-3" /></span>}
          </span>
        </span>
      </a>
    )
    : <SitePreview site={<SiteRenderer doc={doc} page={doc.pages[0]} basePath="#" mode="thumb" />} address={address} href={`/app/edit/${id}`} label={`Edit ${current.name}`} cta="Open editor" />;

  // What makes a website ready, ticked off from what has really happened.
  const anyVisits = all.length > 0;
  const steps = [
    ...(ext
      ? [{ done: live, title: "Connect your website", text: "Add the install code", href: setup, icon: Code2 }]
      : [
        { done: true, title: "Make your website", text: "Done", href: `/app/edit/${id}`, icon: Sparkles },
        { done: live, title: "Put it online", text: "Open the editor and press Publish", href: `/app/edit/${id}`, icon: Rocket },
        { done: !!domain, title: "Your own web address", text: "Like yourname.com", href: `/app/hosting/${id}`, icon: Globe },
      ]),
    { done: installs.length > 0, title: "Add an app", text: "Bookings, reviews, a shop window", href: "/app/apps", icon: Blocks },
    { done: anyVisits, title: "Your first visitor", text: live ? "Share your link" : "Comes once it's online", href: "/app/analytics", icon: Eye },
    { done: totalLeads > 0, title: "Your first enquiry", text: "From the contact form", href: "/app/leads", icon: Inbox },
  ];
  const doneCount = steps.filter((x) => x.done).length;
  const nextStep = steps.find((x) => !x.done);

  const btn = "inline-flex h-10 items-center justify-center gap-1.5 rounded-xl px-4 text-[13.5px] font-semibold transition";

  // A greeting for the time of day in the UK, and a line about what's new.
  const hour = Number(new Intl.DateTimeFormat("en-GB", { hour: "numeric", hourCycle: "h23", timeZone: "Europe/London" }).format(new Date()));
  const hello = hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";
  const today = daysAgo(0).toISOString().slice(0, 10);
  const todayVisitors = days.get(today)?.visitors.size ?? 0;
  const summary = unread
    ? (unread === 1 ? "You have a new enquiry waiting." : `You have ${nf(unread)} new enquiries waiting.`)
    : todayVisitors
      ? (todayVisitors === 1 ? "1 person has visited your website today." : `${nf(todayVisitors)} people have visited your website today.`)
      : ext ? (live ? "Here's how your website is doing." : "Finish connecting your website to see how it's doing.")
      : live ? "All quiet so far today. Here's how your website is doing." : "Your website is a draft. Publish it when you're ready.";
  const now = new Date();
  const dayOfYear = Math.floor((now.getTime() - Date.UTC(now.getUTCFullYear(), 0, 0)) / 864e5);
  const tip = TIPS[dayOfYear % TIPS.length];
  const tipHref = tip.href === "edit" ? (ext ? setup : `/app/edit/${id}`) : tip.href === "visit" ? (live || ext ? liveUrl : `/preview/${id}`) : tip.href;
  const quick = [
    ext ? { label: "Install code", href: setup, icon: Code2 } : { label: "Edit website", href: `/app/edit/${id}`, icon: Pencil },
    { label: "Write a blog post", href: "/app/blog", icon: Newspaper },
    { label: "Add an app", href: "/app/apps", icon: Blocks },
    { label: "Ask Maxxe", href: "/app", icon: MessageCircle },
  ];

  return (
    <div className="mx-auto max-w-[1080px] animate-fade-up">
      {/* Hello, and what's new */}
      <header className="flex items-center gap-4">
        <div className="min-w-0 flex-1">
          <h1 className="text-[24px] font-bold leading-tight tracking-[-0.03em] sm:text-[30px]">{firstName ? `${hello}, ${firstName}` : hello}</h1>
          <p className="mt-1 text-[14px] text-ink-3 sm:mt-1.5 sm:text-[15px]">{summary}</p>
        </div>
        <Link href="/app" className="group emp-host hidden shrink-0 items-center gap-2 rounded-full bg-panel py-1.5 ps-1.5 pe-4 shadow-card ring-1 ring-line transition hover:-translate-y-px hover:ring-accent/35 sm:flex">
          <EmployeeAvatar id="maxxe" className="size-10" />
          <span className="text-[13.5px] font-semibold">Need a change? <span className="text-accent">Ask Maxxe</span></span>
        </Link>
      </header>

      {/* Live now beside how it's doing: three compact numbers, each with its own little chart */}
      <div className="mt-5 grid gap-4 sm:mt-6 sm:gap-5 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        {/* Live now: who's on the website this minute, on a spinning globe */}
        {!ext && <LiveGlobe siteId={id} live={live} initial={liveNow} />}
        <StatsBoard period="last 30 days" cells={[
          { id: "today", label: "Visitors today", icon: "today", tint: "#8b5cf6", value: todayVisitors, href: "/app/analytics",
            foot: todayVisitors ? (todayVisitors === 1 ? "Person on your website today" : "People on your website today") : live ? "Share your link to bring people in" : "Counts start once it's online",
            bars: hourly, span: ["Midnight", "Now"], marks: hourly.map((_, h) => `${String(h).padStart(2, "0")}:00`), unit: ["visitor", "visitors"], },
          { id: "visitors", label: "Visitors this month", icon: "visitors", tint: "#2563eb", value: visitors, href: "/app/analytics",
            foot: visitors ? `About ${nf(Math.round(visitors / 30 * 10) / 10)} a day on average` : "No visitors yet", delta: delta(visitors, prevVisitors),
            bars: [...days.values()].map((d) => d.visitors.size), span: ["30 days ago", "Today"], marks: dayMarks, unit: ["visitor", "visitors"] },
          { id: "leads", label: "New enquiries", icon: "leads", tint: "#ea580c", value: unread, href: "/app/leads",
            foot: unread ? (unread === 1 ? "Waiting for your reply" : "Waiting for your replies") : totalLeads ? `All caught up · ${nf(totalLeads)} received in total` : "Messages from your contact form land here",
            bars: leadDays, span: ["30 days ago", "Today"], marks: dayMarks, unit: ["enquiry", "enquiries"], badge: leads30 ? { text: `${nf(leads30)} this month` } : undefined },
        ]} />
      </div>

      {/* The website itself, big, with what you do most beside it */}
      <section className="mt-4 grid gap-4 rounded-[24px] bg-panel p-3 shadow-card ring-1 ring-line sm:mt-5 sm:gap-5 sm:rounded-[28px] sm:p-4 lg:grid-cols-[1.55fr_1fr] lg:p-5">
        <div className="min-w-0">{preview}</div>
        <div className="flex min-w-0 flex-col gap-4 px-1 pb-1 lg:py-1">
          <div className="flex items-center gap-3">
            <SiteMark site={current} size={44} />
            <div className="min-w-0">
              <h2 className="truncate text-[19px] font-bold tracking-[-0.02em]">{current.name}</h2>
              <span className={cn("mt-0.5 inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11.5px] font-semibold", live ? "bg-good-soft text-good" : "bg-warn-soft text-warn")}>
                <span className={cn("size-1.5 rounded-full", live ? "bg-good animate-pulse" : "bg-[#f59e0b]")} />{ext ? (live ? "Connected" : "Not connected") : live ? "Live" : "Draft"}
              </span>
            </div>
          </div>
          <div className="flex min-w-0 items-center gap-2 rounded-xl bg-soft px-3 py-2.5 text-[13px]">
            <Globe className="size-4 shrink-0 text-ink-3" />
            {live ? <a href={liveUrl} target="_blank" rel="noopener" className="min-w-0 flex-1 truncate font-medium hover:underline">{address}</a> : <span className="min-w-0 flex-1 truncate text-ink-2">{address}</span>}
            {live && <CopyLink url={liveUrl} />}
          </div>
          <div className="grid grid-cols-2 gap-2">
            {ext
              ? <Link href={setup} className={cn(btn, "bg-accent text-white hover:bg-accent-strong")}><Code2 className="size-4" />{live ? "Install code" : "Finish connecting"}</Link>
              : <Link href={`/app/edit/${id}`} className={cn(btn, "bg-accent text-white hover:bg-accent-strong")}><Pencil className="size-4" />Edit website</Link>}
            {live || ext
              ? <a href={liveUrl} target="_blank" rel="noopener" className={cn(btn, "ring-1 ring-inset ring-line hover:bg-soft")}><ArrowUpRight className="size-4" />Visit</a>
              : <a href={`/preview/${id}`} target="_blank" rel="noopener" className={cn(btn, "ring-1 ring-inset ring-line hover:bg-soft")}><Eye className="size-4" />Preview</a>}
          </div>
          <div className="grid grid-cols-2 gap-2">
            {quick.slice(1).map((q) => (
              <Link key={q.label} href={q.href} className="group flex items-center gap-2.5 rounded-xl bg-soft/70 px-3 py-2.5 transition hover:bg-accent-soft">
                <q.icon className="size-4 shrink-0 text-ink-3 transition group-hover:text-accent" />
                <span className="truncate text-[13px] font-semibold">{q.label}</span>
              </Link>
            ))}
            <Link href="/app/analytics" className="group flex items-center gap-2.5 rounded-xl bg-soft/70 px-3 py-2.5 transition hover:bg-accent-soft">
              <BarChart3 className="size-4 shrink-0 text-ink-3 transition group-hover:text-accent" />
              <span className="truncate text-[13px] font-semibold">See visitors</span>
            </Link>
          </div>
          {/* One next step, not a checklist */}
          <div className="mt-auto flex items-center gap-3 rounded-2xl bg-[linear-gradient(135deg,var(--accent-soft),transparent)] p-3.5 ring-1 ring-inset ring-accent/15">
            <ProgressRing done={doneCount} total={steps.length} size={42} />
            <div className="min-w-0 flex-1">
              <p className="text-[13.5px] font-semibold">{nextStep ? `Next: ${nextStep.title}` : "Everything's done"}</p>
              <p className="truncate text-[12.5px] text-ink-3">{nextStep ? nextStep.text : "Your website is online and working for you."}</p>
            </div>
            {nextStep && <Link href={nextStep.href} aria-label={nextStep.title} className="grid size-9 shrink-0 place-items-center rounded-full bg-panel text-accent shadow-sm ring-1 ring-line transition hover:bg-accent hover:text-white"><ArrowRight className="size-4 rtl:rotate-180" /></Link>}
          </div>
        </div>
      </section>

      {/* Latest enquiries, quick shortcuts and today's tip */}
      <div className="mt-4 grid gap-4 sm:mt-5 sm:gap-5 lg:grid-cols-[1.55fr_1fr]">
        <Panel title="Latest enquiries" icon={Inbox} href="/app/leads" cta={unread ? `${unread} new` : "All enquiries"}>
          {(latestQ.data ?? []).length > 0 ? (
            <ul>
              {(latestQ.data ?? []).map((l) => (
                <li key={l.id}>
                  <Link href="/app/leads" className="flex items-start gap-3 rounded-xl p-3 transition hover:bg-soft">
                    <span className="grid size-9 shrink-0 place-items-center rounded-full bg-accent-soft text-[13px] font-bold uppercase text-accent">{(l.name || l.email || "?").trim().charAt(0)}</span>
                    <span className="min-w-0 flex-1">
                      <span className="flex items-baseline justify-between gap-3">
                        <span className={cn("truncate text-[13.5px]", l.read_at ? "font-medium" : "font-semibold")}>{l.name || l.email || "Visitor"}{!l.read_at && <span className="ms-2 inline-block size-2 rounded-full bg-accent align-middle" aria-label="New" />}</span>
                        <span className="shrink-0 text-[11.5px] text-ink-3">{timeAgo(l.created_at)}</span>
                      </span>
                      <span className="mt-0.5 line-clamp-1 block text-[13px] text-ink-3">{l.message}</span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <div className="flex flex-col items-center px-6 pb-8 pt-4 text-center">
              <span className="grid size-12 place-items-center rounded-2xl bg-accent-soft text-accent"><Inbox className="size-5" /></span>
              <p className="mt-3 text-[14px] font-semibold">No enquiries yet</p>
              <p className="mt-1 max-w-xs text-[13px] text-ink-3">When someone fills in your contact form, their message lands here.</p>
            </div>
          )}
        </Panel>

        <div className="flex flex-col gap-5">
          <section className="relative flex-1 overflow-hidden rounded-[22px] bg-[linear-gradient(135deg,#1d4ed8,#3b82f6_60%,#60a5fa)] p-5 text-white shadow-card">
            <span className="pointer-events-none absolute -right-8 -top-8 size-32 rounded-full bg-white/10" />
            <p className="flex items-center gap-1.5 text-[12px] font-semibold uppercase tracking-[.08em] text-white/75"><Lightbulb className="size-3.5" />Tip of the day</p>
            <p className="relative mt-2 text-[15px] font-medium leading-snug">{tip.text}</p>
            <a href={tipHref} className="relative mt-3 inline-flex items-center gap-1 text-[13px] font-semibold text-white/90 underline-offset-4 hover:underline">{tip.cta}<ArrowRight className="size-3.5 rtl:rotate-180" /></a>
          </section>
        </div>
      </div>
    </div>
  );
}
