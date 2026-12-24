import Link from "next/link";
import { ArrowRight, LayoutTemplate, Link2, MessageCircle, PenLine, Sparkles } from "lucide-react";
import { EmployeeAvatar } from "@/components/employees/EmployeeAvatar";
import { Thumbnail } from "@/components/site/Thumbnail";
import { SiteRenderer } from "@/components/site/SiteRenderer";
import { TEMPLATES, buildTemplate } from "@/lib/site/templates";
import { ScratchBox } from "./MaxxeStartBits";
import { MaxxeChatStart } from "./MaxxeChatStart";
import { CONNECT_ON } from "@/lib/features";

/**
 * How a new website starts, chosen with Maxxe: Maxxe makes it from a sentence, the owner picks a
 * ready-made theme, or starts from a clean, simple website and builds it themselves.
 * "manual" (the New website button): just the theme and from-scratch choices; asking Maxxe lives in the chat.
 */
export function MaxxeStart({ firstName, canCreate, manual }: { firstName: string; canCreate: boolean; manual?: boolean }) {
  const picks = TEMPLATES.filter((t) => t.topPick).slice(0, 3);
  return (
    <div className="mx-auto w-full max-w-[1400px] animate-fade-up">
      {manual ? (
        <header className="flex flex-wrap items-end justify-between gap-x-6 gap-y-2 pt-1">
          <div>
            <h1 className="text-[1.9rem] font-bold tracking-[-0.035em] sm:text-[2.4rem]">Make a new website</h1>
            <p className="mt-1.5 text-[15px] leading-relaxed text-ink-3 sm:text-[16px]">Choose one of three ways to start. Pick the one you like.</p>
          </div>
          <p className="inline-flex items-center gap-2 rounded-full bg-soft px-3.5 py-1.5 text-[13px] font-medium text-ink-2"><Sparkles className="size-3.5 text-accent" />You can change everything later</p>
        </header>
      ) : <h1 className="sr-only">New website</h1>}
      {!canCreate && <p className="mx-auto mb-6 max-w-xl rounded-xl bg-soft px-4 py-3 text-center text-[13.5px] text-ink-2">You have view-only access, so you can&apos;t create websites in this workspace.</p>}

      {/* Chat to Maxxe: the main way to start */}
      {!manual && <>
        <MaxxeChatStart firstName={firstName} disabled={!canCreate} />
        <h2 className="mt-14 text-center text-[13px] font-semibold uppercase tracking-[.08em] text-ink-3">Or start another way</h2>
      </>}
      <div className={manual ? "mt-7 grid gap-5 md:grid-cols-2 xl:grid-cols-3" : "mx-auto mt-8 grid max-w-5xl gap-5 md:grid-cols-2"}>
        {/* 1. Ask Maxxe: the easiest way, first */}
        {manual && (
          <Link href="/app?new=1" aria-labelledby="start-maxxe"
            className="emp-host group relative flex flex-col overflow-hidden rounded-[28px] bg-[linear-gradient(150deg,#1d4ed8,#2563eb_50%,#6366f1)] p-6 text-white shadow-lift outline-none ring-4 ring-transparent transition duration-300 hover:-translate-y-1 hover:shadow-[0_28px_60px_-20px_rgba(37,99,235,.7)] focus-visible:ring-accent/40 active:scale-[.99] sm:p-7 md:col-span-2 xl:col-span-1">
            <span aria-hidden className="pointer-events-none absolute -right-16 -top-20 size-64 rounded-full bg-white/10" />
            <span aria-hidden className="pointer-events-none absolute -bottom-24 -left-10 size-52 rounded-full bg-white/[.06]" />
            <span className="relative flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-2.5 py-1 text-[11.5px] font-semibold uppercase tracking-[.08em] backdrop-blur"><Sparkles className="size-3.5" />Easiest</span>
              <span className="text-[11.5px] font-semibold uppercase tracking-[.08em] text-white/70">Option 1</span>
            </span>
            <h2 id="start-maxxe" className="relative mt-4 text-[1.5rem] font-bold leading-tight tracking-[-0.025em]">Ask Maxxe to make it</h2>
            <p className="relative mt-1.5 text-[14.5px] leading-relaxed text-white/85">Tell Maxxe about your business in a sentence. Your website is ready in about a minute, and you can change anything after.</p>
            <span aria-hidden className="relative mt-5 grid flex-1 place-items-center">
              <span className="relative w-full max-w-[300px] rounded-[22px] bg-white/95 p-3 text-[13px] text-ink shadow-[0_20px_40px_-18px_rgba(2,6,23,.6)]">
                <span className="flex items-center gap-2"><span className="block size-9 shrink-0"><EmployeeAvatar id="maxxe" className="size-full" /></span><span className="rounded-2xl rounded-bl-md bg-soft px-3 py-2">What does your business do?</span></span>
                <span className="mt-2 flex justify-end"><span className="rounded-2xl rounded-br-md bg-accent px-3 py-2 text-white">A dog groomer in Leeds</span></span>
              </span>
            </span>
            <span className="relative mt-5 inline-flex h-12 items-center justify-center gap-1.5 rounded-xl bg-white text-[14.5px] font-semibold text-accent shadow-sm transition group-hover:gap-2.5 group-hover:shadow-md">
              <MessageCircle className="size-4" />Chat with Maxxe<ArrowRight className="size-4 rtl:rotate-180" />
            </span>
          </Link>
        )}
        {/* 2. Themes library */}
        <Link href="/app/templates" aria-labelledby="start-theme" className="group flex flex-col rounded-[26px] bg-panel p-5 shadow-card outline-none ring-1 ring-line transition duration-200 hover:-translate-y-1 hover:shadow-lift hover:ring-2 hover:ring-blue-500/50 focus-visible:ring-2 focus-visible:ring-accent active:scale-[.99] sm:p-7">
          <span className="flex items-center justify-between">
            <span className="flex size-11 items-center justify-center rounded-2xl bg-blue-50 text-blue-600 dark:bg-blue-500/15 dark:text-blue-300"><LayoutTemplate className="size-5" /></span>
            <span className="text-[11.5px] font-semibold uppercase tracking-[.08em] text-ink-3">Option 2</span>
          </span>
          <h2 id="start-theme" className="mt-4 text-[1.3rem] font-semibold tracking-[-0.02em]">Pick a theme</h2>
          <p className="mt-1.5 text-[14px] leading-relaxed text-ink-2">{`Browse ${TEMPLATES.length.toLocaleString("en-GB")} ready-made designs for every kind of business. Preview any of them, then make it yours.`}</p>
          <div aria-hidden className="mt-5 grid flex-1 grid-cols-3 items-end gap-2">
            {picks.map((t, i) => {
              const doc = buildTemplate(t);
              return (
                <div key={t.id} className={`overflow-hidden rounded-xl bg-soft ring-1 ring-line transition duration-300 group-hover:-translate-y-1 ${i === 1 ? "group-hover:delay-75" : i === 2 ? "group-hover:delay-150" : ""}`}>
                  <Thumbnail aspect={1.3}><SiteRenderer doc={doc} page={doc.pages[0]} basePath="#" mode="thumb" /></Thumbnail>
                </div>
              );
            })}
          </div>
          <span className="mt-5 inline-flex h-12 items-center justify-center gap-1.5 rounded-xl bg-blue-50 text-[14.5px] font-semibold text-blue-700 transition group-hover:bg-blue-600 group-hover:text-white dark:bg-blue-500/15 dark:text-blue-200">Browse themes<ArrowRight className="size-4 transition group-hover:translate-x-0.5 rtl:rotate-180" /></span>
        </Link>

        {/* 3. From scratch */}
        <section aria-labelledby="start-scratch" className="flex flex-col rounded-[26px] bg-panel p-5 shadow-card ring-1 ring-line transition duration-200 focus-within:ring-2 focus-within:ring-amber-500/50 hover:shadow-lift sm:p-7">
          <span className="flex items-center justify-between">
            <span className="flex size-11 items-center justify-center rounded-2xl bg-amber-50 text-amber-600 dark:bg-amber-500/15 dark:text-amber-300"><PenLine className="size-5" /></span>
            <span className="text-[11.5px] font-semibold uppercase tracking-[.08em] text-ink-3">Option 3</span>
          </span>
          <h2 id="start-scratch" className="mt-4 text-[1.3rem] font-semibold tracking-[-0.02em]">Start from scratch</h2>
          <p className="mt-1.5 text-[14px] leading-relaxed text-ink-2">A clean, simple website with Home, About and Contact pages. You choose and change every part yourself.</p>
          <ScratchBox disabled={!canCreate} />
        </section>
      </div>

      <p className="mt-6 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-center text-[14px] text-ink-2">
        {CONNECT_ON && <span>Already have a website?{" "}
        <Link href="/app/connect" className="inline-flex items-center gap-1 font-semibold text-ink underline-offset-4 hover:underline"><Link2 className="size-3.5" />Use it with Maxxe</Link></span>}
      </p>
    </div>
  );
}
