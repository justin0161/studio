"use client";

import { useEffect, useState, type ReactNode } from "react";
import {
  ArrowDown, ArrowRight, CalendarCheck, FileText, Globe, House, Lock, Mail, MessageCircle, PenLine, Search, Star, TrendingUp, Users,
  type LucideIcon,
} from "lucide-react";
import { EmployeeAvatar } from "@/components/employees/EmployeeAvatar";
import { staffById } from "@/lib/employees/staff";
import type { MemberId } from "@/lib/employees/roster";

export type HeroSlide = { word: string; example: string; address: string; preview: ReactNode };

// The headline changes from one teammate to the next: who they are and what they do for you.
const TEAM: { id: MemberId; does: string; icon: LucideIcon }[] = [
  { id: "maxxe", does: "builds your website", icon: Globe },
  { id: "pip", does: "takes your bookings", icon: CalendarCheck },
  { id: "millie", does: "gets you reviews", icon: Star },
  { id: "ace", does: "gets you found on Google", icon: Search },
  { id: "scout", does: "finds you customers", icon: TrendingUp },
  { id: "penny", does: "grows your email list", icon: Mail },
  { id: "dot", does: "answers your messages", icon: MessageCircle },
  { id: "ziggy", does: "writes your blog", icon: PenLine },
  { id: "quinn", does: "sends your quotes", icon: FileText },
  { id: "bruno", does: "keeps track of customers", icon: Users },
  { id: "caspa", does: "lists your properties", icon: House },
];
const nameOf = (id: MemberId) => (id === "maxxe" ? "Maxxe" : staffById(id)?.name ?? "Maxxe");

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
 * The top of the homepage, kept simple: the mark, a headline that changes from one AI
 * teammate to the next (their face, their name and what they do), then a card with the box
 * where you describe your business. A real website Maxxe made follows underneath.
 */
export function MotionHero({ slides, appHref, redesignHref }: { slides: HeroSlide[]; appHref: string; redesignHref: string }) {
  const t = useCycle(TEAM.length, 3000);
  const e = useCycle(slides.length, 4200);
  const m = TEAM[t], s = slides[e];
  const Icon = m.icon;
  const [value, setValue] = useState("");
  return (
    <section aria-labelledby="hero-title" className="relative overflow-hidden bg-[#f7f7f8] text-[#0b0b0f]">
      <div className="mx-auto flex max-w-3xl flex-col items-center px-5 pb-14 pt-10 text-center sm:px-8 sm:pt-14">
        {/* eslint-disable-next-line @next/next/no-img-element -- small logo */}
        <img src="/maxxe-mark.png" alt="" width={128} height={128} className="mh-rise size-14 sm:size-16" />

        <h1 id="hero-title" className="mh-rise mt-8 text-balance text-[2.35rem] font-semibold leading-[1.08] tracking-[-0.04em] [animation-delay:80ms] sm:text-[4rem]">
          <span className="sr-only">Maxxe and your AI team: websites, bookings, reviews and more, done for you.</span>
          <span aria-hidden className="inline">
            <span className="inline-flex items-center align-middle">
              <Letters text={nameOf(m.id)} />
              <span key={m.id} className="mh-pop ms-2 inline-grid size-[1.15em] place-items-center overflow-hidden rounded-full bg-white shadow-[0_6px_18px_-8px_rgba(15,23,42,.35),inset_0_0_0_1px_rgba(15,23,42,.06)] sm:ms-3">
                <EmployeeAvatar id={m.id} still className="size-[1.05em] translate-y-[.06em]" />
              </span>
              <span>,</span>
            </span>
            <span> AI that </span>
            <Letters text={m.does} tail={
              <span key={`i-${m.id}`} className="mh-pop ms-[.22em] inline-grid size-[.95em] place-items-center rounded-[.28em] bg-[#2563eb] align-[-.08em] text-white shadow-[0_8px_20px_-8px_rgba(37,99,235,.7)]">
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
          <div className="relative mt-3 rounded-2xl bg-[#f4f4f6] px-4 ring-1 ring-black/[.04] focus-within:bg-white focus-within:ring-2 focus-within:ring-[#2563eb]">
            <input
              id="hero-prompt" name="build" required minLength={8} maxLength={4000} autoComplete="off"
              value={value} onChange={(ev) => setValue(ev.target.value)}
              placeholder="Describe your business"
              className="relative z-10 w-full bg-transparent py-4 text-[16px] text-[#0b0b0f] outline-none placeholder:text-transparent"
            />
            {!value && (
              <span aria-hidden className="pointer-events-none absolute inset-y-0 start-4 end-4 flex items-center overflow-hidden whitespace-nowrap text-[16px] text-[#8b8b96]">
                <Typed key={s.example} text={s.example} /><span className="mh-caret ms-px inline-block h-5 w-[2px] bg-[#2563eb]" />
              </span>
            )}
          </div>
          <button className="mt-3 inline-flex h-14 w-full items-center justify-center gap-2 rounded-full bg-[#2563eb] text-[17px] font-semibold text-white transition hover:bg-[#1d4ed8]">
            Build my free website<ArrowRight className="size-4" />
          </button>
          <p className="mt-3 text-center text-[13px] text-[#8b8b96]">Free to start · No card needed</p>
        </form>

        <a href={redesignHref} className="mh-rise mt-7 text-[16px] font-medium text-[#2563eb] hover:underline [animation-delay:280ms]">Already have a website? Let Maxxe redesign it</a>

        <a href="#see" className="mh-rise mt-8 inline-flex items-center gap-2 rounded-full bg-white px-6 py-3.5 text-[15px] font-medium shadow-[0_8px_30px_-12px_rgba(15,23,42,.25)] transition hover:shadow-[0_12px_36px_-12px_rgba(15,23,42,.35)] [animation-delay:340ms]">
          Learn more<ArrowDown className="mh-nudge size-4" />
        </a>
      </div>

      {/* A real website Maxxe made, changing with the example in the box */}
      <div id="see" className="relative mx-auto max-w-5xl scroll-mt-24 px-4 pb-20 sm:px-8 sm:pb-24">
        <div className="mh-window relative overflow-hidden rounded-[18px] bg-white ring-1 ring-black/[.08] shadow-[0_40px_90px_-40px_rgba(15,23,42,.45)] sm:rounded-[22px]">
          <div className="flex items-center gap-3 border-b border-black/[.06] bg-[#fafafa] px-4 py-3">
            <span aria-hidden className="flex gap-1.5"><i className="size-2.5 rounded-full bg-black/10" /><i className="size-2.5 rounded-full bg-black/10" /><i className="size-2.5 rounded-full bg-black/10" /></span>
            <span className="mx-auto inline-flex min-w-0 max-w-[70%] items-center gap-1.5 truncate rounded-lg bg-black/[.04] px-3 py-1 text-[12.5px] text-[#55555f]">
              <Lock aria-hidden className="size-3 shrink-0" /><span key={s.address} className="mh-fade truncate">{s.address}</span>
            </span>
            <span className="w-[42px]" />
          </div>
          <div className="relative aspect-[16/10] bg-white">
            {slides.map((sl, k) => (
              <div key={sl.word} aria-hidden={k !== e} className={`absolute inset-0 transition-[opacity,transform] duration-700 ease-out ${k === e ? "scale-100 opacity-100" : "pointer-events-none scale-[1.02] opacity-0"}`}>
                {sl.preview}
              </div>
            ))}
          </div>
        </div>
        <p className="mt-4 text-center text-[14px] text-[#6b6b76]">A real website Maxxe made for a {s.word}.</p>
      </div>
    </section>
  );
}
