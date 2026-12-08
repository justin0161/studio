"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, ArrowUp, ArrowUpRight, Check, CheckCircle2, Lightbulb, RotateCcw, X } from "lucide-react";
import { COURSES, findCourse, lessonKey, type Lesson, type Step } from "@/lib/learn/courses";
import { searchGuide, type HelpLink } from "@/lib/help/guide";
import { GhostCharacter, type Mood } from "@/components/helper/CaspaHelper";
import { RichText } from "@/components/ui/RichText";
import { completeLesson, resetCourse } from "@/app/actions/learn";
import { cn } from "@/lib/utils";
import { CourseIcon } from "../shared";

const motionQuery = "(prefers-reduced-motion: reduce)";
function useReducedMotion() {
  return useSyncExternalStore(
    (fn) => { const m = matchMedia(motionQuery); m.addEventListener("change", fn); return () => m.removeEventListener("change", fn); },
    () => matchMedia(motionQuery).matches,
    () => false,
  );
}

export function LessonPlayer({ courseId, startLesson, done: initialDone }: { courseId: string; startLesson: string; done: string[] }) {
  const course = findCourse(courseId)!;
  const router = useRouter();
  const [lessonId, setLessonId] = useState(startLesson);
  const [run, setRun] = useState(0);
  const [done, setDone] = useState(() => new Set(initialDone));
  const [error, setError] = useState<string | null>(null);
  const index = Math.max(0, course.lessons.findIndex((l) => l.id === lessonId));
  const lesson = course.lessons[index];
  const finished = course.lessons.filter((l) => done.has(lessonKey(course.id, l.id))).length;

  function open(id: string) {
    setLessonId(id);
    setRun((n) => n + 1);
    router.replace(`/app/learn/${courseId}?lesson=${id}`, { scroll: false });
  }

  const markDone = useCallback(async (id: string) => {
    const key = lessonKey(courseId, id);
    setDone((d) => new Set(d).add(key));
    const r = await completeLesson(key);
    setError(r.ok ? null : r.error);
  }, [courseId]);

  async function restart() {
    const r = await resetCourse(course.id);
    if (!r.ok) { setError(r.error); return; }
    setError(null);
    setDone(new Set());
    open(course.lessons[0].id);
  }

  return (
    <div className="grid gap-5 lg:grid-cols-[264px_minmax(0,1fr)] lg:gap-6">
      <aside className="min-w-0 lg:sticky lg:top-6 lg:self-start">
        <Link href="/app/learn" className="inline-flex items-center gap-1.5 text-[13px] font-medium text-ink-3 hover:text-ink"><ArrowLeft className="size-3.5 rtl:-scale-x-100" />All courses</Link>
        <div className="mt-4 flex items-center gap-3 lg:block">
          <CourseIcon icon={course.icon} tone={course.tone} className="size-11 lg:size-12" />
          <div className="min-w-0 lg:mt-3">
            <h1 className="text-[18px] font-semibold tracking-[-0.015em] lg:text-[20px]">{course.title}</h1>
            <p className="mt-0.5 hidden text-[13.5px] leading-relaxed text-ink-3 lg:block">{course.blurb}</p>
          </div>
        </div>
        <div className="mt-4">
          <p className="text-[12.5px] text-ink-3">{`${finished} of ${course.lessons.length} lessons done`}</p>
          <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-soft"><div className="h-full rounded-full bg-accent transition-[width] duration-700" style={{ width: `${(finished / course.lessons.length) * 100}%` }} /></div>
        </div>
        <ol className="-mx-1 mt-4 flex gap-2 overflow-x-auto px-1 pb-1 lg:mx-0 lg:flex-col lg:gap-1 lg:overflow-visible lg:px-0">
          {course.lessons.map((l, i) => {
            const isDone = done.has(lessonKey(course.id, l.id));
            const active = l.id === lesson.id;
            return (
              <li key={l.id} className="shrink-0">
                <button onClick={() => open(l.id)} aria-current={active ? "step" : undefined}
                  className={cn("flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-start text-[13.5px] ring-1 ring-inset transition lg:ring-0",
                    active ? "bg-accent-soft font-semibold text-accent-ink ring-accent/20" : "bg-panel text-ink-2 ring-line hover:bg-soft lg:bg-transparent")}>
                  <span className={cn("grid size-6 shrink-0 place-items-center rounded-full text-[11.5px] font-semibold",
                    isDone ? "bg-good text-white" : active ? "bg-accent text-white" : "bg-soft text-ink-3")}>
                    {isDone ? <Check className="size-3.5" /> : i + 1}
                  </span>
                  <span className="whitespace-nowrap lg:whitespace-normal">{l.title}</span>
                </button>
              </li>
            );
          })}
        </ol>
        {finished > 0 && (
          <button onClick={restart} className="mt-3 hidden items-center gap-1.5 text-[12.5px] font-medium text-ink-3 hover:text-ink lg:inline-flex"><RotateCcw className="size-3.5" />Start this course again</button>
        )}
        {error && <p role="alert" className="mt-3 rounded-xl bg-bad-soft px-3 py-2 text-[12.5px] text-bad">{error}</p>}
      </aside>

      <LessonChat key={`${lesson.id}-${run}`} courseId={course.id} lesson={lesson} index={index} total={course.lessons.length}
        next={course.lessons[index + 1] ?? null} onDone={markDone} onOpen={open} onReplay={() => setRun((n) => n + 1)} />
    </div>
  );
}

type Entry =
  | { id: number; kind: "step"; i: number }
  | { id: number; kind: "you"; text: string; own?: boolean }
  | { id: number; kind: "caspa"; text: string; label?: "right" | "wrong"; links?: HelpLink[] }
  | { id: number; kind: "done" };
type Without<T, K extends PropertyKey> = T extends unknown ? Omit<T, K> : never;
type NewEntry = Without<Entry, "id">;

const interactive = (s: Step) => s.t === "reply" || s.t === "quiz";
const NO_MATCH = "I'm not sure about that one yet, so I won't guess. Try another way of asking, or carry on with the lesson and I'll show you.";

function LessonChat({ courseId, lesson, index, total, next, onDone, onOpen, onReplay }: {
  courseId: string; lesson: Lesson; index: number; total: number; next: Lesson | null;
  onDone: (lessonId: string) => void; onOpen: (lessonId: string) => void; onReplay: () => void;
}) {
  const steps = lesson.steps;
  const reduce = useReducedMotion();
  const [log, setLog] = useState<Entry[]>([]);
  const [pos, setPos] = useState(0);
  const [answered, setAnswered] = useState<Record<number, true>>({});
  const [wrong, setWrong] = useState<Record<number, number[]>>({});
  const [busy, setBusy] = useState(0);
  const [complete, setComplete] = useState(false);
  const [mood, setMood] = useState<Mood>("idle");
  const [question, setQuestion] = useState("");
  const [zoom, setZoom] = useState<{ src: string; alt: string } | null>(null);
  const ids = useRef(0);
  const scroller = useRef<HTMLDivElement>(null);

  const push = useCallback((e: NewEntry) => setLog((l) => [...l, { ...e, id: ++ids.current } as Entry]), []);

  // The reply or quiz Caspa is waiting on, if any.
  let pending: number | null = null;
  for (const e of log) if (e.kind === "step" && interactive(steps[e.i]) && !answered[e.i]) pending = e.i;
  const typing = busy > 0 || (pending === null && !complete && pos < steps.length && steps[pos].t !== "reply");

  // Reveal the lesson one message at a time, pausing whenever Caspa asks something.
  useEffect(() => {
    if (pending !== null || complete || busy > 0) return;
    if (pos >= steps.length) {
      const t = window.setTimeout(() => { setComplete(true); setMood("happy"); push({ kind: "done" }); onDone(lesson.id); }, reduce ? 80 : 450);
      return () => window.clearTimeout(t);
    }
    const s = steps[pos];
    const wait = reduce ? 80 : s.t === "reply" ? 250 : s.t === "say" || s.t === "tip" ? Math.min(1600, 450 + s.text.length * 11) : s.t === "quiz" ? 900 : 650;
    const t = window.setTimeout(() => {
      push({ kind: "step", i: pos });
      setPos(pos + 1);
      if (s.t === "quiz") setMood("think");
      else setMood("idle");
    }, wait);
    return () => window.clearTimeout(t);
  }, [pos, pending, complete, busy, steps, reduce, push, onDone, lesson.id]);

  // Keep the newest message in view.
  useEffect(() => {
    const el = scroller.current;
    if (el) el.scrollTo({ top: el.scrollHeight, behavior: reduce ? "auto" : "smooth" });
  }, [log.length, typing, pending, reduce]);

  useEffect(() => {
    if (!zoom) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setZoom(null); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [zoom]);

  /** Caspa answers after a short "typing" pause. */
  const caspaSays = useCallback((e: NewEntry, ms: number) => {
    setBusy((b) => b + 1);
    window.setTimeout(() => { push(e); setBusy((b) => b - 1); }, reduce ? 80 : ms);
  }, [push, reduce]);

  function chooseReply(i: number, text: string) {
    push({ kind: "you", text });
    setAnswered((a) => ({ ...a, [i]: true }));
  }

  function answerQuiz(i: number, option: number) {
    const s = steps[i];
    if (s.t !== "quiz" || answered[i]) return;
    push({ kind: "you", text: s.options[option] });
    if (option === s.answer) {
      setAnswered((a) => ({ ...a, [i]: true }));
      setMood("happy");
      caspaSays({ kind: "caspa", label: "right", text: s.why }, 700);
    } else {
      setWrong((w) => ({ ...w, [i]: [...(w[i] ?? []), option] }));
      setMood("surprised");
      caspaSays({ kind: "caspa", label: "wrong", text: "Have another go. Think about what you've just seen." }, 700);
    }
  }

  function ask(e: FormEvent) {
    e.preventDefault();
    const q = question.trim();
    if (!q) return;
    setQuestion("");
    push({ kind: "you", text: q.slice(0, 300), own: true });
    const hit = searchGuide(q)[0];
    setMood(hit ? "happy" : "think");
    caspaSays(hit ? { kind: "caspa", text: hit.answer, links: hit.links } : { kind: "caspa", text: NO_MATCH }, 900);
  }

  const replyStep = pending !== null && steps[pending].t === "reply" ? (steps[pending] as Extract<Step, { t: "reply" }>) : null;
  const courseIdx = COURSES.findIndex((c) => c.id === courseId);
  const nextCourse = COURSES[courseIdx + 1] ?? null;

  return (
    <section className="flex h-[calc(100dvh-11rem)] min-h-[540px] min-w-0 flex-col overflow-hidden rounded-[22px] bg-panel shadow-card lg:h-[calc(100dvh-8.5rem)]" aria-label="Lesson chat">
      <header className="flex items-center gap-3 border-b border-line/80 px-4 py-3 sm:px-5">
        <span className="grid size-11 shrink-0 place-items-center rounded-full bg-accent-soft">
          <GhostCharacter mood={typing ? "think" : mood} look={{ x: 0.2, y: 0.1 }} className="size-8" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-[14.5px] font-semibold">Caspa</p>
          <p className="truncate text-[12.5px] text-ink-3" aria-live="polite">{typing ? "Caspa is typing…" : "Your teacher"}</p>
        </div>
        <div className="min-w-0 shrink-0 text-end sm:shrink">
          <p className="text-[11.5px] font-semibold uppercase tracking-[.08em] text-accent">{`Lesson ${index + 1} of ${total}`}</p>
          <p className="hidden truncate text-[13.5px] font-medium sm:block">{lesson.title}</p>
        </div>
      </header>

      <div ref={scroller} className="min-h-0 flex-1 space-y-3 overflow-y-auto bg-[radial-gradient(circle_at_1px_1px,rgba(102,91,200,.07)_1px,transparent_0)] bg-[size:18px_18px] px-3 py-5 sm:px-5">
        {log.map((e) => {
          if (e.kind === "you") return (
            <div key={e.id} className="learn-msg flex justify-end animate-[learn-msg_.3s_ease-out_both]">
              <p className="max-w-[80%] rounded-2xl rounded-ee-md bg-accent px-3.5 py-2.5 text-[14px] leading-relaxed text-white" {...(e.own ? { translate: "no" as const, dir: "auto" } : {})}>{e.text}</p>
            </div>
          );
          if (e.kind === "caspa") return (
            <Bubble key={e.id}>
              {e.label && <p className={cn("mb-1 flex items-center gap-1.5 font-semibold", e.label === "right" ? "text-good" : "text-warn")}>{e.label === "right" ? <><CheckCircle2 className="size-4" />That&apos;s right!</> : <><RotateCcw className="size-4" />Not quite.</>}</p>}
              <RichText text={e.text} />
              {e.links && e.links.length > 0 && (
                <span className="mt-2.5 flex flex-wrap gap-2">
                  {e.links.map((l) => <Link key={l.href} href={l.href} className="inline-flex items-center gap-1 rounded-full bg-accent-soft px-3 py-1 text-[12.5px] font-medium text-accent-ink hover:bg-accent/15">{l.label}<ArrowUpRight className="size-3.5 rtl:-scale-x-100" /></Link>)}
                </span>
              )}
            </Bubble>
          );
          if (e.kind === "done") return (
            <div key={e.id} className="learn-msg mx-auto max-w-[520px] animate-[learn-msg_.4s_ease-out_both] rounded-[20px] bg-[linear-gradient(135deg,#221d56,#5447c2)] p-5 text-center text-white shadow-lift">
              <GhostCharacter mood="happy" look={{ x: 0, y: -0.2 }} className="mx-auto size-16 animate-[caspa-float_3s_ease-in-out_infinite] motion-reduce:animate-none" />
              <p className="mt-2 text-[18px] font-semibold">{next ? "Lesson complete!" : "Course complete!"}</p>
              <p className="mt-1 text-[13.5px] text-white/80">{next ? "Nice work. Your progress is saved." : "You've finished every lesson in this course. Brilliant!"}</p>
              <div className="mt-4 flex flex-wrap justify-center gap-2">
                {next ? (
                  <button onClick={() => onOpen(next.id)} className="inline-flex h-10 items-center gap-2 rounded-xl bg-white px-4 text-[13.5px] font-semibold text-[#3a3091] hover:bg-white/90 dark:text-[#3a3091]"><span className="opacity-70">Next</span><span>{next.title}</span><ArrowRight className="size-4 rtl:-scale-x-100" /></button>
                ) : nextCourse ? (
                  <Link href={`/app/learn/${nextCourse.id}`} className="inline-flex h-10 items-center gap-2 rounded-xl bg-white px-4 text-[13.5px] font-semibold text-[#3a3091] hover:bg-white/90"><span className="opacity-70">Next course</span><span>{nextCourse.title}</span><ArrowRight className="size-4 rtl:-scale-x-100" /></Link>
                ) : null}
                <button onClick={onReplay} className="inline-flex h-10 items-center gap-2 rounded-xl bg-white/15 px-4 text-[13.5px] font-medium hover:bg-white/25"><RotateCcw className="size-4" />Replay lesson</button>
                <Link href="/app/learn" className="inline-flex h-10 items-center rounded-xl bg-white/15 px-4 text-[13.5px] font-medium hover:bg-white/25">All courses</Link>
              </div>
            </div>
          );
          const s = steps[e.i];
          return <StepView key={e.id} step={s} answered={!!answered[e.i]} wrong={wrong[e.i] ?? []} onAnswer={(o) => answerQuiz(e.i, o)} onZoom={setZoom} reduce={reduce} />;
        })}
        {typing && (
          <div className="flex items-end gap-2" aria-hidden>
            <Avatar />
            <span className="flex gap-1 rounded-2xl rounded-es-md bg-soft px-3.5 py-3">
              {[0, 1, 2].map((d) => <span key={d} className="size-1.5 rounded-full bg-ink-3 animate-[learn-dot_1.1s_ease-in-out_infinite] motion-reduce:animate-none" style={{ animationDelay: `${d * 0.15}s` }} />)}
            </span>
          </div>
        )}
      </div>

      <div className="border-t border-line/80 p-3 sm:px-5">
        {replyStep && pending !== null ? (
          <div className="flex flex-wrap justify-end gap-2" role="group" aria-label="Reply to Caspa">
            {replyStep.options.map((o) => (
              <button key={o} onClick={() => chooseReply(pending!, o)}
                className="h-10 rounded-full bg-accent px-4 text-[14px] font-medium text-white shadow-[0_6px_16px_-8px_rgba(102,91,200,.7)] transition hover:bg-accent-strong active:translate-y-px">{o}</button>
            ))}
          </div>
        ) : (
          <form onSubmit={ask} className="flex items-center gap-2">
            <input value={question} onChange={(e) => setQuestion(e.target.value)} maxLength={300} aria-label="Ask Caspa a question"
              placeholder="Ask Caspa a question…" className="h-11 min-w-0 flex-1 rounded-xl bg-soft px-4 text-[14px] outline-none ring-1 ring-inset ring-line transition placeholder:text-ink-3 focus:bg-panel focus:ring-accent" />
            <button type="submit" disabled={!question.trim()} aria-label="Send"
              className="grid size-11 shrink-0 place-items-center rounded-xl bg-accent text-white transition hover:bg-accent-strong disabled:opacity-40"><ArrowUp className="size-5" /></button>
          </form>
        )}
      </div>

      {zoom && (
        <div role="dialog" aria-modal="true" aria-label={zoom.alt} onClick={() => setZoom(null)} className="fixed inset-0 z-[80] grid place-items-center bg-black/70 p-4 backdrop-blur-sm animate-[fade-in_.2s_ease-out]">
          <button onClick={() => setZoom(null)} aria-label="Close" className="absolute end-4 top-4 grid size-10 place-items-center rounded-full bg-white/15 text-white hover:bg-white/25"><X className="size-5" /></button>
          {/* eslint-disable-next-line @next/next/no-img-element -- static screenshot shown full size */}
          <img src={zoom.src} alt={zoom.alt} className="max-h-[88dvh] max-w-full rounded-xl shadow-2xl" />
        </div>
      )}
    </section>
  );
}

function Avatar() {
  return <span className="grid size-8 shrink-0 place-items-center rounded-full bg-accent-soft"><GhostCharacter mood="idle" look={{ x: 0.3, y: 0 }} className="size-6" /></span>;
}

function Bubble({ children, wide, className }: { children: React.ReactNode; wide?: boolean; className?: string }) {
  return (
    <div className="learn-msg flex items-end gap-2 animate-[learn-msg_.3s_ease-out_both]">
      <Avatar />
      <div className={cn("min-w-0 rounded-2xl rounded-es-md bg-soft px-3.5 py-2.5 text-[14.5px] leading-relaxed text-ink-2", wide ? "w-full max-w-[620px] p-2" : "max-w-[85%] sm:max-w-[560px]", className)}>{children}</div>
    </div>
  );
}

function StepView({ step: s, answered, wrong, onAnswer, onZoom, reduce }: {
  step: Step; answered: boolean; wrong: number[]; onAnswer: (o: number) => void; onZoom: (z: { src: string; alt: string }) => void; reduce: boolean;
}) {
  if (s.t === "say") return <Bubble><RichText text={s.text} /></Bubble>;
  if (s.t === "tip") return (
    <Bubble className="bg-warn-soft text-ink">
      <span className="mb-0.5 flex items-center gap-1.5 text-[12px] font-semibold uppercase tracking-[.08em] text-warn"><Lightbulb className="size-3.5" />Tip</span>
      <RichText text={s.text} />
    </Bubble>
  );
  if (s.t === "image") return (
    <Bubble wide>
      <figure>
        <button onClick={() => onZoom({ src: s.src, alt: s.alt })} className="block w-full overflow-hidden rounded-xl ring-1 ring-line transition hover:ring-accent/40" aria-label="Show this picture bigger">
          {/* eslint-disable-next-line @next/next/no-img-element -- static screenshots, already sized */}
          <img src={s.src} alt={s.alt} loading="lazy" className="aspect-[1200/750] w-full bg-panel object-cover object-top" />
        </button>
        <figcaption className="px-1.5 pb-0.5 pt-2 text-[12.5px] text-ink-3">{s.alt}</figcaption>
      </figure>
    </Bubble>
  );
  if (s.t === "video") return (
    <Bubble wide>
      <figure>
        <video src={s.src} poster={s.poster} controls muted playsInline loop autoPlay={!reduce} preload="metadata" aria-label={s.alt}
          className="aspect-[16/10] w-full rounded-xl bg-ink ring-1 ring-line" />
        <figcaption className="px-1.5 pb-0.5 pt-2 text-[12.5px] text-ink-3">{s.alt}</figcaption>
      </figure>
    </Bubble>
  );
  if (s.t === "try") return (
    <Bubble>
      <p className="text-[12px] font-semibold uppercase tracking-[.08em] text-accent">Try it yourself</p>
      <Link href={s.href} className="mt-2 inline-flex h-9 items-center gap-1.5 rounded-xl bg-ink px-3.5 text-[13.5px] font-medium text-on-ink hover:bg-ink-hover">{s.label}<ArrowUpRight className="size-4 rtl:-scale-x-100" /></Link>
    </Bubble>
  );
  if (s.t === "quiz") return (
    <Bubble className="w-full max-w-[560px] bg-accent-soft/70 ring-1 ring-accent/15">
      <p className="text-[12px] font-semibold uppercase tracking-[.08em] text-accent">Quick question</p>
      <p className="mt-1 font-semibold text-ink"><RichText text={s.question} /></p>
      <div className="mt-3 grid gap-2">
        {s.options.map((o, i) => {
          const isWrong = wrong.includes(i);
          const isRight = answered && i === s.answer;
          return (
            <button key={i} onClick={() => onAnswer(i)} disabled={answered || isWrong}
              className={cn("flex items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-start text-[14px] ring-1 ring-inset transition",
                isRight ? "bg-good-soft font-medium text-good ring-good/30" : isWrong ? "bg-bad-soft text-bad line-through decoration-bad/40 ring-bad/20" : answered ? "bg-panel text-ink-3 ring-line" : "bg-panel text-ink ring-line hover:ring-accent/50 hover:bg-white")}>
              <span className={cn("grid size-6 shrink-0 place-items-center rounded-full text-[12px] font-semibold", isRight ? "bg-good text-white" : isWrong ? "bg-bad text-white" : "bg-soft text-ink-3")} aria-hidden>
                {isRight ? <Check className="size-3.5" /> : isWrong ? <X className="size-3.5" /> : String.fromCharCode(65 + i)}
              </span>
              {o}
            </button>
          );
        })}
      </div>
    </Bubble>
  );
  return null;
}
