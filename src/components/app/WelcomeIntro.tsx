"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowRight, Captions, Maximize2, Minimize2, Pause, Play, RotateCcw, X } from "lucide-react";
import { GhostCharacter } from "@/components/helper/CaspaHelper";
import { markIntroSeen } from "@/app/actions/intro";
import { chapterAt, cueAt, INTRO_CHAPTERS, INTRO_DURATION, INTRO_EVENT, INTRO_VIDEO } from "@/lib/intro";
import { cn } from "@/lib/utils";
import { LEARN_ON } from "@/lib/features";

type Phase = "idle" | "flight" | "open";

/**
 * The first thing a new person sees: Work Office App flies across the screen, leaving a trail of sparkles,
 * then opens the intro video. Plays by itself once, the first time someone signs in to a real account; Learn and the help menu replay it.
 */
export function WelcomeIntro({ firstVisit }: { firstVisit: boolean }) {
  const path = usePathname() || "/app";
  const [phase, setPhase] = useState<Phase>("idle");
  const [replay, setReplay] = useState(false);
  const marked = useRef(false);

  const open = useCallback((isReplay: boolean) => {
    setReplay(isReplay);
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    setPhase(reduce || isReplay ? "open" : "flight");
  }, []);

  // First visit: wait a moment so the dashboard has painted, then fly in. Not in the middle of creating a website.
  // It counts as seen the moment it starts, so leaving or skipping part-way never brings it back.
  useEffect(() => {
    if (!firstVisit || marked.current || path.startsWith("/app/create")) return;
    const t = setTimeout(() => {
      marked.current = true;
      markIntroSeen().catch(() => {});
      open(false);
    }, 900);
    return () => clearTimeout(t);
  }, [firstVisit, path, open]);

  useEffect(() => {
    const on = () => open(true);
    window.addEventListener(INTRO_EVENT, on);
    return () => window.removeEventListener(INTRO_EVENT, on);
  }, [open]);

  if (phase === "idle") return null;
  return (
    <div className="fixed inset-0 z-[95]" role="dialog" aria-modal="true" aria-label="Welcome to Work Office App">
      <div aria-hidden className={cn("absolute inset-0 bg-[#090715]/60 backdrop-blur-[6px] transition-opacity duration-700", phase === "open" ? "opacity-100" : "opacity-90")}
        style={{ animation: "intro-veil .8s ease both" }} />
      {phase === "flight" && <Flight onDone={() => setPhase("open")} onSkip={() => setPhase("open")} />}
      {phase === "open" && <Player replay={replay} onClose={() => setPhase("idle")} />}
    </div>
  );
}

// ---------------------------------------------------------------- the flight

/** Where Work Office App flies, as fractions of the screen: in from the bottom left, up and over, a loop, a swing out and back to the middle. */
const ROUTE: [number, number][] = [
  [-0.12, 0.92], [0.1, 0.66], [0.28, 0.38], [0.46, 0.2], [0.64, 0.2], [0.74, 0.36], [0.66, 0.52], [0.52, 0.48],
  [0.5, 0.32], [0.62, 0.2], [0.82, 0.24], [0.9, 0.44], [0.8, 0.62], [0.62, 0.62], [0.5, 0.5],
];
const FLIGHT_MS = 3400;

function catmull(p: [number, number][], t: number): [number, number] {
  const n = p.length - 1;
  const s = Math.min(n - 1e-6, Math.max(0, t * n));
  const i = Math.floor(s), u = s - i;
  const p0 = p[Math.max(0, i - 1)], p1 = p[i], p2 = p[i + 1], p3 = p[Math.min(n, i + 2)];
  const f = (a: number, b: number, c: number, d: number) => 0.5 * (2 * b + (-a + c) * u + (2 * a - 5 * b + 4 * c - d) * u * u + (-a + 3 * b - 3 * c + d) * u * u * u);
  return [f(p0[0], p1[0], p2[0], p3[0]), f(p0[1], p1[1], p2[1], p3[1])];
}
const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2) * 0.35 + t * 0.65;
const SPARK_COLORS = ["#bfb9f4", "#c4bef5", "#ffffff", "#9c94db", "#c0bbe8", "#fde68a"];

function Flight({ onDone, onSkip }: { onDone: () => void; onSkip: () => void }) {
  const ghost = useRef<HTMLDivElement>(null);
  const trail = useRef<HTMLDivElement>(null);
  const [landed, setLanded] = useState(false);

  useEffect(() => {
    const g = ghost.current, layer = trail.current;
    if (!g || !layer) return;
    let raf = 0, t0 = 0, last: [number, number] | null = null, face = 1, tilt = 0, sinceSpark = 0;
    const W = () => window.innerWidth, H = () => window.innerHeight;
    const spark = (x: number, y: number, big = false) => {
      const el = document.createElement("span");
      const size = big ? 10 + Math.random() * 14 : 4 + Math.random() * 8;
      el.className = "intro-spark";
      el.style.cssText = `left:${x}px;top:${y}px;width:${size}px;height:${size}px;--c:${SPARK_COLORS[Math.floor(Math.random() * SPARK_COLORS.length)]};--dx:${(Math.random() - 0.5) * (big ? 260 : 50)}px;--dy:${(big ? -1 : 1) * Math.random() * (big ? 220 : 40) + 10}px;--r:${Math.random() * 180}deg;animation-duration:${big ? 1100 : 700 + Math.random() * 600}ms`;
      el.addEventListener("animationend", () => el.remove());
      layer.appendChild(el);
    };
    const frame = (now: number) => {
      if (!t0) t0 = now;
      const k = Math.min(1, (now - t0) / FLIGHT_MS);
      const [fx, fy] = catmull(ROUTE, ease(k));
      const x = fx * W(), y = fy * H();
      if (last) {
        const dx = x - last[0], dy = y - last[1];
        const dist = Math.hypot(dx, dy);
        if (Math.abs(dx) > 0.6) face += ((dx > 0 ? 1 : -1) - face) * 0.18;
        tilt += (Math.max(-34, Math.min(34, (Math.atan2(dy, Math.abs(dx) + 0.001) * 180) / Math.PI * 0.8)) - tilt) * 0.2;
        sinceSpark += dist;
        while (sinceSpark > 9) { sinceSpark -= 9; spark(x - dx * 0.5 - face * 34 + (Math.random() - 0.5) * 18, y + 6 + (Math.random() - 0.5) * 18); }
      }
      last = [x, y];
      const grow = 1 + Math.sin(k * Math.PI) * 0.35 + (k > 0.92 ? (k - 0.92) * 3 : 0);
      g.style.transform = `translate(${x}px, ${y}px) translate(-50%, -50%) rotate(${tilt * Math.sign(face)}deg) scale(${face * grow}, ${grow})`;
      if (k < 1) raf = requestAnimationFrame(frame);
      else {
        for (let i = 0; i < 46; i++) spark(x, y, true);
        setLanded(true);
        setTimeout(onDone, 650);
      }
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [onDone]);

  useEffect(() => {
    const k = (e: KeyboardEvent) => { if (e.key === "Escape") onSkip(); };
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [onSkip]);

  return (
    <>
      <div ref={trail} aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden" />
      <div aria-hidden className="pointer-events-none absolute left-0 top-0 will-change-transform" ref={ghost} style={{ transform: "translate(-200px, 110vh)" }}>
        <div className={cn("relative size-28 sm:size-36", landed && "intro-landed")}>
          <div className="absolute inset-[-40%] rounded-full bg-[radial-gradient(closest-side,rgba(190,186,232,.55),rgba(195,190,233,.18)_55%,transparent)] blur-md" />
          <GhostCharacter mood={landed ? "surprised" : "happy"} look={{ x: 1, y: 0 }} className="relative size-full drop-shadow-[0_14px_30px_rgba(86,73,194,.55)]" />
        </div>
      </div>
      {landed && <div aria-hidden className="intro-ring pointer-events-none absolute left-1/2 top-1/2" />}
      <p className="pointer-events-none absolute inset-x-0 bottom-[14vh] text-center text-[clamp(1.3rem,3vw,2rem)] font-semibold tracking-[-0.02em] text-white [text-shadow:0_4px_30px_rgba(86,73,194,.6)]" style={{ animation: "intro-title 3.4s ease both" }}>
        Hello! I&apos;m Work Office App.
      </p>
      <button onClick={onSkip} className="absolute end-5 top-5 rounded-full bg-white/10 px-4 py-2 text-[13px] font-medium text-white/85 ring-1 ring-inset ring-white/15 backdrop-blur transition hover:bg-white/20">Skip</button>
    </>
  );
}

// ---------------------------------------------------------------- the video

const fmt = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;

function Player({ replay, onClose }: { replay: boolean; onClose: () => void }) {
  const box = useRef<HTMLDivElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const closeBtn = useRef<HTMLButtonElement>(null);
  const [t, setT] = useState(0);
  const [dur, setDur] = useState(INTRO_DURATION);
  const [playing, setPlaying] = useState(false);
  const [ended, setEnded] = useState(false);
  const [cc, setCc] = useState(true);
  const [full, setFull] = useState(false);
  const [hover, setHover] = useState<{ x: number; i: number } | null>(null);
  const chapter = chapterAt(t);
  const cue = cc ? cueAt(t) : null;

  useEffect(() => {
    const before = document.activeElement as HTMLElement | null;
    closeBtn.current?.focus({ preventScroll: true });
    const v = video.current;
    if (v) { v.muted = true; v.play().catch(() => setPlaying(false)); }
    document.documentElement.style.overflow = "hidden";
    return () => { document.documentElement.style.overflow = ""; before?.focus?.({ preventScroll: true }); };
  }, []);

  useEffect(() => {
    const on = () => setFull(document.fullscreenElement === box.current);
    document.addEventListener("fullscreenchange", on);
    return () => document.removeEventListener("fullscreenchange", on);
  }, []);

  const toggle = useCallback(() => {
    const v = video.current; if (!v) return;
    if (v.paused) { if (v.ended) v.currentTime = 0; setEnded(false); v.play().catch(() => {}); } else v.pause();
  }, []);
  const seek = (s: number) => { const v = video.current; if (!v) return; v.currentTime = Math.max(0, Math.min(dur || v.duration || 0, s)); setEnded(false); if (v.paused) v.play().catch(() => {}); };

  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (e.key === "Escape" && !document.fullscreenElement) { e.preventDefault(); onClose(); }
      else if ((e.key === " " || e.key === "k") && tag !== "BUTTON" && tag !== "A") { e.preventDefault(); toggle(); }
      else if (e.key === "ArrowRight") seek((video.current?.currentTime ?? 0) + 5);
      else if (e.key === "ArrowLeft") seek((video.current?.currentTime ?? 0) - 5);
    };
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  });

  const fullscreen = () => { if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); else box.current?.requestFullscreen?.().catch(() => {}); };
  const total = dur || 1;

  return (
    <div className="absolute inset-0 flex items-center justify-center overflow-y-auto p-3 sm:p-6" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="intro-card relative w-full max-w-[1180px] overflow-hidden rounded-[26px] bg-[#0e0c23] text-white shadow-[0_40px_120px_-20px_rgba(86,73,194,.55),0_0_0_1px_rgba(255,255,255,.08)]">
        <div aria-hidden className="pointer-events-none absolute inset-0 bg-[radial-gradient(60%_50%_at_0%_0%,rgba(86,73,194,.35),transparent_60%),radial-gradient(50%_40%_at_100%_100%,rgba(135,126,212,.18),transparent_60%)]" />

        <header className="relative flex items-center gap-3 px-5 pb-3 pt-4 sm:px-7 sm:pt-6">
          <GhostCharacter mood="happy" look={{ x: 0.4, y: 0.2 }} className="size-10 shrink-0 motion-safe:animate-[helper-float_3.6s_ease-in-out_infinite] sm:size-12" />
          <div className="min-w-0 flex-1">
            <h2 className="text-[clamp(1.1rem,2.2vw,1.45rem)] font-semibold leading-tight tracking-[-0.02em]">{replay ? "Your tour of Work Office App" : "Welcome to Work Office App!"}</h2>
            <p className="mt-0.5 text-[13px] text-white/60">A quick tour, about a minute long, so you know exactly where everything is.</p>
          </div>
          <button ref={closeBtn} onClick={onClose} aria-label="Close the intro" className="rounded-full p-2 text-white/60 transition hover:bg-white/10 hover:text-white"><X className="size-5" /></button>
        </header>

        <div className="relative grid gap-4 px-3 pb-3 sm:px-7 sm:pb-6 lg:grid-cols-[1fr_250px]">
          <div ref={box} className={cn("group relative overflow-hidden bg-black", full ? "flex items-center" : "rounded-2xl ring-1 ring-white/10")}>
            <video ref={video} className="block aspect-[16/10] w-full bg-black object-contain" poster={INTRO_VIDEO.poster} playsInline muted preload="auto"
              aria-label="Work Office App intro video" onClick={toggle}
              onTimeUpdate={(e) => setT(e.currentTarget.currentTime)} onLoadedMetadata={(e) => setDur(e.currentTarget.duration || INTRO_DURATION)}
              onPlay={() => { setPlaying(true); setEnded(false); }} onPause={() => setPlaying(false)} onEnded={() => { setPlaying(false); setEnded(true); }}>
              <source src={INTRO_VIDEO.webm} type="video/webm" />
              <source src={INTRO_VIDEO.mp4} type="video/mp4" />
            </video>

            {cue && !ended && (
              <p key={cue.t} aria-live="polite" className="pointer-events-none absolute inset-x-0 bottom-[58px] mx-auto w-fit max-w-[88%] rounded-full bg-[#090715]/80 px-3 py-1.5 text-center text-[clamp(11px,1.5vw,17px)] sm:px-4 sm:py-2 font-semibold text-white shadow-lg ring-1 ring-white/10 backdrop-blur sm:bottom-20" style={{ animation: "intro-cue .45s cubic-bezier(.2,1.2,.3,1) both" }}>
                {cue.text}
              </p>
            )}

            {!playing && !ended && (
              <button onClick={toggle} aria-label="Play the intro" className="absolute inset-0 m-auto flex size-20 items-center justify-center rounded-full bg-white/95 text-[#1f1a5e] shadow-2xl transition hover:scale-105">
                <Play className="ms-1 size-8" fill="currentColor" />
              </button>
            )}

            {ended && (
              <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#090715]/85 p-6 text-center backdrop-blur-sm" style={{ animation: "intro-cue .5s ease both" }}>
                <GhostCharacter mood="happy" look={{ x: 0, y: 0 }} className="size-16 motion-safe:animate-[helper-float_3.6s_ease-in-out_infinite]" />
                <p className="mt-4 text-[clamp(1.2rem,2.6vw,1.8rem)] font-semibold tracking-[-0.02em]">You&apos;re ready. Let&apos;s build!</p>
                <p className="mt-1.5 max-w-md text-[13.5px] text-white/65">Watch it again any time from Learn, or just ask me when you&apos;re stuck.</p>
                <div className="mt-6 flex flex-wrap justify-center gap-2.5">
                  <button onClick={() => seek(0)} className="inline-flex h-11 items-center gap-2 rounded-full bg-white/10 px-5 text-[14px] font-medium ring-1 ring-inset ring-white/15 hover:bg-white/15"><RotateCcw className="size-4" />Watch again</button>
                  <Link href="/app/website/new" onClick={onClose} className="inline-flex h-11 items-center gap-2 rounded-full bg-white px-5 text-[14px] font-semibold text-[#1f1a5e] shadow-lg hover:bg-[#f1f0fd]">Create my first website<ArrowRight className="size-4" /></Link>
                </div>
              </div>
            )}

            {/* Controls */}
            <div className={cn("absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 via-black/40 to-transparent px-3 pb-2.5 pt-8 transition-opacity sm:px-4",
              playing && !hover ? "opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 [@media(hover:none)]:opacity-100" : "opacity-100")}>
              <div className="relative h-5" onMouseLeave={() => setHover(null)}
                onMouseMove={(e) => { const r = e.currentTarget.getBoundingClientRect(); const x = (e.clientX - r.left) / r.width; setHover({ x, i: chapterAt(x * total) }); }}
                onClick={(e) => { const r = e.currentTarget.getBoundingClientRect(); seek(((e.clientX - r.left) / r.width) * total); }}>
                <div className="absolute inset-x-0 top-1/2 flex h-[5px] -translate-y-1/2 gap-[3px]">
                  {INTRO_CHAPTERS.map((c, i) => {
                    const end = INTRO_CHAPTERS[i + 1]?.t ?? total;
                    const fill = Math.min(1, Math.max(0, (t - c.t) / (end - c.t)));
                    return (
                      <div key={c.t} className={cn("relative h-full overflow-hidden rounded-full bg-white/25 transition-transform", hover?.i === i && "scale-y-150")} style={{ width: `${((end - c.t) / total) * 100}%` }}>
                        <div className="absolute inset-y-0 start-0 bg-gradient-to-r from-[#bfb9f4] to-[#c4bef5]" style={{ width: `${fill * 100}%` }} />
                      </div>
                    );
                  })}
                </div>
                {hover && INTRO_CHAPTERS[hover.i] && (
                  <span className="pointer-events-none absolute bottom-6 -translate-x-1/2 whitespace-nowrap rounded-md bg-black/85 px-2 py-1 text-[11.5px] font-medium" style={{ left: `${Math.min(92, Math.max(8, hover.x * 100))}%` }}>
                    {fmt(hover.x * total)} · {INTRO_CHAPTERS[hover.i].title}
                  </span>
                )}
                <input type="range" min={0} max={Math.round(total)} step={1} value={Math.round(t)} onChange={(e) => seek(Number(e.target.value))} aria-label="Video position" className="absolute inset-0 w-full cursor-pointer opacity-0" />
              </div>
              <div className="mt-1 flex items-center gap-1.5 text-[12.5px]">
                <button onClick={toggle} aria-label={playing ? "Pause" : "Play"} className="rounded-full p-1.5 hover:bg-white/15">{playing ? <Pause className="size-4" fill="currentColor" /> : <Play className="size-4" fill="currentColor" />}</button>
                <span className="tabular-nums text-white/80">{fmt(t)} / {fmt(total)}</span>
                <span className="ms-2 hidden truncate text-white/60 sm:inline">{INTRO_CHAPTERS[chapter]?.title}</span>
                <span className="flex-1" />
                <button onClick={() => setCc(!cc)} aria-pressed={cc} aria-label="Captions" title="Captions" className={cn("rounded-full p-1.5 hover:bg-white/15", !cc && "text-white/45")}><Captions className="size-4" /></button>
                <button onClick={fullscreen} aria-label={full ? "Exit full screen" : "Full screen"} title="Full screen" className="rounded-full p-1.5 hover:bg-white/15">{full ? <Minimize2 className="size-4" /> : <Maximize2 className="size-4" />}</button>
              </div>
            </div>
          </div>

          <nav aria-label="Chapters" className="lg:max-h-[min(520px,60vh)] lg:overflow-y-auto">
            <p className="mb-2 px-1 text-[11.5px] font-semibold uppercase tracking-[0.14em] text-white/45">Chapters</p>
            <ol className="grid grid-cols-2 gap-1.5 sm:grid-cols-3 lg:grid-cols-1">
              {INTRO_CHAPTERS.map((c, i) => (
                <li key={c.t}>
                  <button onClick={() => seek(c.t)} aria-current={i === chapter ? "step" : undefined}
                    className={cn("flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-start text-[13px] transition",
                      i === chapter ? "bg-white/[.12] font-semibold text-white ring-1 ring-inset ring-white/15" : "text-white/65 hover:bg-white/[.06] hover:text-white")}>
                    <span className={cn("flex size-6 shrink-0 items-center justify-center rounded-full text-[11px] font-bold tabular-nums",
                      i < chapter ? "bg-[#bfb9f4] text-[#1f1a5e]" : i === chapter ? "bg-white text-[#1f1a5e]" : "bg-white/10 text-white/70")}>{i + 1}</span>
                    <span className="min-w-0 flex-1 truncate">{c.title}</span>
                    <span className="hidden text-[11px] tabular-nums text-white/40 lg:inline">{fmt(c.t)}</span>
                  </button>
                </li>
              ))}
            </ol>
          </nav>
        </div>

        <footer className="relative flex flex-col gap-3 border-t border-white/10 px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-7">
          {LEARN_ON ? <p className="text-[12.5px] text-white/50">You can watch this again any time from <Link href="/app/learn" onClick={onClose} className="font-medium text-white/80 underline-offset-2 hover:underline">Learn</Link>.</p> : <span />}
          <div className="flex gap-2">
            <button onClick={onClose} className="h-10 rounded-full px-4 text-[13.5px] font-medium text-white/75 hover:bg-white/10 hover:text-white">{replay ? "Close" : "Skip for now"}</button>
            <Link href="/app/website/new" onClick={onClose} className="inline-flex h-10 items-center gap-2 rounded-full bg-white px-4 text-[13.5px] font-semibold text-[#1f1a5e] hover:bg-[#f1f0fd]">Create my first website<ArrowRight className="size-4" /></Link>
          </div>
        </footer>
      </div>
    </div>
  );
}
