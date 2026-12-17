"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight, CalendarRange, Check, Crown, ExternalLink, History, Lightbulb, Loader2, PartyPopper, Plus, Settings2, Sparkles, TrendingUp, Wand2 } from "lucide-react";
import { EmployeeAvatar } from "@/components/employees/EmployeeAvatar";
import { AI_TEAM_PLAN, employeeById, type SocialResult } from "@/lib/employees/roster";
import { FORMAT_LABEL, SOCIAL_PLATFORMS, fromLegacy, isPlan, learnFrom, planDay, type BrandKit, type ReviewQuote, type SocialIdea, type SocialPiece, type SocialPlan, type SocialPlatform, type SocialSettings, type SocialTrend, type TrendReport } from "@/lib/employees/social";
import type { WorkRow } from "@/lib/employees/briefing";
import { PieceCard } from "./PieceCard";
import { AutoComingSoon, PhotoLibrary, ReviewPicks, WhatWorks } from "./StudioExtras";
import { Sheet, TodayCard, UpgradeLink, WeekList, dayName, pickToday } from "./WeekView";
import { saveSocialSettings, type SocialPhoto } from "@/app/actions/social";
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
  settings: SocialSettings;
};
type Open = { plan: SocialPlan; workId: string | null; base: string; live: boolean; fallback?: boolean };
type Busy = "" | "week" | "one" | "ideas" | "trends";
type Panel = "" | "piece" | "history" | "settings";

const isTrends = (v: unknown): v is TrendReport => !!v && typeof v === "object" && (v as TrendReport).kind === "trends";
const isLegacy = (v: unknown): v is SocialResult => !!v && typeof v === "object" && Array.isArray((v as SocialResult).posts);
const isWeek = (w: WorkRow) => isPlan(w.result) && (w.result as unknown as SocialPlan).pieces.length > 1;
/** The days a plan covers have all gone by. */
const weekOver = (o: Open, now: Date) => planDay(o.base, now) > Math.max(6, ...o.plan.pieces.map((p) => p.day));

const STEPS: Record<Exclude<Busy, "">, string[]> = {
  week: ["Reading your website…", "Getting to know your customers…", "Looking at what worked before…", "Planning a mix of videos, carousels and posts…", "Writing scroll-stopping hooks…", "Writing your captions and hashtags…", "Designing everything in your brand…"],
  one: ["Reading your website…", "Picking the best format…", "Writing a scroll-stopping hook…", "Designing it in your brand…"],
  ideas: ["Thinking about your business…", "Looking for fresh angles…", "Picking ideas that are easy to film…"],
  trends: ["Searching the web for what's working now…", "Reading what's trending on social media…", "Checking which trends suit your business…", "Turning trends into ideas for you…"],
};

export function SocialStudio(props: Props) {
  const e = employeeById("social")!;
  const grad = `linear-gradient(180deg, ${e.colors.from}, ${e.colors.to})`;
  const [now] = useState(() => new Date());
  const [work, setWork] = useState(props.work);
  const [open, setOpen] = useState<Open | null>(() => {
    if (props.locked && props.preview) return { plan: props.preview, workId: null, base: new Date().toISOString(), live: false };
    const last = props.work.find(isWeek) ?? props.work.find((w) => isPlan(w.result));
    return last ? { plan: last.result as unknown as SocialPlan, workId: last.id, base: last.created_at, live: last.live } : null;
  });
  const [topic, setTopic] = useState("");
  const [focus, setFocus] = useState(false);
  const [settings, setSettings] = useState(props.settings);
  const [busy, setBusy] = useState<Busy>("");
  const [auto, setAuto] = useState(false);
  const [step, setStep] = useState(0);
  const [error, setError] = useState("");
  const [ideas, setIdeas] = useState<{ list: SocialIdea[]; live: boolean } | null>(null);
  const [trends, setTrends] = useState<TrendReport | null>(() => {
    const t = props.work.find((w) => isTrends(w.result));
    return t && Date.now() - new Date(t.created_at).getTime() < 7 * 86_400_000 ? (t.result as unknown as TrendReport) : null;
  });
  const [made, setMade] = useState(0);
  const [panel, setPanel] = useState<Panel>("");
  const [pieceId, setPieceId] = useState("");
  const [more, setMore] = useState<"photos" | "reviews" | "results">("photos");
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (!busy) return;
    const t = setInterval(() => setStep((n) => Math.min(n + 1, STEPS[busy].length - 1)), 2400);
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
    const res = await fetch("/api/employees/social", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ platforms: settings.platforms, ...body }) });
    const j = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(j.error || "Something went wrong. Please try again.");
    return j;
  }

  /** Changes to the open plan are kept (saved a moment after the owner stops). */
  const update = useCallback((fn: (p: SocialPlan) => SocialPlan) => {
    setOpen((o) => {
      if (!o) return o;
      const plan = fn(o.plan);
      if (o.workId && !props.locked) {
        if (saveTimer.current) clearTimeout(saveTimer.current);
        const workId = o.workId;
        saveTimer.current = setTimeout(() => {
          fetch("/api/employees/social", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ action: "save", workId, plan }) }).catch(() => {});
          setWork((w) => w.map((x) => (x.id === workId ? { ...x, result: plan as unknown as WorkRow["result"] } : x)));
        }, 700);
      }
      return { ...o, plan };
    });
  }, [props.locked]);

  async function makePlan(days: 1 | 7, extra: { topic?: string; trend?: SocialTrend; photo?: number; review?: number } = {}) {
    if (blocked || busy) return;
    setBusy(days === 1 ? "one" : "week"); setStep(0); setError(""); setPanel("");
    try {
      const j = await call({ action: "plan", days, topic: extra.topic ?? topic, trend: extra.trend ?? null, photo: extra.photo ?? null, review: extra.review ?? null });
      const at = new Date().toISOString();
      if (j.workId) setWork((w) => [{ id: j.workId, site_id: "", employee: "social", source: null, source_id: null, title: j.plan.title, result: j.plan, live: !!j.live, status: "ready" as const, created_at: at }, ...w]);
      const plan = j.plan as SocialPlan;
      // One post joins this week's plan, on today, so everything stays in one place.
      if (days === 1 && open?.workId && !weekOver(open, new Date()) && plan.pieces[0]) {
        const piece: SocialPiece = { ...plan.pieces[0], id: `${plan.pieces[0].id}-${Date.now().toString(36)}`, day: Math.max(0, planDay(open.base, new Date())) };
        update((pl) => ({ ...pl, pieces: [...pl.pieces, piece] }));
        setPieceId(piece.id); setPanel("piece");
      } else {
        setOpen({ plan, workId: j.workId, base: at, live: !!j.live, fallback: !!j.fallback });
        if (days === 1 && plan.pieces[0]) { setPieceId(plan.pieces[0].id); setPanel("piece"); }
      }
      setMade((n) => n + 1); setTopic(""); setFocus(false);
    } catch (err) { setError(err instanceof Error ? err.message : "Something went wrong."); }
    finally { setBusy(""); setAuto(false); }
  }

  // Autopilot: when this week's posts have run out (or there are none yet), Ziggy plans the next week by himself.
  const started = useRef(false);
  useEffect(() => {
    if (started.current || blocked || !settings.autopilot) return;
    if (open && !weekOver(open, now)) return;
    started.current = true;
    const key = `ghozio_zig_auto:${props.siteId}:${now.toDateString()}`;
    try { if (sessionStorage.getItem(key)) return; sessionStorage.setItem(key, "1"); } catch { /* private mode */ }
    const t = setTimeout(() => { setAuto(true); void makePlan(7); }, 600);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [blocked, settings.autopilot]);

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

  async function remix(piece: SocialPiece, ask: string): Promise<string | null> {
    try {
      const j = await call({ action: "remix", piece, ask });
      update((pl) => ({ ...pl, pieces: pl.pieces.map((x) => (x.id === piece.id ? { ...j.piece, id: x.id, day: x.day, ...(x.design !== undefined ? { design: x.design } : {}) } : x)) }));
      return null;
    } catch (err) { return err instanceof Error ? err.message : "Couldn't rewrite it."; }
  }

  async function changeSettings(next: SocialSettings) {
    setSettings(next);
    if (!props.siteId || !props.canEdit || props.locked) return;
    const r = await saveSocialSettings(props.siteId, next);
    if (!r.ok) setError(r.error);
  }
  const toggle = (p: SocialPlatform) => {
    const ps = settings.platforms;
    void changeSettings({ ...settings, platforms: ps.includes(p) ? (ps.length > 1 ? ps.filter((x) => x !== p) : ps) : [...ps, p] });
  };

  const setPiece = (id: string, fn: (p: SocialPiece) => SocialPiece) => update((pl) => ({ ...pl, pieces: pl.pieces.map((x) => (x.id === id ? fn(x) : x)) }));
  const markPosted = (id: string) => setPiece(id, (x) => ({ ...x, status: "posted", postedAt: new Date().toISOString() }));
  const openPiece = (id: string) => { setPieceId(id); setPanel("piece"); };
  const closePanel = useCallback(() => setPanel(""), []);

  const history = work.filter((w) => isPlan(w.result) || isTrends(w.result) || isLegacy(w.result));
  const pieces = open?.plan.pieces ?? [];
  const today = open ? pickToday(pieces, open.base, now) : null;
  const postedCount = pieces.filter((p) => p.status === "posted").length;
  const sheetPiece = pieces.find((p) => p.id === pieceId);
  const sheetIndex = pieces.findIndex((p) => p.id === pieceId);

  const say = error
    || (busy ? (auto && step === 0 ? "It's a new week, so I'm planning your posts now. This takes about a minute…" : STEPS[busy][step])
    : made ? (open?.fallback ? "Live AI had a hiccup, so I made these from your website. They're ready to post." : "All done! Your week is ready. Post today's with one tap.")
    : props.locked && kit ? "Here's a taste of what I'd post for you, designed from your own website."
    : !kit ? "I learn your business from your website. Make one first and I'll handle your social media."
    : open && today ? (today.when === "today" ? "Today's post is ready. One tap and it's up." : "Everything's ready. Post when you like.")
    : open && pieces.length ? "This week is all posted. Brilliant! I'll plan the next one when it starts."
    : settings.autopilot ? "I'll plan your week as soon as you're ready." : e.hello);

  return (
    <div className="animate-fade-up">
      <Link href="/app/employees" className="mb-4 inline-flex items-center gap-1.5 text-[13px] font-medium text-ink-3 hover:text-ink"><ArrowLeft className="size-4" />AI team</Link>

      {/* Ziggy */}
      <section className="relative overflow-hidden rounded-[28px] px-4 py-5 ring-1 ring-line sm:px-6" style={{ background: `radial-gradient(120% 160% at 0% 0%, ${e.colors.soft}, var(--color-panel, #fff) 62%)` }}>
        <div aria-hidden className="pointer-events-none absolute -end-16 -top-24 size-72 rounded-full blur-3xl" style={{ background: `${e.colors.from}2e` }} />
        <div className="relative flex items-start gap-3 sm:gap-5">
          <EmployeeAvatar id={e.member} mood={busy ? "working" : made ? "happy" : "idle"} className="size-16 shrink-0 sm:size-24" />
          <div className="min-w-0 flex-1">
            <div className="flex items-start gap-2">
              <div className="min-w-0 flex-1">
                <h1 className="text-[1.6rem] font-semibold leading-tight tracking-[-0.03em] sm:text-[1.9rem]">{e.name}</h1>
                <p className="text-[13px] font-semibold" style={{ color: e.colors.rim }}>{e.role}</p>
              </div>
              {!props.locked && kit && (
                <button type="button" onClick={() => setPanel("settings")} aria-label="Ziggy's settings" title="Settings"
                  className="flex size-10 shrink-0 items-center justify-center rounded-full bg-panel/80 text-ink-2 ring-1 ring-line hover:text-ink"><Settings2 className="size-5" /></button>
              )}
            </div>
            <div role="status" aria-live="polite" className={cn("mt-3 inline-flex max-w-2xl items-start gap-2 rounded-2xl rounded-ss-sm px-4 py-2.5 text-[15px] leading-snug shadow-card ring-1", error ? "bg-red-50 text-red-800 ring-red-200" : "bg-panel ring-line")}>
              {busy && <span className="mt-1.5 inline-flex shrink-0 gap-1">{[0, 1, 2].map((i) => <span key={i} className="size-1.5 animate-bounce rounded-full" style={{ background: e.colors.rim, animationDelay: `${i * 0.15}s` }} />)}</span>}
              <span>{say}</span>
            </div>

            {!props.locked && kit && (
              <div className="mt-4">
                <div className="flex flex-wrap items-center gap-2">
                  <button type="button" onClick={() => makePlan(7)} disabled={!!busy || !props.canEdit}
                    className="inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-[15px] font-semibold text-white shadow-lg transition hover:brightness-105 disabled:opacity-60" style={{ background: grad }}>
                    {busy === "week" ? <Loader2 className="size-5 animate-spin" /> : <Sparkles className="size-5" />}{open && !weekOver(open, now) ? "Plan a fresh week" : "Plan my week"}
                  </button>
                  <button type="button" onClick={() => makePlan(1)} disabled={!!busy || !props.canEdit}
                    className="inline-flex items-center gap-1.5 rounded-full bg-panel px-4 py-2.5 text-[14px] font-semibold text-ink ring-1 ring-line transition hover:bg-soft disabled:opacity-60">
                    {busy === "one" ? <Loader2 className="size-4 animate-spin" /> : <Wand2 className="size-4" />}One more post
                  </button>
                  {!focus && (
                    <button type="button" onClick={() => setFocus(true)} className="inline-flex items-center gap-1 rounded-full px-2.5 py-2.5 text-[13.5px] font-semibold text-ink-3 hover:text-ink"><Plus className="size-4" />Add a focus</button>
                  )}
                </div>
                {focus && (
                  <div className="mt-3 max-w-2xl">
                    <label htmlFor="zig-topic" className="text-[13px] font-semibold text-ink-2">Anything to focus on?</label>
                    <textarea id="zig-topic" value={topic} onChange={(ev) => setTopic(ev.target.value)} maxLength={800} rows={2} autoFocus
                      placeholder="e.g. our new autumn menu, or a Saturday open day"
                      className="mt-1 w-full resize-none rounded-xl border border-line bg-panel px-3.5 py-2.5 text-[15px] outline-none transition placeholder:text-ink-3/70 focus:border-accent focus:ring-4 focus:ring-accent/10" />
                  </div>
                )}
              </div>
            )}
            {props.locked && kit && (
              <div className="mt-4 flex flex-wrap items-center gap-2">
                <UpgradeLink e={e} plan={AI_TEAM_PLAN} />
                {POINTS_ON && !props.guest && <Link href="/app/rewards" className="inline-flex items-center gap-1.5 rounded-full bg-soft px-4 py-2.5 text-[14px] font-semibold text-ink hover:bg-black/[.06]">Upgrade with Ghozio Points</Link>}
              </div>
            )}
          </div>
        </div>
      </section>

      {!kit ? (
        <Box className="mt-5 p-8 text-center">
          <p className="text-[16px] font-semibold">I learn your business from your website.</p>
          <p className="mt-1 text-[14px] text-ink-3">Create one first (it only takes a minute), then come back and I&apos;ll plan your social media.</p>
          <Link href="/app/create" className="mt-4 inline-flex rounded-full px-4 py-2 text-[14px] font-semibold text-white" style={{ background: grad }}>Create a website</Link>
        </Box>
      ) : (
        <div className="mt-6 space-y-6">
          {props.locked && (
            <p className="flex items-start gap-2 rounded-2xl px-4 py-3 text-[13.5px]" style={{ background: e.colors.soft, color: e.colors.face }}>
              <Crown className="mt-0.5 size-4 shrink-0" />
              <span>{`This is a preview made from your website. On the ${AI_TEAM_PLAN} plan I plan every week by myself, and you post each one with a tap.`}</span>
            </p>
          )}

          {/* Working */}
          {(busy === "week" || busy === "one") && (
            <Box className="p-5 sm:p-6">
              <p className="text-[15px] font-semibold">{busy === "week" ? "Making your week" : "Making your post"}</p>
              <ol className="mt-3 space-y-2">
                {STEPS[busy].map((s, i) => (
                  <li key={s} className={cn("flex items-center gap-2.5 text-[14px] transition", i > step ? "text-ink-3/60" : i === step ? "font-semibold text-ink" : "text-ink-2")}>
                    <span className="flex size-5 shrink-0 items-center justify-center rounded-full" style={{ background: i < step ? e.colors.rim : i === step ? e.colors.soft : "transparent" }}>
                      {i < step ? <Check className="size-3.5 text-white" /> : i === step ? <Loader2 className="size-3.5 animate-spin" style={{ color: e.colors.rim }} /> : <span className="size-1.5 rounded-full bg-ink-3/40" />}
                    </span>{s}
                  </li>
                ))}
              </ol>
            </Box>
          )}

          {/* This week */}
          {open && busy !== "week" && (
            <section>
              <div className="mb-3 flex flex-wrap items-end gap-x-3 gap-y-1">
                <h2 className="flex items-center gap-2 text-[1.25rem] font-semibold tracking-[-0.02em]"><CalendarRange className="size-5" style={{ color: e.colors.rim }} />{props.locked ? "Your week, by Ziggy" : "Your week"}</h2>
                {pieces.length > 0 && <span className="text-[13px] text-ink-3">{`${postedCount} of ${pieces.length} posted`}</span>}
                {!props.locked && history.length > 0 && (
                  <button type="button" onClick={() => setPanel("history")} className="ms-auto inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[13px] font-semibold text-ink-3 hover:bg-soft hover:text-ink"><History className="size-4" />Past weeks</button>
                )}
              </div>
              {pieces.length > 0 && (
                <div className="mb-4 h-1.5 overflow-hidden rounded-full bg-soft"><div className="h-full rounded-full transition-[width]" style={{ width: `${(postedCount / pieces.length) * 100}%`, background: e.colors.rim }} /></div>
              )}

              {today ? (
                <TodayCard e={e} kit={kit} piece={today.piece} index={pieces.indexOf(today.piece)} base={open.base} when={today.when} locked={props.locked}
                  onPosted={() => markPosted(today.piece.id)} onOpen={() => openPiece(today.piece.id)} />
              ) : pieces.length > 0 ? (
                <Box className="flex items-center gap-3 p-5">
                  <PartyPopper className="size-6 shrink-0" style={{ color: e.colors.rim }} />
                  <p className="min-w-0 flex-1 text-[14.5px]"><span className="font-semibold">Everything&apos;s posted. </span><span className="text-ink-3">Add how each one did and I&apos;ll make next week even better.</span></p>
                </Box>
              ) : (
                <Box className="p-6 text-center text-[14px] text-ink-3">You removed everything. Press “Plan my week” for a fresh plan.</Box>
              )}

              {pieces.length > 1 && (
                <div className="mt-4">
                  <WeekList e={e} kit={kit} pieces={pieces} base={open.base} now={now} onOpen={openPiece} />
                </div>
              )}
              {!props.locked && (
                <p className="mt-2 px-1 text-[12px] text-ink-3">{open.live ? "Written by live AI from your website" : "Made from your website with Ziggy's templates"}{open.plan.summary ? ` · ${open.plan.summary}` : ""}</p>
              )}
            </section>
          )}

          {/* More to work with */}
          {!props.locked && props.siteId && (
            <section>
              <h2 className="mb-1 text-[1.05rem] font-semibold tracking-[-0.01em]">Help me make it even better</h2>
              <p className="mb-3 text-[13.5px] text-ink-3">Optional. I use these automatically in your next posts.</p>
              <Box className="p-4 sm:p-5">
                <div className="mb-4 inline-flex gap-1 rounded-full bg-soft p-1">
                  {([["photos", `Your photos${photos.length ? ` (${photos.length})` : ""}`], ["reviews", `Reviews${props.reviews.length ? ` (${props.reviews.length})` : ""}`], ["results", "What's working"]] as const).map(([k, label]) => (
                    <button key={k} type="button" onClick={() => setMore(k)} aria-pressed={more === k}
                      className={cn("rounded-full px-3 py-1.5 text-[13px] transition sm:px-3.5", more === k ? "bg-panel font-semibold shadow-sm" : "text-ink-2 hover:text-ink")} style={more === k ? { color: e.colors.face } : undefined}>{label}</button>
                  ))}
                </div>
                {more === "photos" && (
                  <PhotoLibrary e={e} siteId={props.siteId} workspaceId={props.workspaceId} photos={photos} setPhotos={setPhotos} firstIndex={siteCount}
                    busy={!!busy} canEdit={props.canEdit} onMake={(photo) => makePlan(1, { photo })} />
                )}
                {more === "reviews" && <ReviewPicks e={e} reviews={props.reviews} busy={!!busy} canEdit={props.canEdit} onMake={(review) => makePlan(1, { review })} />}
                {more === "results" && <WhatWorks e={e} learn={learn} />}
              </Box>
            </section>
          )}

          {/* Inspiration */}
          {!props.locked && (
            <section>
              <h2 className="mb-3 text-[1.05rem] font-semibold tracking-[-0.01em]">Want something different?</h2>
              <div className="flex flex-wrap gap-2">
                <button type="button" onClick={getIdeas} disabled={!!busy || !props.canEdit} className="inline-flex items-center gap-1.5 rounded-full bg-panel px-4 py-2 text-[13.5px] font-semibold shadow-card ring-1 ring-line hover:bg-soft disabled:opacity-60">
                  {busy === "ideas" ? <Loader2 className="size-4 animate-spin" /> : <Lightbulb className="size-4" style={{ color: e.colors.rim }} />}{ideas ? "More ideas" : "Give me ideas"}
                </button>
                <button type="button" onClick={getTrends} disabled={!!busy || !props.canEdit || !props.live} title={props.live ? undefined : "Needs live AI, which isn't switched on yet"} className="inline-flex items-center gap-1.5 rounded-full bg-panel px-4 py-2 text-[13.5px] font-semibold shadow-card ring-1 ring-line hover:bg-soft disabled:opacity-60">
                  {busy === "trends" ? <Loader2 className="size-4 animate-spin" /> : <TrendingUp className="size-4" style={{ color: e.colors.rim }} />}{trends ? "Search trends again" : "What's trending?"}
                </button>
              </div>
              {!props.live && <p className="mt-2 px-1 text-[12px] text-ink-3">Trend search needs live AI, which isn&apos;t switched on for Ghozio yet.</p>}
              {(ideas || trends) && (
                <div className="mt-3 grid gap-4 lg:grid-cols-2">
                  {ideas && (
                    <Box className="p-4 sm:p-5">
                      <p className="flex items-center gap-2 text-[14.5px] font-semibold"><Lightbulb className="size-4" style={{ color: e.colors.rim }} />Ideas for you</p>
                      <ul className="mt-2 divide-y divide-line">
                        {ideas.list.map((it) => (
                          <li key={it.title} className="flex items-start gap-3 py-3">
                            <div className="min-w-0 flex-1">
                              <p className="text-[14px] font-semibold">{it.title} <span className="ms-1 rounded-full bg-soft px-2 py-0.5 text-[11px] font-medium text-ink-3">{FORMAT_LABEL[it.format]}</span></p>
                              <p className="mt-0.5 text-[13px] text-ink-3">{it.angle}</p>
                            </div>
                            <button type="button" onClick={() => makePlan(1, { topic: `${it.title}. ${it.angle} (as a ${FORMAT_LABEL[it.format].toLowerCase()})` })} disabled={!!busy}
                              className="inline-flex shrink-0 items-center gap-1 rounded-full bg-soft px-3 py-1.5 text-[12.5px] font-semibold hover:bg-black/[.06] disabled:opacity-60">Make it<ArrowRight className="size-3.5" /></button>
                          </li>
                        ))}
                      </ul>
                    </Box>
                  )}
                  {trends && (
                    <Box className="p-4 sm:p-5">
                      <p className="flex items-center gap-2 text-[14.5px] font-semibold"><TrendingUp className="size-4" style={{ color: e.colors.rim }} />What&apos;s trending</p>
                      <p className="text-[12px] text-ink-3">{`Searched ${formatDateTime(trends.searchedAt)}`}</p>
                      <ul className="mt-1 divide-y divide-line">
                        {trends.trends.map((t) => (
                          <li key={t.title} className="py-3">
                            <p className="text-[14px] font-semibold">{t.title} <span className="ms-1 rounded-full bg-soft px-2 py-0.5 text-[11px] font-medium text-ink-3">{FORMAT_LABEL[t.format]}</span></p>
                            <p className="mt-0.5 text-[13px] text-ink-3">{t.what}</p>
                            <p className="mt-1 text-[13px]"><span className="font-semibold" style={{ color: e.colors.rim }}>For you: </span>{t.idea}</p>
                            <button type="button" onClick={() => makePlan(1, { trend: t })} disabled={!!busy}
                              className="mt-2 inline-flex items-center gap-1 rounded-full bg-soft px-3 py-1.5 text-[12.5px] font-semibold hover:bg-black/[.06] disabled:opacity-60">Make a post from this<ArrowRight className="size-3.5" /></button>
                          </li>
                        ))}
                      </ul>
                      {trends.sources.length > 0 && (
                        <details className="mt-1 text-[12.5px]">
                          <summary className="cursor-pointer font-semibold text-ink-2">{`Sources (${trends.sources.length})`}</summary>
                          <ul className="mt-2 space-y-1">
                            {trends.sources.map((s) => (
                              <li key={s.url}><a href={s.url} target="_blank" rel="noopener noreferrer nofollow" className="inline-flex items-center gap-1 text-ink-3 underline-offset-2 hover:text-ink hover:underline"><ExternalLink className="size-3" />{s.title || new URL(s.url).hostname}</a></li>
                            ))}
                          </ul>
                        </details>
                      )}
                    </Box>
                  )}
                </div>
              )}
            </section>
          )}

          {!props.locked && <AutoComingSoon />}
        </div>
      )}

      {/* One post, in full */}
      {panel === "piece" && sheetPiece && kit && open && (
        <Sheet title={dayName(open.base, sheetPiece.day, "long")} onClose={closePanel}>
          <div className="py-4">
            <PieceCard bare e={e} kit={kit} piece={sheetPiece} index={sheetIndex} dayLabel="" locked={props.locked}
              canRemix={!props.locked && props.live && !!open.workId && sheetPiece.status !== "posted"} canTrack={!props.locked && !!open.workId && props.canEdit}
              onChange={(np) => setPiece(sheetPiece.id, () => np)}
              onRemove={() => { update((pl) => ({ ...pl, pieces: pl.pieces.filter((x) => x.id !== sheetPiece.id) })); setPanel(""); }}
              onRemix={(ask) => remix(sheetPiece, ask)} />
            {props.locked && <div className="px-4 pt-2"><UpgradeLink e={e} plan={AI_TEAM_PLAN} /></div>}
          </div>
        </Sheet>
      )}

      {panel === "history" && (
        <Sheet title="Past weeks" onClose={closePanel}>
          <HistoryList rows={history} onOpen={(w) => {
            if (isTrends(w.result)) setTrends(w.result as unknown as TrendReport);
            else setOpen({ plan: isLegacy(w.result) ? fromLegacy(w.result) : (w.result as unknown as SocialPlan), workId: isLegacy(w.result) ? null : w.id, base: w.created_at, live: w.live });
            setPanel("");
          }} />
        </Sheet>
      )}

      {panel === "settings" && (
        <Sheet title="Ziggy's settings" onClose={closePanel}>
          <div className="space-y-6 p-5">
            <div className="flex items-start gap-3">
              <div className="min-w-0 flex-1">
                <p className="text-[15px] font-semibold">Plan every week for me</p>
                <p className="mt-0.5 text-[13.5px] text-ink-3">When a week&apos;s posts run out, I plan the next week by myself the moment you open this page. You just post.</p>
              </div>
              <Switch on={settings.autopilot} color={e.colors.rim} label="Plan every week for me" disabled={!props.canEdit} onChange={(v) => changeSettings({ ...settings, autopilot: v })} />
            </div>
            <div>
              <p className="text-[15px] font-semibold">Where you post</p>
              <p className="mt-0.5 text-[13.5px] text-ink-3">I write and size everything for these.</p>
              <div className="mt-3 flex flex-wrap gap-2">
                {SOCIAL_PLATFORMS.map((p) => (
                  <button key={p.value} type="button" onClick={() => toggle(p.value)} aria-pressed={settings.platforms.includes(p.value)} disabled={!props.canEdit}
                    className={cn("inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-[13.5px] font-semibold ring-1 transition", settings.platforms.includes(p.value) ? "bg-ink text-white ring-ink" : "bg-panel text-ink-2 ring-line hover:text-ink")}>
                    {settings.platforms.includes(p.value) && <Check className="size-4" />}{p.label}
                  </button>
                ))}
              </div>
            </div>
            <p className="rounded-xl bg-soft px-4 py-3 text-[12.5px] text-ink-3">Nothing is ever posted without you. Automatic posting is coming once Instagram and Facebook can be connected to Ghozio.</p>
          </div>
        </Sheet>
      )}
    </div>
  );
}

function Switch({ on, color, label, disabled, onChange }: { on: boolean; color: string; label: string; disabled?: boolean; onChange: (v: boolean) => void }) {
  return (
    <button type="button" role="switch" aria-checked={on} aria-label={label} disabled={disabled} onClick={() => onChange(!on)}
      className="relative h-7 w-12 shrink-0 rounded-full transition disabled:opacity-60" style={{ background: on ? color : "var(--color-line, #ddd)" }}>
      <span className={cn("absolute top-0.5 size-6 rounded-full bg-white shadow transition-all", on ? "start-[22px]" : "start-0.5")} />
    </button>
  );
}

function HistoryList({ rows, onOpen }: { rows: WorkRow[]; onOpen: (w: WorkRow) => void }) {
  if (!rows.length) return <p className="p-6 text-center text-[13.5px] text-ink-3">Every week and trend search I make for you is kept here.</p>;
  return (
    <div className="divide-y divide-line">
      {rows.map((w) => {
        const r = w.result as unknown;
        const count = isPlan(r) ? r.pieces.length : isLegacy(r) ? r.posts.length : 0;
        const posted = isPlan(r) ? r.pieces.filter((p) => p.status === "posted").length : 0;
        return (
          <button key={w.id} type="button" onClick={() => onOpen(w)} className="flex w-full items-center gap-3 px-5 py-3.5 text-start hover:bg-soft/60">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-soft">{isTrends(r) ? <TrendingUp className="size-4" /> : <CalendarRange className="size-4" />}</span>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-[14px] font-semibold">{isTrends(r) ? "What's trending" : w.title || "Posts"}</span>
              <span className="block text-[12.5px] text-ink-3">{formatDateTime(w.created_at)}{count ? ` · ${count === 1 ? "1 piece" : `${count} pieces`}` : ""}{posted ? ` · ${posted} posted` : ""}</span>
            </span>
            <ArrowRight className="size-4 text-ink-3" />
          </button>
        );
      })}
    </div>
  );
}

function Box({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn("rounded-[22px] bg-panel shadow-card ring-1 ring-line", className)}>{children}</div>;
}
