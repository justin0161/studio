import Link from "next/link";
import { ArrowRight, LayoutTemplate, Link2, PenLine } from "lucide-react";
import { Thumbnail } from "@/components/site/Thumbnail";
import { SiteRenderer } from "@/components/site/SiteRenderer";
import { TEMPLATES, buildTemplate } from "@/lib/site/templates";
import { ScratchBox } from "./MaxxeStartBits";
import { MaxxeChatStart } from "./MaxxeChatStart";

/**
 * How a new website starts, chosen with Maxxe: Maxxe makes it from a sentence, the owner picks a
 * ready-made theme, or starts from a clean, simple website and builds it themselves.
 */
export function MaxxeStart({ firstName, canCreate }: { firstName: string; canCreate: boolean }) {
  const picks = TEMPLATES.filter((t) => t.topPick).slice(0, 3);
  return (
    <div className="mx-auto max-w-6xl animate-fade-up">
      <h1 className="sr-only">New website</h1>
      {!canCreate && <p className="mx-auto mb-6 max-w-xl rounded-xl bg-soft px-4 py-3 text-center text-[13.5px] text-ink-2">You have view-only access, so you can&apos;t create websites in this workspace.</p>}

      {/* Chat to Maxxe: the main way to start */}
      <MaxxeChatStart firstName={firstName} disabled={!canCreate} />

      <h2 className="mt-14 text-center text-[13px] font-semibold uppercase tracking-[.08em] text-ink-3">Or start another way</h2>
      <div className="mx-auto mt-4 grid max-w-4xl gap-4 md:grid-cols-2">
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
        <Link href="/app/connect" className="inline-flex items-center gap-1 font-semibold text-ink underline-offset-4 hover:underline"><Link2 className="size-3.5" />Use it with Maxxe</Link>
      </p>
    </div>
  );
}
