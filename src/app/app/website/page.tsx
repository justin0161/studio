import Link from "next/link";
import type { Metadata } from "next";
import { ArrowRight, ArrowUpRight, BarChart3, Blocks, Code2, Eye, Globe, Inbox, Link2, Pencil, Rocket, Sparkles, TrendingDown, TrendingUp } from "lucide-react";
import { getContext } from "@/lib/data";
import { getCurrentSite } from "@/lib/current-site";
import { createClient } from "@/lib/supabase/server";
import { cn, daysAgo, timeAgo } from "@/lib/utils";
import { normalizeDoc } from "@/lib/site/schema";
import { SiteRenderer } from "@/components/site/SiteRenderer";
import { Sparkline } from "@/components/app/Sparkline";
import { SiteMark } from "@/components/app/SiteSwitcher";
import { MaxxeStart } from "@/components/app/website/MaxxeStart";
import { appById } from "@/lib/apps/catalog";
import { siteAddress, siteHref } from "@/lib/domains";
import { siteHost } from "@/lib/connect";
import { canEdit } from "@/lib/data";
import { SitePreview, CopyLink, ProgressRing } from "@/components/app/website/MaxxeBits";

export const metadata: Metadata = { title: "My website" };

/** One number about the website, in a friendly card: what it is, how many, and a word on what it means. */
function Stat({ label, value, icon: Icon, color, foot, delta, points, href, id }: { label: string; value: string; icon: typeof Inbox; color: string; foot: string; delta?: number | null; points?: number[]; href: string; id: string }) {
  return (
    <Link href={href} className="group relative flex min-w-0 flex-col rounded-[20px] bg-panel p-4 shadow-card ring-1 ring-line transition duration-300 hover:-translate-y-0.5 hover:shadow-lg sm:p-5">
      <span className="flex items-center gap-2.5">
        <span className="flex size-9 shrink-0 items-center justify-center rounded-xl" style={{ background: `${color}1a`, color }}><Icon className="size-[18px]" /></span>
        <span className="truncate text-[13.5px] font-medium text-ink-2">{label}</span>
        <ArrowUpRight className="ms-auto size-4 shrink-0 text-ink-3 opacity-0 transition group-hover:opacity-100" />
      </span>
      <span className="mt-4 flex items-baseline gap-2">
        <span className="text-[30px] font-bold leading-none tracking-[-0.04em] tabular-nums">{value}</span>
        {typeof delta === "number" && (
          <span className={cn("inline-flex items-center gap-0.5 rounded-full px-1.5 py-0.5 text-[11.5px] font-semibold", delta >= 0 ? "bg-good-soft text-good" : "bg-bad/10 text-bad")}>
            {delta >= 0 ? <TrendingUp className="size-3" /> : <TrendingDown className="size-3" />}{delta >= 0 ? "+" : ""}{delta}%
          </span>
        )}
      </span>
      <span className="mt-1.5 truncate text-[12.5px] text-ink-3">{foot}</span>
      {points && points.some((x) => x > 0) && <Sparkline id={id} points={points} className="mt-3 hidden h-8 w-full sm:block" />}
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

  const live30 = [...days.values()];
  const btn = "inline-flex h-10 items-center justify-center gap-1.5 rounded-xl px-4 text-[13.5px] font-semibold transition";

  return (
    <div className="animate-fade-up">
      {/* The website: name, whether it's online, its address, and the two things you do most */}
      <header className="flex flex-col gap-4 sm:flex-row sm:items-center">
        <div className="flex min-w-0 flex-1 items-center gap-3.5">
          <SiteMark site={current} size={48} />
          <div className="min-w-0">
            <h1 className="truncate text-[24px] font-bold leading-tight tracking-[-0.03em]">{current.name}</h1>
            <p className="mt-1 flex min-w-0 items-center gap-1.5 text-[13px] text-ink-3">
              <span className={cn("inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 text-[11.5px] font-semibold", live ? "bg-good-soft text-good" : "bg-warn-soft text-warn")}>
                <span className={cn("size-1.5 rounded-full", live ? "bg-good animate-pulse" : "bg-[#f59e0b]")} />{ext ? (live ? "Connected" : "Not connected") : live ? "Live" : "Draft"}
              </span>
              {live ? <a href={liveUrl} target="_blank" rel="noopener" className="truncate hover:text-ink hover:underline">{address}</a> : <span className="truncate">{address}</span>}
              {live && <CopyLink url={liveUrl} />}
            </p>
          </div>
        </div>
        <div className="flex shrink-0 gap-2">
          {ext
            ? <Link href={setup} className={cn(btn, "bg-ink text-on-ink hover:bg-ink-hover")}><Code2 className="size-4" />{live ? "Install code" : "Finish connecting"}</Link>
            : <Link href={`/app/edit/${id}`} className={cn(btn, "bg-ink text-on-ink hover:bg-ink-hover")}><Pencil className="size-4" />Edit website</Link>}
          {live || ext
            ? <a href={liveUrl} target="_blank" rel="noopener" className={cn(btn, "ring-1 ring-inset ring-line hover:bg-soft")}><ArrowUpRight className="size-4" />Visit</a>
            : <a href={`/preview/${id}`} target="_blank" rel="noopener" className={cn(btn, "ring-1 ring-inset ring-line hover:bg-soft")}><Eye className="size-4" />Preview</a>}
        </div>
      </header>

      {/* How it's doing, in four friendly numbers (last 30 days) */}
      <h2 className="sr-only">Last 30 days</h2>
      <div className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat id="visitors" label="Visitors" icon={Eye} color="#2563eb" value={nf(visitors)} delta={delta(visitors, prevVisitors)} points={live30.map((d) => d.visitors.size)} href="/app/analytics"
          foot={visitors ? "People who visited in 30 days" : live ? "Share your link to get some" : "Shows once it's online"} />
        <Stat id="views" label="Page views" icon={BarChart3} color="#2563eb" value={nf(views.length)} delta={delta(views.length, prev.length)} points={live30.map((d) => d.views)} href="/app/analytics"
          foot={views.length ? "Pages looked at in 30 days" : "No pages viewed yet"} />
        <Stat id="leads" label="Enquiries" icon={Inbox} color="#ea580c" value={nf(unread)} href="/app/leads"
          foot={unread ? (unread === 1 ? "New message waiting" : "New messages waiting") : totalLeads ? `${nf(totalLeads)} received in total` : "Messages from your website"} />
        <Stat id="apps" label="Apps" icon={Blocks} color="#059669" value={nf(appsOn)} href="/app/apps"
          foot={appsOn ? "Switched on" : "Add bookings, a blog and more"} />
      </div>

      {/* The website itself, big */}
      <section className="mt-6 rounded-[28px] bg-panel p-3 shadow-card ring-1 ring-line sm:p-5">
        {preview}
        {/* One next step, not a checklist */}
        <div className="mt-4 flex flex-wrap items-center gap-3 rounded-2xl bg-soft/70 px-4 py-3 ring-1 ring-inset ring-line/70">
          <ProgressRing done={doneCount} total={steps.length} size={40} />
          <div className="min-w-0 flex-1">
            <p className="text-[13.5px] font-semibold">{nextStep ? `${doneCount} of ${steps.length} done` : "Everything's done"}</p>
            <p className="truncate text-[12.5px] text-ink-3">{nextStep ? `Next: ${nextStep.title} · ${nextStep.text}` : "Your website is online and working for you."}</p>
          </div>
          {nextStep && <Link href={nextStep.href} className={cn(btn, "h-9 bg-panel shadow-sm ring-1 ring-inset ring-line hover:bg-soft")}>{nextStep.title}<ArrowRight className="size-3.5 rtl:rotate-180" /></Link>}
        </div>
      </section>

      {/* The latest enquiries, once there are some */}
      {(latestQ.data ?? []).length > 0 && (
        <div className="mt-6">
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
        </div>
      )}

    </div>
  );
}
