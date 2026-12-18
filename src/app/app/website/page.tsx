import Link from "next/link";
import type { Metadata } from "next";
import { ArrowRight, ArrowUp, ArrowUpRight, BarChart3, MessageCircle, Sparkles, Blocks, Code2, Eye, Inbox, LayoutTemplate, Link2, Pencil, Server, TrendingDown, TrendingUp } from "lucide-react";
import { getContext } from "@/lib/data";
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
import { AppIcon } from "@/components/app/AppIcon";
import { appById } from "@/lib/apps/catalog";
import { siteAddress, siteHref } from "@/lib/domains";
import { siteHost } from "@/lib/connect";
import { WebsitesGallery, type GalleryWebsite } from "@/components/app/WebsitesGallery";
import { canEdit } from "@/lib/data";
import { EmployeeAvatar } from "@/components/employees/EmployeeAvatar";
import { memberById } from "@/lib/employees/roster";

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
  if (!current) return <FirstRun firstName={firstName} />;

  const supabase = await createClient();
  const id = current.id;
  const maxxe = memberById("maxxe")!;
  const editor = canEdit(ctx.role);
  const [siteQ, viewsQ, unreadQ, totalQ, latestQ, domainsQ, appsQ, readQ] = await Promise.all([
    supabase.from("sites").select("draft,published_at").eq("id", id).single(),
    supabase.from("page_views").select("visitor_hash,created_at").eq("site_id", id).eq("event", "pageview").gte("created_at", daysAgo(60).toISOString()).limit(50000),
    supabase.from("leads").select("id", { count: "exact", head: true }).eq("site_id", id).is("read_at", null),
    supabase.from("leads").select("id", { count: "exact", head: true }).eq("site_id", id),
    supabase.from("leads").select("id,name,email,message,read_at,created_at").eq("site_id", id).order("created_at", { ascending: false }).limit(5),
    supabase.from("domains").select("hostname,status").eq("site_id", id),
    supabase.from("site_apps").select("app_id,enabled,settings").eq("site_id", id).order("installed_at"),
    // When Ghozio last read this website (for the badge on its picture).
    supabase.from("business_brain").select("updated_at").eq("workspace_id", ctx.workspace.id).eq("site_id", id).eq("kind", "website").order("updated_at", { ascending: false }).limit(1),
  ]);
  // Every website in every workspace you belong to, newest first, for the gallery.
  const wsIds = ctx.workspaces.map((w) => w.id);
  const [{ data: allSites }, { data: allDomains }] = await Promise.all([
    supabase.from("sites").select("id,workspace_id,name,slug,status,source_type,source_url,draft,photo:draft->pages->0->sections->0->props->>image").in("workspace_id", wsIds).neq("status", "archived").order("updated_at", { ascending: false }).limit(12),
    supabase.from("domains").select("site_id,hostname").in("workspace_id", wsIds).eq("status", "active"),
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
  const appsOn = installs.filter((a) => a.on).length;
  const nf = (n: number) => n.toLocaleString("en-GB");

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
      editHref: connected ? `/app/connect/${s.id}` : `/editor/${s.id}`,
      preview: connected
        ? (photo
          // eslint-disable-next-line @next/next/no-img-element -- a picture from the owner's own website
          ? <img src={photo} alt="" referrerPolicy="no-referrer" className="size-full object-cover" />
          : <span className="flex size-full items-center justify-center bg-[radial-gradient(circle_at_30%_20%,color-mix(in_oklab,var(--color-accent)_18%,transparent),transparent_60%)]"><Link2 className="size-8 text-accent" /></span>)
        : <Thumbnail aspect={0.625}><SiteRenderer doc={d} page={d.pages[0]} basePath="#" mode="thumb" /></Thumbnail>,
    };
  });

  const quick = [
    { href: "/app/analytics", icon: BarChart3, title: "Analytics", text: "Who visits and how they found you" },
    { href: "/app/templates", icon: LayoutTemplate, title: "Themes Library", text: "Try a new look" },
    { href: "/app/apps", icon: Blocks, title: "Apps", text: appsOn ? `${nf(appsOn)} switched on` : "Bookings, reviews and more" },
    ...(ext ? [] : [{ href: `/app/hosting/${id}`, icon: Server, title: "Server & domains", text: "Your address and backups" }]),
  ];

  return (
    <div className="animate-fade-up">
      {/* Maxxe, the web designer, looks after this page: say what you want and it happens in the editor */}
      <header className="relative mb-6 overflow-hidden rounded-[24px] p-5 ring-1 ring-inset ring-[#0891b2]/15 sm:p-6" style={{ background: `radial-gradient(120% 140% at 0% 0%, ${maxxe.colors.soft}, var(--color-panel, #fff) 65%)` }}>
        <div aria-hidden className="pointer-events-none absolute -end-10 -top-16 size-56 rounded-full bg-[#22d3ee]/20 blur-3xl" />
        <div className="relative flex flex-col gap-5 md:flex-row md:items-center">
          <div className="flex min-w-0 flex-1 items-center gap-4">
            <EmployeeAvatar id="maxxe" className="size-20 shrink-0 sm:size-24" />
            <div className="min-w-0">
              <p className="text-[12.5px] font-semibold text-[#0891b2]">{`${maxxe.name} · ${maxxe.title}`}</p>
              <h1 className="mt-0.5 truncate text-[clamp(1.5rem,3vw,2rem)] font-semibold tracking-[-0.035em]">{current.name}</h1>
              <p className="mt-1 text-[14px] text-ink-3">{ext ? "Your website, connected. I keep an eye on your visitors and messages here." : "Tell me what you'd like on your website and I'll do it in the editor. You check it before anything changes."}</p>
            </div>
          </div>
          {ext || !editor ? (
            <Link href="/app/employees?view=chat&with=maxxe" className="inline-flex h-10 shrink-0 items-center justify-center gap-1.5 self-start rounded-full bg-[linear-gradient(180deg,#22d3ee,#0891b2)] px-4 text-[13.5px] font-semibold text-white shadow-sm transition hover:brightness-105 md:self-center"><MessageCircle className="size-4" />{`Chat with ${maxxe.name}`}</Link>
          ) : (
            <form action={`/editor/${id}`} className="w-full md:max-w-[400px]">
              <label htmlFor="maxxe-ask" className="sr-only">{`Tell ${maxxe.name} what to change`}</label>
              <div className="flex items-center gap-1.5 rounded-2xl bg-panel p-1.5 shadow-[0_8px_24px_-16px_rgba(8,145,178,.6)] ring-1 ring-[#0891b2]/25 focus-within:ring-2 focus-within:ring-[#0891b2]/50">
                <Sparkles className="ms-2 size-4 shrink-0 text-[#0891b2]" />
                <input id="maxxe-ask" name="ask" required maxLength={600} autoComplete="off" placeholder="Change the headline to…" className="h-9 min-w-0 flex-1 bg-transparent px-1 text-[14px] outline-none placeholder:text-ink-3" />
                <button type="submit" aria-label={`Ask ${maxxe.name}`} className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-[#0891b2] text-white transition hover:bg-[#0e7490]"><ArrowUp className="size-4" /></button>
              </div>
              <p className="mt-1.5 flex flex-wrap gap-x-3 gap-y-1 px-1 text-[12px] text-ink-3">
                {["Make it look more premium", "Add our opening hours"].map((q) => (
                  <Link key={q} href={`/editor/${id}?ask=${encodeURIComponent(q)}`} className="hover:text-ink hover:underline">{q}</Link>
                ))}
                <Link href="/app/employees?view=chat&with=maxxe" className="font-medium text-[#0891b2] hover:underline">{`Chat with ${maxxe.name}`}</Link>
              </p>
            </form>
          )}
        </div>
      </header>

      <WebsitesGallery sites={[...gallery.filter((g) => g.id === id), ...gallery.filter((g) => g.id !== id)]} currentId={id} currentWorkspaceId={ctx.workspace.id} canCreate={canEdit(ctx.role)} />

      {/* The website itself, always being scanned, with what you can do to it */}
      <section className="grid overflow-hidden rounded-[24px] bg-panel shadow-card lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]">
        <div className="lg:p-2">
          {scanning ?? (
            <Link href={setup} aria-label={`Set up ${current.name}`} className="m-2 flex aspect-[1.6] flex-col items-center justify-center gap-2 rounded-xl bg-soft p-6 text-center">
              <span className="flex size-11 items-center justify-center rounded-2xl bg-accent-soft text-accent"><Link2 className="size-5" /></span>
              <span className="max-w-full truncate text-[14px] font-semibold">{address}</span>
            </Link>
          )}
        </div>
        <div className="flex flex-col p-5 sm:p-6">
          <div className="flex items-center gap-2.5">
            <SiteMark site={current} size={36} />
            <div className="min-w-0">
              <p className="truncate text-[16px] font-semibold">{current.name}</p>
              <p className="flex min-w-0 items-center gap-1.5 text-[12.5px] text-ink-3">
                <span className={cn("inline-flex shrink-0 items-center gap-1 rounded-full px-1.5 py-px text-[11px] font-semibold", live ? "bg-good-soft text-good" : "bg-warn-soft text-warn")}>
                  <span className={cn("size-1.5 rounded-full", live ? "bg-good" : "bg-[#f59e0b]")} />{ext ? (live ? "Connected" : "Not connected") : live ? "Live" : "Draft"}
                </span>
                {live ? <a href={liveUrl} target="_blank" rel="noopener" className="truncate hover:text-ink hover:underline">{address}</a> : <span className="truncate">{address}</span>}
              </p>
            </div>
          </div>
          {!live && (
            <p className="mt-4 rounded-xl bg-warn-soft px-3 py-2 text-[13px] text-ink-2">{ext ? "Add the install code to your website to finish connecting it." : "Your website is a draft. Open the editor and press Publish to put it online."}</p>
          )}
          <div className="mt-4 flex flex-wrap gap-2">
            {ext ? <>
              <Link href={setup} className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-ink px-4 text-[13.5px] font-semibold text-on-ink transition hover:bg-ink-hover"><Code2 className="size-4" />{live ? "Install code" : "Finish connecting"}</Link>
              <a href={ext} target="_blank" rel="noopener" className="inline-flex h-10 items-center gap-1.5 rounded-xl px-3.5 text-[13.5px] font-medium ring-1 ring-inset ring-line transition hover:bg-soft"><ArrowUpRight className="size-4" />Visit</a>
            </> : <>
              <Link href={`/editor/${id}`} className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-ink px-4 text-[13.5px] font-semibold text-on-ink transition hover:bg-ink-hover"><Pencil className="size-4" />Edit website</Link>
              {live
                ? <a href={liveUrl} target="_blank" rel="noopener" className="inline-flex h-10 items-center gap-1.5 rounded-xl px-3.5 text-[13.5px] font-medium ring-1 ring-inset ring-line transition hover:bg-soft"><ArrowUpRight className="size-4" />View live</a>
                : <a href={`/preview/${id}`} target="_blank" rel="noopener" className="inline-flex h-10 items-center gap-1.5 rounded-xl px-3.5 text-[13.5px] font-medium ring-1 ring-inset ring-line transition hover:bg-soft"><Eye className="size-4" />Preview</a>}
            </>}
          </div>
          <ul className="mt-auto pt-4">
            {quick.map((q) => (
              <li key={q.title}>
                <Link href={q.href} className="group flex items-center gap-3 rounded-xl px-1.5 py-2 transition hover:bg-soft">
                  <q.icon className="size-4 shrink-0 text-ink-3" />
                  <span className="min-w-0 flex-1 truncate text-[13px]"><span className="font-medium">{q.title}</span><span className="text-ink-3">{` · ${q.text}`}</span></span>
                  <ArrowRight className="size-3.5 text-ink-3 transition group-hover:translate-x-0.5 rtl:rotate-180" />
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Last 30 days */}
      <div className="mt-9 flex items-end justify-between">
        <h2 className="text-[1.15rem] font-semibold tracking-[-0.02em]">Last 30 days</h2>
        <Link href="/app/analytics" className="inline-flex items-center gap-1 text-[13px] font-medium text-ink-3 hover:text-ink">Analytics<ArrowRight className="size-3.5" /></Link>
      </div>
      <div className="mt-4 grid grid-cols-2 overflow-hidden rounded-2xl bg-panel shadow-card xl:grid-cols-4 [&>*]:border-line/80 [&>*:nth-child(2n)]:border-s [&>*:nth-child(n+3)]:border-t xl:[&>*:nth-child(n)]:border-t-0 xl:[&>*:nth-child(n+2)]:border-s">
        <Metric id="visitors" label="Visitors" value={nf(visitors)} points={[...days.values()].map((d) => d.visitors.size)} delta={delta(visitors, prevVisitors)} href="/app/analytics" />
        <Metric id="views" label="Page views" value={nf(views.length)} points={[...days.values()].map((d) => d.views)} delta={delta(views.length, prev.length)} href="/app/analytics" />
        <Metric id="leads" label="New enquiries" value={nf(unread)} href="/app/leads" foot={`${nf(totalLeads)} received in total`} />
        <Metric id="apps" label="Apps" value={nf(appsOn)} href="/app/apps" foot={installs.length ? `${nf(installs.length)} added to this website` : "None added yet"} />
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

        {/* The apps on this website */}
        <Panel title="Apps on this website" icon={Blocks} href="/app/apps" cta="Add apps">
          {installs.length === 0 ? (
            <div className="px-3 pb-6 pt-4 text-center">
              <p className="text-[14px] font-medium">No apps yet</p>
              <p className="mx-auto mt-1 max-w-xs text-[13px] text-ink-3">Add bookings, reviews, a shop window and more. They appear on your website straight away.</p>
            </div>
          ) : (
            <ul>
              {installs.slice(0, 6).map(({ app, on }) => (
                <li key={app!.id}>
                  <Link href={`/app/apps/${app!.id}/${id}`} className="flex items-center gap-3 rounded-xl p-2.5 transition hover:bg-soft">
                    <AppIcon app={app!} size={30} />
                    <span className="min-w-0 flex-1 truncate text-[13.5px] font-medium">{app!.name}</span>
                    <span className={cn("rounded-full px-2 py-px text-[11px] font-semibold", on ? "bg-good-soft text-good" : "bg-soft text-ink-3")}>{on ? "On" : "Off"}</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>
    </div>
  );
}
