import type { Metadata } from "next";
import Link from "next/link";
import { ArrowDownRight, ArrowRight, ArrowUpRight, BarChart3, Eye, Globe, Info, Mail, Monitor, Search, Share2, Smartphone, Tablet, Users } from "lucide-react";
import { getContext } from "@/lib/data";
import { getCurrentSite } from "@/lib/current-site";
import { createClient } from "@/lib/supabase/server";
import { cn, daysAgo } from "@/lib/utils";
import { normalizeDoc } from "@/lib/site/schema";
import { siteAddress, siteHref } from "@/lib/domains";
import { change, pageName, searchVisitors, summarise, type Source, type VisitRow } from "@/lib/analytics";
import { siteHost } from "@/lib/connect";
import { VisitorsChart } from "@/components/analytics/VisitorsChart";

export const metadata: Metadata = { title: "Analytics" };

const PERIODS = [7, 30, 90] as const;
const nf = (n: number) => n.toLocaleString("en-GB");
const people = (n: number) => (n === 1 ? "1 person" : `${nf(n)} people`);

/** "↑ 18%" in green, "↓ 5%" in red, or a quiet note when there's nothing to compare. */
function Change({ pct, days }: { pct: number | null; days: number }) {
  if (pct === null) return <span className="text-[12px] text-ink-3">{`Nothing to compare with the ${days} days before`}</span>;
  if (pct === 0) return <span className="text-[12px] text-ink-3">{`Same as the ${days} days before`}</span>;
  const up = pct > 0;
  return (
    <span className="inline-flex flex-wrap items-center gap-x-1.5 text-[12px] text-ink-3">
      <span className={cn("inline-flex items-center gap-0.5 rounded-full px-1.5 py-px font-semibold", up ? "bg-good-soft text-good" : "bg-bad-soft text-bad")}>
        {up ? <ArrowUpRight className="size-3" /> : <ArrowDownRight className="size-3" />}{`${Math.abs(pct)}%`}
      </span>
      {`vs the ${days} days before`}
    </span>
  );
}

function Tile({ icon: Icon, label, value, meaning, pct, days }: { icon: typeof Users; label: string; value: number; meaning: string; pct: number | null; days: number }) {
  return (
    <div className="flex flex-col rounded-2xl bg-panel p-4 shadow-card sm:p-5">
      {/* On a phone the number sits beside its label, so three tiles don't fill the screen. */}
      <div className="flex items-start justify-between gap-3 sm:block">
        <div className="min-w-0">
          <p className="flex items-center gap-2 text-[13px] font-medium text-ink-2"><Icon className="size-4 text-ink-3" />{label}</p>
          <p className="mt-2.5 hidden text-[2.1rem] font-semibold leading-none tracking-[-0.04em] sm:block">{nf(value)}</p>
          <p className="mt-1 text-[12.5px] text-ink-3 sm:mt-1.5">{meaning}</p>
        </div>
        <p className="shrink-0 text-[1.75rem] font-semibold leading-none tracking-[-0.04em] sm:hidden">{nf(value)}</p>
      </div>
      <div className="mt-auto pt-2.5 sm:pt-3"><Change pct={pct} days={days} /></div>
    </div>
  );
}

/** A short ranked list: name on the left, number on the right, a thin bar for the share. */
function Ranked({ rows, total }: { rows: { key: string; label: React.ReactNode; sub?: string; n: number }[]; total: number }) {
  return (
    <ul className="space-y-3.5">
      {rows.map((r) => {
        const share = total ? Math.round((r.n / total) * 100) : 0;
        return (
          <li key={r.key}>
            <div className="flex items-baseline justify-between gap-3 text-[13.5px]">
              <span className="min-w-0 truncate font-medium">{r.label}{r.sub && <span className="ms-1.5 font-normal text-ink-3">{r.sub}</span>}</span>
              <span className="shrink-0 tabular-nums text-ink-2">{nf(r.n)}<span className="ms-1.5 text-[12px] text-ink-3">{`${share}%`}</span></span>
            </div>
            <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-soft" aria-hidden>
              <div className="h-full rounded-full bg-accent/70" style={{ width: `${Math.max(2, share)}%` }} />
            </div>
          </li>
        );
      })}
    </ul>
  );
}

function Section({ title, hint, children }: { title: string; hint?: string; children: React.ReactNode }) {
  return (
    <section className="rounded-2xl bg-panel p-5 shadow-card">
      <h2 className="text-[15px] font-semibold tracking-[-0.01em]">{title}</h2>
      {hint && <p className="mt-0.5 text-[12.5px] text-ink-3">{hint}</p>}
      <div className="mt-4">{children}</div>
    </section>
  );
}

const KIND_ICON = { search: Search, social: Share2, direct: Globe, website: ArrowUpRight } as const;

export default async function AnalyticsPage({ searchParams }: { searchParams: Promise<{ days?: string }> }) {
  const sp = await searchParams;
  const days = (PERIODS as readonly number[]).includes(Number(sp.days)) ? Number(sp.days) : 30;
  const ctx = await getContext();
  const site = await getCurrentSite();

  const header = (
    <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div className="flex items-center gap-3.5 sm:gap-4">
        <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-b from-accent-soft to-accent-soft/40 text-accent shadow-[inset_0_0_0_1px_rgba(108,71,255,.12)] sm:size-12"><BarChart3 className="size-5 sm:size-[22px]" /></span>
        <div>
          <h1 className="text-[1.5rem] font-bold leading-tight tracking-[-0.025em] sm:text-[1.85rem]">Visitors</h1>
          <p className="mt-1 text-[14px] text-ink-3 sm:text-[15px]">{site ? `Who visits ${site.name}, and how they find it.` : "Who visits your website, and how they find it."}</p>
        </div>
      </div>
      {site && (
        <nav aria-label="Time period" className="flex w-fit gap-0.5 rounded-[10px] bg-soft p-[3px]">
          {PERIODS.map((d) => (
            <Link key={d} href={`/app/analytics?days=${d}`} aria-current={days === d ? "page" : undefined}
              className={cn("flex h-8 items-center rounded-[8px] px-3 text-[13px] font-medium transition", days === d ? "bg-panel text-ink shadow-card" : "text-ink-3 hover:text-ink")}>
              {`${d} days`}
            </Link>
          ))}
        </nav>
      )}
    </div>
  );

  if (!site) {
    return (
      <div className="animate-fade-up">
        {header}
        <div className="rounded-2xl bg-panel px-6 py-14 text-center shadow-card">
          <p className="text-[16px] font-semibold">Create a website to see who visits it</p>
          <Link href="/app/website/new" className="mt-4 inline-flex h-10 items-center gap-1.5 rounded-xl bg-ink px-4 text-[13.5px] font-semibold text-on-ink">Create a website<ArrowRight className="size-4" /></Link>
        </div>
      </div>
    );
  }

  const supabase = await createClient();
  // This period and the one before it, so every number can say whether it went up or down.
  const start = daysAgo(days - 1); start.setUTCHours(0, 0, 0, 0);
  const prevStart = new Date(start.getTime() - days * 86_400_000);
  const [{ data: rows }, { data: siteRow }, { data: domains }] = await Promise.all([
    supabase.from("page_views").select("path,referrer_host,device,visitor_hash,event,created_at").eq("workspace_id", ctx.workspace.id).eq("site_id", site.id).gte("created_at", prevStart.toISOString()).order("created_at", { ascending: true }).limit(100000),
    supabase.from("sites").select("draft").eq("id", site.id).single(),
    supabase.from("domains").select("hostname").eq("site_id", site.id),
  ]);
  const all = (rows ?? []) as VisitRow[];
  const cut = start.toISOString();
  const own = [siteAddress(site.slug), siteHost(site.external), ...(domains ?? []).map((d) => d.hostname as string)].filter((h) => h && !h.startsWith("/"));
  const now = summarise(all.filter((r) => r.created_at >= cut), start, days, own);
  const before = summarise(all.filter((r) => r.created_at < cut), prevStart, days, own);
  const live = site.status === "published";

  const doc = normalizeDoc(siteRow?.draft);
  const titles = Object.fromEntries(doc.pages.map((p) => [p.slug, p.slug === "" ? "Home page" : p.title]));

  // Nothing at all in this period.
  if (now.views === 0 && now.messages === 0) {
    return (
      <div className="animate-fade-up">
        {header}
        <div className="rounded-2xl bg-panel px-6 py-14 text-center shadow-card">
          <span className="mx-auto flex size-12 items-center justify-center rounded-2xl bg-accent-soft text-accent"><Users className="size-5" /></span>
          <p className="mt-4 text-[16px] font-semibold">{live ? `No visitors in the last ${days} days yet` : site.external ? `Add the install code to ${siteHost(site.external)}` : "Your website isn't live yet"}</p>
          <p className="mx-auto mt-1.5 max-w-md text-[14px] text-ink-3">
            {live ? "Share your link on social media, in emails and on Google so people can find you. Visits show up here within a minute." : site.external ? "Once the code is on your website, every visit is counted here, without cookies, so you don't need a cookie banner." : "Publish it and every visit will be counted here, without cookies, so you don't need a cookie banner."}
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-2">
            {live
              ? <a href={site.external ?? siteHref(site.slug)} target="_blank" rel="noopener" className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-ink px-4 text-[13.5px] font-semibold text-on-ink">Open my website<ArrowUpRight className="size-4" /></a>
              : site.external
                ? <Link href={`/app/connect/${site.id}`} className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-ink px-4 text-[13.5px] font-semibold text-on-ink">Get the install code<ArrowRight className="size-4" /></Link>
                : <Link href={`/app/edit/${site.id}`} className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-ink px-4 text-[13.5px] font-semibold text-on-ink">Open the editor to publish<ArrowRight className="size-4" /></Link>}
            {live && days < 90 && <Link href="/app/analytics?days=90" className="inline-flex h-10 items-center rounded-xl px-4 text-[13.5px] font-medium text-ink-2 hover:bg-soft">Look at the last 90 days</Link>}
          </div>
        </div>
      </div>
    );
  }

  const topSource = now.sources[0];
  const topPage = now.pages[0];
  const visitorChange = change(now.visitors, before.visitors);
  const fromSearch = searchVisitors(now);
  const sourceTotal = now.sources.reduce((n, s) => n + s.visitors, 0);
  const shownSources: Source[] = now.sources.slice(0, 5);
  const otherSources = now.sources.slice(5).reduce((n, s) => n + s.visitors, 0);
  const deviceTotal = now.devices.phone + now.devices.computer + now.devices.tablet;
  const best = now.daily.reduce((a, b) => (b[1] > a[1] ? b : a), now.daily[0]);

  // The whole picture in a sentence or two, from the real numbers.
  const trend = visitorChange === null ? "" : visitorChange > 0 ? `, ${visitorChange}% more than the ${days} days before` : visitorChange < 0 ? `, ${Math.abs(visitorChange)}% fewer than the ${days} days before` : ", the same as the period before";
  const how = topSource ? (topSource.kind === "direct" ? "Most typed in your address or used a bookmark" : `Most found you through ${topSource.name}`) : "";
  const page = !topPage ? "" : topPage.path === "/" ? "your home page was viewed most" : `the most viewed page was ${pageName(topPage.path, titles)}`;

  return (
    <div className="animate-fade-up">
      {header}

      {/* In plain words */}
      <section className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-accent-soft/70 to-panel p-5 shadow-card ring-1 ring-inset ring-accent/10 sm:p-6">
        <p className="text-[12px] font-semibold uppercase tracking-[0.1em] text-accent">{`The last ${days} days`}</p>
        <p className="mt-2 max-w-3xl text-[17px] leading-relaxed text-ink sm:text-[18px]">
          {`${people(now.visitors)} visited ${site.name}${trend}.`}
          {how && ` ${how}${page ? `, and ${page}` : ""}.`}
          {now.messages > 0 && ` ${now.messages === 1 ? "1 person sent you a message" : `${nf(now.messages)} people sent you a message`} through your contact form.`}
        </p>
      </section>

      {/* Three numbers that matter */}
      <div className="mt-5 grid gap-3 sm:grid-cols-3 sm:gap-4">
        <Tile icon={Users} label="Visitors" value={now.visitors} meaning="People who came to your website" pct={visitorChange} days={days} />
        <Tile icon={Eye} label="Pages viewed" value={now.views} meaning={now.visitors ? `About ${Math.max(1, Math.round((now.views / now.visitors) * 10) / 10)} pages per visitor` : "Every page someone opened"} pct={change(now.views, before.views)} days={days} />
        <Tile icon={Mail} label="Messages" value={now.messages} meaning="Sent through your contact form" pct={change(now.messages, before.messages)} days={days} />
      </div>

      {/* Over time */}
      <section className="mt-5 rounded-2xl bg-panel p-5 shadow-card sm:p-6">
        <div className="mb-5 flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-[15px] font-semibold tracking-[-0.01em]">Visitors per day</h2>
          {best[1] > 0 && <p className="text-[12.5px] text-ink-3">{`Busiest day: ${new Date(`${best[0]}T12:00:00Z`).toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" })} (${people(best[1])})`}</p>}
        </div>
        <VisitorsChart data={now.daily} />
      </section>

      {/* Where from, what they read, what they used */}
      <div className="mt-5 grid gap-5 lg:grid-cols-3">
        <Section title="How people found you" hint={fromSearch ? `${people(fromSearch)} came from search engines like Google` : "No visitors from search engines yet"}>
          <Ranked total={sourceTotal} rows={[
            ...shownSources.map((s) => { const I = KIND_ICON[s.kind]; return { key: s.name, label: <span className="inline-flex items-center gap-2"><I className="size-3.5 shrink-0 text-ink-3" />{s.name}</span>, n: s.visitors }; }),
            ...(otherSources ? [{ key: "other", label: "Other websites", n: otherSources }] : []),
          ]} />
        </Section>

        <Section title="Most viewed pages">
          <Ranked total={now.views} rows={now.pages.slice(0, 5).map((p) => ({ key: p.path, label: pageName(p.path, titles), sub: p.path === "/" ? undefined : p.path, n: p.views }))} />
        </Section>

        <Section title="What they used">
          <Ranked total={deviceTotal} rows={[
            { key: "phone", label: <span className="inline-flex items-center gap-2"><Smartphone className="size-3.5 text-ink-3" />Phone</span>, n: now.devices.phone },
            { key: "computer", label: <span className="inline-flex items-center gap-2"><Monitor className="size-3.5 text-ink-3" />Computer</span>, n: now.devices.computer },
            { key: "tablet", label: <span className="inline-flex items-center gap-2"><Tablet className="size-3.5 text-ink-3" />Tablet</span>, n: now.devices.tablet },
          ].filter((r) => r.n > 0)} />
          {deviceTotal > 0 && now.devices.phone / deviceTotal >= 0.5 && (
            <p className="mt-4 rounded-xl bg-soft px-3 py-2 text-[12.5px] text-ink-2">Most visitors use a phone, so check how your website looks on one.</p>
          )}
        </Section>
      </div>

      <p className="mt-6 flex items-start justify-center gap-1.5 text-center text-[12px] leading-relaxed text-ink-3">
        <Info className="mt-0.5 size-3.5 shrink-0" />
        <span>Each visitor is counted once a day, without cookies, so you don&apos;t need a cookie banner. Search bots are left out.{now.clicks > 0 ? ` Visitors also clicked your buttons ${nf(now.clicks)} times.` : ""}</span>
      </p>
    </div>
  );
}
