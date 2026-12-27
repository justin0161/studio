"use client";

import { useEffect, useState, type ReactNode } from "react";
import { ArrowRight, Check, Lock, Sparkles } from "lucide-react";
import { EmployeeAvatar } from "@/components/employees/EmployeeAvatar";

export type HeroSlide = { word: string; example: string; address: string; preview: ReactNode };

const STEP = 3600; // ms each kind of business stays on screen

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

/** The word that changes: each letter drifts up out of a blur, one after another. */
function Word({ word }: { word: string }) {
  return (
    <span key={word} className="mh-word inline-block whitespace-nowrap" aria-hidden>
      {[...word].map((ch, k, all) => (
        <span key={k} className="mh-letter inline-block" style={{ animationDelay: `${k * 32}ms`, backgroundSize: `${all.length * 100}% 100%`, backgroundPosition: `${all.length > 1 ? (k / (all.length - 1)) * 100 : 0}% 0` }}>{ch === " " ? "\u00a0" : ch}</span>
      ))}
    </span>
  );
}

function Prompt({ example, cta, appHref }: { example: string; cta: string; appHref: string }) {
  const [value, setValue] = useState("");
  return (
    <form action={appHref} method="get" className="mh-box group relative mx-auto w-full max-w-[46rem] rounded-[22px] p-[1.5px]">
      <div className="relative flex flex-wrap items-center gap-2 rounded-[21px] bg-[#0b1020]/90 p-2 backdrop-blur-xl sm:flex-nowrap">
        <input type="hidden" name="new" value="1" />
        <Sparkles aria-hidden className="ms-3 size-5 shrink-0 text-[#93b4ff]" />
        <label htmlFor="hero-prompt" className="sr-only">Describe your business</label>
        <div className="relative min-w-0 flex-1">
          <input
            id="hero-prompt" name="build" required minLength={8} maxLength={4000} autoComplete="off"
            value={value} onChange={(e) => setValue(e.target.value)}
            placeholder="Describe your business"
            className="peer relative z-10 w-full bg-transparent py-3 text-[16px] text-white outline-none placeholder:text-transparent"
          />
          {/* The placeholder types out a real example, in step with the headline */}
          {!value && (
            <span aria-hidden className="pointer-events-none absolute inset-y-0 start-0 end-0 flex items-center overflow-hidden whitespace-nowrap text-[16px] text-white/45">
              <Typed key={example} text={example} /><span className="mh-caret ms-px inline-block h-5 w-[2px] bg-[#93b4ff]" />
            </span>
          )}
        </div>
        <button className="inline-flex h-12 w-full shrink-0 items-center justify-center gap-2 rounded-2xl bg-white px-5 text-[15px] font-semibold text-[#0b1020] transition hover:bg-[#e8efff] sm:w-auto">
          {cta}<ArrowRight className="size-4 transition group-hover:translate-x-0.5" />
        </button>
      </div>
    </form>
  );
}

/**
 * The top of the homepage: a dark, slowly moving sky, a headline whose last word keeps
 * changing to another kind of business, a prompt that types out an example, and a real
 * website Maxxe made for that business, in a browser window that settles flat as you scroll.
 */
export function MotionHero({ slides, appHref, redesignHref }: { slides: HeroSlide[]; appHref: string; redesignHref: string }) {
  const i = useCycle(slides.length, STEP);
  const s = slides[i];
  return (
    <section aria-labelledby="hero-title" className="mh relative isolate overflow-hidden bg-[#05070d] text-white">
      {/* The sky: soft lights drifting behind everything, a fine grid, and a beam from above */}
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
        <span className="mh-blob absolute -left-[10%] top-[-10%] size-[60vw] max-w-[820px] rounded-full bg-[#1d4ed8] opacity-50 blur-[120px]" />
        <span className="mh-blob mh-blob-b absolute -right-[12%] top-[8%] size-[52vw] max-w-[720px] rounded-full bg-[#4338ca] opacity-40 blur-[120px]" />
        <span className="mh-blob mh-blob-c absolute bottom-[-20%] left-[25%] size-[50vw] max-w-[700px] rounded-full bg-[#0ea5e9] opacity-25 blur-[130px]" />
        <span className="absolute inset-0 bg-[linear-gradient(rgba(255,255,255,.045)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,.045)_1px,transparent_1px)] [background-size:64px_64px] [mask-image:radial-gradient(70%_60%_at_50%_30%,#000,transparent)]" />
        <span className="mh-beam absolute left-1/2 top-0 h-[70%] w-[min(900px,120vw)] -translate-x-1/2 bg-[conic-gradient(from_180deg_at_50%_0%,transparent_42%,rgba(147,180,255,.22)_50%,transparent_58%)] blur-2xl" />
        <span className="absolute inset-x-0 bottom-0 h-40 bg-gradient-to-b from-transparent to-[#05070d]" />
      </div>

      <div className="mx-auto max-w-6xl px-5 pb-10 pt-14 text-center sm:px-8 sm:pt-20 lg:pt-24">
        <a href={appHref + "?new=1"} className="mh-rise group inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[.06] py-1 pe-3.5 ps-1 text-[13.5px] text-white/80 backdrop-blur transition hover:bg-white/[.1]">
          <span className="grid size-7 place-items-center overflow-hidden rounded-full bg-white"><EmployeeAvatar id="maxxe" still className="size-7 translate-y-[2px]" /></span>
          Meet Maxxe, your AI web designer
          <ArrowRight className="size-3.5 transition group-hover:translate-x-0.5" />
        </a>

        <h1 id="hero-title" className="mh-rise mt-7 text-balance text-[2.6rem] font-semibold leading-[1.02] tracking-[-0.045em] [animation-delay:80ms] sm:text-[4rem] lg:text-[5.2rem]">
          <span className="block text-white/95">A beautiful website</span>
          <span className="block">
            <span className="text-white/95">for your </span>
            <span className="mh-grad relative inline-block">
              <span className="sr-only">business</span>
              <Word word={s.word} />
            </span>
          </span>
        </h1>

        <p className="mh-rise mx-auto mt-6 max-w-xl text-pretty text-[17px] leading-relaxed text-white/65 [animation-delay:160ms] sm:text-[19px]">
          Tell Maxxe about your business in one sentence. Maxxe writes it, designs it and puts it online for you.
        </p>

        <div className="mh-rise mt-9 [animation-delay:240ms]">
          <Prompt example={s.example} cta="Build my free website" appHref={appHref} />
          <p className="mt-4 flex flex-wrap items-center justify-center gap-x-5 gap-y-1.5 text-[13.5px] text-white/55">
            {["Free to start", "No card needed", "Ready in minutes"].map((t) => <span key={t} className="inline-flex items-center gap-1.5"><Check className="size-3.5 text-[#93b4ff]" />{t}</span>)}
          </p>
          <p className="mt-2 text-[14px] text-white/60">
            Already have a website? <a href={redesignHref} className="font-semibold text-white underline decoration-white/30 underline-offset-4 hover:decoration-white">Let Maxxe redesign it</a>
          </p>
        </div>
      </div>

      {/* A real website Maxxe made, for the business in the headline */}
      <div className="mh-stage relative mx-auto max-w-6xl px-4 pb-20 sm:px-8 sm:pb-28">
        <span aria-hidden className="pointer-events-none absolute inset-x-[10%] top-[12%] h-[70%] rounded-full bg-[#2563eb] opacity-30 blur-[100px]" />
        <div className="mh-window relative overflow-hidden rounded-[18px] bg-[#0b1020] ring-1 ring-white/10 shadow-[0_60px_120px_-40px_rgba(0,0,0,.9)] sm:rounded-[22px]">
          <div className="flex items-center gap-3 border-b border-white/[.08] bg-white/[.04] px-4 py-3">
            <span aria-hidden className="flex gap-1.5"><i className="size-2.5 rounded-full bg-white/20" /><i className="size-2.5 rounded-full bg-white/20" /><i className="size-2.5 rounded-full bg-white/20" /></span>
            <span className="mx-auto inline-flex min-w-0 max-w-[70%] items-center gap-1.5 truncate rounded-lg bg-white/[.06] px-3 py-1 text-[12.5px] text-white/70">
              <Lock aria-hidden className="size-3 shrink-0" /><span key={s.address} className="mh-fade truncate">{s.address}</span>
            </span>
            <span className="w-[42px]" />
          </div>
          <div className="relative aspect-[16/10] bg-white">
            {slides.map((sl, k) => (
              <div key={sl.word} aria-hidden={k !== i} className={`absolute inset-0 transition-[opacity,transform] duration-700 ease-out ${k === i ? "scale-100 opacity-100" : "pointer-events-none scale-[1.02] opacity-0"}`}>
                {sl.preview}
              </div>
            ))}
          </div>
        </div>

        {/* What Maxxe did, popping in around the window */}
        <div aria-hidden className="pointer-events-none absolute inset-0 hidden md:block">
          {[
            { t: "Pages written", c: "left-[1%] top-[22%]", d: "0s" },
            { t: "Photos chosen", c: "right-[1%] top-[34%]", d: "1.2s" },
            { t: "Works on every phone", c: "left-[4%] top-[62%]", d: "2.4s" },
          ].map((b) => (
            <span key={b.t} className={`mh-chip absolute ${b.c} inline-flex items-center gap-2 rounded-2xl border border-white/10 bg-[#0b1020]/80 px-3.5 py-2.5 text-[13.5px] font-medium text-white shadow-[0_20px_40px_-16px_rgba(0,0,0,.7)] backdrop-blur-xl`} style={{ animationDelay: b.d }}>
              <span className="grid size-5 place-items-center rounded-full bg-[#2563eb]"><Check className="size-3" strokeWidth={3} /></span>{b.t}
            </span>
          ))}
          <span className="mh-float absolute -right-[2%] bottom-[2%] w-36 lg:w-44">
            <EmployeeAvatar id="maxxe" mood="happy" className="w-full" />
          </span>
        </div>
      </div>
    </section>
  );
}
