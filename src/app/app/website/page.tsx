import Link from "next/link";
import { ONE_WEBSITE } from "@/lib/features";
import type { Metadata } from "next";
import { ArrowRight, ArrowUpRight, BarChart3, Blocks, Check, Code2, Eye, Globe, Inbox, Link2, Palette, Pencil, Plus, Rocket, Sparkles, TrendingDown, TrendingUp, Type } from "lucide-react";
import { getContext } from "@/lib/data";
import { getCurrentSite } from "@/lib/current-site";
import { createClient } from "@/lib/supabase/server";
import { cn, daysAgo, timeAgo } from "@/lib/utils";
import { normalizeDoc } from "@/lib/site/schema";
import { SiteRenderer } from "@/components/site/SiteRenderer";
import { Thumbnail } from "@/components/site/Thumbnail";
import { Sparkline } from "@/components/app/Sparkline";
import { SiteMark } from "@/components/app/SiteSwitcher";
import { MaxxeStart } from "@/components/app/website/MaxxeStart";
import { AppIcon } from "@/components/app/AppIcon";
import { appById } from "@/lib/apps/catalog";
import { siteAddress, siteHref } from "@/lib/domains";
import { siteHost } from "@/lib/connect";
import { WebsitesGallery, type GalleryWebsite } from "@/components/app/WebsitesGallery";
import { canEdit } from "@/lib/data";
import { DeskChat } from "@/components/employees/chat/DeskChat";
import { EmployeeAvatar } from "@/components/employees/EmployeeAvatar";
import { SitePreview, CopyLink, ProgressRing } from "@/components/app/website/MaxxeBits";

export const metadata: Metadata = { title: "My website" };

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

/** My website: your websites, how they're doing, and what's waiting for you. */
export default async function WebsiteHome() {
  const ctx = await getContext();
  const current = await getCurrentSite();
  const firstName = ctx.isGuest ? "" : (ctx.profile.full_name ?? "").split(" ")[0];
  if (!current) return <MaxxeStart firstName={firstName} canCreate={canEdit(ctx.role)} />;

  const supabase = await createClient();
  const id = current.id;
  const [siteQ, viewsQ, unreadQ, totalQ, latestQ, domainsQ, appsQ] = await Promise.all([
    supabase.from("sites").select("draft,published_at").eq("id", id).single(),
    supabase.from("page_views").select("visitor_hash,created_at").eq("site_id", id).eq("event", "pageview").gte("created_at", daysAgo(60).toISOString()).limit(50000),
    supabase.from("leads").select("id", { count: "exact", head: true }).eq("site_id", id).is("read_at", null),
    supabase.from("leads").select("id", { count: "exact", head: true }).eq("site_id", id),
    supabase.from("leads").select("id,name,email,message,read_at,created_at").eq("site_id", id).order("created_at", { ascending: false }).limit(5),
    supabase.from("domains").select("hostname,status").eq("site_id", id),
    supabase.from("site_apps").select("app_id,enabled,settings").eq("site_id", id).order("installed_at"),
  ]);
  // Every website in every workspace you belong to, newest first, for the gallery.
  const wsIds = ctx.workspaces.map((w) => w.id);
  const [{ data: allSites }, { data: allDomains }] = await Promise.all([
    supabase.from("sites").select("id,workspace_id,name,slug,status,source_type,source_url,draft,photo:draft->pages->0->sections->0->props->>image").in("workspace_id", wsIds).neq("status", "archived").order("updated_at", { ascending: false }).limit(12),
    supabase.from("domains").select("site_id,hostname").in("workspace_id", wsIds).eq("status", "active"),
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
  const appsOn = installs.filter((a) => a.on).length;
  const nf = (n: number) => n.toLocaleString("en-GB");

  // The website as visitors see it, on a computer or a phone.
  const preview = ext
    ? (
      <a href={ext} target="_blank" rel="noopener" aria-label={`Visit ${current.name}`} className="group flex h-full flex-col">
        <p className="mb-3 text-[12.5px] font-semibold uppercase tracking-[.08em] text-ink-3">Your website</p>
        <span className="flex flex-1 items-center justify-center rounded-[20px] bg-[radial-gradient(120%_90%_at_20%_0%,#cffafe,transparent_60%)] p-3 dark:bg-[radial-gradient(120%_90%_at_20%_0%,#164e63,transparent_60%)] sm:p-6">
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

  const gallery: GalleryWebsite[] = (allSites ?? []).map((s) => {
    const connected = s.source_type === "connected" ? (s.source_url as string) : null;
    const isLive = s.status === "published";
    const d = normalizeDoc(s.draft);
    const photo = typeof s.photo === "string" && s.photo.startsWith("https://") ? s.photo : null;
    return {
      id: s.id as string,
      name: s.name as string,
      workspaceId: s.workspace_id as string,
      workspaceName: ctx.workspaces.find((w) => w.id === s.workspace_id)?.name ?? "",
      address: connected ? siteHost(connected) : (allDomains ?? []).find((x) => x.site_id === s.id)?.hostname ?? siteAddress(s.slug as string),
      status: connected ? (isLive ? "Connected" : "Not connected") : isLive ? "Live" : "Draft",
      live: isLive,
      editHref: connected ? `/app/connect/${s.id}` : `/app/edit/${s.id}`,
      preview: connected
        ? (photo
          // eslint-disable-next-line @next/next/no-img-element -- a picture from the owner's own website
          ? <img src={photo} alt="" referrerPolicy="no-referrer" className="size-full object-cover" />
          : <span className="flex size-full items-center justify-center bg-[radial-gradient(circle_at_30%_20%,color-mix(in_oklab,var(--color-accent)_18%,transparent),transparent_60%)]"><Link2 className="size-8 text-accent" /></span>)
        : <Thumbnail aspect={0.625}><SiteRenderer doc={d} page={d.pages[0]} basePath="#" mode="thumb" /></Thumbnail>,
    };
  });

  const tiles = [
    ext
      ? { href: setup, icon: Code2, title: "Install code", text: "Connect your website", color: "#0891b2", badge: 0 }
      : { href: `/app/edit/${id}`, icon: Type, title: "Edit words and photos", text: "Click anything to change it", color: "#0891b2", badge: 0 },
    ...(ext ? [] : [ONE_WEBSITE
      ? { href: `/app/edit/${id}?tab=design`, icon: Palette, title: "Change the look", text: "Colours, fonts and style", color: "#7c3aed", badge: 0 }
      : { href: "/app/templates", icon: Palette, title: "Change the look", text: "Try a new theme in one click", color: "#7c3aed", badge: 0 }]),
    { href: "/app/apps", icon: Blocks, title: "Add an app", text: appsOn ? `${nf(appsOn)} switched on` : "Bookings, reviews and more", color: "#db2777", badge: 0 },
    ...(ext ? [] : [{ href: `/app/hosting/${id}`, icon: Globe, title: "Web address", text: domain ? domain.hostname : "Get your own .com", color: "#059669", badge: 0 }]),
    { href: "/app/analytics", icon: BarChart3, title: "Visitors", text: visitors ? `${nf(visitors)} in 30 days` : "Who visits and how they found you", color: "#2563eb", badge: 0 },
    { href: "/app/leads", icon: Inbox, title: "Enquiries", text: unread ? `${nf(unread)} new` : totalLeads ? `${nf(totalLeads)} in total` : "Messages from your website", color: "#ea580c", badge: unread },
  ];

  return (
    <div className="animate-fade-up">
      <h1 className="sr-only">{current.name}</h1>

      {/* The website and Maxxe, side by side */}
      <section className="relative overflow-hidden rounded-[28px] bg-panel shadow-card ring-1 ring-line">
        <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-40 bg-[linear-gradient(180deg,#ecfeff,transparent)] dark:bg-[linear-gradient(180deg,rgba(8,145,178,.14),transparent)]" />
        <div className="relative grid gap-6 p-4 sm:p-6 lg:grid-cols-[minmax(0,1.45fr)_minmax(0,1fr)] lg:gap-8">
          <div className="min-w-0">{preview}</div>
          <div className="flex min-w-0 flex-col">
            <div className="flex items-center gap-3">
              <EmployeeAvatar id="maxxe" className="size-16 shrink-0 sm:size-[72px]" />
              <div className="min-w-0">
                <p className="text-[12.5px] font-semibold text-[#0e7490] dark:text-[#67e8f9]">Maxxe · your web designer</p>
                <p className="mt-0.5 text-[15px] leading-snug text-ink-2">{firstName ? `Hi ${firstName}! ` : "Hi! "}{nextStep ? "Here's your website, and what to do next." : "Your website is all set. Ask me for any change."}</p>
              </div>
            </div>

            <div className="mt-5 flex items-center gap-3">
              <SiteMark site={current} size={44} />
              <div className="min-w-0 flex-1">
                <p className="truncate text-[22px] font-bold leading-tight tracking-[-0.025em]">{current.name}</p>
                <p className="mt-1 flex min-w-0 items-center gap-1.5 text-[13px] text-ink-3">
                  <span className={cn("inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 text-[11.5px] font-semibold", live ? "bg-good-soft text-good" : "bg-warn-soft text-warn")}>
                    <span className={cn("size-1.5 rounded-full", live ? "bg-good animate-pulse" : "bg-[#f59e0b]")} />{ext ? (live ? "Connected" : "Not connected") : live ? "Live" : "Draft"}
                  </span>
                  {live ? <a href={liveUrl} target="_blank" rel="noopener" className="truncate hover:text-ink hover:underline">{address}</a> : <span className="truncate">{address}</span>}
                  {live && <CopyLink url={liveUrl} />}
                </p>
              </div>
            </div>

            <div className="mt-5 grid grid-cols-2 gap-2">
              {ext ? <>
                <Link href={setup} className="inline-flex h-11 items-center justify-center gap-1.5 rounded-2xl bg-ink px-4 text-[14px] font-semibold text-on-ink transition hover:bg-ink-hover"><Code2 className="size-4" />{live ? "Install code" : "Finish connecting"}</Link>
                <a href={ext} target="_blank" rel="noopener" className="inline-flex h-11 items-center justify-center gap-1.5 rounded-2xl px-4 text-[14px] font-semibold ring-1 ring-inset ring-line transition hover:bg-soft"><ArrowUpRight className="size-4" />Visit</a>
              </> : <>
                <Link href={`/app/edit/${id}`} className="inline-flex h-11 items-center justify-center gap-1.5 rounded-2xl bg-ink px-4 text-[14px] font-semibold text-on-ink transition hover:bg-ink-hover"><Pencil className="size-4" />Edit website</Link>
                {live
                  ? <a href={liveUrl} target="_blank" rel="noopener" className="inline-flex h-11 items-center justify-center gap-1.5 rounded-2xl px-4 text-[14px] font-semibold ring-1 ring-inset ring-line transition hover:bg-soft"><ArrowUpRight className="size-4" />View live</a>
                  : <a href={`/preview/${id}`} target="_blank" rel="noopener" className="inline-flex h-11 items-center justify-center gap-1.5 rounded-2xl px-4 text-[14px] font-semibold ring-1 ring-inset ring-line transition hover:bg-soft"><Eye className="size-4" />Preview</a>}
              </>}
            </div>

            {/* Getting it ready */}
            <div className="mt-5 rounded-[20px] bg-soft/70 p-4 ring-1 ring-inset ring-line/70 lg:mt-auto">
              <div className="flex items-center gap-3.5">
                <ProgressRing done={doneCount} total={steps.length} />
                <div className="min-w-0 flex-1">
                  <p className="text-[14.5px] font-semibold">{nextStep ? "Getting your website ready" : "Everything's done"}</p>
                  {nextStep
                    ? <Link href={nextStep.href} className="group mt-0.5 inline-flex max-w-full items-center gap-1 text-[13px] font-medium text-[#0e7490] dark:text-[#67e8f9]"><span className="truncate">Next: {nextStep.title}</span><ArrowRight className="size-3.5 shrink-0 transition group-hover:translate-x-0.5 rtl:rotate-180" /></Link>
                    : <p className="mt-0.5 text-[13px] text-ink-3">Your website is online and working for you.</p>}
                </div>
              </div>
              <ol className="mt-3.5 grid gap-1">
                {steps.map((st) => (
                  <li key={st.title}>
                    <Link href={st.href} className={cn("group flex items-center gap-2.5 rounded-xl px-2 py-1.5 transition hover:bg-panel", st === nextStep && "bg-panel shadow-sm")}>
                      <span className={cn("flex size-6 shrink-0 items-center justify-center rounded-full", st.done ? "bg-good text-white" : "bg-panel text-ink-3 ring-1 ring-inset ring-line")}>
                        {st.done ? <Check className="size-3.5" strokeWidth={3} /> : <st.icon className="size-3.5" />}
                      </span>
                      <span className={cn("min-w-0 flex-1 truncate text-[13.5px]", st.done ? "text-ink-3 line-through decoration-ink-3/40" : "font-medium")}>{st.title}</span>
                      {!st.done && <span className="hidden truncate text-[12px] text-ink-3 sm:block">{st.text}</span>}
                    </Link>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </div>
      </section>

      {/* Ask Maxxe for anything */}
      <div className="mt-6">
        <DeskChat member="maxxe" />
      </div>

      {/* What you can do, one tap each */}
      <h2 className="mt-3 text-[1.15rem] font-semibold tracking-[-0.02em]">What would you like to do?</h2>
      <ul className="mt-4 grid grid-cols-2 gap-3 md:grid-cols-3">
        {tiles.map((t) => (
          <li key={t.title}>
            <Link href={t.href} className="group relative flex h-full flex-col rounded-[20px] bg-panel p-4 shadow-card ring-1 ring-line transition duration-300 hover:-translate-y-0.5 hover:shadow-lg sm:p-5">
              <span className="flex size-11 items-center justify-center rounded-2xl transition duration-300 group-hover:scale-105" style={{ background: `${t.color}1f`, color: t.color }}><t.icon className="size-5" /></span>
              <span className="mt-3 text-[14.5px] font-semibold leading-snug">{t.title}</span>
              <span className="mt-0.5 line-clamp-2 text-[12.5px] text-ink-3">{t.text}</span>
              {!!t.badge && <span className="absolute end-4 top-4 min-w-6 rounded-full bg-accent px-1.5 py-0.5 text-center text-[11.5px] font-bold text-white">{t.badge}</span>}
              <ArrowUpRight className="absolute end-4 bottom-4 size-4 text-ink-3 opacity-0 transition group-hover:opacity-100" />
            </Link>
          </li>
        ))}
      </ul>

      {/* Last 30 days */}
      <div className="mt-10 flex items-end justify-between">
        <h2 className="text-[1.15rem] font-semibold tracking-[-0.02em]">Last 30 days</h2>
        <Link href="/app/analytics" className="inline-flex items-center gap-1 text-[13px] font-medium text-ink-3 hover:text-ink">Visitors<ArrowRight className="size-3.5 rtl:rotate-180" /></Link>
      </div>
      {anyVisits || totalLeads > 0 ? (
        <div className="mt-4 grid grid-cols-2 overflow-hidden rounded-2xl bg-panel shadow-card xl:grid-cols-4 [&>*]:border-line/80 [&>*:nth-child(2n)]:border-s [&>*:nth-child(n+3)]:border-t xl:[&>*:nth-child(n)]:border-t-0 xl:[&>*:nth-child(n+2)]:border-s">
          <Metric id="visitors" label="Visitors" value={nf(visitors)} points={[...days.values()].map((d) => d.visitors.size)} delta={delta(visitors, prevVisitors)} href="/app/analytics" />
          <Metric id="views" label="Page views" value={nf(views.length)} points={[...days.values()].map((d) => d.views)} delta={delta(views.length, prev.length)} href="/app/analytics" />
          <Metric id="leads" label="New enquiries" value={nf(unread)} href="/app/leads" foot={`${nf(totalLeads)} received in total`} />
          <Metric id="apps" label="Apps" value={nf(appsOn)} href="/app/apps" foot={installs.length ? `${nf(installs.length)} added to this website` : "None added yet"} />
        </div>
      ) : (
        <div className="mt-4 flex flex-col items-center gap-4 rounded-2xl bg-panel px-5 py-7 text-center shadow-card sm:flex-row sm:text-start">
          <span aria-hidden className="flex h-14 w-20 shrink-0 items-end gap-1.5 rounded-2xl bg-[#2563eb]/10 px-3 pb-3">
            {[40, 65, 50, 85].map((h, i) => <span key={i} className="flex-1 rounded-full bg-[#2563eb]/35" style={{ height: `${h}%` }} />)}
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-[15px] font-semibold">No visitors yet</p>
            <p className="mt-0.5 text-[13px] text-ink-3">{live ? "Share your link on social media, in emails and on your Google profile. Visits show here as they come in." : ext ? "Add the install code to your website and visits will show here." : "Put your website online and visits will show here."}</p>
          </div>
          {live
            ? <span className="inline-flex h-10 items-center gap-1 rounded-xl px-2 text-[13px] font-medium ring-1 ring-inset ring-line"><span className="max-w-[12rem] truncate px-1">{address}</span><CopyLink url={liveUrl} /></span>
            : !ext && <Link href={`/app/edit/${id}`} className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-xl bg-ink px-4 text-[13.5px] font-semibold text-on-ink transition hover:bg-ink-hover"><Rocket className="size-4" />Publish it</Link>}
        </div>
      )}

      {/* Latest enquiries and apps, once there are some */}
      {((latestQ.data ?? []).length > 0 || installs.length > 0) && (
        <div className="mt-6 grid gap-5 lg:grid-cols-2">
          {(latestQ.data ?? []).length > 0 && (
            <Panel title="Latest enquiries" icon={Inbox} href="/app/leads" cta={unread ? `${unread} new` : "All enquiries"}>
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
            </Panel>
          )}
          {installs.length > 0 && (
            <Panel title="Apps on this website" icon={Blocks} href="/app/apps" cta="Add apps">
              <ul className="grid grid-cols-2 gap-1 sm:grid-cols-3">
                {installs.slice(0, 6).map(({ app, on }) => (
                  <li key={app!.id}>
                    <Link href={`/app/apps/${app!.id}/${id}`} className="flex flex-col items-center gap-2 rounded-xl p-3 text-center transition hover:bg-soft">
                      <AppIcon app={app!} size={40} />
                      <span className="w-full truncate text-[13px] font-medium">{app!.name}</span>
                      <span className={cn("rounded-full px-2 py-px text-[11px] font-semibold", on ? "bg-good-soft text-good" : "bg-soft text-ink-3")}>{on ? "On" : "Off"}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </Panel>
          )}
        </div>
      )}

      {/* Every website you look after */}
      {gallery.length <= 1 ? (canEdit(ctx.role) && !ONE_WEBSITE && (
        <section className="mt-10 flex flex-col gap-4 rounded-[24px] border border-dashed border-line p-5 sm:flex-row sm:items-center sm:p-6">
          <span className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-accent-soft text-accent"><Plus className="size-5" /></span>
          <div className="min-w-0 flex-1">
            <h2 className="text-[15px] font-semibold">Another business?</h2>
            <p className="mt-0.5 text-[13px] text-ink-3">Add another website. It gets its own enquiries, apps and AI team.</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link href="/app/website/new" className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-ink px-4 text-[13.5px] font-semibold text-on-ink transition hover:bg-ink-hover"><Sparkles className="size-4" />New website</Link>
            <Link href="/app/connect" className="inline-flex h-10 items-center gap-1.5 rounded-xl px-4 text-[13.5px] font-semibold ring-1 ring-inset ring-line transition hover:bg-soft"><Link2 className="size-4" />Connect one</Link>
          </div>
        </section>
      )) : <div className="mt-10">
        <WebsitesGallery sites={[...gallery.filter((g) => g.id === id), ...gallery.filter((g) => g.id !== id)]} currentId={id} currentWorkspaceId={ctx.workspace.id} canCreate={canEdit(ctx.role)} />
      </div>}
    </div>
  );
}
