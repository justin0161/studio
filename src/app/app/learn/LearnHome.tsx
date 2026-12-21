"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight, CheckCircle2, Clock, Clapperboard, PlayCircle } from "lucide-react";
import { openIntro } from "@/lib/intro";
import { COURSES, LEVELS, courseMinutes, lessonKey, type Course, type Level } from "@/lib/learn/courses";
import { GhostCharacter } from "@/components/helper/CaspaHelper";
import { cn } from "@/lib/utils";
import { CourseIcon } from "./shared";

const progressOf = (c: Course, done: Set<string>) => c.lessons.filter((l) => done.has(lessonKey(c.id, l.id))).length;

export function LearnHome({ done: doneList }: { done: string[] }) {
  const done = new Set(doneList);
  const [level, setLevel] = useState<Level | "all">("all");
  const total = COURSES.reduce((n, c) => n + c.lessons.length, 0);
  const finished = COURSES.reduce((n, c) => n + progressOf(c, done), 0);
  // Carry on with the first unfinished lesson, preferring a course already started.
  const started = COURSES.find((c) => { const p = progressOf(c, done); return p > 0 && p < c.lessons.length; });
  const nextCourse = started ?? COURSES.find((c) => progressOf(c, done) < c.lessons.length);
  const nextLesson = nextCourse?.lessons.find((l) => !done.has(lessonKey(nextCourse.id, l.id)));
  const shown = COURSES.filter((c) => level === "all" || c.level === level);

  return (
    <div>
      <section className="relative overflow-hidden rounded-[22px] bg-[linear-gradient(135deg,#1e195b,#4f2bd8_55%,#6256c7)] p-6 text-white shadow-lift sm:p-8">
        <span aria-hidden className="pointer-events-none absolute -end-16 -top-24 size-72 rounded-full bg-white/10 blur-2xl" />
        <div className="relative flex flex-col gap-6 sm:flex-row sm:items-center">
          <GhostCharacter mood="happy" look={{ x: 0.3, y: 0.1 }} className="size-24 shrink-0 animate-[caspa-float_4s_ease-in-out_infinite] motion-reduce:animate-none sm:size-28" />
          <div className="min-w-0 flex-1">
            <p className="text-[12px] font-semibold uppercase tracking-[.14em] text-white/70">Learn with Morgan</p>
            <h1 className="mt-1 text-[26px] font-semibold tracking-[-0.02em] sm:text-[30px]">Lessons, one friendly chat at a time</h1>
            <p className="mt-2 max-w-[560px] text-[14.5px] leading-relaxed text-white/80">Pick a course and I&apos;ll teach you step by step, with real screenshots and short videos from Work Office App. Ask me anything along the way.</p>
            <div className="mt-5 flex flex-wrap items-center gap-3">
              {nextCourse && nextLesson ? (
                <Link href={`/app/learn/${nextCourse.id}?lesson=${nextLesson.id}`} className="inline-flex h-11 items-center gap-2 rounded-xl bg-white px-5 text-[14px] font-semibold text-[#33289e] shadow-card transition hover:bg-white/90">
                  <PlayCircle className="size-[18px]" />{finished ? `Continue: ${nextCourse.title}` : "Start your first lesson"}
                </Link>
              ) : (
                <p className="inline-flex items-center gap-2 rounded-xl bg-white/15 px-4 py-2.5 text-[14px] font-semibold"><CheckCircle2 className="size-[18px]" />You&apos;ve finished every course!</p>
              )}
              <button onClick={openIntro} className="inline-flex h-11 items-center gap-2 rounded-xl bg-white/15 px-4 text-[14px] font-semibold text-white ring-1 ring-inset ring-white/25 transition hover:bg-white/25">
                <Clapperboard className="size-[18px]" />Watch the intro tour
              </button>
              <div className="min-w-[180px]">
                <p className="text-[12.5px] text-white/75">{`${finished} of ${total} lessons done`}</p>
                <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-white/20"><div className="h-full rounded-full bg-white transition-[width] duration-700" style={{ width: `${(finished / total) * 100}%` }} /></div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <div className="mt-8 flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-[18px] font-semibold tracking-[-0.01em]">{`${COURSES.length} courses`}</h2>
        <div role="group" aria-label="Filter courses" className="flex flex-wrap gap-1.5">
          {(["all", ...LEVELS] as const).map((l) => (
            <button key={l} onClick={() => setLevel(l)} aria-pressed={level === l}
              className={cn("h-8 rounded-full px-3.5 text-[13px] font-medium ring-1 ring-inset transition", level === l ? "bg-ink text-on-ink ring-ink" : "bg-panel text-ink-2 ring-line hover:bg-soft")}>
              {l === "all" ? "All courses" : l}
            </button>
          ))}
        </div>
      </div>

      <ul className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {shown.map((c) => {
          const p = progressOf(c, done);
          const complete = p === c.lessons.length;
          return (
            <li key={c.id}>
              <Link href={`/app/learn/${c.id}`} className="group flex h-full flex-col overflow-hidden rounded-[18px] bg-panel shadow-card ring-1 ring-transparent transition hover:-translate-y-0.5 hover:ring-accent/30 focus-visible:outline-2 focus-visible:outline-accent">
                <div className="relative aspect-[16/9] overflow-hidden bg-soft">
                  {/* eslint-disable-next-line @next/next/no-img-element -- static screenshots, already sized */}
                  <img src={`/learn/${c.cover}.webp`} alt="" loading="lazy" className="size-full object-cover object-top transition duration-500 group-hover:scale-[1.03]" />
                  <span className="absolute inset-0 bg-gradient-to-t from-black/35 via-transparent" />
                  <CourseIcon icon={c.icon} tone={c.tone} className="absolute bottom-3 start-3 size-10" />
                  {complete && <span className="absolute end-3 top-3 inline-flex items-center gap-1 rounded-full bg-good px-2.5 py-1 text-[11.5px] font-semibold text-white"><CheckCircle2 className="size-3.5" />Completed</span>}
                </div>
                <div className="flex flex-1 flex-col p-4">
                  <p className="text-[11.5px] font-semibold uppercase tracking-[.08em] text-accent">{c.level}</p>
                  <h3 className="mt-1 text-[16px] font-semibold tracking-[-0.01em]">{c.title}</h3>
                  <p className="mt-1 flex-1 text-[13.5px] leading-relaxed text-ink-3">{c.blurb}</p>
                  <div className="mt-4 flex items-center justify-between gap-3 text-[12.5px] text-ink-3">
                    <span className="inline-flex items-center gap-1.5"><Clock className="size-3.5" />{`${c.lessons.length} lesson${c.lessons.length === 1 ? "" : "s"} · ${courseMinutes(c)} min`}</span>
                    <span className="inline-flex items-center gap-1 font-medium text-ink-2 group-hover:text-accent">{complete ? "Review" : p ? "Continue" : "Start"}<ArrowRight className="size-3.5 rtl:-scale-x-100" /></span>
                  </div>
                  <div className="mt-2.5 h-1 overflow-hidden rounded-full bg-soft" aria-hidden><div className={cn("h-full rounded-full", complete ? "bg-good" : "bg-accent")} style={{ width: `${(p / c.lessons.length) * 100}%` }} /></div>
                </div>
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
