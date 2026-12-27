"use client";

import { useEffect, useState, type ReactNode } from "react";
import { ArrowDown, ArrowRight } from "lucide-react";
import { HeroScenes } from "./HeroScenes";
import { SHOW } from "@/lib/marketing/team-show";
import { memberById } from "@/lib/employees/roster";

export type HeroSlide = { word: string; example: string; address: string };

const TEAM = SHOW;

/** Plays one value of a list after another, unless the visitor prefers less motion. */
function useCycle(count: number, ms: number) {
  const [i, setI] = useState(0);
  useEffect(() => {
    if (count < 2 || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = setInterval(() => setI((n) => (n + 1) % count), ms);
    return () => clearInterval(t);
  }, [count, ms]);
  return i;
}

/** Types the text out a letter at a time, then holds it. Give it a new key for each new text. */
function Typed({ text }: { text: string }) {
  const [n, setN] = useState(0);
  useEffect(() => {
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let k = 0;
    const t = setInterval(() => { k = still ? text.length : k + 1; setN(k); if (k >= text.length) clearInterval(t); }, 34);
    return () => clearInterval(t);
  }, [text]);
  return <>{text.slice(0, n)}</>;
}

/** Words that change: each letter drifts up out of a blur, one after another. Wraps between words. */
function Letters({ text, tail }: { text: string; tail?: ReactNode }) {
  const words = text.split(" ");
  const starts = words.map((_, wi) => words.slice(0, wi).join(" ").length + (wi ? 1 : 0));
  return (
    <span key={text} aria-hidden>
      {words.map((w, wi) => {
        const start = starts[wi];
        return (
          <span key={wi}>
            <span className="inline-block whitespace-nowrap">
              {[...w].map((ch, k) => (
                <span key={k} className="mh-letter inline-block" style={{ animationDelay: `${(start + k) * 22}ms` }}>{ch}</span>
              ))}
              {wi === words.length - 1 && tail}
            </span>
            {wi < words.length - 1 && " "}
          </span>
        );
      })}
    </span>
  );
}

/**
 * The teammate in the headline: their 3D character in their action pose (doing their job),
 * standing on a soft circle in their own colour, bigger than the words so it pops out of
 * the line. Every teammate is loaded up front and they swap with a springy bounce, so it
 * never flickers; between swaps they float gently.
 */
function HeroFace({ at }: { at: number }) {
  return (
    <span className="relative ms-[.22em] me-[.1em] inline-block size-[1.12em] align-[-.2em]">
      {TEAM.map((s, k) => {
        const c = memberById(s.id)!.colors;
        const on = k === at;
        return (
          <span key={s.id} aria-hidden className={`absolute inset-0 transition-[opacity,transform] duration-[650ms] ease-[cubic-bezier(.34,1.56,.64,1)] ${on ? "scale-100 rotate-0 opacity-100" : "scale-50 -rotate-12 opacity-0"}`}>
            <span className="absolute inset-0 rounded-full" style={{ background: `radial-gradient(circle at 50% 28%, ${c.soft} 0%, ${c.from}99 70%, ${c.from} 100%)`, boxShadow: `0 0 0 .05em #ffffff, 0 .16em .36em -.14em ${c.rim}aa` }} />
            <span className={`absolute inset-x-[-14%] bottom-[-4%] top-[-32%] ${on ? "mh-face-float" : ""}`}>
              {/* eslint-disable-next-line @next/next/no-img-element -- small static renders */}
              <img src={`/employees/${s.id}-act.webp`} alt="" width={480} height={480} decoding="async" draggable={false} className="size-full select-none object-contain drop-shadow-[0_.06em_.08em_rgba(15,23,42,.25)]" />
            </span>
          </span>
        );
      })}
    </span>
  );
}

/**
 * The top of the homepage, kept simple: the mark, a headline that changes from one AI
 * teammate to the next (their face, their name and what they do), then a card with the box
 * where you describe your business, over a moving scene for that teammate.
 */
export function MotionHero({ slides, appHref, redesignHref }: { slides: HeroSlide[]; appHref: string; redesignHref: string }) {
  const t = useCycle(TEAM.length, 3800);
  const e = useCycle(slides.length, 4200);
  const m = TEAM[t], s = slides[e];
  const Icon = m.icon;
  const [value, setValue] = useState("");
  return (
    <section aria-labelledby="hero-title" className="relative overflow-hidden bg-[#f7f7f8] text-[#0b0b0f]">
      {/* A moving scene for whoever is in the headline, changing with them */}
      <HeroScenes ids={TEAM.map((x) => x.id)} at={t} />
      <div className="relative mx-auto flex max-w-3xl flex-col items-center px-5 pb-14 pt-10 text-center sm:px-8 sm:pt-14">
        {/* Said straight away: this is made for UK businesses */}
        <p className="mh-rise inline-flex items-center gap-2 rounded-full bg-white/90 py-1.5 ps-1.5 pe-3.5 text-[13px] font-semibold text-[#0b0b0f] shadow-[0_8px_24px_-14px_rgba(15,23,42,.35)] ring-1 ring-black/[.06] backdrop-blur sm:text-[14px]">
          <UnionFlag />
          Built for UK businesses
        </p>
        {/* Always two lines: "Pip (face), AI that" then what they do. Each line keeps to one line. */}
        <h1 id="hero-title" className="mh-rise mt-5 text-[clamp(1.55rem,8vw,2.35rem)] font-bold leading-[1.12] tracking-[-0.04em] [animation-delay:80ms] sm:text-[4rem]">
          <span className="sr-only">Maxxe and your AI team: websites, bookings, reviews and more, done for you.</span>
          <span aria-hidden className="block whitespace-nowrap">
            <span className="inline-flex items-center align-middle">
              {/* The name has a thin LED outline that traces its letters and flows through colours */}
              <span className="relative me-[.06em] inline-block font-extrabold tracking-[-0.03em]">
                <span key={m.name} aria-hidden className="led-text absolute inset-0" style={{ animationDelay: `${m.name.length * 22 + 450}ms` }}>
                  {[...m.name].map((ch, k) => <span key={k} className="inline-block">{ch}</span>)}
                </span>
                <span className="relative"><Letters text={m.name} /></span>
              </span>
              <HeroFace at={t} />
              <span>,</span>
            </span>
            <span> AI that</span>
          </span>
          <span aria-hidden className="block whitespace-nowrap">
            <Letters text={m.does} tail={
              <span key={`i-${m.id}`} className="mh-pop ms-[.22em] inline-grid size-[.95em] place-items-center rounded-[.28em] bg-[#6c47ff] align-[-.08em] text-white shadow-[0_8px_20px_-8px_rgba(108,71,255,.7)]">
                <Icon className="size-[.55em]" strokeWidth={2.4} />
              </span>
            } />
          </span>
        </h1>

        <p className="mh-rise mt-12 text-[16px] text-[#6b6b76] [animation-delay:160ms] sm:mt-14">Build your free website</p>

        {/* The box goes where a login card would be */}
        <form action={appHref} method="get" className="mh-rise mt-4 w-full rounded-[28px] border border-black/[.09] bg-white p-4 text-start shadow-[0_24px_60px_-40px_rgba(15,23,42,.35)] [animation-delay:220ms] sm:p-6">
          <input type="hidden" name="new" value="1" />
          <label htmlFor="hero-prompt" className="block text-center text-[15px] font-semibold text-[#0b0b0f]">What&apos;s your business?</label>
          {/* A thin LED strip outline round the box, flowing through colours */}
          <div className="led-strip mt-3 rounded-2xl bg-[#f6f5fb] px-4 transition focus-within:bg-white [--led-blur:12px] [--led-glow-o:.45] [--led-w:2px]">
            <input
              id="hero-prompt" name="build" required minLength={8} maxLength={4000} autoComplete="off"
              value={value} onChange={(ev) => setValue(ev.target.value)}
              placeholder="Describe your business"
              className="relative z-10 w-full bg-transparent py-4 text-[16px] text-[#0b0b0f] outline-none placeholder:text-transparent"
            />
            {!value && (
              <span aria-hidden className="pointer-events-none absolute inset-y-0 start-4 end-4 flex items-center overflow-hidden whitespace-nowrap text-[16px] text-[#8b8b96]">
                <Typed key={s.example} text={s.example} /><span className="mh-caret ms-px inline-block h-5 w-[2px] bg-[#6c47ff]" />
              </span>
            )}
          </div>
          <button className="mt-3 inline-flex h-14 w-full items-center justify-center gap-2 rounded-full bg-[#6c47ff] text-[17px] font-semibold text-white transition hover:bg-[#5a35e8]">
            Build my free website<ArrowRight className="size-4" />
          </button>
          <p className="mt-3 text-center text-[13px] text-[#8b8b96]">Free to start · No card needed</p>
        </form>

        <a href={redesignHref} className="mh-rise mt-7 text-[16px] font-medium text-[#6c47ff] hover:underline [animation-delay:280ms]">Already have a website? Let Maxxe redesign it</a>

        <a href="#team" className="mh-rise mt-8 inline-flex items-center gap-2 rounded-full bg-white px-6 py-3.5 text-[15px] font-medium shadow-[0_8px_30px_-12px_rgba(15,23,42,.25)] transition hover:shadow-[0_12px_36px_-12px_rgba(15,23,42,.35)] [animation-delay:340ms]">
          Learn more<ArrowDown className="mh-nudge size-4" />
        </a>
      </div>

    </section>
  );
}

/** The Union Flag, drawn small and round for the "Built for UK businesses" label. */
function UnionFlag() {
  return (
    <svg viewBox="0 0 60 30" aria-hidden className="h-5 w-7 shrink-0 overflow-hidden rounded-full ring-1 ring-black/10">
      <clipPath id="uf-c"><path d="M0,0 v30 h60 v-30 z" /></clipPath>
      <clipPath id="uf-t"><path d="M30,15 h30 v15 z v15 h-30 z h-30 v-15 z v-15 h30 z" /></clipPath>
      <g clipPath="url(#uf-c)">
        <path d="M0,0 v30 h60 v-30 z" fill="#012169" />
        <path d="M0,0 L60,30 M60,0 L0,30" stroke="#fff" strokeWidth="6" />
        <path d="M0,0 L60,30 M60,0 L0,30" clipPath="url(#uf-t)" stroke="#C8102E" strokeWidth="4" />
        <path d="M30,0 v30 M0,15 h60" stroke="#fff" strokeWidth="10" />
        <path d="M30,0 v30 M0,15 h60" stroke="#C8102E" strokeWidth="6" />
      </g>
    </svg>
  );
}
