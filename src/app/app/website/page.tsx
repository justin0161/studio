import Link from "next/link";
import type { Metadata } from "next";
import { ArrowRight, ArrowUpRight, BarChart3, Blocks, Code2, Eye, Globe, Inbox, Lightbulb, Link2, MessageCircle, Newspaper, Pencil, Rocket, Sparkles } from "lucide-react";
import { EmployeeAvatar } from "@/components/employees/EmployeeAvatar";
import { greetingFor } from "@/lib/maxxe/greetings";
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
import { OnlineTag } from "@/components/app/OnlineTag";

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
    supabase.from("page_views").select("visitor_hash,path,device,country,city,lat,lng,created_at").eq("site_id", id).eq("event", "pageview").gte("created_at", daysAgo(1).toISOString()).order("created_at", { ascending: false }).limit(5000),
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

  const today = daysAgo(0).toISOString().slice(0, 10);
  const greeting = greetingFor(daysAgo(0));
  const todayVisitors = days.get(today)?.visitors.size ?? 0;
  const now = new Date();
  const dayOfYear = Math.floor((now.getTime() - Date.UTC(now.getUTCFullYear(), 0, 0)) / 864e5);
  const tip = TIPS[dayOfYear % TIPS.length];
  const tipHref = tip.href === "edit" ? (ext ? setup : `/app/edit/${id}`) : tip.href === "visit" ? (live || ext ? liveUrl : `/preview/${id}`) : tip.href;

  return (
    <div className="mx-auto max-w-[1080px] animate-fade-up">
      {/* Hello, and what's new */}
      <header className="flex items-center gap-4">
        <div className="min-w-0 flex-1">
          <h1 className="text-[26px] font-semibold leading-tight tracking-[-0.035em] sm:text-[32px]">Your Dashboard</h1>
          <p className="mt-1 flex min-w-0 items-center gap-2 text-[14px] text-ink-3 sm:mt-1.5 sm:text-[15px]">
            <span className="shrink-0">Your website:</span>
            <span className="truncate font-semibold text-ink">{current.name}</span>
            <OnlineTag online={live} />
          </p>
        </div>
        {/* Maxxe, saying something different every day. Click to chat. */}
        <Link href="/app" aria-label={`Maxxe says: ${greeting} Chat with Maxxe`} className="group emp-host flex shrink-0 items-end gap-1.5 sm:gap-2">
          <span className="relative hidden max-w-[260px] rounded-2xl rounded-br-md bg-panel px-3.5 py-2.5 text-start shadow-card ring-1 ring-line transition duration-300 group-hover:-translate-y-0.5 group-hover:shadow-lift group-hover:ring-accent/30 sm:block rtl:rounded-br-2xl rtl:rounded-bl-md">
            <span className="block text-[13.5px] font-medium leading-snug text-ink">{greeting}</span>
            <span className="mt-1 flex items-center gap-1.5 text-[11.5px] font-semibold text-accent"><span className="size-1.5 rounded-full bg-emerald-500" />Chat with Maxxe<ArrowRight className="size-3 transition group-hover:translate-x-0.5 rtl:rotate-180" /></span>
          </span>
          <span className="relative grid place-items-center">
            <span aria-hidden className="absolute inset-[18%] rounded-full bg-[radial-gradient(closest-side,color-mix(in_srgb,var(--accent)_30%,transparent),transparent)] blur-md transition duration-300 group-hover:scale-110" />
            <EmployeeAvatar id="maxxe" mood="happy" className="relative -my-3 size-[72px] transition duration-300 group-hover:-translate-y-1 sm:-my-4 sm:size-24" />
          </span>
        </Link>
      </header>

      {/* Today's tip from Maxxe, first thing on the page */}
      <section aria-label="Tip of the day" className="relative mt-5 overflow-hidden rounded-[20px] bg-[linear-gradient(110deg,#1e40af,#2563eb_50%,#6366f1)] text-white shadow-[0_14px_34px_-18px_rgba(37,99,235,.8)] sm:mt-6">
        <span aria-hidden className="pointer-events-none absolute inset-0 bg-[radial-gradient(rgba(255,255,255,.13)_1px,transparent_1px)] [background-size:18px_18px] [mask-image:linear-gradient(to_left,#000,transparent_60%)]" />
        <span aria-hidden className="pointer-events-none absolute -end-12 -top-16 size-48 rounded-full bg-white/10" />
        <div className="relative flex flex-wrap items-center gap-x-4 gap-y-3 px-4 py-3.5 sm:flex-nowrap sm:px-5">
          <span className="grid size-10 shrink-0 place-items-center rounded-2xl bg-white/15 ring-1 ring-inset ring-white/25 backdrop-blur"><Lightbulb className="size-5 text-amber-200" /></span>
          <div className="min-w-0 flex-1">
            <p className="text-[11px] font-semibold uppercase tracking-[.12em] text-white/70">Tip of the day</p>
            <p className="mt-0.5 text-[14.5px] font-medium leading-snug sm:text-[15px]">{tip.text}</p>
          </div>
          <a href={tipHref} className="inline-flex h-9 w-full shrink-0 items-center justify-center gap-1.5 rounded-full bg-white px-4 text-[13px] font-semibold text-accent shadow-sm transition hover:gap-2 hover:shadow-md sm:w-auto">{tip.cta}<ArrowRight className="size-3.5 rtl:rotate-180" /></a>
        </div>
      </section>

      {/* Live now beside how it's doing: three compact numbers, each with its own little chart */}
      <div className="mt-4 grid gap-4 sm:mt-5 sm:gap-5 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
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

      {/* Bento: the website, the next step, shortcuts and enquiries */}
      <div className="mt-4 grid gap-4 sm:mt-5 lg:grid-cols-12">
        {/* The website */}
        <section aria-label="Your website" className="flex flex-col overflow-hidden rounded-[22px] border border-line bg-panel lg:col-span-7">
          <div className="flex-1 border-b border-line p-3 sm:p-4">{preview}</div>
          <div className="flex flex-wrap items-center gap-3 p-4 sm:p-5">
            <SiteMark site={current} size={40} />
            <div className="min-w-0 flex-1">
              <h2 className="truncate text-[16px] font-semibold">{current.name}</h2>
              <div className="mt-0.5 flex min-w-0 items-center gap-1.5 text-[12.5px] text-ink-3">
                <Globe className="size-3.5 shrink-0" />
                {live ? <a href={liveUrl} target="_blank" rel="noopener" className="truncate hover:text-ink hover:underline">{address}</a> : <span className="truncate">{address}</span>}
                {live && <CopyLink url={liveUrl} />}
              </div>
            </div>
            <div className="flex w-full gap-2 sm:w-auto">
              {live || ext
                ? <a href={liveUrl} target="_blank" rel="noopener" className={cn(btn, "flex-1 border border-line bg-panel hover:bg-soft sm:flex-none")}><ArrowUpRight className="size-4" />Visit</a>
                : <a href={`/preview/${id}`} target="_blank" rel="noopener" className={cn(btn, "flex-1 border border-line bg-panel hover:bg-soft sm:flex-none")}><Eye className="size-4" />Preview</a>}
              {ext
                ? <Link href={setup} className={cn(btn, "flex-1 bg-ink text-on-ink hover:bg-ink-hover sm:flex-none")}><Code2 className="size-4" />{live ? "Install code" : "Finish connecting"}</Link>
                : <Link href={`/app/edit/${id}`} className={cn(btn, "flex-1 bg-ink text-on-ink hover:bg-ink-hover sm:flex-none")}><Pencil className="size-4" />Edit website</Link>}
            </div>
          </div>
        </section>

        <div className="flex flex-col gap-4 lg:col-span-5">
        {/* One next step, not a checklist */}
        <section aria-label="Next step" className="relative overflow-hidden rounded-[22px] border border-line bg-panel p-5">
          <span aria-hidden className="pointer-events-none absolute -end-10 -top-10 size-40 rounded-full bg-[radial-gradient(closest-side,color-mix(in_srgb,var(--accent)_18%,transparent),transparent)]" />
          <div className="relative flex items-center gap-4">
            <ProgressRing done={doneCount} total={steps.length} size={52} />
            <div className="min-w-0 flex-1">
              <p className="text-[12px] font-medium text-ink-3">{nextStep ? `Step ${doneCount + 1} of ${steps.length}` : "All done"}</p>
              <p className="mt-0.5 truncate text-[15.5px] font-semibold">{nextStep ? nextStep.title : "Everything's done"}</p>
              <p className="truncate text-[13px] text-ink-3">{nextStep ? nextStep.text : "Your website is online and working for you."}</p>
            </div>
          </div>
          <div className="relative mt-4 flex gap-1" aria-hidden>
            {steps.map((x, k) => <span key={k} className={cn("h-1.5 flex-1 rounded-full", x.done ? "bg-accent" : k === doneCount ? "bg-accent/30" : "bg-line")} />)}
          </div>
          {nextStep && <Link href={nextStep.href} className={cn(btn, "relative mt-4 w-full bg-accent text-white hover:bg-accent-strong")}>{nextStep.title}<ArrowRight className="size-4 rtl:rotate-180" /></Link>}
        </section>

        {/* Shortcuts */}
        <section aria-label="Shortcuts" className="grid grid-cols-2 gap-2.5">
          {[
            { label: "Write a blog post", sub: "Get found on Google", href: "/app/blog", icon: Newspaper, tint: "#8b5cf6" },
            { label: "Add an app", sub: "Bookings, reviews and more", href: "/app/apps", icon: Blocks, tint: "#0ea5e9" },
            { label: "Ask Maxxe", sub: "Change anything", href: "/app", icon: MessageCircle, tint: "#2563eb" },
            { label: "See visitors", sub: "The full report", href: "/app/analytics", icon: BarChart3, tint: "#10b981" },
          ].map((q) => (
            <Link key={q.label} href={q.href} className="group flex flex-col gap-3 rounded-2xl border border-line bg-panel p-3.5 transition duration-300 hover:-translate-y-0.5 hover:border-line-2 hover:shadow-lift">
              <span className="flex items-center justify-between">
                <span className="grid size-9 place-items-center rounded-xl" style={{ background: `color-mix(in srgb, ${q.tint} 12%, transparent)`, color: q.tint }}><q.icon className="size-[18px]" /></span>
                <ArrowUpRight className="size-4 text-ink-3 opacity-0 transition group-hover:opacity-100 rtl:-scale-x-100" />
              </span>
              <span className="min-w-0">
                <span className="block truncate text-[13.5px] font-semibold">{q.label}</span>
                <span className="block truncate text-[12px] text-ink-3">{q.sub}</span>
              </span>
            </Link>
          ))}
        </section>

        </div>

        {/* Latest enquiries */}
        <section aria-labelledby="latest-title" className="flex flex-col rounded-[22px] border border-line bg-panel lg:col-span-12">
          <div className="flex items-center justify-between gap-3 px-5 pb-2 pt-4">
            <h2 id="latest-title" className="flex items-center gap-2 text-[14.5px] font-semibold">
              Latest enquiries
              {unread > 0 && <span className="rounded-full bg-accent px-2 py-0.5 text-[11px] font-semibold text-white">{unread} new</span>}
            </h2>
            <Link href="/app/leads" className="inline-flex items-center gap-1 text-[12.5px] font-medium text-ink-3 transition hover:text-ink">View all<ArrowRight className="size-3.5 rtl:rotate-180" /></Link>
          </div>
          <div className="flex-1 px-2 pb-2">
            {(latestQ.data ?? []).length > 0 ? (
              <ul className="divide-y divide-line/70">
                {(latestQ.data ?? []).map((l) => (
                  <li key={l.id}>
                    <Link href="/app/leads" className="flex items-center gap-3 rounded-xl px-3 py-2.5 transition hover:bg-soft">
                      <span className="grid size-9 shrink-0 place-items-center rounded-full bg-[linear-gradient(135deg,var(--accent-soft),color-mix(in_srgb,var(--accent)_22%,transparent))] text-[13px] font-semibold uppercase text-accent">{(l.name || l.email || "?").trim().charAt(0)}</span>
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
              <div className="flex items-center gap-4 px-3 pb-4 pt-2">
                <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-soft text-ink-3"><Inbox className="size-5" /></span>
                <div>
                  <p className="text-[13.5px] font-semibold">No enquiries yet</p>
                  <p className="mt-0.5 text-[13px] text-ink-3">When someone fills in your contact form, their message lands here.</p>
                </div>
              </div>
            )}
          </div>
        </section>

      </div>
    </div>
  );
}
