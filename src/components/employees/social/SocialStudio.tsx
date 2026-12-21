"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight, ArrowUp, MessageCircle, CalendarDays, Camera, Check, Crown, ExternalLink, LayoutList, Lightbulb, Loader2, PartyPopper, Plus, Settings2, Sparkles, TrendingUp, Wand2 } from "lucide-react";
import { EmployeeAvatar } from "@/components/employees/EmployeeAvatar";
import { AI_TEAM_PLAN, employeeById, type SocialResult } from "@/lib/employees/roster";
import { setQuery } from "@/lib/url-state";
import { FORMAT_LABEL, SOCIAL_PLATFORMS, fromLegacy, isPlan, learnFrom, mediaKit, type BrandKit, type MediaChoice, type ReviewQuote, type SocialIdea, type SocialPiece, type SocialPlan, type SocialPlatform, type SocialSettings, type SocialTrend, type TrendReport } from "@/lib/employees/social";
import { calendarItems, dateKey, daysBetween, needsNewWeek, nextUp, pieceDate, type CalItem, type PlanRow } from "@/lib/employees/social-calendar";
import type { WorkRow } from "@/lib/employees/briefing";
import { PieceCard } from "./PieceCard";
import { PhotoLibrary, ReviewPicks, WhatWorks } from "./StudioExtras";
import { CalendarView, Sheet, TodayCard, UpgradeLink, WeekAgenda, dayLabel } from "./WeekView";
import { ZiggyChat } from "./ZiggyChat";
import { saveSocialSettings, type SocialPhoto } from "@/app/actions/social";
import { localZone } from "@/lib/social/schedule";
import { cn, formatDateTime } from "@/lib/utils";
import type { SocialAccount } from "@/lib/social/platforms";
import type { QueueItem } from "@/lib/social/queue";
import { POINTS_ON } from "@/lib/features";

type Props = {
  kit: BrandKit | null;
  /** What Ziggy would make, shown to people who don't have the Business plan yet. */
  preview: SocialPlan | null;
  work: WorkRow[];
  locked: boolean; guest: boolean; canEdit: boolean;
  /** Whether live AI is switched on for Work Office App. */
  live: boolean;
  siteId: string | null; workspaceId: string;
  /** Photos the owner added, in the order the brand kit uses. */
  photos: SocialPhoto[];
  /** Short videos the owner added, for their own reels. */
  videos: SocialPhoto[];
  /** Approved 4 and 5 star reviews Ziggy may quote. */
  reviews: ReviewQuote[];
  settings: SocialSettings;
  /** The platforms the owner posts on, when the page above looks after them. */
  platforms?: SocialPlatform[];
  onPlatforms?: (next: SocialPlatform[]) => void;
  /** Opened from the sidebar on one part of the studio. */
  initialView?: string; initialMore?: string; initialPanel?: string;
  /** Inside Ziggy's hub, which already shows who he is. */
  embedded?: boolean;
  /** Posts written in the hub's composer, to add to the calendar. */
  incoming?: WorkRow[];
  /** Ziggy's hub asked for a post made from one library item. */
  make?: { nonce: number; item: SocialPhoto } | null;
  /** The hub's content library looks after photos and videos. */
  onOpenLibrary?: () => void;
  /** Tells the hub about saved posts, so the library can say what's used. */
  onWork?: (work: WorkRow[]) => void;
  /** Connected accounts, so Ziggy can post calendar posts by himself. */
  accounts?: SocialAccount[];
  /** Automatic posting is switched on for the app. */
  autoReady?: boolean;
  /** Posts waiting to go out, or that couldn't. */
  queue?: QueueItem[];
};
type Busy = "" | "week" | "one" | "ideas" | "trends";
type MakeExtra = { topic?: string; trend?: SocialTrend; photo?: number; review?: number; date?: string; video?: string };

const isTrends = (v: unknown): v is TrendReport => !!v && typeof v === "object" && (v as TrendReport).kind === "trends";
const isLegacy = (v: unknown): v is SocialResult => !!v && typeof v === "object" && Array.isArray((v as SocialResult).posts);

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
  const today = dateKey(now);
  const [work, setWork] = useState(props.work);
  const [seenIncoming, setSeenIncoming] = useState(props.incoming);
  if (props.incoming !== seenIncoming) {
    setSeenIncoming(props.incoming);
    setWork((w) => [...(props.incoming ?? []).filter((r) => !w.some((x) => x.id === r.id)), ...w]);
  }
  const [preview, setPreview] = useState(props.preview);
  const [topic, setTopic] = useState("");
  const [focus, setFocus] = useState(false);
  const [settings, setSettings] = useState(props.settings);
  const platforms = props.platforms ?? settings.platforms;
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
  const [panel, setPanelState] = useState<"" | "piece" | "settings">(props.initialPanel === "settings" ? "settings" : "");
  // The address keeps up with what's open, so the sidebar shows where you are.
  const setPanel = useCallback((p: "" | "piece" | "settings") => { setPanelState(p); setQuery("panel", p === "settings" ? p : null); }, []);
  const [sel, setSel] = useState<{ row: string | null; piece: string } | null>(null);
  const [view, setViewState] = useState<"week" | "calendar">(props.initialView === "calendar" ? "calendar" : "week");
  const setView = (v: "week" | "calendar") => { setViewState(v); setQuery("view", v === "calendar" ? v : null); };
  // Chatting with Ziggy: about the whole studio, or about one post.
  const [chat, setChat] = useState<{ row: string | null; piece: string } | "studio" | null>(null);
  const [chatFirst, setChatFirst] = useState("");
  const [ask, setAsk] = useState("");
  const isMore = (v: unknown): v is "photos" | "reviews" | "results" => v === "photos" || v === "reviews" || v === "results";
  const [more, setMoreState] = useState<"photos" | "reviews" | "results">(isMore(props.initialMore) ? props.initialMore : "photos");
  const setMore = (m: "photos" | "reviews" | "results") => { setMoreState(m); setQuery("more", m); };
  // A sidebar link to another part of the studio moves straight there.
  const [seen, setSeen] = useState({ view: props.initialView, more: props.initialMore, panel: props.initialPanel });
  if (seen.view !== props.initialView || seen.more !== props.initialMore || seen.panel !== props.initialPanel) {
    setSeen({ view: props.initialView, more: props.initialMore, panel: props.initialPanel });
    if (seen.view !== props.initialView) setViewState(props.initialView === "calendar" ? "calendar" : "week");
    if (seen.more !== props.initialMore && isMore(props.initialMore)) setMoreState(props.initialMore);
    if (seen.panel !== props.initialPanel) setPanelState(props.initialPanel === "settings" ? "settings" : "");
  }
  const timers = useRef(new Map<string, ReturnType<typeof setTimeout>>());
  const moreRef = useRef<HTMLElement>(null);
  // Sent here for the photos, reviews or results: bring that section into view.
  useEffect(() => {
    if (!props.initialMore) return;
    const f = requestAnimationFrame(() => moreRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }));
    return () => cancelAnimationFrame(f);
  }, [props.initialMore]);

  useEffect(() => {
    if (!busy) return;
    const t = setInterval(() => setStep((n) => Math.min(n + 1, STEPS[busy].length - 1)), 2400);
    return () => clearInterval(t);
  }, [busy]);

  // The owner's photos sit after the website's in the brand kit, so a photo's number is stable.
  const [photos, setPhotos] = useState(props.photos);
  const [videos, setVideos] = useState(props.videos);
  // In the hub, the content library owns these: follow it.
  const [seenMedia, setSeenMedia] = useState([props.photos, props.videos]);
  if (seenMedia[0] !== props.photos || seenMedia[1] !== props.videos) { setSeenMedia([props.photos, props.videos]); setPhotos(props.photos); setVideos(props.videos); }
  const base = props.kit;
  const siteCount = base ? base.photos.length - (base.owned ?? 0) : 0;
  const urls = photos.map((p) => p.url).join("\n");
  const notes = photos.map((p) => p.note).join("\n");
  const kit = useMemo<BrandKit | null>(() => {
    if (!base) return null;
    const own = urls ? urls.split("\n") : [];
    const ownNotes = notes.split("\n");
    return { ...base, photos: [...base.photos.slice(0, siteCount), ...own], notes: [...(base.notes ?? []).slice(0, siteCount), ...own.map((_, i) => ownNotes[i] ?? "")], owned: own.length };
  }, [base, siteCount, urls, notes]);
  const mineKit = useMemo(() => (kit ? mediaKit(kit, "mine") : null), [kit]);
  const kitFor = useCallback((x: { row: PlanRow }) => (x.row.plan.media === "mine" ? mineKit! : kit!), [kit, mineKit]);

  // Every plan Ziggy has made, as one calendar.
  const rows = useMemo<PlanRow[]>(() => {
    if (props.locked) return preview ? [{ id: null, base: now.toISOString(), live: false, plan: preview }] : [];
    return work.filter((w) => isPlan(w.result) || isLegacy(w.result)).map((w) => ({
      id: isLegacy(w.result) ? null : w.id, base: w.created_at, live: w.live,
      plan: isLegacy(w.result) ? fromLegacy(w.result) : (w.result as unknown as SocialPlan),
    }));
  }, [work, preview, props.locked, now]);
  const items = useMemo(() => calendarItems(rows), [rows]);
  const up = nextUp(items, today);
  const learn = useMemo(() => learnFrom(work.map((w) => w.result)), [work]);
  const blocked = props.locked || !props.canEdit || !kit;
  const mine = settings.media === "mine";
  const noMedia = photos.length === 0 && videos.length === 0;
  const week = items.filter((x) => x.date >= today && x.date <= pieceDate(now.toISOString(), 6));
  const weekPosted = week.filter((x) => x.piece.status === "posted").length;

  async function call(body: Record<string, unknown>) {
    const res = await fetch("/api/employees/social", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ platforms, media: settings.media ?? "ziggy", ...body }) });
    const j = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(j.error || "Something went wrong. Please try again.");
    return j;
  }

  /** Changes to a plan are kept (saved a moment after the owner stops). */
  const workRef = useRef(work);
  useEffect(() => { workRef.current = work; }, [work]);
  const updateRow = useCallback((rowId: string | null, fn: (p: SocialPlan) => SocialPlan) => {
    if (!rowId) { setPreview((p) => (p ? fn(p) : p)); return; }
    const w = workRef.current.find((x) => x.id === rowId);
    if (!w || !isPlan(w.result)) return;
    const plan = fn(w.result as unknown as SocialPlan);
    setWork((ws) => ws.map((x) => (x.id === rowId ? { ...x, result: plan as unknown as WorkRow["result"] } : x)));
    const old = timers.current.get(rowId);
    if (old) clearTimeout(old);
    timers.current.set(rowId, setTimeout(() => {
      fetch("/api/employees/social", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ tz: localZone(), action: "save", workId: rowId, plan, media: plan.media ?? "ziggy" }) }).catch(() => {});
    }, 700));
  }, []);
  const setPiece = useCallback((rowId: string | null, pieceId: string, fn: (p: SocialPiece) => SocialPiece) =>
    updateRow(rowId, (pl) => ({ ...pl, pieces: pl.pieces.map((x) => (x.id === pieceId ? fn(x) : x)) })), [updateRow]);

  async function makePlan(days: 1 | 7, extra: MakeExtra = {}) {
    if (blocked || busy) return;
    setBusy(days === 1 ? "one" : "week"); setStep(0); setError(""); setPanel("");
    try {
      const j = await call({ action: "plan", days, topic: extra.topic ?? topic, trend: extra.trend ?? null, photo: extra.photo ?? null, review: extra.review ?? null });
      const at = new Date().toISOString();
      let plan = j.plan as SocialPlan;
      let changed = false;
      // Hands-off extras: the day the owner picked, their own video, and (with "my own") their videos in the reels.
      if (days === 1 && plan.pieces[0] && (extra.date || extra.video)) {
        const p0 = plan.pieces[0];
        plan = { ...plan, pieces: [{ ...p0, ...(extra.date ? { day: Math.max(0, Math.min(60, daysBetween(dateKey(new Date(at)), extra.date))) } : {}), ...(extra.video ? { format: "reel" as const, video: extra.video } : {}) }, ...plan.pieces.slice(1)] };
        changed = true;
      }
      if (settings.media === "mine" && videos.length) {
        let n = work.length;
        plan = { ...plan, pieces: plan.pieces.map((p) => (p.format === "reel" && !p.video ? { ...p, video: videos[n++ % videos.length].url } : p)) };
        changed = true;
      }
      if (j.workId) {
        setWork((w) => [{ id: j.workId, site_id: "", employee: "social", source: null, source_id: null, title: plan.title, result: plan as unknown as WorkRow["result"], live: !!j.live, status: "ready" as const, created_at: at }, ...w]);
        if (changed) fetch("/api/employees/social", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ tz: localZone(), action: "save", workId: j.workId, plan, media: plan.media ?? "ziggy" }) }).catch(() => {});
      }
      if (days === 1 && plan.pieces[0]) { setSel({ row: j.workId, piece: plan.pieces[0].id }); setPanel("piece"); }
      setMade((n) => n + 1); setTopic(""); setFocus(false);
    } catch (err) { setError(err instanceof Error ? err.message : "Something went wrong."); }
    finally { setBusy(""); setAuto(false); }
  }

  // Autopilot: once the owner has said whose photos to use, Ziggy plans the next week by himself whenever the last one runs out.
  const started = useRef(false);
  const waitingForMedia = mine && noMedia;
  useEffect(() => {
    if (started.current || blocked || !settings.autopilot || !settings.media || waitingForMedia) return;
    if (!needsNewWeek(rows, today)) return;
    started.current = true;
    const key = `ghozio_zig_auto:${props.siteId}:${today}`;
    try { if (sessionStorage.getItem(key)) return; sessionStorage.setItem(key, "1"); } catch { /* private mode */ }
    const t = setTimeout(() => { setAuto(true); void makePlan(7); }, 600);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [blocked, settings.autopilot, settings.media, waitingForMedia]);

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

  async function remix(row: PlanRow, piece: SocialPiece, ask: string): Promise<string | null> {
    try {
      const j = await call({ action: "remix", piece, ask, media: row.plan.media ?? "ziggy" });
      setPiece(row.id, piece.id, (x) => ({ ...j.piece, id: x.id, day: x.day, ...(x.design !== undefined ? { design: x.design } : {}), ...(x.video ? { video: x.video } : {}) }));
      return null;
    } catch (err) { return err instanceof Error ? err.message : "Couldn't rewrite it."; }
  }

  async function changeSettings(next: SocialSettings) {
    setSettings(next);
    if (!props.siteId || !props.canEdit || props.locked) return;
    const r = await saveSocialSettings(props.siteId, props.platforms ? { ...next, platforms: props.platforms } : next);
    if (!r.ok) setError(r.error);
  }
  const toggle = (p: SocialPlatform) => {
    const ps = platforms;
    const next = ps.includes(p) ? (ps.length > 1 ? ps.filter((x) => x !== p) : ps) : [...ps, p];
    if (props.onPlatforms) props.onPlatforms(next);
    else void changeSettings({ ...settings, platforms: next });
  };
  function chooseMedia(media: MediaChoice) {
    void changeSettings({ ...settings, media });
    if (media === "mine" && noMedia && props.onOpenLibrary) props.onOpenLibrary();
    else if (media === "mine" && noMedia) { setMore("photos"); setTimeout(() => moreRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 60); }
  }

  const openItem = (x: CalItem) => { setSel({ row: x.row.id, piece: x.piece.id }); setPanel("piece"); };
  const closePanel = useCallback(() => setPanel(""), []);
  const markPosted = (x: CalItem) => setPiece(x.row.id, x.piece.id, (p) => ({ ...p, status: "posted", postedAt: new Date().toISOString() }));
  const addFor = (date: string) => makePlan(1, { date });
  const { onWork } = props;
  useEffect(() => { onWork?.(work); }, [work, onWork]);
  // "Ziggy makes a post from it", from the content library.
  const lastMake = useRef(props.make?.nonce ?? 0);
  useEffect(() => {
    const m = props.make;
    if (!m || m.nonce === lastMake.current) return;
    const t = setTimeout(() => {
      lastMake.current = m.nonce;
      if (m.item.kind === "video") void makePlan(1, { topic: m.item.note ? `${m.item.note} (as a short video)` : "A short video from our day", video: m.item.url });
      else {
        const i = photos.findIndex((p) => p.url === m.item.url);
        void makePlan(1, i >= 0 ? { photo: (mine ? 0 : siteCount) + i } : { topic: m.item.note || "" });
      }
    }, 0);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [props.make]);

  const chatItem = chat && chat !== "studio" ? items.find((x) => x.row.id === chat.row && x.piece.id === chat.piece) ?? null : null;
  const canChat = !props.locked && !!kit && !!props.siteId;
  const chatAbout = canChat ? (x: CalItem) => { setChatFirst(""); setChat({ row: x.row.id, piece: x.piece.id }); } : undefined;
  // Moving a post (dragged in the calendar, or a new date picked): the owner's choice, so it stays put.
  const moveItem = (x: CalItem, d: string) => setPiece(x.row.id, x.piece.id, (p) => ({ ...p, day: Math.max(-400, Math.min(400, daysBetween(dateKey(new Date(x.row.base)), d))), pinned: true }));
  const closeChat = useCallback(() => setChat(null), []);

  const selRow = sel ? rows.find((r) => r.id === sel.row) : undefined;
  const selPiece = selRow?.plan.pieces.find((p) => p.id === sel?.piece);
  const selIndex = selRow && selPiece ? selRow.plan.pieces.indexOf(selPiece) : 0;

  const say = error
    || (busy ? (auto && step === 0 ? "It's a new week, so I'm planning your posts now. This takes about a minute…" : STEPS[busy][step])
    : props.locked && kit ? "Here's a taste of what I'd post for you, designed from your own website."
    : !kit ? "I learn your business from your website. Make one first and I'll handle your social media."
    : !settings.media && props.canEdit ? "First, one quick question: whose photos and videos should I use?"
    : waitingForMedia ? "Add a few photos or videos from your phone and I'll plan your week around them."
    : made ? "All done! Everything is on your calendar. Post today's with one tap."
    : up?.when === "today" ? "Today's post is ready. One tap and it's up."
    : up ? "Everything's ready. Post when you like."
    : items.length ? "Everything is posted. Brilliant! I'll plan the next week when it starts."
    : settings.autopilot ? "I'll plan your week as soon as you're ready." : e.hello);

  return (
    <div className={props.embedded ? "" : "animate-fade-up"}>
      {!props.embedded && <Link href="/app/employees" className="mb-4 inline-flex items-center gap-1.5 text-[13px] font-medium text-ink-3 hover:text-ink"><ArrowLeft className="size-4" />AI team</Link>}

      {/* Ziggy */}
      <section className="relative overflow-hidden rounded-[28px] px-4 py-5 ring-1 ring-line sm:px-6" style={{ background: `radial-gradient(120% 160% at 0% 0%, ${e.colors.soft}, var(--color-panel, #fff) 62%)` }}>
        <div aria-hidden className="pointer-events-none absolute -end-16 -top-24 size-72 rounded-full blur-3xl" style={{ background: `${e.colors.from}2e` }} />
        <div className="relative flex items-start gap-3 sm:gap-5">
          {!props.embedded && <EmployeeAvatar id={e.member} mood={busy ? "working" : made ? "happy" : "idle"} className="size-16 shrink-0 sm:size-24" />}
          <div className="min-w-0 flex-1">
            <div className="flex items-start gap-2">
              <div className="min-w-0 flex-1">
                {props.embedded
                  ? <h2 className="text-[1.25rem] font-semibold leading-tight tracking-[-0.03em]">Ziggy&apos;s plan for you</h2>
                  : <><h1 className="text-[1.6rem] font-semibold leading-tight tracking-[-0.03em] sm:text-[1.9rem]">{e.name}</h1>
                    <p className="text-[13px] font-semibold" style={{ color: e.colors.rim }}>{e.role}</p></>}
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
            {canChat && settings.media && (
              <form id="chat" onSubmit={(ev) => { ev.preventDefault(); setChatFirst(ask.trim()); setAsk(""); setChat("studio"); }} className="mt-2.5 scroll-mt-24 flex max-w-2xl items-center gap-2">
                <div className="relative min-w-0 flex-1">
                  <MessageCircle className="pointer-events-none absolute start-3.5 top-1/2 size-4 -translate-y-1/2 text-ink-3" />
                  <input value={ask} onChange={(ev) => setAsk(ev.target.value)} maxLength={600} aria-label="Message Ziggy" placeholder="Ask Ziggy for anything…"
                    className="w-full rounded-full border border-line bg-panel py-2.5 pe-4 ps-10 text-[15px] outline-none transition focus:border-accent focus:ring-4 focus:ring-accent/10" />
                </div>
                <button type="submit" aria-label={ask.trim() ? "Send" : "Open chat"} className="flex size-10 shrink-0 items-center justify-center rounded-full text-white" style={{ background: e.colors.rim }}>
                  {ask.trim() ? <ArrowUp className="size-5" /> : <MessageCircle className="size-5" />}
                </button>
              </form>
            )}

            {!props.locked && kit && settings.media && (
              <div className="mt-4">
                <div className="flex flex-wrap items-center gap-2">
                  <button type="button" onClick={() => makePlan(7)} disabled={!!busy || !props.canEdit}
                    className="inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-[15px] font-semibold text-white shadow-lg transition hover:brightness-105 disabled:opacity-60" style={{ background: grad }}>
                    {busy === "week" ? <Loader2 className="size-5 animate-spin" /> : <Sparkles className="size-5" />}{needsNewWeek(rows, today) ? "Plan my week" : "Plan a fresh week"}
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
                {POINTS_ON && !props.guest && <Link href="/app/rewards" className="inline-flex items-center gap-1.5 rounded-full bg-soft px-4 py-2.5 text-[14px] font-semibold text-ink hover:bg-black/[.06]">Upgrade with Work Office Points</Link>}
              </div>
            )}
          </div>
        </div>
      </section>

      {!kit ? (
        <Box className="mt-5 p-8 text-center">
          <p className="text-[16px] font-semibold">I learn your business from your website.</p>
          <p className="mt-1 text-[14px] text-ink-3">Create one first (it only takes a minute), then come back and I&apos;ll plan your social media.</p>
          <Link href="/app/website/new" className="mt-4 inline-flex rounded-full px-4 py-2 text-[14px] font-semibold text-white" style={{ background: grad }}>Create a website</Link>
        </Box>
      ) : (
        <div className="mt-6 space-y-6">
          {props.locked && (
            <p className="flex items-start gap-2 rounded-2xl px-4 py-3 text-[13.5px]" style={{ background: e.colors.soft, color: e.colors.face }}>
              <Crown className="mt-0.5 size-4 shrink-0" />
              <span>{`This is a preview made from your website. On the ${AI_TEAM_PLAN} plan I plan every week by myself, and you post each one with a tap.`}</span>
            </p>
          )}

          {/* The first question: whose pictures? */}
          {!props.locked && props.canEdit && !settings.media && (
            <section aria-labelledby="zig-media">
              <h2 id="zig-media" className="text-[1.25rem] font-semibold tracking-[-0.02em]">How should I make your posts?</h2>
              <p className="mt-0.5 text-[14px] text-ink-3">You can change this any time in my settings.</p>
              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                <MediaCard e={e} icon={<Camera className="size-6" />} title="Use my own photos and videos"
                  text="I only use what you take on your phone: your work, your place, your people. You add them, I design every post around them."
                  onClick={() => chooseMedia("mine")} />
                <MediaCard e={e} icon={<Sparkles className="size-6" />} title="Ziggy makes them"
                  text="I design every post and video for you in your brand, using the photos on your website. Nothing for you to do."
                  onClick={() => chooseMedia("ziggy")} best />
              </div>
            </section>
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

          {/* Your posts: this week, or the whole calendar */}
          {(items.length > 0 || settings.media) && busy !== "week" && (
            <section>
              <div className="mb-3 flex flex-wrap items-center gap-x-3 gap-y-2">
                <h2 className="text-[1.25rem] font-semibold tracking-[-0.02em]">{props.locked ? "Your posts, by Ziggy" : "Your posts"}</h2>
                {week.length > 0 && <span className="text-[13px] text-ink-3">{`${weekPosted} of ${week.length} posted this week`}</span>}
                <div className="ms-auto inline-flex gap-1 rounded-full bg-soft p-1">
                  {([["week", "This week", LayoutList], ["calendar", "Calendar", CalendarDays]] as const).map(([k, label, Icon]) => (
                    <button key={k} type="button" onClick={() => setView(k)} aria-pressed={view === k}
                      className={cn("inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[13px] transition", view === k ? "bg-panel font-semibold shadow-sm" : "text-ink-2 hover:text-ink")}
                      style={view === k ? { color: e.colors.face } : undefined}><Icon className="size-4" />{label}</button>
                  ))}
                </div>
              </div>

              {view === "week" ? (
                <>
                  {up ? (
                    <TodayCard e={e} kit={kitFor(up.item)} piece={up.item.piece} index={up.item.index} date={up.item.date} when={up.when} locked={props.locked}
                      onPosted={() => markPosted(up.item)} onOpen={() => openItem(up.item)} onChat={chatAbout ? () => chatAbout(up.item) : undefined} />
                  ) : items.length > 0 ? (
                    <Box className="flex items-center gap-3 p-5">
                      <PartyPopper className="size-6 shrink-0" style={{ color: e.colors.rim }} />
                      <p className="min-w-0 flex-1 text-[14.5px]"><span className="font-semibold">Everything&apos;s posted. </span><span className="text-ink-3">Add how each one did and I&apos;ll make next week even better.</span></p>
                    </Box>
                  ) : null}
                  <div className="mt-4">
                    <WeekAgenda e={e} kitFor={kitFor} items={items} today={today} canAdd={!blocked && !!settings.media} busy={!!busy} onOpen={openItem} onAdd={addFor} onChat={chatAbout} onMoveItem={!blocked ? moveItem : undefined} />
                  </div>
                </>
              ) : (
                <CalendarView e={e} kitFor={kitFor} items={items} today={today} canAdd={!blocked && !!settings.media} busy={!!busy} onOpen={openItem} onAdd={addFor} onChat={chatAbout} onMoveItem={!blocked ? moveItem : undefined} />
              )}
            </section>
          )}

          {/* More to work with */}
          {!props.locked && props.siteId && (
            <section ref={moreRef} className="scroll-mt-4">
              <h2 className="mb-1 text-[1.05rem] font-semibold tracking-[-0.01em]">{mine ? "Your photos and videos" : "Help me make it even better"}</h2>
              <p className="mb-3 text-[13.5px] text-ink-3">{mine ? "Everything I post is made from these." : "Optional. I use these automatically in your next posts."}</p>
              <Box className={cn("p-4 sm:p-5", waitingForMedia && "ring-2")} >
                <div className="mb-4 inline-flex gap-1 rounded-full bg-soft p-1">
                  {([["photos", `Photos and videos${photos.length + videos.length ? ` (${photos.length + videos.length})` : ""}`], ["reviews", `Reviews${props.reviews.length ? ` (${props.reviews.length})` : ""}`], ["results", "What's working"]] as const).map(([k, label]) => (
                    <button key={k} type="button" onClick={() => setMore(k)} aria-pressed={more === k}
                      className={cn("rounded-full px-3 py-1.5 text-[13px] transition sm:px-3.5", more === k ? "bg-panel font-semibold shadow-sm" : "text-ink-2 hover:text-ink")} style={more === k ? { color: e.colors.face } : undefined}>{label}</button>
                  ))}
                </div>
                {more === "photos" && props.onOpenLibrary && (
                  <LibraryStrip photos={photos} videos={videos} onOpen={props.onOpenLibrary} color={e.colors.face} />
                )}
                {more === "photos" && !props.onOpenLibrary && (
                  <PhotoLibrary e={e} siteId={props.siteId} workspaceId={props.workspaceId} photos={photos} setPhotos={setPhotos} videos={videos} setVideos={setVideos}
                    firstIndex={mine ? 0 : siteCount} mine={mine} busy={!!busy} canEdit={props.canEdit}
                    onMake={(photo) => makePlan(1, { photo })} onMakeVideo={(v) => makePlan(1, { topic: v.note ? `${v.note} (as a short video)` : "A short video from our day", video: v.url })} />
                )}
                {more === "reviews" && <ReviewPicks e={e} reviews={props.reviews} busy={!!busy} canEdit={props.canEdit} onMake={(review) => makePlan(1, { review })} />}
                {more === "results" && <WhatWorks e={e} learn={learn} />}
              </Box>
            </section>
          )}

          {/* Inspiration */}
          {!props.locked && settings.media && (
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
              {!props.live && <p className="mt-2 px-1 text-[12px] text-ink-3">Trend search needs live AI, which isn&apos;t switched on for Work Office App yet.</p>}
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

        </div>
      )}

      {/* One post, in full */}
      {panel === "piece" && selRow && selPiece && kit && (
        <Sheet title={dayLabel(pieceDate(selRow.base, selPiece.day))} onClose={closePanel}>
          <div className="py-4">
            {canChat && selRow.id && (
              <button type="button" onClick={() => chatAbout?.({ row: selRow, piece: selPiece, index: selIndex, date: pieceDate(selRow.base, selPiece.day) })}
                className="mx-4 mb-3 flex w-[calc(100%-2rem)] items-center gap-3 rounded-2xl p-2.5 pe-4 text-start ring-1 ring-line transition hover:bg-soft/60" style={{ background: e.colors.soft }}>
                <EmployeeAvatar id="ziggy" className="size-11" />
                <span className="min-w-0 flex-1">
                  <span className="block text-[14px] font-semibold">Chat with Ziggy about this post</span>
                  <span className="block text-[12.5px] text-ink-3">Tell me what to change and I&apos;ll do it.</span>
                </span>
              </button>
            )}
            <PieceCard bare e={e} kit={kitFor({ row: selRow })} piece={selPiece} index={selIndex} dayLabel="" locked={props.locked}
              canRemix={!props.locked && props.live && !!selRow.id && selPiece.status !== "posted"} canTrack={!props.locked && !!selRow.id && props.canEdit}
              videos={videos} date={pieceDate(selRow.base, selPiece.day)}
              minDate={[today, dateKey(new Date(selRow.base))].sort()[1]}
              onMove={selRow.id && props.canEdit ? (d) => setPiece(selRow.id, selPiece.id, (p) => ({ ...p, day: Math.max(-400, Math.min(400, daysBetween(dateKey(new Date(selRow.base)), d))), pinned: true })) : undefined}
              onChange={(np) => setPiece(selRow.id, selPiece.id, () => np)}
              onRemove={() => { updateRow(selRow.id, (pl) => ({ ...pl, pieces: pl.pieces.filter((x) => x.id !== selPiece.id) })); setPanel(""); }}
              onRemix={(ask) => remix(selRow, selPiece, ask)}
              auto={props.accounts && props.siteId && selRow.id ? { accounts: props.accounts, ready: !!props.autoReady, siteId: props.siteId, workspaceId: props.workspaceId, date: pieceDate(selRow.base, selPiece.day), queued: props.queue?.find((q) => q.work_id === selRow.id && q.piece_id === selPiece.id) } : undefined} />
            {props.locked && <div className="px-4 pt-2"><UpgradeLink e={e} plan={AI_TEAM_PLAN} /></div>}
          </div>
        </Sheet>
      )}

      {chat && kit && props.siteId && (chat === "studio" || chatItem) && (
        <ZiggyChat key={chat === "studio" ? "studio" : `${chat.row}-${chat.piece}`} e={e} siteId={props.siteId} today={today}
          focus={chatItem ? { item: chatItem, kit: kitFor(chatItem) } : null}
          photos={chatItem ? kitFor(chatItem).photos.length : 0} live={props.live} canEdit={props.canEdit} busy={!!busy} first={chatFirst} next={up?.item ?? null}
          onClose={closeChat}
          onPiece={(x, np) => setPiece(x.row.id, x.piece.id, () => np)}
          onMove={moveItem}
          onRemove={(x) => updateRow(x.row.id, (pl) => ({ ...pl, pieces: pl.pieces.filter((y) => y.id !== x.piece.id) }))}
          onRemix={(x, a) => remix(x.row, x.piece, a)}
          onOpen={(x) => { setChat(null); openItem(x); }}
          onWeek={() => void makePlan(7)}
          onPost={(topic) => void makePlan(1, { topic })}
          onCalendar={() => setView("calendar")} />
      )}

      {panel === "settings" && (
        <Sheet title="Ziggy's settings" onClose={closePanel}>
          <div className="space-y-6 p-5">
            <div>
              <p className="text-[15px] font-semibold">Photos and videos</p>
              <p className="mt-0.5 text-[13.5px] text-ink-3">What I use to make your posts.</p>
              <div className="mt-3 space-y-2">
                {([["mine", "Only my own photos and videos", "I design every post around what you add from your phone."], ["ziggy", "Ziggy makes them", "I design everything in your brand, using your website's photos and any you add."]] as const).map(([v, title, text]) => (
                  <button key={v} type="button" onClick={() => changeSettings({ ...settings, media: v })} aria-pressed={settings.media === v} disabled={!props.canEdit}
                    className={cn("flex w-full items-start gap-3 rounded-2xl p-3 text-start ring-1 transition", settings.media === v ? "ring-2" : "ring-line hover:bg-soft")}
                    style={settings.media === v ? { ["--tw-ring-color" as string]: e.colors.rim, background: e.colors.soft } : undefined}>
                    <span className={cn("mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full ring-2", settings.media === v ? "" : "ring-line")} style={settings.media === v ? { background: e.colors.rim, ["--tw-ring-color" as string]: e.colors.rim } : undefined}>{settings.media === v && <Check className="size-3.5 text-white" />}</span>
                    <span><span className="block text-[14px] font-semibold">{title}</span><span className="block text-[13px] text-ink-3">{text}</span></span>
                  </button>
                ))}
              </div>
            </div>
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
                  <button key={p.value} type="button" onClick={() => toggle(p.value)} aria-pressed={platforms.includes(p.value)} disabled={!props.canEdit}
                    className={cn("inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-[13.5px] font-semibold ring-1 transition", platforms.includes(p.value) ? "bg-ink text-white ring-ink" : "bg-panel text-ink-2 ring-line hover:text-ink")}>
                    {platforms.includes(p.value) && <Check className="size-4" />}{p.label}
                  </button>
                ))}
              </div>
            </div>
            <p className="rounded-xl bg-soft px-4 py-3 text-[12.5px] text-ink-3">Nothing is ever posted without you. Posting by itself at the time you pick is coming soon.</p>
          </div>
        </Sheet>
      )}
    </div>
  );
}

function MediaCard({ e, icon, title, text, onClick, best }: { e: { colors: { rim: string; soft: string; face: string } }; icon: ReactNode; title: string; text: string; onClick: () => void; best?: boolean }) {
  return (
    <button type="button" onClick={onClick} className="group relative flex flex-col items-start gap-3 rounded-[22px] bg-panel p-5 text-start shadow-card ring-1 ring-line transition hover:-translate-y-0.5 hover:shadow-lg">
      {best && <span className="absolute end-4 top-4 rounded-full px-2.5 py-0.5 text-[11.5px] font-semibold" style={{ background: e.colors.soft, color: e.colors.face }}>Easiest</span>}
      <span className="flex size-12 items-center justify-center rounded-2xl" style={{ background: e.colors.soft, color: e.colors.rim }}>{icon}</span>
      <span>
        <span className="block text-[16px] font-semibold">{title}</span>
        <span className="mt-1 block text-[13.5px] leading-relaxed text-ink-3">{text}</span>
      </span>
      <span className="mt-auto inline-flex items-center gap-1 text-[13.5px] font-semibold" style={{ color: e.colors.rim }}>Choose this<ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" /></span>
    </button>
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

function Box({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn("rounded-[22px] bg-panel shadow-card ring-1 ring-line", className)}>{children}</div>;
}

/** In the hub: a peek at the content library, with the way in. */
function LibraryStrip({ photos, videos, onOpen, color }: { photos: SocialPhoto[]; videos: SocialPhoto[]; onOpen: () => void; color: string }) {
  const all = [...photos, ...videos].sort((a, b) => b.created_at.localeCompare(a.created_at)).slice(0, 6);
  const n = photos.length + videos.length;
  return (
    <div className="flex flex-wrap items-center gap-4">
      {all.length > 0 && (
        <div className="flex -space-x-3">
          {all.map((x) => x.kind === "video"
            ? <video key={x.id} src={`${x.url}#t=0.5`} muted playsInline preload="metadata" className="size-14 rounded-2xl object-cover ring-2 ring-panel" />
            // eslint-disable-next-line @next/next/no-img-element
            : <img key={x.id} src={x.url} alt="" className="size-14 rounded-2xl object-cover ring-2 ring-panel" />)}
        </div>
      )}
      <div className="min-w-0 flex-1">
        <p className="text-[14px] font-semibold">{n ? (n === 1 ? "1 photo or video in your content library" : `${n} photos and videos in your content library`) : "Your content library is empty"}</p>
        <p className="text-[13px] text-ink-3">{n ? "Add more, describe them and pick favourites there." : "Add photos and videos from your phone or computer. I design posts around them."}</p>
      </div>
      <button type="button" onClick={onOpen} className="inline-flex h-10 items-center gap-1.5 rounded-full bg-ink px-4 text-[13.5px] font-semibold text-on-ink">
        <Camera className="size-4" style={{ color }} />Open Content library
      </button>
    </div>
  );
}
