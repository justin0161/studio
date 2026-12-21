import type { Metadata } from "next";
import { VisitBeacon } from "@/components/marketing/VisitBeacon";
import Link from "next/link";
import { ArrowRight, BookOpen, CheckCircle2, Clock, GraduationCap, HelpCircle, ImageIcon, MessageCircle, MousePointerClick, PlayCircle, Sparkles } from "lucide-react";
import { guestAccess } from "@/lib/config";
import { createClient } from "@/lib/supabase/server";
import { Logo } from "@/components/ui";
import { LanguageButton } from "@/i18n/LanguagePicker";
import { GhostCharacter } from "@/components/helper/CaspaHelper";
import { COURSES, LEVELS, courseMinutes, type Course, type Level } from "@/lib/learn/courses";
import { CourseIcon } from "@/app/app/learn/shared";
import { appHref } from "@/lib/domains";

export const metadata: Metadata = {
  title: "Free website courses",
  description: "Learn to build, publish and grow your business website with short, friendly lessons from Work Office App. Real screens, quick quizzes and no jargon. Free on every plan.",
};

const LEVEL_TEXT: Record<Level, { title: string; text: string }> = {
  Beginner: { title: "Start here", text: "Make your first website, edit it with confidence and put it online." },
  "Next steps": { title: "Next steps", text: "Pages, your own domain, visitor numbers and how plans work." },
  "Grow your business": { title: "Grow your business", text: "Get found on Google, take bookings, collect reviews and follow up with customers." },
};

const HOW = [
  { icon: MessageCircle, title: "A friendly chat, not a manual", text: "Morgan, our teacher, explains one idea at a time. You tap a reply when you're ready for the next bit." },
  { icon: ImageIcon, title: "Real screens", text: "Every screenshot and clip is recorded from Work Office App itself, so what you see is exactly what you'll use." },
  { icon: CheckCircle2, title: "Quick checks", text: "Short questions along the way make sure it's sunk in. Get one wrong and Morgan explains why." },
  { icon: MousePointerClick, title: "Try it straight away", text: "Each lesson ends with a button that opens the real page, so you can do it on your own website there and then." },
];

const FOR = [
  { title: "Complete beginners", text: "Never made a website? Start with the first lesson. No code and no jargon, just plain English." },
  { title: "Busy business owners", text: "Lessons take a few minutes each, so you can learn one thing between customers and come back later." },
  { title: "Anyone growing online", text: "Domains, Google, bookings and reviews explained simply, so you know what to do and why it matters." },
];

/** Renders **bold** in lesson text. */
function Rich({ text }: { text: string }) {
  return <>{text.split(/(\*\*[^*]+\*\*)/).map((p, i) => (p.startsWith("**") ? <strong key={i} className="font-semibold">{p.slice(2, -2)}</strong> : p))}</>;
}

export default async function LearnLandingPage() {
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  const open = Boolean(auth.user) || guestAccess();
  // Signed in (or guests allowed): straight into the lessons. Otherwise, a free account first, then the lessons.
  const startAt = (path: string) => appHref(open ? path : `/signup?next=${encodeURIComponent(path)}`);
  const lessons = COURSES.reduce((n, c) => n + c.lessons.length, 0);
  const minutes = COURSES.reduce((n, c) => n + courseMinutes(c), 0);
  const first = COURSES[0];
  const firstLesson = first.lessons[0];
  // The opening of the very first lesson, exactly as it appears in the app.
  const preview = firstLesson.steps.filter((s) => s.t === "say" || s.t === "reply").slice(0, 3);
  const FAQ = [
    { q: "Are the courses free?", a: "Yes. Every course is included on every plan, including the free plan." },
    { q: "Do I need an account?", a: "Yes, a free Work Office App account. It saves your progress and lets you try each step on your own website as you learn." },
    { q: "How long does it take?", a: `There are ${lessons} lessons, about ${minutes} minutes in total. Most lessons take a few minutes, and you can stop and pick up where you left off.` },
    { q: "Do I need to know how to code?", a: "No. The lessons are written for people who have never made a website before." },
    { q: "Can I ask questions?", a: "Yes. You can ask Morgan a question at any point in a lesson, and the help guide is always one click away in the app." },
  ];

  return (
    <div className="min-h-dvh bg-white text-ink">
      <VisitBeacon />
      {/* ------------------------------------------------------------ hero */}
      <section className="relative isolate overflow-hidden bg-[#100e0b] text-white">
        <div className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(60%_50%_at_70%_0%,rgba(114,104,205,.45),transparent_70%),radial-gradient(40%_40%_at_5%_60%,rgba(158,151,220,.14),transparent_70%)]" />
        <header className="relative z-20">
          <div className="mx-auto flex h-[72px] max-w-7xl items-center justify-between px-5 sm:px-8">
            <Link href="/" aria-label="Work Office App home"><Logo light className="text-[16px] sm:text-[19px]" /></Link>
            <nav className="hidden items-center gap-1 text-[14.5px] text-white/70 md:flex">
              {[["Examples", "/#examples"], ["Pricing", "/#pricing"]].map(([l, h]) => (
                <Link key={h} href={h} className="rounded-full px-4 py-2 transition hover:bg-white/10 hover:text-white">{l}</Link>
              ))}
              <Link href="/learn" aria-current="page" className="rounded-full bg-white/10 px-4 py-2 text-white">Learn</Link>
              <Link href="/about" className="rounded-full px-4 py-2 transition hover:bg-white/10 hover:text-white">About</Link>
            </nav>
            <div className="flex items-center gap-2">
              <LanguageButton dark className="h-10 shrink-0 rounded-full px-3" />
              {auth.user ? (
                <a href={appHref("/app/learn")} className="inline-flex h-10 items-center rounded-full bg-white px-5 text-sm font-semibold text-ink transition hover:bg-white/90">My lessons</a>
              ) : (
                <>
                  <a href={appHref("/login?next=%2Fapp%2Flearn")} className="hidden h-10 items-center rounded-full px-4 text-sm font-medium text-white/80 hover:text-white sm:inline-flex">Log in</a>
                  <a href={startAt("/app/learn")} className="inline-flex h-10 items-center whitespace-nowrap rounded-full bg-white px-4 text-sm font-semibold text-ink transition hover:bg-white/90 sm:px-5"><span className="sm:hidden">Start</span><span className="hidden sm:inline">Start learning</span></a>
                </>
              )}
            </div>
          </div>
        </header>

        <div className="mx-auto grid max-w-7xl items-center gap-14 px-5 pb-24 pt-14 sm:px-8 lg:grid-cols-[1.1fr_1fr] lg:pb-32 lg:pt-20">
          <div>
            <p className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3.5 py-1.5 text-[13px] font-medium text-white/80 ring-1 ring-inset ring-white/15"><GraduationCap className="size-4" />Free website courses</p>
            <h1 className="mt-6 text-[2.7rem] font-semibold leading-[1.02] tracking-[-0.045em] text-balance sm:text-[4.2rem]">Learn to build a website that brings in customers.</h1>
            <p className="mt-6 max-w-xl text-[17px] leading-relaxed text-white/65">Short, friendly lessons that take you from a blank page to a live website, then show you how to get found, take bookings and win reviews. No code, no jargon.</p>
            <div className="mt-9 flex flex-wrap gap-3">
              <a href={startAt(`/app/learn/${first.id}?lesson=${firstLesson.id}`)} className="inline-flex h-12 items-center gap-2 rounded-full bg-white px-6 text-[15px] font-semibold text-ink transition hover:bg-white/90"><PlayCircle className="size-[18px]" />Start the first lesson</a>
              <a href="#courses" className="inline-flex h-12 items-center rounded-full border border-white/20 px-6 text-[15px] font-semibold text-white/85 transition hover:bg-white/10 hover:text-white">See all courses</a>
            </div>
            <ul className="mt-10 flex flex-wrap gap-x-7 gap-y-3 text-[14px] text-white/70">
              <li className="flex items-center gap-2"><BookOpen className="size-4 text-[#c4bef5]" />{`${COURSES.length} courses`}</li>
              <li className="flex items-center gap-2"><Sparkles className="size-4 text-[#c4bef5]" />{`${lessons} lessons`}</li>
              <li className="flex items-center gap-2"><Clock className="size-4 text-[#c4bef5]" />{`About ${minutes} minutes in total`}</li>
              <li className="flex items-center gap-2"><CheckCircle2 className="size-4 text-[#c4bef5]" />Free on every plan</li>
            </ul>
          </div>

          {/* The start of the first lesson, as a chat */}
          <div className="relative">
            <div className="rounded-[26px] bg-white p-5 text-ink shadow-[0_40px_100px_-30px_rgba(90,72,224,.65)] sm:p-6">
              <div className="flex items-center gap-3 border-b border-line pb-4">
                <span className="grid size-11 place-items-center rounded-full bg-accent-soft"><GhostCharacter mood="happy" look={{ x: 0.2, y: 0 }} className="size-8" /></span>
                <div className="min-w-0">
                  <p className="text-[14.5px] font-semibold">Morgan</p>
                  <p className="truncate text-[12.5px] text-ink-3">{`${first.title} · ${firstLesson.title}`}</p>
                </div>
              </div>
              <div className="mt-4 space-y-3">
                {preview.map((s, i) => s.t === "say" ? (
                  <p key={i} className="max-w-[88%] rounded-2xl rounded-tl-md bg-soft px-4 py-3 text-[14px] leading-relaxed text-ink-2"><Rich text={s.text} /></p>
                ) : s.t === "reply" ? (
                  <p key={i} className="ms-auto w-fit rounded-2xl rounded-tr-md bg-accent px-4 py-2.5 text-[14px] font-medium text-white">{s.options[0]}</p>
                ) : null)}
                <img src="/learn/dashboard-live.webp" alt="The Websites dashboard, as shown in the first lesson" loading="lazy" className="w-full rounded-xl ring-1 ring-line" />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ------------------------------------------------------------ how it works */}
      <section className="py-24 sm:py-28">
        <div className="mx-auto max-w-7xl px-5 sm:px-8">
          <div className="max-w-2xl">
            <p className="text-[12px] font-semibold uppercase tracking-[0.16em] text-accent">How the lessons work</p>
            <h2 className="mt-3 text-[2.2rem] font-semibold leading-[1.05] tracking-[-0.04em] text-balance sm:text-[3rem]">Learn by doing, one small step at a time.</h2>
          </div>
          <div className="mt-14 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {HOW.map((h) => (
              <div key={h.title} className="rounded-[22px] bg-[#f4f2ee] p-6">
                <span className="grid size-11 place-items-center rounded-xl bg-white text-accent shadow-card"><h.icon className="size-5" /></span>
                <p className="mt-5 text-[16px] font-semibold">{h.title}</p>
                <p className="mt-2 text-[14.5px] leading-relaxed text-ink-2">{h.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ------------------------------------------------------------ courses */}
      <section id="courses" className="scroll-mt-10 bg-[#f0f0f4] py-24 sm:py-28">
        <div className="mx-auto max-w-7xl px-5 sm:px-8">
          <div className="max-w-2xl">
            <p className="text-[12px] font-semibold uppercase tracking-[0.16em] text-accent">The courses</p>
            <h2 className="mt-3 text-[2.2rem] font-semibold leading-[1.05] tracking-[-0.04em] text-balance sm:text-[3rem]">{`${COURSES.length} courses, from your first page to your first booking.`}</h2>
          </div>
          {LEVELS.map((level) => {
            const list = COURSES.filter((c) => c.level === level);
            if (!list.length) return null;
            return (
              <div key={level} className="mt-14">
                <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-black/[.08] pb-4">
                  <h3 className="text-[20px] font-semibold tracking-[-0.02em]">{LEVEL_TEXT[level].title}</h3>
                  <p className="text-[14px] text-ink-3">{LEVEL_TEXT[level].text}</p>
                </div>
                <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                  {list.map((c) => <CourseCard key={c.id} course={c} href={startAt(`/app/learn/${c.id}`)} />)}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* ------------------------------------------------------------ who it's for */}
      <section className="py-24 sm:py-28">
        <div className="mx-auto grid max-w-7xl gap-12 px-5 sm:px-8 lg:grid-cols-[1fr_1.4fr]">
          <div>
            <p className="text-[12px] font-semibold uppercase tracking-[0.16em] text-accent">Who it&apos;s for</p>
            <h2 className="mt-3 text-[2.2rem] font-semibold leading-[1.05] tracking-[-0.04em] text-balance sm:text-[3rem]">Made for people who&apos;d rather be running their business.</h2>
          </div>
          <div className="grid gap-4">
            {FOR.map((f) => (
              <div key={f.title} className="flex gap-4 rounded-[20px] p-5 ring-1 ring-line">
                <CheckCircle2 className="mt-0.5 size-5 shrink-0 text-accent" />
                <div><p className="font-semibold">{f.title}</p><p className="mt-1 text-[14.5px] leading-relaxed text-ink-2">{f.text}</p></div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ------------------------------------------------------------ faq */}
      <section className="bg-[#f4f2ee] py-24 sm:py-28">
        <div className="mx-auto grid max-w-7xl gap-12 px-5 sm:px-8 lg:grid-cols-[1fr_1.5fr]">
          <div>
            <p className="text-[12px] font-semibold uppercase tracking-[0.16em] text-accent">Questions</p>
            <h2 className="mt-3 text-[2.2rem] font-semibold leading-[1.05] tracking-[-0.04em] sm:text-[3rem]">Good to know</h2>
          </div>
          <div className="divide-y divide-black/[.08]">
            {FAQ.map((f) => (
              <details key={f.q} className="group py-5">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-[16px] font-semibold">
                  <span className="flex items-center gap-3"><HelpCircle className="size-5 shrink-0 text-accent" />{f.q}</span>
                  <span aria-hidden className="text-ink-3 transition group-open:rotate-45">+</span>
                </summary>
                <p className="mt-3 ps-8 text-[15px] leading-relaxed text-ink-2">{f.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* ------------------------------------------------------------ final call */}
      <section className="px-3 py-3 sm:px-5 sm:py-5">
        <div className="relative isolate mx-auto max-w-7xl overflow-hidden rounded-[28px] bg-[linear-gradient(135deg,#1e195b,#4f2bd8_55%,#6256c7)] px-6 py-16 text-center text-white sm:py-20">
          <GhostCharacter mood="happy" look={{ x: 0, y: 0.2 }} className="mx-auto size-20 motion-safe:animate-[caspa-float_4s_ease-in-out_infinite]" />
          <h2 className="mx-auto mt-6 max-w-2xl text-[2.2rem] font-semibold leading-[1.05] tracking-[-0.04em] text-balance sm:text-[3rem]">Your first lesson takes a few minutes.</h2>
          <p className="mx-auto mt-4 max-w-lg text-[16px] text-white/75">By the end of the first course you&apos;ll have a real website for your business.</p>
          <a href={startAt(`/app/learn/${first.id}?lesson=${firstLesson.id}`)} className="mt-8 inline-flex h-12 items-center gap-2 rounded-full bg-white px-6 text-[15px] font-semibold text-[#33289e] transition hover:bg-white/90">Start learning free<ArrowRight className="size-4" /></a>
        </div>
      </section>

      <footer className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-4 px-5 py-10 text-sm text-ink-3 sm:flex-row sm:items-center sm:px-8">
        <div className="flex items-center gap-4"><Logo className="text-[17px]" /><span>© {new Date().getFullYear()} Work Office App. All rights reserved.</span></div>
        <div className="flex items-center gap-5"><Link href="/" className="hover:text-ink">Home</Link><Link href="/#pricing" className="hover:text-ink">Pricing</Link><Link href="/about" className="hover:text-ink">About</Link><a href={appHref("/login")} className="hover:text-ink">Log in</a></div>
      </footer>
    </div>
  );
}

function CourseCard({ course: c, href }: { course: Course; href: string }) {
  return (
    <div className="flex flex-col overflow-hidden rounded-[22px] bg-white ring-1 ring-black/[.05]">
      <img src={`/learn/${c.cover}.webp`} alt="" loading="lazy" className="aspect-[16/9] w-full object-cover object-top" />
      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-center gap-3">
          <CourseIcon icon={c.icon} tone={c.tone} className="size-9" />
          <p className="text-[16px] font-semibold leading-snug">{c.title}</p>
        </div>
        <p className="mt-3 text-[14px] leading-relaxed text-ink-2">{c.blurb}</p>
        <ul className="mt-4 flex-1 space-y-1.5 text-[13.5px] text-ink-3">
          {c.lessons.map((l) => <li key={l.id} className="flex gap-2"><span aria-hidden className="mt-[7px] size-1.5 shrink-0 rounded-full bg-accent/50" />{l.title}</li>)}
        </ul>
        <div className="mt-5 flex items-center justify-between border-t border-line pt-4 text-[13px]">
          <span className="text-ink-3">{`${c.lessons.length} lessons · ${courseMinutes(c)} min`}</span>
          <a href={href} className="inline-flex items-center gap-1 font-semibold text-accent hover:underline">Start<ArrowRight className="size-3.5" /></a>
        </div>
      </div>
    </div>
  );
}
