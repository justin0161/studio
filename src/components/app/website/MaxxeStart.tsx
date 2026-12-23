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
    <div className="mx-auto max-w-6xl animate-fade-up">
      {manual ? (
        <header className="mx-auto max-w-2xl pt-2 text-center">
          <h1 className="text-[1.9rem] font-bold tracking-[-0.03em] sm:text-[2.3rem]">Make a new website</h1>
          <p className="mt-2 text-[15px] leading-relaxed text-ink-3 sm:text-[15.5px]">Choose one of three ways to start. Pick the one you like.</p>
        </header>
      ) : <h1 className="sr-only">New website</h1>}
      {!canCreate && <p className="mx-auto mb-6 max-w-xl rounded-xl bg-soft px-4 py-3 text-center text-[13.5px] text-ink-2">You have view-only access, so you can&apos;t create websites in this workspace.</p>}

      {/* Chat to Maxxe: the main way to start */}
      {!manual && <>
        <MaxxeChatStart firstName={firstName} disabled={!canCreate} />
        <h2 className="mt-14 text-center text-[13px] font-semibold uppercase tracking-[.08em] text-ink-3">Or start another way</h2>
      </>}
      {/* 1. Ask Maxxe: the easiest way, first and biggest */}
      {manual && (
        <Link href="/app?new=1" aria-labelledby="start-maxxe"
          className="emp-host group relative mx-auto mt-7 flex max-w-4xl flex-wrap items-center gap-x-5 gap-y-5 overflow-hidden rounded-[28px] bg-[linear-gradient(135deg,#1d4ed8,#2563eb_45%,#60a5fa)] p-5 text-white shadow-lift outline-none ring-4 ring-transparent transition duration-300 hover:-translate-y-1 hover:shadow-[0_24px_50px_-18px_rgba(37,99,235,.65)] focus-visible:ring-accent/40 active:scale-[.99] sm:flex-nowrap sm:gap-7 sm:p-8">
          <span aria-hidden className="pointer-events-none absolute -right-10 -top-16 size-56 rounded-full bg-white/10" />
          <span aria-hidden className="pointer-events-none absolute -bottom-20 right-24 size-40 rounded-full bg-white/[.07]" />
          <span className="relative grid size-16 shrink-0 place-items-center rounded-[22px] bg-white/95 shadow-[0_12px_30px_-10px_rgba(15,23,42,.5)] sm:size-24 sm:rounded-[24px]">
            <EmployeeAvatar id="maxxe" className="size-13 sm:size-20" />
          </span>
          <span className="relative min-w-0 flex-1">
            <span className="flex flex-wrap items-center gap-2 text-[11.5px] font-semibold uppercase tracking-[.08em]"><span className="text-white/75">Option 1</span><span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-2.5 py-1"><Sparkles className="size-3.5" />Easiest</span></span>
            <h2 id="start-maxxe" className="mt-2 text-[1.45rem] font-bold leading-tight tracking-[-0.02em] sm:text-[1.7rem]">Ask Maxxe to make it</h2>
            <span className="mt-1.5 block max-w-xl text-[14px] leading-relaxed text-white/85 sm:text-[14.5px]">Tell Maxxe about your business in a sentence. Your website is ready in about a minute, and you can change anything after.</span>
          </span>
          <span className="relative inline-flex w-full shrink-0 items-center justify-center gap-1.5 rounded-full bg-white px-5 py-3 text-[14.5px] font-semibold text-accent shadow-sm transition group-hover:gap-2.5 group-hover:shadow-md sm:w-auto">
            <MessageCircle className="size-4" />Chat with Maxxe<ArrowRight className="size-4 rtl:rotate-180" />
          </span>
        </Link>
      )}

      <div className={`mx-auto grid max-w-4xl gap-4 md:grid-cols-2 ${manual ? "mt-4" : "mt-8"}`}>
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

      <p className="mt-8 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-center text-[14px] text-ink-2">
        {CONNECT_ON && <span>Already have a website?{" "}
        <Link href="/app/connect" className="inline-flex items-center gap-1 font-semibold text-ink underline-offset-4 hover:underline"><Link2 className="size-3.5" />Use it with Maxxe</Link></span>}
      </p>
    </div>
  );
}
