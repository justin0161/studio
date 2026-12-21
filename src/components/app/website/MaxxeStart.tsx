import Link from "next/link";
import { ArrowRight, Globe, ImageIcon, LayoutTemplate, Link2, PenLine, Sparkles } from "lucide-react";
import { EmployeeAvatar } from "@/components/employees/EmployeeAvatar";
import { Thumbnail } from "@/components/site/Thumbnail";
import { SiteRenderer } from "@/components/site/SiteRenderer";
import { TEMPLATES, buildTemplate } from "@/lib/site/templates";
import { AskMaxxeBox, ScratchBox } from "./MaxxeStartBits";

/**
 * How a new website starts, chosen with Maxxe: Maxxe makes it from a sentence, the owner picks a
 * ready-made theme, or starts from a clean, simple website and builds it themselves.
 */
export function MaxxeStart({ firstName, canCreate }: { firstName: string; canCreate: boolean }) {
  const picks = TEMPLATES.filter((t) => t.topPick).slice(0, 3);
  return (
    <div className="mx-auto max-w-6xl animate-fade-up">
      <header className="flex flex-col items-center text-center">
        <EmployeeAvatar id="maxxe" mood="happy" className="size-20 sm:size-24" />
        <p className="mt-2 text-[13px] font-semibold text-[#0891b2]">Maxxe, your web designer</p>
        <h1 className="mt-1.5 max-w-2xl text-[1.9rem] font-semibold leading-[1.08] tracking-[-0.035em] text-balance sm:text-[2.6rem]">
          {firstName ? `Hi ${firstName}! How would you like to start your website?` : "How would you like to start your website?"}
        </h1>
        <p className="mt-3 text-[15px] text-ink-2">Pick one. You can change everything afterwards.</p>
      </header>

      {!canCreate && <p className="mx-auto mt-6 max-w-xl rounded-xl bg-soft px-4 py-3 text-center text-[13.5px] text-ink-2">You have view-only access, so you can&apos;t create websites in this workspace.</p>}

      <div className="mt-9 grid gap-4 lg:grid-cols-[1.25fr_1fr_1fr]">
        {/* 1. Maxxe makes it */}
        <section aria-labelledby="start-ai" className="relative flex flex-col overflow-hidden rounded-[26px] bg-[linear-gradient(150deg,#0e7490_0%,#0891b2_45%,#22d3ee_100%)] p-6 text-white shadow-[0_30px_70px_-30px_rgba(8,145,178,.7)] sm:p-7">
          <span aria-hidden className="pointer-events-none absolute -end-16 -top-16 size-56 rounded-full bg-white/10 blur-2xl" />
          <span className="inline-flex w-fit items-center gap-1.5 rounded-full bg-white/15 px-2.5 py-1 text-[12px] font-semibold ring-1 ring-inset ring-white/25"><Sparkles className="size-3.5" />Easiest · about a minute</span>
          <h2 id="start-ai" className="mt-4 text-[1.45rem] font-semibold leading-tight tracking-[-0.02em]">Ask Maxxe to make it</h2>
          <p className="mt-1.5 text-[14.5px] leading-relaxed text-white/85">Tell me about your business in a sentence. I&apos;ll write the words, choose the photos and design every page.</p>
          <AskMaxxeBox disabled={!canCreate} />
          <div className="mt-4 flex flex-wrap gap-x-4 gap-y-1.5 text-[13px] font-medium text-white/85">
            <Link href="/app/create?mode=url" className="inline-flex items-center gap-1.5 hover:text-white"><Globe className="size-3.5" />Redesign my current website</Link>
            <Link href="/app/create?mode=image" className="inline-flex items-center gap-1.5 hover:text-white"><ImageIcon className="size-3.5" />Match a look I like</Link>
          </div>
        </section>

        {/* 2. Themes library */}
        <Link href="/app/templates" aria-labelledby="start-theme" className="group flex flex-col rounded-[26px] bg-panel p-6 shadow-card ring-1 ring-line transition duration-200 hover:-translate-y-0.5 hover:shadow-lift sm:p-7">
          <span className="flex size-11 items-center justify-center rounded-2xl bg-violet-50 text-violet-600 dark:bg-violet-500/15 dark:text-violet-300"><LayoutTemplate className="size-5" /></span>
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
          <span className="mt-5 inline-flex items-center gap-1.5 text-[14px] font-semibold">Open the Themes Library<ArrowRight className="size-4 transition group-hover:translate-x-0.5" /></span>
        </Link>

        {/* 3. From scratch */}
        <section aria-labelledby="start-scratch" className="flex flex-col rounded-[26px] bg-panel p-6 shadow-card ring-1 ring-line sm:p-7">
          <span className="flex size-11 items-center justify-center rounded-2xl bg-amber-50 text-amber-600 dark:bg-amber-500/15 dark:text-amber-300"><PenLine className="size-5" /></span>
          <h2 id="start-scratch" className="mt-4 text-[1.3rem] font-semibold tracking-[-0.02em]">Start from scratch</h2>
          <p className="mt-1.5 text-[14px] leading-relaxed text-ink-2">A clean, simple website with Home, About and Contact pages. You choose and change every part yourself.</p>
          <ScratchBox disabled={!canCreate} />
        </section>
      </div>

      <p className="mt-8 text-center text-[14px] text-ink-2">
        Already have a website?{" "}
        <Link href="/app/connect" className="inline-flex items-center gap-1 font-semibold text-ink underline-offset-4 hover:underline"><Link2 className="size-3.5" />Use it with Work Office App</Link>
      </p>
    </div>
  );
}
