"use client";

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight, CalendarRange, CheckCheck, Crown, ExternalLink, History, Lightbulb, Loader2, Sparkles, TrendingUp, Wand2 } from "lucide-react";
import { EmployeeAvatar } from "@/components/employees/EmployeeAvatar";
import { AI_TEAM_PLAN, EMPLOYEES, TEAM, employeeById, type SocialResult } from "@/lib/employees/roster";
import { FORMAT_LABEL, SOCIAL_PLATFORMS, fromLegacy, isPlan, learnFrom, type BrandKit, type ReviewQuote, type SocialIdea, type SocialPiece, type SocialPlan, type SocialPlatform, type SocialTrend, type TrendReport } from "@/lib/employees/social";
import type { WorkRow } from "@/lib/employees/briefing";
import { PieceCard } from "./PieceCard";
import { AutoComingSoon, PhotoLibrary, ReadyQueue, ReviewPicks, WhatWorks } from "./StudioExtras";
import type { SocialPhoto } from "@/app/actions/social";
import { cn, formatDateTime } from "@/lib/utils";
import { POINTS_ON } from "@/lib/features";

type Props = {
  kit: BrandKit | null;
  /** What Ziggy would make, shown to people who don't have the Business plan yet. */
  preview: SocialPlan | null;
  work: WorkRow[];
  locked: boolean; guest: boolean; canEdit: boolean;
  /** Whether live AI is switched on for Ghozio. */
  live: boolean;
  siteId: string | null; workspaceId: string;
  /** Photos the owner added, in the order the brand kit uses. */
  photos: SocialPhoto[];
  /** Approved 4 and 5 star reviews Ziggy may quote. */
  reviews: ReviewQuote[];
};
type Open = { plan: SocialPlan; workId: string | null; base: string; live: boolean; fallback?: boolean };
type Busy = "" | "week" | "one" | "ideas" | "trends";

const isTrends = (v: unknown): v is TrendReport => !!v && typeof v === "object" && (v as TrendReport).kind === "trends";
const isLegacy = (v: unknown): v is SocialResult => !!v && typeof v === "object" && Array.isArray((v as SocialResult).posts);

const STEPS: Record<Exclude<Busy, "">, string[]> = {
  week: ["Reading your website…", "Getting to know your customers…", "Planning a week that mixes videos, carousels and posts…", "Writing scroll-stopping hooks…", "Writing your captions and hashtags…", "Designing everything in your brand colours…"],
  one: ["Reading your website…", "Picking the best format…", "Writing a scroll-stopping hook…", "Designing it in your brand colours…"],
  ideas: ["Thinking about your business…", "Looking for fresh angles…", "Picking ideas that are easy to film…"],
  trends: ["Searching the web for what's working now…", "Reading what's trending on social media…", "Checking which trends suit your business…", "Turning trends into ideas for you…"],
};

function dayLabel(base: string, day: number) {
  const d = new Date(new Date(base).getTime() + day * 86_400_000);
  return d.toLocaleDateString(undefined, { weekday: "long", day: "numeric", month: "short" });
}

export function SocialStudio(props: Props) {
  const e = employeeById("social")!;
  const jobs = EMPLOYEES.filter((j) => j.member === e.member);
  const grad = `linear-gradient(180deg, ${e.colors.from}, ${e.colors.to})`;
  const [tab, setTab] = useState<"studio" | "history">("studio");
  const [work, setWork] = useState(props.work);
  const [open, setOpen] = useState<Open | null>(() => {
    if (props.locked && props.preview) return { plan: props.preview, workId: null, base: new Date().toISOString(), live: false };
    const last = props.work.find((w) => isPlan(w.result));
    return last ? { plan: last.result as unknown as SocialPlan, workId: last.id, base: last.created_at, live: last.live } : null;
  });
  const [topic, setTopic] = useState("");
  const [platforms, setPlatforms] = useState<SocialPlatform[]>(["instagram", "facebook", "tiktok"]);
  const [busy, setBusy] = useState<Busy>("");
  const [step, setStep] = useState(0);
  const [error, setError] = useState("");
  const [ideas, setIdeas] = useState<{ list: SocialIdea[]; live: boolean } | null>(null);
  const [trends, setTrends] = useState<TrendReport | null>(() => {
    const t = props.work.find((w) => isTrends(w.result));
    return t && Date.now() - new Date(t.created_at).getTime() < 7 * 86_400_000 ? (t.result as unknown as TrendReport) : null;
  });
  const [made, setMade] = useState(0);
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const results = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!busy) return;
    const t = setInterval(() => setStep((n) => Math.min(n + 1, STEPS[busy].length - 1)), 2600);
    return () => clearInterval(t);
  }, [busy]);

  // The owner's photos sit after the website's in the brand kit, so a photo's number is stable.
  const [photos, setPhotos] = useState(props.photos);
  const base = props.kit;
  const siteCount = base ? base.photos.length - (base.owned ?? 0) : 0;
  const urls = photos.map((p) => p.url).join("\n");
  const kit = useMemo<BrandKit | null>(() => {
    if (!base) return null;
    const own = urls ? urls.split("\n") : [];
    return { ...base, photos: [...base.photos.slice(0, siteCount), ...own], owned: own.length };
  }, [base, siteCount, urls]);
  const learn = useMemo(() => learnFrom([open?.plan, ...work.map((w) => w.result)]), [open, work]);
  const blocked = props.locked || !props.canEdit || !kit;

  async function call(body: Record<string, unknown>) {
    const res = await fetch("/api/employees/social", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ platforms, ...body }) });
    const j = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(j.error || "Something went wrong. Please try again.");
    return j;
  }

  async function makePlan(days: 1 | 7, extra: { topic?: string; trend?: SocialTrend; photo?: number; review?: number } = {}) {
    if (blocked || busy) return;
    setBusy(days === 1 ? "one" : "week"); setStep(0); setError("");
    try {
      const j = await call({ action: "plan", days, topic: extra.topic ?? topic, trend: extra.trend ?? null, photo: extra.photo ?? null, review: extra.review ?? null });
      const now = new Date().toISOString();
      setOpen({ plan: j.plan, workId: j.workId, base: now, live: !!j.live, fallback: !!j.fallback });
      setMade((n) => n + 1);
      if (j.workId) setWork((w) => [{ id: j.workId, site_id: "", employee: "social", source: null, source_id: null, title: j.plan.title, result: j.plan, live: !!j.live, status: "ready" as const, created_at: now }, ...w]);
      setTimeout(() => results.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 80);
    } catch (err) { setError(err instanceof Error ? err.message : "Something went wrong."); }
    finally { setBusy(""); }
  }

  async function getIdeas() {
    if (blocked || busy) return;
    setBusy("ideas"); setStep(0); setError("");
    try { const j = await call({ action: "ideas", topic }); setIdeas({ list: j.ideas, live: !!j.live }); }
    catch (err) { setError(err instanceof Error ? err.message : "Something went wrong."); }
    finally { setBusy(""); }
  }

  async function getTrends() {
    if (blocked || busy) return;
    setBusy("trends"); setStep(0); setError("");
    try {
      const j = await call({ action: "trends" });
      setTrends(j.report);
      if (j.workId) setWork((w) => [{ id: j.workId, site_id: "", employee: "social", source: null, source_id: null, title: "Trends", result: j.report, live: true, status: "ready" as const, created_at: new Date().toISOString() }, ...w]);
    } catch (err) { setError(err instanceof Error ? err.message : "Something went wrong."); }
    finally { setBusy(""); }
  }

  /** Changes to the open plan are kept (saved a moment after the owner stops typing). */
  function update(fn: (p: SocialPlan) => SocialPlan) {
    setOpen((o) => {
      if (!o) return o;
      const plan = fn(o.plan);
      if (o.workId && !props.locked) {
        if (saveTimer.current) clearTimeout(saveTimer.current);
        const workId = o.workId;
        saveTimer.current = setTimeout(() => {
          fetch("/api/employees/social", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ action: "save", workId, plan }) }).catch(() => {});
          setWork((w) => w.map((x) => (x.id === workId ? { ...x, result: plan as unknown as WorkRow["result"] } : x)));
        }, 900);
      }
      return { ...o, plan };
    });
  }

  async function remix(piece: SocialPiece, ask: string): Promise<string | null> {
    try {
      const j = await call({ action: "remix", piece, ask });
      update((pl) => ({ ...pl, pieces: pl.pieces.map((x) => (x.id === piece.id ? { ...j.piece, ...(x.status === "approved" ? { status: "approved" } : {}) } : x)) }));
      return null;
    } catch (err) { return err instanceof Error ? err.message : "Couldn't rewrite it."; }
  }

  const say = error || (busy ? STEPS[busy][step] : made ? (open?.fallback ? "Live AI had a hiccup, so I made these from your website. Edit anything you like." : "Ta-da! Press play on the videos, flip through the carousels, then download what you love.") : props.locked && kit ? "Here's a taste of what I'd post for you, designed from your own website." : e.hello);
  const history = work.filter((w) => isPlan(w.result) || isTrends(w.result) || isLegacy(w.result));
  const toggle = (p: SocialPlatform) => setPlatforms((ps) => (ps.includes(p) ? (ps.length > 1 ? ps.filter((x) => x !== p) : ps) : [...ps, p]));

  return (
    <div className="animate-fade-up">
      <Link href="/app/employees" className="mb-4 inline-flex items-center gap-1.5 text-[13px] font-medium text-ink-3 hover:text-ink"><ArrowLeft className="size-4" />AI team</Link>

      {/* Ziggy and the one big button */}
      <section className="relative overflow-hidden rounded-[28px] p-5 ring-1 ring-line sm:p-7" style={{ background: `radial-gradient(120% 140% at 0% 0%, ${e.colors.soft}, var(--color-panel, #fff) 60%)` }}>
        <div aria-hidden className="pointer-events-none absolute -end-16 -top-20 size-72 rounded-full blur-3xl" style={{ background: `${e.colors.from}33` }} />
        <div className="relative flex flex-col gap-5 lg:flex-row lg:items-start">
          <div className="flex shrink-0 items-center gap-4 lg:w-72 lg:flex-col lg:items-start">
            <EmployeeAvatar id={e.member} mood={busy ? "working" : made ? "happy" : "idle"} className="size-24 sm:size-32" />
            <div>
              <p className="text-[12.5px] font-semibold uppercase tracking-[0.1em]" style={{ color: e.colors.rim }}>{e.role}</p>
              <h1 className="text-[1.9rem] font-semibold leading-tight tracking-[-0.035em]">{e.name}</h1>
              <p className="text-[14px] italic text-ink-2">“{e.catchphrase}”</p>
            </div>
          </div>
          <div className="min-w-0 flex-1">
            <div role="status" aria-live="polite" className={cn("inline-flex max-w-2xl items-start gap-2 rounded-2xl rounded-ss-sm px-4 py-2.5 text-[15px] leading-snug shadow-card ring-1", error ? "bg-red-50 text-red-800 ring-red-200" : "bg-panel ring-line")}>
              {busy && <span className="mt-1.5 inline-flex shrink-0 gap-1">{[0, 1, 2].map((i) => <span key={i} className="size-1.5 animate-bounce rounded-full" style={{ background: e.colors.rim, animationDelay: `${i * 0.15}s` }} />)}</span>}
              <span>{say}</span>
            </div>

            {!props.locked && kit && (
              <div className="mt-4 rounded-[22px] bg-panel/90 p-4 shadow-card ring-1 ring-line backdrop-blur sm:p-5">
                <label htmlFor="zig-topic" className="text-[13.5px] font-semibold">Anything to focus on? <span className="font-normal text-ink-3">(optional)</span></label>
                <textarea id="zig-topic" value={topic} onChange={(ev) => setTopic(ev.target.value)} maxLength={800} rows={2}
                  placeholder="e.g. our new autumn menu, a Saturday open day, or just leave it to me"
                  className="mt-1.5 w-full resize-none rounded-xl border border-line bg-panel px-3.5 py-2.5 text-[15px] outline-none transition placeholder:text-ink-3/70 focus:border-accent focus:ring-4 focus:ring-accent/10" />
                <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                  <span className="me-1 text-[12.5px] text-ink-3">For</span>
                  {SOCIAL_PLATFORMS.map((p) => (
                    <button key={p.value} type="button" onClick={() => toggle(p.value)} aria-pressed={platforms.includes(p.value)}
                      className={cn("rounded-full px-3 py-1 text-[12.5px] font-semibold ring-1 transition", platforms.includes(p.value) ? "bg-ink text-white ring-ink" : "bg-panel text-ink-2 ring-line hover:text-ink")}>{p.label}</button>
                  ))}
                </div>
                <div className="mt-4 flex flex-wrap gap-2">
                  <button type="button" onClick={() => makePlan(7)} disabled={!!busy || !props.canEdit}
                    className="inline-flex items-center gap-2 rounded-full px-6 py-3 text-[15.5px] font-semibold text-white shadow-lg transition hover:brightness-105 disabled:opacity-60" style={{ background: grad }}>
                    {busy === "week" ? <Loader2 className="size-5 animate-spin" /> : <Sparkles className="size-5" />}Make my week
                  </button>
                  <button type="button" onClick={() => makePlan(1)} disabled={!!busy || !props.canEdit}
                    className="inline-flex items-center gap-2 rounded-full bg-soft px-4 py-3 text-[14.5px] font-semibold text-ink transition hover:bg-black/[.06] disabled:opacity-60">
                    {busy === "one" ? <Loader2 className="size-4 animate-spin" /> : <Wand2 className="size-4" />}Just one post
                  </button>
                </div>
                <p className="mt-2.5 text-[12.5px] text-ink-3">7 days of posts, carousels, stories and short videos, designed in your brand. Nothing is posted without you.</p>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Tabs and teammates */}
      <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex gap-1 rounded-full bg-soft p-1">
          <Tab on={tab === "studio"} onClick={() => setTab("studio")} color={e.colors.face}><Sparkles className="size-4" />Studio</Tab>
          <Tab on={tab === "history"} onClick={() => setTab("history")} color={e.colors.face}><History className="size-4" />History{history.length ? ` (${history.length})` : ""}</Tab>
        </div>
        {jobs.length > 1 && (
          <div className="inline-flex gap-1 rounded-full bg-soft p-1">
            {jobs.map((j) => (
              <Link key={j.id} href={`/app/employees/${j.id}`} aria-current={j.id === e.id ? "page" : undefined}
                className={cn("rounded-full px-3.5 py-1.5 text-[13.5px] font-semibold transition", j.id === e.id ? "bg-panel shadow-card" : "text-ink-3 hover:text-ink")}
                style={j.id === e.id ? { color: e.colors.rim } : undefined}>{j.label}</Link>
            ))}
          </div>
        )}
        <div className="-mx-1 flex max-w-full items-center gap-1 overflow-x-auto px-1 py-1">
          {TEAM.map((m) => (
            <Link key={m.id} href={m.jobs[0] ? `/app/employees/${m.jobs[0]}` : "/app/workflows"} aria-label={`${m.name}, ${m.title}`} title={m.name}
              className={cn("flex size-10 shrink-0 items-center justify-center rounded-xl transition", m.id === e.member ? "bg-panel shadow-card ring-1 ring-line" : "opacity-60 hover:opacity-100")}>
              <EmployeeAvatar id={m.id} still className="size-8" />
            </Link>
          ))}
        </div>
      </div>

      {!kit ? (
        <Box className="mt-4 p-8 text-center">
          <p className="text-[16px] font-semibold">I learn your business from your website.</p>
          <p className="mt-1 text-[14px] text-ink-3">Create one first (it only takes a minute), then come back and I&apos;ll plan your social media.</p>
          <Link href="/app/create" className="mt-4 inline-flex rounded-full px-4 py-2 text-[14px] font-semibold text-white" style={{ background: grad }}>Create a website</Link>
        </Box>
      ) : tab === "history" ? (
        <HistoryList rows={history} onOpen={(w) => {
          if (isTrends(w.result)) setTrends(w.result as unknown as TrendReport);
          else setOpen({ plan: isLegacy(w.result) ? fromLegacy(w.result) : (w.result as unknown as SocialPlan), workId: isLegacy(w.result) ? null : w.id, base: w.created_at, live: w.live });
          setTab("studio");
        }} />
      ) : (
        <div className="mt-4 space-y-5">
          {props.locked && (
            <Box className="relative overflow-hidden p-6 sm:flex sm:items-center sm:gap-5">
              <div aria-hidden className="pointer-events-none absolute -start-10 -top-24 size-64 rounded-full blur-3xl" style={{ background: `${e.colors.from}33` }} />
              <div className="relative flex-1">
                <p className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[12px] font-semibold" style={{ background: e.colors.soft, color: e.colors.face }}><Crown className="size-3.5" />{`${AI_TEAM_PLAN} plan`}</p>
                <p className="mt-2 text-[17px] font-semibold">This is a preview I made from your website.</p>
                <p className="mt-1 max-w-xl text-[14px] text-ink-3">{`On the ${AI_TEAM_PLAN} plan I write a fresh week whenever you ask, find what's trending, rewrite anything in a click, and you can download every image and video.`}</p>
              </div>
              <div className="relative mt-4 flex flex-wrap gap-2 sm:mt-0">
                <Link href="/app/billing#plans" className="inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-[14px] font-semibold text-white" style={{ background: grad }}>{`See the ${AI_TEAM_PLAN} plan`}</Link>
                {POINTS_ON && !props.guest && <Link href="/app/rewards" className="inline-flex items-center gap-1.5 rounded-full bg-soft px-4 py-2 text-[14px] font-semibold text-ink hover:bg-black/[.06]">Upgrade with Ghozio Points</Link>}
              </div>
            </Box>
          )}

          {/* The plan */}
          {open && (
            <div ref={results} className="scroll-mt-4">
              <div className="mb-3 flex flex-wrap items-end justify-between gap-2">
                <div>
                  <h2 className="flex items-center gap-2 text-[1.35rem] font-semibold tracking-[-0.02em]"><CalendarRange className="size-5" style={{ color: e.colors.rim }} />{open.plan.title}</h2>
                  {open.plan.summary && <p className="mt-0.5 max-w-3xl text-[14px] text-ink-3">{open.plan.summary}</p>}
                </div>
                {!props.locked && open.workId && props.canEdit && open.plan.pieces.some((p) => !p.status || p.status === "draft") && (
                  <button type="button" onClick={() => update((pl) => ({ ...pl, pieces: pl.pieces.map((x) => (!x.status || x.status === "draft" ? { ...x, status: "approved" } : x)) }))}
                    className="inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[13px] font-semibold text-white" style={{ background: e.colors.rim }}><CheckCheck className="size-4" />Approve all</button>
                )}
                {!props.locked && (
                  <span className={cn("rounded-full px-2.5 py-1 text-[12px] font-semibold", open.live ? "bg-emerald-50 text-emerald-800" : "bg-soft text-ink-3")}>
                    {open.live ? "Written by live AI" : "Made from your website (template)"}
                  </span>
                )}
              </div>
              {!props.locked && (
                <ReadyQueue e={e} pieces={open.plan.pieces.filter((p) => p.status === "approved")} label={(p) => dayLabel(open.base, p.day)}
                  onPosted={(p) => update((pl) => ({ ...pl, pieces: pl.pieces.map((x) => (x.id === p.id ? { ...x, status: "posted", postedAt: new Date().toISOString() } : x)) }))}
                  onShow={(p) => document.getElementById(`piece-${p.id}`)?.scrollIntoView({ behavior: "smooth", block: "center" })} />
              )}
              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                {open.plan.pieces.map((p, i) => (
                  <PieceCard key={p.id} e={e} kit={kit} piece={p} index={i} dayLabel={dayLabel(open.base, p.day)} locked={props.locked} canRemix={!props.locked && props.live && !!open.workId && p.status !== "posted"} canTrack={!props.locked && !!open.workId && props.canEdit}
                    onChange={(np) => update((pl) => ({ ...pl, pieces: pl.pieces.map((x) => (x.id === p.id ? np : x)) }))}
                    onRemove={() => update((pl) => ({ ...pl, pieces: pl.pieces.filter((x) => x.id !== p.id) }))}
                    onRemix={(ask) => remix(p, ask)} />
                ))}
              </div>
              {open.plan.pieces.length === 0 && <Box className="p-6 text-center text-[14px] text-ink-3">You removed everything. Press “Make my week” for a fresh plan.</Box>}
            </div>
          )}

          {/* The owner's photos and reviews, and what has worked */}
          {!props.locked && props.siteId && (
            <>
              <PhotoLibrary e={e} siteId={props.siteId} workspaceId={props.workspaceId} photos={photos} setPhotos={setPhotos} firstIndex={siteCount}
                busy={!!busy} canEdit={props.canEdit} onMake={(photo) => makePlan(1, { photo })} />
              <div className="grid gap-4 lg:grid-cols-2">
                <ReviewPicks e={e} reviews={props.reviews} busy={!!busy} canEdit={props.canEdit} onMake={(review) => makePlan(1, { review })} />
                <WhatWorks e={e} learn={learn} />
              </div>
            </>
          )}

          {/* Ideas and trends */}
          {!props.locked && (
            <div className="grid gap-4 lg:grid-cols-2">
              <Box className="p-5">
                <div className="flex items-start gap-3">
                  <span className="flex size-10 shrink-0 items-center justify-center rounded-xl" style={{ background: e.colors.soft, color: e.colors.face }}><Lightbulb className="size-5" /></span>
                  <div className="flex-1">
                    <h2 className="text-[16px] font-semibold">Ideas</h2>
                    <p className="text-[13.5px] text-ink-3">Fresh things to post, easy to film or photograph on your phone.</p>
                  </div>
                  <button type="button" onClick={getIdeas} disabled={!!busy || !props.canEdit} className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-soft px-3.5 py-2 text-[13px] font-semibold hover:bg-black/[.06] disabled:opacity-60">
                    {busy === "ideas" ? <Loader2 className="size-4 animate-spin" /> : <Sparkles className="size-4" />}{ideas ? "More ideas" : "Give me ideas"}
                  </button>
                </div>
                {ideas && (
                  <ul className="mt-4 divide-y divide-line">
                    {ideas.list.map((it) => (
                      <li key={it.title} className="flex items-start gap-3 py-3">
                        <div className="min-w-0 flex-1">
                          <p className="text-[14px] font-semibold">{it.title} <span className="ms-1 rounded-full bg-soft px-2 py-0.5 text-[11px] font-medium text-ink-3">{FORMAT_LABEL[it.format]}</span></p>
                          <p className="mt-0.5 text-[13px] text-ink-3">{it.angle}</p>
                        </div>
                        <button type="button" onClick={() => makePlan(1, { topic: `${it.title}. ${it.angle} (as a ${FORMAT_LABEL[it.format].toLowerCase()})` })} disabled={!!busy}
                          className="inline-flex shrink-0 items-center gap-1 rounded-full px-3 py-1.5 text-[12.5px] font-semibold text-white disabled:opacity-60" style={{ background: e.colors.rim }}>Make it<ArrowRight className="size-3.5" /></button>
                      </li>
                    ))}
                  </ul>
                )}
              </Box>

              <Box className="p-5">
                <div className="flex items-start gap-3">
                  <span className="flex size-10 shrink-0 items-center justify-center rounded-xl" style={{ background: e.colors.soft, color: e.colors.face }}><TrendingUp className="size-5" /></span>
                  <div className="flex-1">
                    <h2 className="text-[16px] font-semibold">What&apos;s trending</h2>
                    <p className="text-[13.5px] text-ink-3">I search the web for what&apos;s working on social media right now, and how you could use it.</p>
                  </div>
                  <button type="button" onClick={getTrends} disabled={!!busy || !props.canEdit || !props.live} className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-soft px-3.5 py-2 text-[13px] font-semibold hover:bg-black/[.06] disabled:opacity-60">
                    {busy === "trends" ? <Loader2 className="size-4 animate-spin" /> : <TrendingUp className="size-4" />}{trends ? "Search again" : "Find what's trending"}
                  </button>
                </div>
                {!props.live && <p className="mt-3 rounded-xl bg-soft px-3 py-2 text-[12.5px] text-ink-3">Trend search needs live AI, which isn&apos;t switched on for Ghozio yet.</p>}
                {props.live && !trends && <p className="mt-3 text-[12.5px] text-ink-3">Each search uses a little of your monthly AI allowance, so I only search when you ask.</p>}
                {trends && (
                  <>
                    <p className="mt-3 text-[12px] text-ink-3">{`Searched ${formatDateTime(trends.searchedAt)}`}</p>
                    <ul className="mt-1 divide-y divide-line">
                      {trends.trends.map((t) => (
                        <li key={t.title} className="py-3">
                          <p className="text-[14px] font-semibold">{t.title} <span className="ms-1 rounded-full bg-soft px-2 py-0.5 text-[11px] font-medium text-ink-3">{FORMAT_LABEL[t.format]}</span></p>
                          <p className="mt-0.5 text-[13px] text-ink-3">{t.what}</p>
                          <p className="mt-1.5 text-[13px]"><span className="font-semibold" style={{ color: e.colors.rim }}>For you: </span>{t.idea}</p>
                          <button type="button" onClick={() => makePlan(1, { trend: t })} disabled={!!busy}
                            className="mt-2 inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-[12.5px] font-semibold text-white disabled:opacity-60" style={{ background: e.colors.rim }}>Make a post from this<ArrowRight className="size-3.5" /></button>
                        </li>
                      ))}
                    </ul>
                    {trends.sources.length > 0 && (
                      <details className="mt-2 text-[12.5px]">
                        <summary className="cursor-pointer font-semibold text-ink-2">{`Sources (${trends.sources.length})`}</summary>
                        <ul className="mt-2 space-y-1">
                          {trends.sources.map((s) => (
                            <li key={s.url}><a href={s.url} target="_blank" rel="noopener noreferrer nofollow" className="inline-flex items-center gap-1 text-ink-3 underline-offset-2 hover:text-ink hover:underline"><ExternalLink className="size-3" />{s.title || new URL(s.url).hostname}</a></li>
                          ))}
                        </ul>
                      </details>
                    )}
                  </>
                )}
              </Box>
            </div>
          )}
          {!props.locked && <AutoComingSoon />}
        </div>
      )}
    </div>
  );
}

function HistoryList({ rows, onOpen }: { rows: WorkRow[]; onOpen: (w: WorkRow) => void }) {
  if (!rows.length) return (
    <Box className="mt-4 p-8 text-center">
      <p className="text-[15px] font-semibold">Nothing here yet</p>
      <p className="mt-1 text-[13.5px] text-ink-3">Every plan and trend search I make for you is kept here, so you can come back to it any time.</p>
    </Box>
  );
  return (
    <Box className="mt-4 divide-y divide-line">
      {rows.map((w) => {
        const r = w.result as unknown;
        const count = isPlan(r) ? r.pieces.length : isLegacy(r) ? r.posts.length : 0;
        return (
          <button key={w.id} type="button" onClick={() => onOpen(w)} className="flex w-full items-center gap-3 px-5 py-3.5 text-start hover:bg-soft/60">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-soft">{isTrends(r) ? <TrendingUp className="size-4" /> : <CalendarRange className="size-4" />}</span>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-[14px] font-semibold">{isTrends(r) ? "What's trending" : w.title || "Posts"}</span>
              <span className="block text-[12.5px] text-ink-3">{formatDateTime(w.created_at)}{count ? ` · ${count === 1 ? "1 piece" : `${count} pieces`}` : ""}</span>
            </span>
            <ArrowRight className="size-4 text-ink-3" />
          </button>
        );
      })}
    </Box>
  );
}

function Box({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn("rounded-[22px] bg-panel shadow-card ring-1 ring-line", className)}>{children}</div>;
}

function Tab({ on, onClick, color, children }: { on: boolean; onClick: () => void; color: string; children: ReactNode }) {
  return (
    <button type="button" onClick={onClick} aria-pressed={on}
      className={cn("inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-[13.5px] transition", on ? "bg-panel font-semibold shadow-sm" : "text-ink-2 hover:text-ink")}
      style={on ? { color } : undefined}>{children}</button>
  );
}
