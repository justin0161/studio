import Link from "next/link";
import { ArrowRight, Link2, Plus, Sparkles } from "lucide-react";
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
      {/* 1. Ask Maxxe: the main way, big and first, with the box right here */}
      {manual && (
        <section aria-labelledby="start-maxxe" className="emp-host relative mt-7 overflow-hidden rounded-[30px] bg-[linear-gradient(135deg,#5a35e8,#6c47ff_48%,#6366f1)] p-6 text-white shadow-[0_30px_60px_-28px_rgba(108,71,255,.75)] sm:p-9 lg:p-11">
          <span aria-hidden className="pointer-events-none absolute -right-20 -top-24 size-80 rounded-full bg-white/10" />
          <span aria-hidden className="pointer-events-none absolute -bottom-28 left-1/3 size-72 rounded-full bg-white/[.06]" />
          <span aria-hidden className="pointer-events-none absolute inset-0 bg-[radial-gradient(rgba(255,255,255,.12)_1px,transparent_1px)] [background-size:20px_20px] [mask-image:linear-gradient(to_left,#000,transparent_55%)]" />
          <div className="relative grid items-center gap-8 lg:grid-cols-[minmax(0,1fr)_260px]">
            <div className="min-w-0">
              <span className="flex flex-wrap items-center gap-2 text-[11.5px] font-semibold uppercase tracking-[.08em]">
                <span className="text-white/70">Option 1</span>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-2.5 py-1 backdrop-blur"><Sparkles className="size-3.5" />Easiest</span>
              </span>
              <h2 id="start-maxxe" className="mt-3 text-[1.9rem] font-bold leading-[1.08] tracking-[-0.03em] sm:text-[2.5rem]">Ask Maxxe to make it</h2>
              <p className="mt-2.5 max-w-2xl text-[15px] leading-relaxed text-white/85 sm:text-[16px]">Tell Maxxe about your business in a sentence. Maxxe asks what it&apos;s called, then builds it in a new chat of its own, ready in about a minute.</p>
              <form action="/app" method="get" className="mt-6 flex w-full max-w-2xl flex-wrap items-center gap-2 rounded-2xl bg-white p-2 shadow-[0_24px_50px_-20px_rgba(2,6,23,.55)] sm:flex-nowrap">
                <input type="hidden" name="new" value="1" />
                <Sparkles className="ms-2 hidden size-5 shrink-0 text-accent sm:block" aria-hidden />
                <label htmlFor="start-ask" className="sr-only">Describe your business</label>
                <input id="start-ask" name="build" required minLength={8} maxLength={1400} autoComplete="off" disabled={!canCreate}
                  placeholder="e.g. a dog groomer in Leeds with online booking"
                  className="h-12 min-w-0 flex-1 bg-transparent px-3 text-[15.5px] text-ink outline-none placeholder:text-ink-3 sm:px-1" />
                <button type="submit" disabled={!canCreate} className="inline-flex h-12 w-full shrink-0 items-center justify-center gap-2 rounded-xl bg-ink px-5 text-[15px] font-semibold text-on-ink transition hover:bg-ink-hover active:scale-[.98] disabled:opacity-50 sm:w-auto">
                  Build it with Maxxe<ArrowRight className="size-4 rtl:rotate-180" />
                </button>
              </form>
              <p className="mt-3 flex flex-wrap gap-x-2 gap-y-1.5 text-[13px] text-white/75">
                <span>Try:</span>
                {["a florist in York", "a plumber in Bristol", "a café in Brighton"].map((x) => (
                  <Link key={x} href={`/app?new=1&build=${encodeURIComponent(x)}`} className="rounded-full bg-white/12 px-2.5 py-0.5 font-medium text-white ring-1 ring-inset ring-white/20 transition hover:bg-white/20">{x}</Link>
                ))}
              </p>
            </div>
            <div aria-hidden className="relative mx-auto hidden w-[240px] lg:block">
              <span className="absolute inset-[12%] rounded-full bg-white/25 blur-2xl" />
              <EmployeeAvatar id="maxxe" mood="happy" className="relative w-full drop-shadow-[0_30px_30px_rgba(2,6,23,.4)]" />
            </div>
          </div>
        </section>
      )}

      <div className={manual ? "mt-5 grid gap-5 md:grid-cols-2" : "mx-auto mt-8 grid max-w-5xl gap-5 md:grid-cols-2"}>
        {/* 2. Themes library */}
        <Link href="/app/templates" aria-labelledby="start-theme" className="group flex flex-col rounded-[26px] bg-panel p-5 shadow-card outline-none ring-1 ring-line transition duration-200 hover:-translate-y-1 hover:shadow-lift hover:ring-2 hover:ring-violet-500/50 focus-visible:ring-2 focus-visible:ring-accent active:scale-[.99] sm:p-7">
          <span className="flex items-center justify-between">
            <ThemeGlyph />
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
          <span className="mt-5 inline-flex h-12 items-center justify-center gap-1.5 rounded-xl bg-violet-50 text-[14.5px] font-semibold text-violet-700 transition group-hover:bg-violet-600 group-hover:text-white dark:bg-violet-500/15 dark:text-violet-200">Browse themes<ArrowRight className="size-4 transition group-hover:translate-x-0.5 rtl:rotate-180" /></span>
        </Link>

        {/* 3. From scratch */}
        <section aria-labelledby="start-scratch" className="group flex flex-col rounded-[26px] bg-panel p-5 shadow-card ring-1 ring-line transition duration-200 focus-within:ring-2 focus-within:ring-accent/40 hover:shadow-lift sm:p-7">
          <span className="flex items-center justify-between">
            <ScratchGlyph />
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

/** "Pick a theme": three little page designs fanned out like cards; they spread on hover. */
function ThemeGlyph() {
  const page = "absolute inset-y-1 left-1/2 w-9 -ms-[18px] overflow-hidden rounded-[9px] bg-panel ring-1 ring-line shadow-[0_6px_14px_-8px_rgba(12,14,20,.35)] transition-transform duration-300 ease-[cubic-bezier(.34,1.56,.64,1)]";
  return (
    <span aria-hidden className="relative block h-14 w-16">
      <span className={`${page} -rotate-[14deg] -translate-x-2.5 group-hover:-translate-x-4 group-hover:-rotate-[20deg]`}>
        <i className="block h-3 bg-[#f4b740]" /><i className="mx-1.5 mt-1.5 block h-1 rounded-full bg-ink/10" /><i className="mx-1.5 mt-1 block h-1 w-1/2 rounded-full bg-ink/10" />
      </span>
      <span className={`${page} rotate-[14deg] translate-x-2.5 group-hover:translate-x-4 group-hover:rotate-[20deg]`}>
        <i className="block h-3 bg-[#10b981]" /><i className="mx-1.5 mt-1.5 block h-1 rounded-full bg-ink/10" /><i className="mx-1.5 mt-1 block h-1 w-2/3 rounded-full bg-ink/10" />
      </span>
      <span className={`${page} z-10 group-hover:-translate-y-1`}>
        <i className="block h-4 bg-accent" />
        <span className="mx-1.5 mt-1.5 grid grid-cols-2 gap-1"><i className="block h-2.5 rounded-[3px] bg-accent-soft" /><i className="block h-2.5 rounded-[3px] bg-accent-soft" /></span>
        <i className="mx-1.5 mt-1.5 block h-1 rounded-full bg-ink/10" />
      </span>
    </span>
  );
}

/** "Start from scratch": a blank page with a blinking cursor and a plus to add the first part. */
function ScratchGlyph() {
  return (
    <span aria-hidden className="relative block h-14 w-16">
      <span className="absolute inset-y-1 left-1/2 -ms-[22px] w-11 rounded-[10px] border-[1.5px] border-dashed border-ink/25 bg-panel transition duration-300 group-hover:border-accent/60">
        <i className="absolute left-2 top-2.5 block h-1 w-5 rounded-full bg-ink/15" />
        <i className="absolute left-2 top-[18px] block h-1 w-3 rounded-full bg-ink/10" />
        <i className="mh-caret absolute left-[22px] top-4 block h-3 w-[1.5px] rounded-full bg-accent" />
      </span>
      <span className="absolute -bottom-0.5 right-0.5 grid size-6 place-items-center rounded-full bg-ink text-on-ink shadow-[0_6px_14px_-6px_rgba(12,14,20,.5)] ring-[3px] ring-panel transition duration-300 ease-[cubic-bezier(.34,1.56,.64,1)] group-hover:rotate-90 group-hover:scale-110 group-hover:bg-accent group-hover:text-white">
        <Plus className="size-3.5" strokeWidth={3} />
      </span>
    </span>
  );
}
