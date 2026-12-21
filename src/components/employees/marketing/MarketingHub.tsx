"use client";

import { useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight, Binoculars, Mail, Sparkles, Check, Crown, ExternalLink, MapPin, Megaphone, MessageSquareHeart, Search, Share2, Star, X } from "lucide-react";
import { EmployeeAvatar } from "@/components/employees/EmployeeAvatar";
import { Copy, Stars } from "@/components/employees/Results";
import { EmployeeDesk } from "@/app/app/employees/[id]/EmployeeDesk";
import { AI_TEAM_PLAN, employeeById, memberById, type Employee } from "@/lib/employees/roster";
import { setQuery } from "@/lib/url-state";
import { reviewAsk, type LocalCheck, type MarketingArea, type ReviewStats } from "@/lib/employees/marketing";
import type { DeskReview, SiteScore, WorkRow } from "@/lib/employees/briefing";
import { POINTS_ON } from "@/lib/features";
import { cn } from "@/lib/utils";

type Props = {
  site: { id: string; name: string; live: boolean } | null;
  business: string;
  /** The live website's address, or "" while it isn't published. */
  url: string;
  checks: LocalCheck[];
  stats: ReviewStats;
  reviews: DeskReview[];
  reviewsOn: boolean;
  scores: SiteScore[];
  work: { ads: WorkRow[]; competitors: WorkRow[]; seo: WorkRow[] };
  canEdit: boolean;
  locked: boolean;
  guest: boolean;
  initialTab?: string;
};

/** Ace's six jobs, in the order a small business usually needs them. */
const AREAS: { id: MarketingArea; label: string; desc: string; icon: ReactNode }[] = [
  { id: "seo", label: "Get found online", desc: "Step-by-step help to show up in Google.", icon: <Search /> },
  { id: "reach", label: "Grow your reach", desc: "Posts and emails that build a following.", icon: <Sparkles /> },
  { id: "reviews", label: "Build brand trust", desc: "Get more five-star reviews and reply to every one.", icon: <Star /> },
  { id: "ads", label: "Create powerful ads", desc: "Google ads that reach the right people.", icon: <Megaphone /> },
  { id: "local", label: "Be a local hero", desc: "Get picked by customers nearby.", icon: <MapPin /> },
  { id: "competitors", label: "Track your competitors", desc: "See how you compare, and where to stand out.", icon: <Binoculars /> },
];

const daysAgo = (iso?: string) => {
  if (!iso) return "";
  const d = Math.floor((Date.now() - new Date(iso).getTime()) / 86400000);
  return d <= 0 ? "today" : d === 1 ? "yesterday" : `${d} days ago`;
};

/** Ace's page: every part of a small business's marketing, in one place. */
export function MarketingHub(props: Props) {
  const e: Employee = employeeById("ads")!;
  const ace = memberById("ace")!;
  const next = props.checks.find((c) => !c.ok);
  const areaOf = (t?: string) => (AREAS.some((a) => a.id === t) ? t as MarketingArea : next ? "local" : "seo");
  const [tab, setTabState] = useState<MarketingArea>(areaOf(props.initialTab));
  // The address keeps up, so the sidebar shows where you are; a sidebar link moves straight there.
  const setTab = (t: MarketingArea) => setTabState(t);
  useEffect(() => { setQuery("tab", tab); }, [tab]);
  const [seenTab, setSeenTab] = useState(props.initialTab);
  if (seenTab !== props.initialTab) { setSeenTab(props.initialTab); setTabState(areaOf(props.initialTab)); }
  const grad = `linear-gradient(180deg, ${e.colors.from}, ${e.colors.to})`;

  const localDone = props.checks.filter((c) => c.ok).length;
  const score = props.scores[0];
  const lastRival = props.work.competitors[0]?.created_at;
  const status: Record<MarketingArea, { text: string; ok: boolean }> = {
    local: { text: `${localDone} of ${props.checks.length} done`, ok: localDone === props.checks.length },
    reviews: props.stats.count
      ? { text: props.stats.unanswered ? `${props.stats.average} stars · ${props.stats.unanswered} to answer` : `${props.stats.average} stars from ${props.stats.count}`, ok: props.stats.count >= 5 && !props.stats.unanswered }
      : { text: "No reviews yet", ok: false },
    seo: score ? { text: `${score.score} of ${score.total} basics in place`, ok: score.score === score.total } : { text: "Not checked yet", ok: false },
    competitors: lastRival ? { text: `Checked ${daysAgo(lastRival)}`, ok: true } : { text: "Not checked yet", ok: false },
    reach: { text: "With Ziggy and Penny", ok: true },
    ads: props.work.ads.length ? { text: props.work.ads.length === 1 ? "1 set of ads written" : `${props.work.ads.length} sets of ads written`, ok: true } : { text: "No ads yet", ok: false },
  };
  const say = props.locked ? e.hello
    : !props.site ? "I learn your business from your website. Create one first, then I'll get to work."
    : next ? `Next up for you: ${next.todo}. I've shown you how below, under Be a local hero.`
    : "Your local basics are all in place. Brilliant! Let's look at your competitors or write some Google ads.";

  return (
    <div className="animate-fade-up">
      <Link href="/app/employees" className="mb-4 inline-flex items-center gap-1.5 text-[13px] font-medium text-ink-3 hover:text-ink"><ArrowLeft className="size-4" />AI team</Link>

      <section className="relative overflow-hidden rounded-[28px] p-5 ring-1 ring-line sm:p-7" style={{ background: `radial-gradient(120% 140% at 0% 0%, ${e.colors.soft}, var(--color-panel, #fff) 60%)` }}>
        <div aria-hidden className="pointer-events-none absolute -end-16 -top-20 size-64 rounded-full blur-3xl" style={{ background: `${e.colors.from}40` }} />
        <div className="relative flex flex-col gap-5 sm:flex-row sm:items-center">
          <div className="flex shrink-0 justify-center"><EmployeeAvatar id="ace" className="size-36 sm:size-40" /></div>
          <div className="min-w-0 flex-1">
            <p className="text-[12.5px] font-semibold uppercase tracking-[0.1em]" style={{ color: e.colors.rim }}>{ace.title}</p>
            <h1 className="text-[2rem] font-semibold leading-tight tracking-[-0.035em]">{ace.name}</h1>
            <p className="mt-1 text-[15px] italic text-ink-2">“{ace.catchphrase}”</p>
            <p role="status" className="mt-4 inline-flex max-w-xl rounded-2xl rounded-ss-sm bg-panel px-4 py-2.5 text-[15px] leading-snug shadow-card ring-1 ring-line">{say}</p>
          </div>
        </div>
      </section>

      {props.locked ? (
        <div className="mt-5 rounded-[24px] bg-panel p-8 text-center shadow-card ring-1 ring-line">
          <p className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[12px] font-semibold" style={{ background: e.colors.soft, color: e.colors.face }}><Crown className="size-3.5" />{`${AI_TEAM_PLAN} plan`}</p>
          <p className="mt-3 text-[18px] font-semibold">{`Ace works on the ${AI_TEAM_PLAN} plan.`}</p>
          <p className="mx-auto mt-1 max-w-md text-[14px] text-ink-3">Upgrade and Ace looks after your competitors, Google, local search, reviews and Google ads, all from what your website says.</p>
          <div className="mt-5 flex flex-wrap justify-center gap-2">
            <Link href="/app/billing#plans" className="inline-flex rounded-full px-4 py-2 text-[14px] font-semibold text-white" style={{ background: grad }}>{`See the ${AI_TEAM_PLAN} plan`}</Link>
            {POINTS_ON && !props.guest && <Link href="/app/rewards" className="inline-flex rounded-full bg-soft px-4 py-2 text-[14px] font-semibold">Upgrade with Work Office Points</Link>}
          </div>
        </div>
      ) : !props.site ? (
        <div className="mt-5 rounded-[24px] bg-panel p-8 text-center shadow-card ring-1 ring-line">
          <Link href="/app/website/new" className="inline-flex rounded-full px-4 py-2 text-[14px] font-semibold text-white" style={{ background: grad }}>Create a website</Link>
        </div>
      ) : (<>
        {/* Everything at a glance: tap one to work on it */}
        <nav aria-label="Marketing" className="mt-5 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
          {AREAS.map((a) => {
            const on = tab === a.id, st = status[a.id];
            return (
              <button key={a.id} type="button" onClick={() => setTab(a.id)} aria-pressed={on}
                className={cn("group flex items-start gap-3 rounded-2xl p-3.5 text-start ring-1 transition", on ? "ring-transparent shadow-card" : "bg-panel ring-line hover:-translate-y-0.5 hover:shadow-card")}
                style={on ? { background: e.colors.soft, boxShadow: `inset 0 0 0 2px ${e.colors.rim}` } : undefined}>
                <span className="flex size-10 shrink-0 items-center justify-center rounded-xl text-white [&>svg]:size-5" style={{ background: grad }}>{a.icon}</span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[15px] font-semibold" style={on ? { color: e.colors.face } : undefined}>{a.label}</span>
                  <span className="block text-[12.5px] leading-snug text-ink-3">{a.desc}</span>
                  <span className={cn("mt-1.5 inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11.5px] font-semibold", st.ok ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-800")}>
                    {st.ok ? <Check className="size-3" /> : <span aria-hidden className="size-1.5 rounded-full bg-amber-500" />}{st.text}
                  </span>
                </span>
              </button>
            );
          })}
        </nav>

        <div className="mt-5">
          {tab === "local" && <LocalPanel e={e} siteId={props.site.id} checks={props.checks} business={props.business} onReviews={() => setTab("reviews")} />}
          {tab === "reach" && <ReachPanel e={e} />}
          {tab === "reviews" && <ReviewsPanel e={e} siteId={props.site.id} business={props.business} url={props.url} on={props.reviewsOn} stats={props.stats} reviews={props.reviews} />}
          {tab === "competitors" && (
            <p className="mb-4 text-[13px] text-ink-3"><span className="font-semibold text-ink-2">Coming soon:</span> I&apos;ll watch for mentions of you online and track how your brand compares over time. For now, I compare your website with up to 3 competitors whenever you ask.</p>
          )}
          {(tab === "seo" || tab === "competitors" || tab === "ads") && (
            <EmployeeDesk key={tab} embed look="ace" employeeId={tab} sites={[props.site]} scores={props.scores} leads={[]} reviews={[]}
              work={props.work[tab]} duty={null} canEdit={props.canEdit} locked={false} guest={props.guest} />
          )}
        </div>
      </>)}
    </div>
  );
}

const FIX: Record<NonNullable<LocalCheck["fix"]>, (site: string) => { href: string; label: string }> = {
  editor: (s) => ({ href: `/app/edit/${s}`, label: "Add it" }),
  publish: (s) => ({ href: `/app/edit/${s}`, label: "Publish" }),
  "seo-app": (s) => ({ href: `/app/apps/seo/${s}`, label: "Switch on" }),
  "reviews-app": (s) => ({ href: `/app/apps/reviews/${s}`, label: "Switch on" }),
};

function LocalPanel({ e, siteId, checks, business, onReviews }: { e: Employee; siteId: string; checks: LocalCheck[]; business: string; onReviews: () => void }) {
  const done = checks.filter((c) => c.ok).length;
  const pct = Math.round((done / Math.max(1, checks.length)) * 100);
  return (
    <div className="grid gap-4 lg:grid-cols-[1.4fr_1fr]">
      <section className="rounded-[24px] bg-panel p-5 shadow-card ring-1 ring-line sm:p-6">
        <h2 className="text-[1.15rem] font-semibold tracking-[-0.02em]">Show up when people nearby search</h2>
        <p className="mt-0.5 text-[13.5px] text-ink-3">{`What Google needs to recommend ${business || "you"} to people near you.`}</p>
        <div className="mt-4 flex items-center gap-3">
          <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-soft" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label="Local basics done">
            <div className="h-full rounded-full transition-all" style={{ width: `${pct}%`, background: `linear-gradient(90deg, ${e.colors.from}, ${e.colors.to})` }} />
          </div>
          <span className="text-[13px] font-semibold tabular-nums">{`${done} of ${checks.length}`}</span>
        </div>
        <ul className="mt-4 divide-y divide-line">
          {[...checks].sort((a, b) => Number(a.ok) - Number(b.ok)).map((c) => {
            const fix = c.fix && !c.ok ? FIX[c.fix](siteId) : null;
            return (
              <li key={c.id} className="flex items-start gap-3 py-3">
                <span className={cn("mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full", c.ok ? "bg-emerald-500 text-white" : "bg-soft text-ink-3 ring-1 ring-line")}>
                  {c.ok ? <Check className="size-3.5" /> : <X className="size-3.5" />}
                </span>
                <div className="min-w-0 flex-1">
                  <p className={cn("text-[14.5px]", c.ok ? "text-ink-2" : "font-semibold")}>{c.label}</p>
                  {!c.ok && <p className="mt-0.5 text-[13px] leading-snug text-ink-3">{c.hint}</p>}
                </div>
                {fix && <Link href={fix.href} className="shrink-0 rounded-full px-3 py-1.5 text-[13px] font-semibold text-white" style={{ background: e.colors.rim }}>{fix.label}</Link>}
                {!c.ok && c.id === "reviews-5" && <button type="button" onClick={onReviews} className="shrink-0 rounded-full px-3 py-1.5 text-[13px] font-semibold text-white" style={{ background: e.colors.rim }}>Ask for reviews</button>}
              </li>
            );
          })}
        </ul>
      </section>

      <section className="rounded-[24px] p-5 ring-1 ring-line sm:p-6" style={{ background: e.colors.soft }}>
        <p className="flex size-10 items-center justify-center rounded-xl bg-white shadow-card"><MapPin className="size-5" style={{ color: e.colors.rim }} /></p>
        <h2 className="mt-3 text-[1.1rem] font-semibold tracking-[-0.02em]">Your free Google Business Profile</h2>
        <p className="mt-1 text-[13.5px] leading-relaxed text-ink-2">This is what puts you on Google Maps and in the map results. It&apos;s free, and the biggest single thing you can do for local search.</p>
        <ol className="mt-3 space-y-2 text-[13.5px] text-ink-2">
          {["Open Google Business Profile and sign in with your Google account.", "Search for your business, or add it, and pick your category.", "Add the same address, phone and hours as your website.", "Verify it (Google tells you how) and add a few photos."].map((s, i) => (
            <li key={s} className="flex gap-2.5"><span className="flex size-5 shrink-0 items-center justify-center rounded-full bg-white text-[11px] font-bold" style={{ color: e.colors.face }}>{i + 1}</span>{s}</li>
          ))}
        </ol>
        <a href="https://www.google.com/business/" target="_blank" rel="noopener noreferrer" className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-white px-4 py-2 text-[13.5px] font-semibold shadow-card" style={{ color: e.colors.face }}>
          Open Google Business Profile<ExternalLink className="size-3.5" />
        </a>
        <p className="mt-3 text-[12.5px] text-ink-3"><span className="font-semibold">Coming soon:</span> connect it to Work Office App, so I can keep it up to date for you.</p>
        <h3 className="mt-5 text-[14px] font-semibold">Other free listings worth having</h3>
        <p className="mt-0.5 text-[12.5px] text-ink-3">Use exactly the same name, address and phone on each one.</p>
        <ul className="mt-2 flex flex-wrap gap-1.5">
          {([["Apple Business Connect", "https://businessconnect.apple.com/"], ["Bing Places", "https://www.bingplaces.com/"], ["Facebook page", "https://www.facebook.com/pages/create"], ["Yelp", "https://biz.yelp.com/"]] as const).map(([n, href]) => (
            <li key={n}><a href={href} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 rounded-full bg-white px-3 py-1.5 text-[12.5px] font-semibold shadow-card" style={{ color: e.colors.face }}>{n}<ExternalLink className="size-3" /></a></li>
          ))}
        </ul>
        <p className="mt-3 text-[12.5px] text-ink-3"><span className="font-semibold">Coming soon:</span> listing you on many directories at once, kept in sync for you.</p>
      </section>
    </div>
  );
}

function ReachPanel({ e }: { e: Employee }) {
  const mates = [
    { id: "ziggy" as const, href: "/app/employees/social", icon: <Sparkles className="size-4" />, title: "Social media posts", text: "Ziggy plans and designs a week of posts and short videos in your brand, with a calendar of what goes out each day." , cta: "Open Ziggy's studio" },
    { id: "penny" as const, href: "/app/employees/email", icon: <Mail className="size-4" />, title: "Emails people open", text: "Penny writes newsletters, offers and emails that send themselves, to welcome, thank and win back customers.", cta: "Open Penny's desk" },
  ];
  return (
    <section className="rounded-[24px] bg-panel p-5 shadow-card ring-1 ring-line sm:p-6">
      <h2 className="text-[1.15rem] font-semibold tracking-[-0.02em]">Grow your reach</h2>
      <p className="mt-0.5 text-[13.5px] text-ink-3">Showing up often is how a following grows. I team up with Ziggy and Penny for this: they make the content, in your brand, from what your website says.</p>
      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        {mates.map((m) => (
          <Link key={m.id} href={m.href} className="group flex gap-3 rounded-2xl p-4 ring-1 ring-line transition hover:-translate-y-0.5 hover:shadow-card">
            <EmployeeAvatar id={m.id} className="size-16" />
            <span className="min-w-0">
              <span className="flex items-center gap-1.5 text-[15px] font-semibold">{m.icon}{m.title}</span>
              <span className="mt-0.5 block text-[13px] leading-snug text-ink-3">{m.text}</span>
              <span className="mt-2 inline-flex items-center gap-1 text-[13px] font-semibold" style={{ color: e.colors.rim }}>{m.cta}<ArrowRight className="size-3.5" /></span>
            </span>
          </Link>
        ))}
      </div>
    </section>
  );
}

function ReviewsPanel({ e, siteId, business, url, on, stats, reviews }: { e: Employee; siteId: string; business: string; url: string; on: boolean; stats: ReviewStats; reviews: DeskReview[] }) {
  const link = on && url ? `${url}#reviews` : "";
  const [ask, setAsk] = useState(() => reviewAsk(business, link));
  const tiles = [
    { v: stats.average != null ? String(stats.average) : "–", l: "Average rating" },
    { v: String(stats.count), l: "Reviews" },
    { v: String(stats.recent), l: "In the last 30 days" },
    { v: String(stats.unanswered), l: "Waiting for a reply" },
  ];
  return (
    <div className="grid gap-4 lg:grid-cols-[1fr_1fr]">
      <section className="rounded-[24px] bg-panel p-5 shadow-card ring-1 ring-line sm:p-6">
        <h2 className="text-[1.15rem] font-semibold tracking-[-0.02em]">Win more five-star reviews</h2>
        <p className="mt-0.5 text-[13.5px] text-ink-3">Send this to happy customers by text, WhatsApp or email. Change it however you like.</p>
        <textarea value={ask} onChange={(x) => setAsk(x.target.value)} rows={4} maxLength={600} aria-label="Message asking for a review"
          className="mt-3 w-full resize-none rounded-xl border border-line bg-soft/50 px-3.5 py-2.5 text-[14.5px] leading-relaxed outline-none focus:border-accent focus:bg-panel" />
        <div className="mt-2 flex flex-wrap gap-2">
          <Copy text={ask} label="Copy message" e={e} />
          {<button type="button" onClick={() => (typeof navigator.share === "function" ? navigator.share({ text: ask }).catch(() => {}) : navigator.clipboard.writeText(ask).catch(() => {}))} className="inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[13px] font-semibold text-white" style={{ background: e.colors.rim }}><Share2 className="size-3.5" />Send it</button>}
        </div>
        {!link && (
          <p className="mt-3 rounded-xl bg-amber-50 px-3.5 py-2.5 text-[13px] text-amber-900">
            {on ? "Publish your website to add a link where customers can leave a review." : "Switch on the Reviews app so customers can leave a review on your website, then I'll add the link."}
            {" "}<Link href={on ? `/app/edit/${siteId}` : `/app/apps/reviews/${siteId}`} className="font-semibold underline">{on ? "Publish" : "Switch on Reviews"}</Link>
          </p>
        )}
      </section>

      <section className="rounded-[24px] bg-panel p-5 shadow-card ring-1 ring-line sm:p-6">
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 lg:grid-cols-2 xl:grid-cols-4">
          {tiles.map((t) => (
            <div key={t.l} className="rounded-2xl bg-soft/70 p-3">
              <p className="text-[1.4rem] font-semibold tabular-nums tracking-[-0.02em]">{t.v}</p>
              <p className="text-[12px] text-ink-3">{t.l}</p>
            </div>
          ))}
        </div>
        {reviews.length > 0 ? (
          <ul className="mt-4 space-y-3">
            {reviews.slice(0, 3).map((r) => (
              <li key={r.id} className="rounded-2xl p-3 ring-1 ring-line">
                <div className="flex items-center justify-between gap-2"><span className="truncate text-[13.5px] font-semibold">{r.name || "Customer"}</span><Stars n={r.rating} /></div>
                <p className="mt-1 line-clamp-2 text-[13px] text-ink-2">{r.body}</p>
              </li>
            ))}
          </ul>
        ) : <p className="mt-4 text-[13.5px] text-ink-3">When customers review you on your website, they&apos;ll show up here.</p>}
        {stats.unanswered > 0 && (
          <Link href="/app/employees/review" className="mt-4 inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-[13.5px] font-semibold text-white" style={{ background: e.colors.rim }}>
            <MessageSquareHeart className="size-4" />{stats.unanswered === 1 ? "Reply to 1 review" : `Reply to ${stats.unanswered} reviews`}<ArrowRight className="size-4" />
          </Link>
        )}
      </section>
    </div>
  );
}
