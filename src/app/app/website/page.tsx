import Link from "next/link";
import { ArticleGlyph, ChartGlyph, ChatGlyph, FacesGlyph } from "@/components/app/Glyphs";
import type { Metadata } from "next";
import { ArrowRight, ArrowUpRight, Code2, Eye, Globe, Inbox, Link2, Pencil } from "lucide-react";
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
import { SitePreview, CopyLink } from "@/components/app/website/MaxxeBits";
import { OnlineTag } from "@/components/app/OnlineTag";
import { GrowthPlan } from "@/components/app/home/GrowthPlan";
import { businessKind, growthPlan, KIND_LABEL } from "@/lib/growth/plan";
import { STAFF, staffHref } from "@/lib/employees/staff";

export const metadata: Metadata = { title: "Dashboard" };

/** My website: your websites, how they're doing, and what's waiting for you. */
export default async function WebsiteHome() {
  const ctx = await getContext();
  const current = await getCurrentSite();
  const firstName = ctx.isGuest ? "" : (ctx.profile.full_name ?? "").split(" ")[0];
  if (!current) return <MaxxeStart firstName={firstName} canCreate={canEdit(ctx.role)} />;

  const supabase = await createClient();
  const id = current.id;
  const head = (t: string) => supabase.from(t).select("id", { count: "exact", head: true }).eq("site_id", id);
  const [siteQ, viewsQ, unreadQ, totalQ, latestQ, domainsQ, appsQ, leads30Q, liveQ, bookingsQ, reviewsQ, quotesQ, subsQ] = await Promise.all([
    supabase.from("sites").select("draft,published_at").eq("id", id).single(),
    supabase.from("page_views").select("visitor_hash,created_at").eq("site_id", id).eq("event", "pageview").gte("created_at", daysAgo(60).toISOString()).limit(50000),
    supabase.from("leads").select("id", { count: "exact", head: true }).eq("site_id", id).is("read_at", null),
    supabase.from("leads").select("id", { count: "exact", head: true }).eq("site_id", id),
    supabase.from("leads").select("id,name,email,message,read_at,created_at").eq("site_id", id).order("created_at", { ascending: false }).limit(5),
    supabase.from("domains").select("hostname,status").eq("site_id", id),
    supabase.from("site_apps").select("app_id,enabled,settings").eq("site_id", id).order("installed_at"),
    supabase.from("leads").select("created_at").eq("site_id", id).gte("created_at", daysAgo(30).toISOString()).limit(5000),
    supabase.from("page_views").select("visitor_hash,path,device,country,city,lat,lng,created_at").eq("site_id", id).eq("event", "pageview").gte("created_at", daysAgo(1).toISOString()).order("created_at", { ascending: false }).limit(5000),
    head("bookings"), head("reviews"), head("quotes"), head("subscribers"),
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

  // The plan: what gets this business more customers, each step done by an employee.
  const on = new Set(installs.filter((a) => a.on).map((a) => a.app!.id));
  const counts = { visitors, enquiries: totalLeads, bookings: bookingsQ.count ?? 0, reviews: reviewsQ.count ?? 0, quotes: quotesQ.count ?? 0, subscribers: subsQ.count ?? 0 };
  const kind = businessKind(`${current.name} ${doc.seo.description} ${doc.brand.tagline}`);
  const plan = growthPlan(kind, { live, connected: !!ext, apps: on, counts });
  const planDone = plan.every((x) => x.done);
  // The employees working on this website, and what each has achieved.
  const RESULT: Record<string, (n: typeof counts) => string> = {
    bookings: (n) => (n.bookings ? `${nf(n.bookings)} booking${n.bookings === 1 ? "" : "s"}` : "Taking bookings"),
    reviews: (n) => (n.reviews ? `${nf(n.reviews)} review${n.reviews === 1 ? "" : "s"}` : "Collecting reviews"),
    quotes: (n) => (n.quotes ? `${nf(n.quotes)} quote${n.quotes === 1 ? "" : "s"}` : "Ready to quote"),
    signups: (n) => (n.subscribers ? `${nf(n.subscribers)} subscriber${n.subscribers === 1 ? "" : "s"}` : "Collecting sign-ups"),
    seo: () => "Pages set up for Google", whatsapp: () => "WhatsApp button live", popups: () => "Popup on your website",
    announcement: () => "Offer bar showing", qr: () => "QR codes ready", contacts: () => "Keeping your contacts",
  };
  const crew = STAFF.filter((st) => st.apps.some((a) => on.has(a))).map((st) => {
    const a = st.apps.find((x) => on.has(x))!;
    return { st, line: RESULT[a]?.(counts) ?? `${appById(a)?.name} switched on` };
  });

  // The website as visitors see it, on a computer or a phone.
  const preview = ext
    ? (
      <a href={ext} target="_blank" rel="noopener" aria-label={`Visit ${current.name}`} className="group flex h-full flex-col">
        <p className="mb-3 text-[12.5px] font-semibold uppercase tracking-[.08em] text-ink-3">Your website</p>
        <span className="flex flex-1 items-center justify-center rounded-[20px] bg-[radial-gradient(120%_90%_at_20%_0%,#e6dfff,transparent_60%)] p-3 dark:bg-[radial-gradient(120%_90%_at_20%_0%,#172554,transparent_60%)] sm:p-6">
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

  const btn = "inline-flex h-10 items-center justify-center gap-1.5 rounded-xl px-4 text-[13.5px] font-semibold transition";

  const today = daysAgo(0).toISOString().slice(0, 10);
  const todayVisitors = days.get(today)?.visitors.size ?? 0;
  return (
    <div className="mx-auto max-w-[1240px] pb-6">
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
      </header>

      {/* Who is working on this website right now: Maxxe, plus every employee with a job switched on */}
      <section aria-labelledby="crew-title" className="dash-in mt-5 sm:mt-6">
        <div className="mb-2.5 flex items-center justify-between gap-3">
          <h2 id="crew-title" className="flex items-center gap-2 text-[13px] font-semibold text-ink-2">
            <span aria-hidden className="size-2 rounded-full bg-[#10b981] shadow-[0_0_0_3px_rgba(16,185,129,.18)]" />
            {`Working on ${current.name} now`}
            <span className="rounded-full bg-soft px-2 py-0.5 text-[11.5px] font-semibold tabular-nums text-ink-3">{crew.length + 1}</span>
          </h2>
          <Link href="/app/staff" className="inline-flex items-center gap-1 text-[13px] font-medium text-ink-3 transition hover:text-ink">Add an employee<ArrowRight className="size-3.5" /></Link>
        </div>
        <ul className="-mx-1 flex snap-x gap-2.5 overflow-x-auto px-1 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {[{ id: "maxxe" as const, name: "Maxxe", job: "Web Designer", line: live ? "Looking after your website" : "Building your website", href: `/app/edit/${id}` },
            ...crew.map(({ st, line }) => ({ id: st.id, name: st.name, job: st.job, line, href: staffHref(st.id) }))].map((m) => (
            <li key={m.id} className="snap-start">
              <Link href={m.href} className="emp-host group flex w-[232px] items-center gap-3 rounded-2xl bg-panel py-2.5 ps-2.5 pe-3 shadow-card ring-1 ring-line transition hover:-translate-y-0.5 hover:shadow-lift">
                <span className="relative grid size-12 shrink-0 place-items-center rounded-[14px] bg-soft">
                  <EmployeeAvatar id={m.id} still className="size-11 translate-y-0.5" />
                  <span aria-label="Working" className="absolute -bottom-0.5 -end-0.5 size-3 rounded-full bg-[#10b981] ring-[2.5px] ring-panel" />
                </span>
                <span className="min-w-0 flex-1 leading-tight">
                  <span className="flex items-baseline gap-1.5"><span className="truncate text-[14px] font-semibold text-ink">{m.name}</span><span className="truncate text-[11.5px] text-ink-3">{m.job}</span></span>
                  <span className="mt-1 block truncate text-[12.5px] font-medium text-good">{m.line}</span>
                </span>
              </Link>
            </li>
          ))}
          {crew.length < 3 && (
            <li className="snap-start">
              <Link href="/app/staff" className="flex h-full w-[200px] items-center gap-3 rounded-2xl border border-dashed border-line-2 px-3 py-2.5 text-ink-3 transition hover:border-ink-3 hover:text-ink">
                <span className="grid size-12 shrink-0 place-items-center rounded-[14px] bg-soft text-[20px] leading-none">+</span>
                <span className="text-[13px] font-medium leading-snug">Give someone else a job</span>
              </Link>
            </li>
          )}
        </ul>
      </section>

      {/* The plan comes first until the whole team is working */}
      {!planDone && <div className="mt-5 sm:mt-6"><GrowthPlan steps={plan} siteId={id} siteName={current.name} kindLabel={KIND_LABEL[kind]} canEdit={canEdit(ctx.role)} connectHref={ext ? setup : null} /></div>}

      {/* How it's doing: three numbers, side by side */}
      {(live || ext) && <div className="dash-in mt-5" style={{ animationDelay: "60ms" }}>
        <StatsBoard row period="last 30 days" cells={[
          { id: "today", label: "Visitors today", icon: "today", tint: "#8b5cf6", value: todayVisitors, href: "/app/analytics",
            foot: todayVisitors ? (todayVisitors === 1 ? "Person on your website today" : "People on your website today") : live ? "Share your link to bring people in" : "Counts start once it's online",
            bars: hourly, span: ["Midnight", "Now"], marks: hourly.map((_, h) => `${String(h).padStart(2, "0")}:00`), unit: ["visitor", "visitors"], },
          { id: "visitors", label: "Visitors this month", icon: "visitors", tint: "#6c47ff", value: visitors, href: "/app/analytics",
            foot: visitors ? `About ${nf(Math.round(visitors / 30 * 10) / 10)} a day on average` : "No visitors yet", delta: delta(visitors, prevVisitors),
            bars: [...days.values()].map((d) => d.visitors.size), span: ["30 days ago", "Today"], marks: dayMarks, unit: ["visitor", "visitors"] },
          { id: "leads", label: "New enquiries", icon: "leads", tint: "#ea580c", value: unread, href: "/app/leads",
            foot: unread ? (unread === 1 ? "Waiting for your reply" : "Waiting for your replies") : totalLeads ? `All caught up · ${nf(totalLeads)} received in total` : "Messages from your contact form land here",
            bars: leadDays, span: ["30 days ago", "Today"], marks: dayMarks, unit: ["enquiry", "enquiries"], badge: leads30 ? { text: `${nf(leads30)} this month` } : undefined },
        ]} />
      </div>}

      {/* Live now, beside how far the website has come */}
      <div className="mt-5 grid gap-5 lg:grid-cols-12">
        {!ext && live && <div className="dash-in lg:col-span-8" style={{ animationDelay: "120ms" }}><LiveGlobe siteId={id} live={live} initial={liveNow} /></div>}

        {/* Your team at work: who is doing what on this website */}
        <section aria-labelledby="team-title" className={cn("dash-in flex flex-col rounded-2xl border border-line bg-panel p-5 sm:p-6", ext || !live ? "lg:col-span-12" : "lg:col-span-4")} style={{ animationDelay: "180ms" }}>
          <div className="flex items-baseline justify-between gap-3">
            <h2 id="team-title" className="text-[16px] font-semibold tracking-[-0.01em]">Your team at work</h2>
            <Link href="/app/staff" className="text-[13px] font-medium text-ink-3 hover:text-ink">All employees</Link>
          </div>
          {crew.length ? (
            <ul className={cn("mt-3 grid gap-1", (ext || !live) && "sm:grid-cols-2 lg:grid-cols-3")}>
              {crew.map(({ st, line }) => (
                <li key={st.id}>
                  <Link href={staffHref(st.id)} className="emp-host flex items-center gap-3 rounded-xl px-2 py-2 transition hover:bg-soft">
                    <EmployeeAvatar id={st.id} still className="size-9" />
                    <span className="min-w-0 flex-1 leading-tight">
                      <span className="block truncate text-[14px] font-semibold">{st.name}</span>
                      <span className="block truncate text-[12.5px] text-ink-3">{line}</span>
                    </span>
                    <span aria-label="Working" className="size-2 shrink-0 rounded-full bg-[#10b981]" />
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-2 text-[14px] leading-relaxed text-ink-3">Nobody is working on your website yet. Follow your plan above and each employee you switch on shows up here with what they&apos;ve done.</p>
          )}
        </section>
      </div>

      {/* The website, and quick ways to grow it */}
      <div className="mt-5 grid gap-5 lg:grid-cols-12">
        {/* The website */}
        <section aria-label="Your website" className="dash-in flex flex-col overflow-hidden rounded-2xl border border-line bg-panel lg:col-span-7" style={{ animationDelay: "240ms" }}>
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

        <div className="dash-in flex flex-col gap-3 lg:col-span-5" style={{ animationDelay: "300ms" }}>
          <p className="px-1 text-[13px] font-medium text-ink-3">Quick actions</p>
        {/* Shortcuts */}
        <section aria-label="Shortcuts" className="grid grid-cols-2 gap-3">
          {[
            { label: "Your employees", sub: "Bookings, reviews and more", href: "/app/staff", glyph: <FacesGlyph /> },
            { label: "Ask Maxxe", sub: "Change anything", href: "/app", glyph: <ChatGlyph /> },
            { label: "See visitors", sub: "The full report", href: "/app/analytics", glyph: <ChartGlyph tint="#10b981" /> },
          ].map((q) => (
            <Link key={q.label} href={q.href} className="group relative flex items-center gap-3 rounded-2xl border border-line bg-panel p-3 transition hover:-translate-y-px hover:border-line-2 hover:shadow-[0_10px_24px_-16px_rgba(12,14,20,.35)]">
              {q.glyph}
              <ArrowUpRight className="absolute end-3 top-3 size-3.5 text-ink-3 opacity-0 transition group-hover:opacity-100 rtl:-scale-x-100" />
              <span className="min-w-0">
                <span className="block truncate text-[13.5px] font-semibold">{q.label}</span>
                <span className="block truncate text-[12px] text-ink-3">{q.sub}</span>
              </span>
            </Link>
          ))}
        </section>
        {/* Latest enquiries */}
        <section aria-labelledby="latest-title" className="flex flex-1 flex-col rounded-2xl border border-line bg-panel">
          <div className="flex items-center justify-between gap-3 px-5 pb-2 pt-4">
            <h2 id="latest-title" className="flex items-center gap-2 text-[14.5px] font-semibold">
              Latest enquiries
              {unread > 0 && <span className="rounded-full bg-accent px-2 py-0.5 text-[11px] font-semibold text-white">{unread} new</span>}
            </h2>
            <Link href="/app/leads" className="inline-flex items-center gap-1 text-[12.5px] font-medium text-ink-3 transition hover:text-ink">View all<ArrowRight className="size-3.5 rtl:rotate-180" /></Link>
          </div>
          <div className="flex flex-1 flex-col px-2 pb-2">
            {(latestQ.data ?? []).length > 0 ? (
              <ul className="divide-y divide-line/70">
                {(latestQ.data ?? []).map((l) => (
                  <li key={l.id}>
                    <Link href="/app/leads" className="flex items-center gap-3 rounded-xl px-3 py-2.5 transition hover:bg-soft">
                      <span className="grid size-9 shrink-0 place-items-center rounded-full bg-soft text-[13px] font-semibold uppercase text-ink-2">{(l.name || l.email || "?").trim().charAt(0)}</span>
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
              <div className="flex flex-1 flex-col items-center justify-center gap-3 px-6 py-8 text-center">
                <span className="grid size-14 shrink-0 place-items-center rounded-2xl bg-soft text-ink-3"><Inbox className="size-6" /></span>
                <div className="max-w-xs">
                  <p className="text-[13.5px] font-semibold">No enquiries yet</p>
                  <p className="mt-0.5 text-[13px] text-ink-3">When someone fills in your contact form, their message lands here.</p>
                </div>
              </div>
            )}
          </div>
        </section>
        </div>
      </div>
    </div>
  );
}
