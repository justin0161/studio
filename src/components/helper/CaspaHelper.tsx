"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore, type CSSProperties, type FormEvent, type ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowUp, BellOff, BellRing, Clapperboard, EyeOff, X } from "lucide-react";
import { openIntro } from "@/lib/intro";
import { ARTICLES, pageHelp, searchGuide, type HelpLink } from "@/lib/help/guide";
import { GHOST_FACE, GHOST_PATH, GHOST_RIM, GHOST_VIOLET } from "@/components/ui";
import { cn } from "@/lib/utils";
import { RichText } from "@/components/ui/RichText";
import { POINTS_ON, TEAM_ON } from "@/lib/features";
import { EmployeeAvatar } from "@/components/employees/EmployeeAvatar";
import { askMyNotes } from "@/app/actions/notes";

/* ---------------------------------------------------------------- character */

export type Mood = "idle" | "happy" | "think" | "sleep" | "surprised";
const FIT = "scale(0.0333333) translate(-277 -22)";
// Eye centres in the 32-unit box (traced from the brand artwork).
const EYES = [{ x: 20.5, y: 11.7, rx: 1.55, ry: 2, r: 0 }, { x: 26.2, y: 11, rx: 1.45, ry: 1.9, r: 0 }];

/** The Morgan ghost with expressions. Eyes follow `look` (-1..1 on each axis). Plain eyes and an easy smile: friendly, not cutesy. */
export function GhostCharacter({ mood, look, className }: { mood: Mood; look: { x: number; y: number }; className?: string }) {
  // While the AI team is switched off, the helper is Maxxe.
  if (!TEAM_ON) return <EmployeeAvatar id="maxxe" mood={mood === "happy" || mood === "surprised" ? "happy" : mood === "think" ? "working" : "idle"} still={mood === "sleep"} className={className} />;
  const lx = mood === "think" ? -0.5 : mood === "sleep" ? 0 : look.x * 0.75;
  const ly = mood === "think" ? -0.7 : mood === "sleep" ? 0 : look.y * 0.6;
  const squint = mood === "happy" ? 0.82 : mood === "surprised" ? 1.12 : 1;
  return (
    <svg viewBox="0 0 32 32" className={cn("overflow-visible", className)} aria-hidden>
      <path transform={FIT} d={GHOST_PATH} fill={GHOST_VIOLET} stroke={GHOST_RIM} strokeWidth="52" strokeLinejoin="round" strokeLinecap="round" />
      <g style={{ transform: `translate(${lx}px, ${ly}px)`, transition: "transform .18s ease-out" }}>
        {EYES.map((e, i) =>
          mood === "sleep" ? (
            <path key={i} d={`M${e.x - 1.4} ${e.y + 0.4}L${e.x + 1.4} ${e.y + 0.1}`} fill="none" stroke={GHOST_FACE} strokeWidth=".95" strokeLinecap="round" />
          ) : (
            <g key={i} className="helper-blink" style={{ transformOrigin: `${e.x}px ${e.y}px` }}>
              <ellipse cx={e.x} cy={e.y} rx={e.rx * (mood === "surprised" ? 1.1 : 1)} ry={e.ry * squint} transform={`rotate(${e.r} ${e.x} ${e.y})`} fill={GHOST_FACE} />
            </g>
          ),
        )}
      </g>
      {mood === "happy" && <path d="M21.6 15.1Q23.9 17 26 14.5" fill="none" stroke={GHOST_FACE} strokeWidth="1" strokeLinecap="round" />}
      {(mood === "idle" || mood === "think") && <path d="M22 15.4Q24 16.2 25.7 14.8" fill="none" stroke={GHOST_FACE} strokeWidth=".95" strokeLinecap="round" />}
      {mood === "sleep" && <path d="M22.6 15.6L25.2 15.2" fill="none" stroke={GHOST_FACE} strokeWidth=".9" strokeLinecap="round" />}
      {mood === "surprised" && <ellipse cx="23.8" cy="15.9" rx=".8" ry="1" fill={GHOST_FACE} />}
    </svg>
  );
}

/* ---------------------------------------------------------------- helpers */

type Msg = { id: number; from: "caspa" | "you"; text: string; links?: HelpLink[]; asks?: string[]; source?: "guide" | "ai" | "notes" };
const STORE = "caspa-helper";
const SEEN = "caspa-helper-seen";
type Prefs = { hidden?: boolean; quiet?: boolean };

// Preferences live in this browser only, shared by every Morgan on the page.
let memoryPrefs = "{}";
function prefsSnapshot(): string {
  try { return localStorage.getItem(STORE) || "{}"; } catch { return memoryPrefs; }
}
function subscribePrefs(cb: () => void) {
  window.addEventListener("storage", cb);
  window.addEventListener("caspa-prefs", cb);
  return () => { window.removeEventListener("storage", cb); window.removeEventListener("caspa-prefs", cb); };
}
function writePrefs(p: Prefs) {
  memoryPrefs = JSON.stringify(p);
  try { localStorage.setItem(STORE, memoryPrefs); } catch { /* private mode: kept in memory */ }
  window.dispatchEvent(new Event("caspa-prefs"));
}
function parsePrefs(raw: string): Prefs {
  try { return JSON.parse(raw) as Prefs; } catch { return {}; }
}
function seen(key: string): boolean {
  try {
    const list = JSON.parse(sessionStorage.getItem(SEEN) || "[]") as string[];
    if (list.includes(key)) return true;
    sessionStorage.setItem(SEEN, JSON.stringify([...list, key].slice(-40)));
  } catch { /* storage blocked: show it */ }
  return false;
}

/** **bold** support without rendering any HTML. */
function Rich({ text }: { text: string }) {
  return <RichText text={text} />;
}

function guideAnswer(q: string): Omit<Msg, "id" | "from"> {
  const hits = searchGuide(q);
  if (!hits.length) return {
    text: "I'm not sure about that one yet, so I won't guess. Here are things I can definitely help with:",
    asks: ["How do I make a new website?", "How do I put my website online?", "How do I use my own domain?", "How do bookings work?"],
    source: "guide",
  };
  const [a, b] = hits;
  return { text: a.answer, links: a.links, asks: b ? [b.title] : undefined, source: "guide" };
}

/* ---------------------------------------------------------------- sidebar link */

// The app shows Morgan as an "Ask Morgan" item in the sidebar instead of a floating button.
// The helper and the sidebar item talk through this tiny store, so only the item re-renders.
type Shared = { open: boolean; mood: Mood; alert: boolean; fresh: boolean };
let shared: Shared = { open: false, mood: "idle", alert: false, fresh: true };
const watchers = new Set<() => void>();
function setShared(next: Shared) {
  if (next.open === shared.open && next.mood === shared.mood && next.alert === shared.alert && next.fresh === shared.fresh) return;
  shared = next;
  watchers.forEach((w) => w());
}
const watch = (cb: () => void) => { watchers.add(cb); return () => { watchers.delete(cb); }; };
const anchors = new Set<HTMLElement>();
const ANCHOR_EVENT = "caspa-anchor";
const TOGGLE_EVENT = "caspa-toggle";
/** The visible "Ask Morgan" item, if there is one on screen (the sidebar is hidden on phones). */
function visibleAnchor(): HTMLElement | null {
  for (const a of anchors) if (a.isConnected && a.getClientRects().length > 0) return a;
  return null;
}
/** Opens Morgan, or closes it if it's already open. */
export function toggleCaspa() { window.dispatchEvent(new Event(TOGGLE_EVENT)); }
const ASK_EVENT = "caspa-ask";
/** Opens Morgan and asks him a question, as if the person had typed it. */
export function askCaspa(question: string) { window.dispatchEvent(new CustomEvent<string>(ASK_EVENT, { detail: question })); }

/** Morgan's button: a small ghost in the top bar of the app that watches the pointer and shows when he has a tip. His chat opens just below it. */
export function AskCaspaButton({ onClick, className }: { onClick?: () => void; className?: string }) {
  const s = useSyncExternalStore(watch, () => shared, () => shared);
  const ref = useRef<HTMLButtonElement>(null);
  const [look, setLook] = useState({ x: 0, y: 0 });
  const [hover, setHover] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    anchors.add(el);
    window.dispatchEvent(new Event(ANCHOR_EVENT));
    let raf = 0;
    const move = (e: PointerEvent) => {
      if (raf) return;
      raf = requestAnimationFrame(() => {
        raf = 0;
        const r = el.getBoundingClientRect();
        if (!r.width) return;
        const dx = e.clientX - (r.left + r.height / 2), dy = e.clientY - (r.top + r.height / 2);
        const d = Math.max(1, Math.hypot(dx, dy));
        const k = Math.min(1, d / 200);
        setLook({ x: (dx / d) * k, y: (dy / d) * k });
      });
    };
    window.addEventListener("pointermove", move, { passive: true });
    return () => { anchors.delete(el); window.dispatchEvent(new Event(ANCHOR_EVENT)); window.removeEventListener("pointermove", move); if (raf) cancelAnimationFrame(raf); };
  }, []);
  const mood: Mood = hover && (s.mood === "idle" || s.mood === "sleep") ? "happy" : s.mood;
  const go = () => { onClick?.(); toggleCaspa(); };
  const ghost = (size: string) => (
    <span className={cn("caspa-mini relative shrink-0", size)}>
      <span className="helper-body absolute inset-0 block"><GhostCharacter mood={mood} look={look} className="size-full drop-shadow-[0_3px_6px_rgba(86,73,194,.25)]" /></span>
      {(s.alert || (s.fresh && !s.open)) && <span aria-hidden className={cn("absolute -end-0.5 -top-0.5 size-2.5 rounded-full ring-2 ring-panel", s.alert ? "bg-[#7428ea] animate-[helper-ping_2.4s_ease-out_infinite]" : "bg-[#7428ea]")} />}
    </span>
  );

  return (
      <button ref={ref} onClick={go} aria-label={s.alert ? "Ask Maxxe (has a tip for you)" : "Ask Maxxe"} aria-expanded={s.open} aria-haspopup="dialog"
        data-tip={s.open ? undefined : s.alert ? "Ask Maxxe · has a tip" : "Ask Maxxe"} data-tip-hint="Help with anything · press ?" data-tip-side="bottom"
        onPointerEnter={() => setHover(true)} onPointerLeave={() => setHover(false)}
        className={cn("group relative flex size-9 items-center justify-center rounded-full transition", s.open ? "bg-accent-soft ring-1 ring-inset ring-accent/25" : "hover:bg-soft", className)}>
        {ghost("size-[26px]")}
      </button>
  );
}


/* ---------------------------------------------------------------- the helper */

/**
 * Morgan, the little ghost who lives in the corner of the app. Click for help on the
 * current page, ask a question, or let it pop up a tip now and then (quiet mode turns
 * that off). Answers come from the built-in guide, or from Claude when it's set up.
 */
/** Beside a sidebar item ("side"), or dropping down below a button in the top bar ("below"). */
type Spot = { below: false; rtl: boolean; side: number; bottom: number; arrow: number } | { below: true; rtl: boolean; top: number; end: number; arrow: number };
type PointsInfo = { balance: number; latest: { id: string; points: number; note: string | null } | null };
const POINTS_SEEN = "caspa-points-seen";

export function CaspaHelper({ aiLive, name, placement = "app", points }: { aiLive: boolean; name?: string; placement?: "app" | "editor"; points?: PointsInfo }) {
  const path = usePathname() || "/app";
  const help = pageHelp(path);
  const raw = useSyncExternalStore(subscribePrefs, prefsSnapshot, () => null);
  const ready = raw !== null;
  const prefs = parsePrefs(raw ?? "{}");
  const [open, setOpen] = useState(false);
  const [nudge, setNudge] = useState<string | null>(null);
  const [cheer, setCheer] = useState<string | null>(null);
  const [mood, setMood] = useState<Mood>("idle");
  const [look, setLook] = useState({ x: 0, y: 0 });
  const [boo, setBoo] = useState(0);
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const ghost = useRef<HTMLButtonElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const idle = useRef<ReturnType<typeof setTimeout> | null>(null);
  const nextId = useRef(1);
  const opener = useRef<HTMLElement | null>(null);
  const inApp = placement === "app";
  // In the app the sidebar item is always there, so "hidden" just means no pop-ups.
  // In a lesson Morgan is already on screen as the teacher, so it keeps its tips to itself.
  const quiet = !!prefs.quiet || (inApp && !!prefs.hidden) || path.startsWith("/app/learn/");
  const hidden = !inApp && !!prefs.hidden;
  const moodRef = useRef<Mood>("idle");
  useEffect(() => { moodRef.current = mood; }, [mood]);
  const save = (p: Prefs) => writePrefs(p);

  // Eyes follow the pointer; falls asleep after a minute of nothing happening.
  useEffect(() => {
    let raf = 0;
    const wake = () => {
      if (moodRef.current === "sleep") { setMood("surprised"); setTimeout(() => setMood((m) => (m === "surprised" ? "idle" : m)), 700); }
      if (idle.current) clearTimeout(idle.current);
      idle.current = setTimeout(() => setMood((m) => (m === "idle" ? "sleep" : m)), 60_000);
    };
    const move = (e: PointerEvent) => {
      wake();
      if (raf) return;
      raf = requestAnimationFrame(() => {
        raf = 0;
        const r = ghost.current?.getBoundingClientRect();
        if (!r) return;
        const dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2);
        const d = Math.max(1, Math.hypot(dx, dy));
        const k = Math.min(1, d / 260);
        setLook({ x: (dx / d) * k, y: (dy / d) * k });
      });
    };
    window.addEventListener("pointermove", move, { passive: true });
    window.addEventListener("keydown", wake);
    wake();
    return () => { window.removeEventListener("pointermove", move); window.removeEventListener("keydown", wake); if (raf) cancelAnimationFrame(raf); if (idle.current) clearTimeout(idle.current); };
  }, []);

  // Celebrate new Maxxe Points (once per award, remembered in this browser).
  const latestId = points?.latest?.id;
  useEffect(() => {
    if (!POINTS_ON || !ready || hidden || quiet || !latestId || !points?.latest || path === "/app/rewards") return;
    let last: string | null = null;
    try { last = localStorage.getItem(POINTS_SEEN); } catch { return; }
    if (last === latestId) return;
    const { points: n, note } = points.latest;
    const t = setTimeout(() => {
      try { localStorage.setItem(POINTS_SEEN, latestId); } catch { /* ignore */ }
      setNudge(null);
      setCheer(last === null
        ? `You've got ${points.balance.toLocaleString("en-GB")} Maxxe Points! Spend them on extra websites and AI.`
        : `+${n} Maxxe Points! ${note ?? ""}`.trim());
      setMood("happy");
    }, 1200);
    return () => clearTimeout(t);
  }, [ready, hidden, quiet, latestId, points, path]);
  useEffect(() => {
    if (!cheer) return;
    const t = setTimeout(() => { setCheer(null); setMood((m) => (m === "happy" ? "idle" : m)); }, 10_000);
    return () => clearTimeout(t);
  }, [cheer]);

  // A friendly tip the first time someone visits each part of the app this session.
  useEffect(() => {
    if (!ready || hidden || quiet || open || cheer) return;
    const key = help.where;
    const t = setTimeout(() => {
      if (seen(key)) return;
      setNudge(help.nudge);
      setMood("happy");
    }, 2200);
    return () => clearTimeout(t);
  }, [ready, hidden, quiet, open, cheer, help.where, help.nudge]);
  useEffect(() => {
    if (!nudge) return;
    const t = setTimeout(() => { setNudge(null); setMood((m) => (m === "happy" ? "idle" : m)); }, 12_000);
    return () => clearTimeout(t);
  }, [nudge]);

  const greet = useCallback((): Msg => ({
    id: nextId.current++, from: "caspa",
    text: `Hi${name ? ` ${name.split(" ")[0]}` : ""}! I'm Maxxe. You're in ${help.where}. What can I help with?`,
  }), [name, help.where]);

  const openPanel = useCallback(() => {
    const a = document.activeElement;
    opener.current = a instanceof HTMLElement && a !== document.body ? a : null;
    setNudge(null);
    setOpen(true);
    setMood("happy");
    // Keep a conversation going; otherwise greet afresh for the page they're on.
    setMsgs((m) => (m.length > 1 ? m : [greet()]));
    setTimeout(() => setMood((x) => (x === "happy" ? "idle" : x)), 1400);
    // Only jump into the text box with a mouse; on phones it would pop the keyboard up over Morgan.
    if (window.matchMedia("(pointer: fine)").matches) setTimeout(() => input.current?.focus({ preventScroll: true }), 220);
  }, [greet]);

  // "?" opens Morgan from anywhere (not while typing); Esc closes.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && open) { setOpen(false); (ghost.current ?? opener.current)?.focus(); return; }
      if (e.key !== "?" || e.ctrlKey || e.metaKey || e.altKey) return;
      const t = e.target as HTMLElement | null;
      if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return;
      e.preventDefault();
      if (prefs.hidden) save({ ...prefs, hidden: false });
      openPanel();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  // Tell the sidebar item how Morgan is doing, and open or close when it's clicked.
  useEffect(() => {
    setShared({ open, mood, alert: !!(nudge || cheer) && !open, fresh: msgs.length === 0 });
  }, [open, mood, nudge, cheer, msgs.length]);
  useEffect(() => {
    if (!inApp) return;
    const toggle = () => {
      if (open) { setOpen(false); setMood("idle"); }
      else { setCheer(null); setMood("surprised"); setTimeout(openPanel, 120); }
    };
    window.addEventListener(TOGGLE_EVENT, toggle);
    return () => window.removeEventListener(TOGGLE_EVENT, toggle);
  }, [inApp, open, openPanel]);

  // Drop down below the ghost in the top bar (or sit beside a sidebar item); with neither on screen, along the bottom.
  const [spot, setSpot] = useState<Spot | null>(null);
  const showing = open || !!nudge || !!cheer;
  useEffect(() => {
    if (!inApp || !showing) return;
    let raf = 0;
    const measure = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const a = visibleAnchor();
        if (!a) { setSpot(null); return; }
        const r = a.getBoundingClientRect(), H = window.innerHeight, W = window.innerWidth;
        const rtl = getComputedStyle(a).direction === "rtl";
        if (!a.closest("aside")) {
          // In the top bar: open underneath, lined up with the button's far edge, the arrow under the ghost.
          // Keep the whole chat on screen (it's up to 370px wide), then aim the arrow at the ghost.
          const width = Math.min(370, W - 24);
          const end = Math.max(12, Math.min(Math.round(rtl ? r.left : W - r.right), W - width - 12));
          const centre = r.left + r.width / 2;
          const arrow = Math.round(rtl ? centre - end - 6 : W - end - centre - 6);
          setSpot({ below: true, rtl, top: Math.round(r.bottom + 10), end, arrow: Math.max(10, arrow) });
          return;
        }
        const bottom = Math.max(12, Math.min(H - r.bottom - 4, H - 200));
        const arrow = Math.max(14, H - (r.top + r.height / 2) - bottom - 6);
        // Measure from the sidebar's edge so the bubble never overlaps it.
        const edge = a.closest("aside")?.getBoundingClientRect() ?? r;
        setSpot({ below: false, rtl, side: Math.round(rtl ? W - edge.left + 12 : edge.right + 12), bottom: Math.round(bottom), arrow: Math.round(arrow) });
      });
    };
    measure();
    window.addEventListener("resize", measure);
    window.addEventListener("transitionend", measure);
    window.addEventListener(ANCHOR_EVENT, measure);
    return () => { cancelAnimationFrame(raf); window.removeEventListener("resize", measure); window.removeEventListener("transitionend", measure); window.removeEventListener(ANCHOR_EVENT, measure); };
  }, [inApp, showing]);

  useEffect(() => { list.current?.scrollTo({ top: list.current.scrollHeight, behavior: "smooth" }); }, [msgs, busy]);

  const ask = async (q: string) => {
    const question = q.trim().slice(0, 600);
    if (!question || busy) return;
    const history = msgs.filter((m) => m.id > 1).map((m) => ({ role: m.from === "you" ? "user" : "assistant", text: m.text }));
    setMsgs((m) => [...m, { id: nextId.current++, from: "you", text: question }]);
    setDraft("");
    setBusy(true);
    setMood("think");
    let reply: Omit<Msg, "id" | "from"> | null = null;
    if (aiLive) {
      try {
        const res = await fetch("/api/helper", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ question, path, history }) });
        const j = (await res.json()) as { answer?: string; links?: HelpLink[]; error?: string };
        if (res.ok && j.answer) reply = { text: j.answer, links: j.links, source: "ai" };
        else if (res.status === 429 && j.error) reply = { text: `${j.error} Meanwhile, here's what my guide says:\n\n${guideAnswer(question).text}`, links: guideAnswer(question).links, source: "guide" };
      } catch { /* fall back to the guide */ }
    } else {
      await new Promise((r) => setTimeout(r, 450 + Math.random() * 350));
    }
    // Without an AI answer, Morgan looks through what you wrote in My notes before his guide.
    if (!reply && inApp) {
      try {
        const found = await askMyNotes(question);
        if (found.length) {
          const quote = found.map((n) => `“${n.body.trim()}”`).join("\n\n");
          reply = { text: `${found.length === 1 ? "Here's what you wrote in **My notes**:" : "I found these in **My notes**:"}\n\n${quote}`, links: [{ label: "Open My notes", href: "/app/notes" }], source: "notes" };
        }
      } catch { /* the guide still answers */ }
    }
    reply ??= guideAnswer(question);
    setMsgs((m) => [...m, { id: nextId.current++, from: "caspa", ...reply }]);
    setBusy(false);
    setMood("happy");
    setTimeout(() => setMood((x) => (x === "happy" ? "idle" : x)), 1600);
  };

  // Another part of the app can hand Morgan a question (askCaspa): he opens and answers it.
  useEffect(() => {
    if (!inApp) return;
    const onAsk = (e: Event) => {
      const q = (e as CustomEvent<string>).detail;
      if (typeof q !== "string" || !q.trim()) return;
      if (prefs.hidden) save({ ...prefs, hidden: false });
      setCheer(null); setNudge(null);
      openPanel();
      void ask(q);
    };
    window.addEventListener(ASK_EVENT, onAsk);
    return () => window.removeEventListener(ASK_EVENT, onAsk);
  });

  const submit = (e: FormEvent) => { e.preventDefault(); void ask(draft); };
  const poke = () => {
    setBoo((n) => n + 1);
    if (open) { setOpen(false); setMood("idle"); } else { setMood("surprised"); setTimeout(openPanel, 260); }
  };

  if (!ready) return null;
  // In the app, nothing floats: Morgan only appears when asked from the top bar, or with a tip.
  if (inApp && !showing) return null;

  // In the editor Morgan sits bottom-left so it never covers the AI box or the publish controls.
  const below = inApp && spot?.below;
  const pos = inApp
    ? (spot ? (spot.below ? "items-end" : "items-start") : "inset-x-3 bottom-3 items-center sm:inset-x-auto sm:start-4 sm:items-start")
    : "bottom-24 start-3 items-start lg:bottom-5 lg:start-5";
  const place: CSSProperties | undefined = inApp && spot
    ? spot.below
      ? { top: spot.top, ...(spot.rtl ? { left: spot.end } : { right: spot.end }) }
      : { bottom: spot.bottom, ...(spot.rtl ? { right: spot.side } : { left: spot.side }) }
    : undefined;
  // A little pointer on the bubble's edge, aimed at the button that opened it.
  const pointer = (bg: string) => inApp && spot
    ? spot.below
      ? <span aria-hidden className={cn("absolute -top-1.5 size-3 rotate-45", bg)} style={spot.rtl ? { left: spot.arrow } : { right: spot.arrow }} />
      : <span aria-hidden className={cn("absolute -start-1.5 size-3 rotate-45", bg)} style={{ bottom: `min(${spot.arrow}px, calc(100% - 22px))` }} />
    : !inApp ? <span aria-hidden className={cn("absolute -bottom-1.5 start-7 size-3 rotate-45 [clip-path:polygon(100%_0,100%_100%,0_100%)]", bg)} /> : null;
  const grow = below ? "origin-top-right rtl:origin-top-left" : "origin-bottom-left";

  if (hidden) {
    return (
      <button onClick={() => { save({ ...prefs, hidden: false }); openPanel(); }} aria-label="Bring Maxxe back"
        className="caspa-helper group fixed bottom-24 end-0 z-[45] flex h-11 w-9 items-center justify-start overflow-hidden rounded-s-2xl bg-panel ps-1.5 shadow-lift ring-1 ring-line transition-[width] hover:w-12 print:hidden">
        <GhostCharacter mood="idle" look={{ x: -0.6, y: 0 }} className="size-8 -scale-x-100 transition group-hover:rotate-[-8deg]" />
      </button>
    );
  }

  return (
    <div className={cn("caspa-helper fixed z-[45] flex flex-col print:hidden", inApp && "caspa-docked", pos)} style={place}>
      {open && (
        <section role="dialog" aria-label="Maxxe, your helper"
          className={cn("flex w-[min(370px,calc(100vw-1.5rem))] flex-col", inApp ? (below ? "max-h-[min(580px,calc(100dvh-5.5rem))]" : "max-h-[min(580px,calc(100dvh-1.5rem))]") : "mb-3 max-h-[min(560px,calc(100dvh-8rem))]", grow, "overflow-hidden rounded-[22px] bg-panel shadow-[0_24px_70px_-20px_rgba(39,32,96,.45)] ring-1 ring-line animate-[helper-pop_.32s_cubic-bezier(.2,1.2,.4,1)_both]")}>
          <header className="flex items-center gap-3 bg-[linear-gradient(135deg,#7428ea,#9b4dff)] px-4 py-3 text-white">
            <span className="flex size-10 items-center justify-center rounded-full bg-white/15"><GhostCharacter mood={busy ? "think" : "happy"} look={{ x: 0, y: 0 }} className="size-8" /></span>
            <div className="min-w-0 flex-1">
              <p className="text-[15px] font-semibold leading-tight">Maxxe</p>
              <p className="truncate text-[12px] text-white/75">{busy ? "Thinking…" : "Always here to help"}</p>
            </div>
            {inApp && (
              <button onClick={() => { setOpen(false); openIntro(); }} aria-label="Watch the intro tour" title="Watch the intro tour"
                className="rounded-lg p-2 text-white/80 transition hover:bg-white/15 hover:text-white"><Clapperboard className="size-4" /></button>
            )}
            <button onClick={() => save({ ...prefs, quiet: !prefs.quiet })} aria-label={prefs.quiet ? "Turn pop-up tips on" : "Turn pop-up tips off"} title={prefs.quiet ? "Pop-up tips are off" : "Pop-up tips are on"}
              className="rounded-lg p-2 text-white/80 transition hover:bg-white/15 hover:text-white">{prefs.quiet ? <BellOff className="size-4" /> : <BellRing className="size-4" />}</button>
            {!inApp && (
              <button onClick={() => { setOpen(false); save({ ...prefs, hidden: true }); }} aria-label="Hide Maxxe" title="Hide Maxxe (press ? to bring me back)"
                className="rounded-lg p-2 text-white/80 transition hover:bg-white/15 hover:text-white"><EyeOff className="size-4" /></button>
            )}
            <button onClick={() => { setOpen(false); setMood("idle"); opener.current?.focus({ preventScroll: true }); }} aria-label="Close" className="rounded-lg p-2 text-white/80 transition hover:bg-white/15 hover:text-white"><X className="size-4" /></button>
          </header>

          <div ref={list} className="min-h-0 flex-1 space-y-3 overflow-y-auto overscroll-contain px-4 py-4" aria-live="polite">
            {msgs.map((m, i) => (
              <div key={m.id} className={cn("flex animate-[helper-msg_.28s_ease-out_both]", m.from === "you" && "justify-end")}>
                <div className={cn("max-w-[88%] text-[13.5px] leading-relaxed", m.from === "you" ? "rounded-2xl rounded-br-md bg-accent px-3.5 py-2 text-white" : "text-ink-2")}>
                  {m.from === "caspa" ? (
                    <div className="rounded-2xl rounded-tl-md bg-soft px-3.5 py-2.5">
                      <Rich text={m.text} />
                      {m.links && m.links.length > 0 && (
                        <div className="mt-2.5 flex flex-wrap gap-1.5">
                          {m.links.map((l) => <Link key={l.href} href={l.href} onClick={() => setOpen(false)} className="rounded-full bg-panel px-3 py-1 text-[12.5px] font-semibold text-accent ring-1 ring-line transition hover:ring-accent">{l.label} →</Link>)}
                        </div>
                      )}
                      {m.source === "guide" && i > 0 && <p className="mt-2 text-[11px] text-ink-3">From Maxxe&apos;s guide</p>}
                      {m.source === "notes" && <p className="mt-2 text-[11px] text-ink-3">From your notes, only you can see them</p>}
                    </div>
                  ) : m.text}
                  {m.asks && (
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {m.asks.map((a) => <button key={a} onClick={() => void ask(a)} className="rounded-full border border-line px-3 py-1 text-start text-[12.5px] font-medium text-ink-2 transition hover:border-accent hover:text-accent">{a}</button>)}
                    </div>
                  )}
                </div>
              </div>
            ))}
            {msgs.length === 1 && help.tips.length > 0 && (
              <div className="grid gap-1.5 animate-[helper-msg_.3s_.08s_ease-out_both]">
                {help.tips.map((t) => {
                  const cls = "flex items-center gap-2.5 rounded-xl border border-line px-3 py-2.5 text-start text-[13px] font-medium text-ink-2 transition hover:border-accent hover:bg-accent-soft/40 hover:text-ink";
                  const dot = <span className="size-1.5 shrink-0 rounded-full bg-[#4a3ad0]" />;
                  return t.href
                    ? <Link key={t.text} href={t.href} onClick={() => setOpen(false)} className={cls}>{dot}{t.text}</Link>
                    : t.ask ? <button key={t.text} onClick={() => void ask(t.ask!)} className={cls}>{dot}{t.text}</button>
                    : <p key={t.text} className={cn(cls, "cursor-default hover:border-line hover:bg-transparent")}>{dot}{t.text}</p>;
                })}
              </div>
            )}
            {busy && (
              <div className="flex"><div className="flex gap-1 rounded-2xl rounded-tl-md bg-soft px-3.5 py-3" aria-label="Maxxe is thinking">
                {[0, 1, 2].map((d) => <span key={d} className="size-1.5 rounded-full bg-ink-3 animate-[helper-dot_1s_ease-in-out_infinite]" style={{ animationDelay: `${d * 150}ms` }} />)}
              </div></div>
            )}
          </div>

          <form onSubmit={submit} className="border-t border-line p-3">
            <div className="flex items-center gap-2 rounded-full bg-soft py-1 ps-4 pe-1 ring-1 ring-transparent transition focus-within:bg-panel focus-within:ring-accent">
              <input ref={input} value={draft} onChange={(e) => setDraft(e.target.value)} maxLength={600} placeholder="Ask me anything about Maxxe…" aria-label="Ask Maxxe a question"
                className="h-9 min-w-0 flex-1 bg-transparent text-[13.5px] outline-none placeholder:text-ink-3" />
              <button disabled={!draft.trim() || busy} aria-label="Send" className="flex size-8 shrink-0 items-center justify-center rounded-full bg-ink text-on-ink transition disabled:opacity-30"><ArrowUp className="size-4" /></button>
            </div>
            <p className="mt-2 px-2 text-center text-[11px] text-ink-3">{aiLive ? "AI answers can make mistakes. Check anything important." : `I answer from my built-in guide (${ARTICLES.length} topics).`}<span className="hidden [@media(pointer:fine)]:inline"> Press <kbd className="rounded bg-soft px-1 font-sans">?</kbd> any time.</span></p>
          </form>
        </section>
      )}

      {cheer && !open && (
        <div className={cn("w-[min(270px,calc(100vw-6rem))] animate-[helper-pop_.35s_cubic-bezier(.2,1.3,.4,1)_both]", grow, !inApp && "mb-2 ms-2")} role="status">
          <div className="relative overflow-hidden rounded-2xl bg-[linear-gradient(135deg,#7428ea,#9b4dff)] p-3.5 text-[13.5px] leading-relaxed text-white shadow-lift">
            <span aria-hidden className="pointer-events-none absolute -end-3 -top-3 text-[44px] opacity-20">✦</span>
            <button onClick={() => { setCheer(null); setMood("idle"); }} aria-label="Dismiss" className="absolute end-1.5 top-1.5 rounded-md p-1 text-white/70 hover:bg-white/15 hover:text-white"><X className="size-3.5" /></button>
            <p className="pe-5 font-medium">{cheer}</p>
            <div className="mt-2.5 flex gap-2">
              <Link href="/app/rewards" onClick={() => { setCheer(null); setMood("idle"); }} className="rounded-full bg-white px-3 py-1.5 text-[12.5px] font-semibold text-[#4338a7]">See my points</Link>
              <button onClick={() => { setCheer(null); setMood("idle"); }} className="rounded-full px-3 py-1.5 text-[12.5px] font-medium text-white/80 hover:bg-white/15">Nice!</button>
            </div>
            {pointer("bg-[#5447c2]")}
          </div>
        </div>
      )}

      {nudge && !open && !cheer && (
        <div className={cn("w-[min(270px,calc(100vw-6rem))] animate-[helper-pop_.35s_cubic-bezier(.2,1.3,.4,1)_both]", grow, !inApp && "mb-2 ms-2")} role="status">
          <div className="relative rounded-2xl bg-panel p-3.5 text-[13.5px] leading-relaxed text-ink-2 shadow-lift ring-1 ring-line">
            <button onClick={() => { setNudge(null); setMood("idle"); }} aria-label="Dismiss tip" className="absolute end-1.5 top-1.5 rounded-md p-1 text-ink-3 hover:bg-soft hover:text-ink"><X className="size-3.5" /></button>
            <div className="flex items-start gap-2.5 pe-5">
              {inApp && <span className="caspa-mini relative mt-0.5 size-7 shrink-0"><span className="helper-body absolute inset-0 block"><GhostCharacter mood="happy" look={{ x: 0, y: 0 }} className="size-full" /></span></span>}
              <p>{nudge}</p>
            </div>
            <div className="mt-2.5 flex gap-2">
              <button onClick={openPanel} className="rounded-full bg-ink px-3 py-1.5 text-[12.5px] font-semibold text-on-ink">Show me</button>
              <button onClick={() => { setNudge(null); setMood("idle"); }} className="rounded-full px-3 py-1.5 text-[12.5px] font-medium text-ink-3 hover:bg-soft">Not now</button>
            </div>
            {pointer(below ? "bg-panel ring-1 ring-line [clip-path:polygon(0_0,100%_0,0_100%)]" : inApp ? "bg-panel ring-1 ring-line [clip-path:polygon(0_0,0_100%,100%_100%)] rtl:[clip-path:polygon(0_0,100%_0,100%_100%)]" : "bg-panel ring-1 ring-line")}
          </div>
        </div>
      )}

      {!inApp && <button ref={ghost} onClick={poke} aria-label={open ? "Close Maxxe" : "Ask Maxxe for help"} aria-expanded={open}
        onPointerEnter={() => setMood((m) => (m === "idle" || m === "sleep" ? "happy" : m))}
        onPointerLeave={() => setMood((m) => (m === "happy" && !nudge && !cheer ? "idle" : m))}
        className="group relative size-16 rounded-full outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-4 sm:size-[72px]">
        <span aria-hidden className="helper-shadow absolute bottom-0 left-1/2 h-2 w-9 -translate-x-1/2 rounded-[50%] bg-[#1e195b]/25 blur-[2px]" />
        <span key={boo} className={cn("helper-body absolute inset-0 block", boo > 0 && "helper-boo")}>
          <GhostCharacter mood={mood} look={look} className="size-full drop-shadow-[0_6px_12px_rgba(86,73,194,.28)]" />
        </span>
        {mood === "sleep" && (
          <span aria-hidden className="pointer-events-none absolute -top-1 end-1 text-[12px] font-bold text-[#4a3ad0]">
            {["z", "z", "Z"].map((z, i) => <span key={i} className="helper-z absolute" style={{ animationDelay: `${i * 0.8}s`, right: `${i * 6}px` }}>{z}</span>)}
          </span>
        )}
        {!open && !nudge && !cheer && msgs.length === 0 && <Pulse />}
      </button>}
    </div>
  );
}

function Pulse(): ReactNode {
  return <span aria-hidden className="absolute end-1 top-2 size-2.5 rounded-full bg-[#7428ea] ring-2 ring-white animate-[helper-ping_2.4s_ease-out_infinite]" />;
}

let lifts = 0;
/** While `active`, Morgan floats higher so it never covers a sticky Save bar. */
export function useLiftHelper(active: boolean) {
  useEffect(() => {
    if (!active) return;
    lifts++;
    document.documentElement.dataset.savebar = "1";
    return () => { if (--lifts <= 0) { lifts = 0; delete document.documentElement.dataset.savebar; } };
  }, [active]);
}
