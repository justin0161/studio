import Link from "next/link";
import { ArrowRight, Check, Plus, ScanSearch } from "lucide-react";
import { BrainArt } from "@/components/brain/BrainArt";
import { BRAIN_KINDS, coverage, kindLabel, type BrainEntry } from "@/lib/brain";
import { cn, timeAgo } from "@/lib/utils";

/**
 * Marketing overview: the business brain at a glance. How much it knows, which topics are
 * covered, what it learned last and the one thing to teach it next. All from the owner's own notes.
 */
export function BrainWidget({ entries }: { entries: BrainEntry[] }) {
  const topics = coverage(entries);
  const covered = topics.filter((t) => t.count > 0).length;
  const pct = Math.round((covered / topics.length) * 100);
  const latest = entries.slice(0, 3);
  const gap = topics.find((t) => t.count === 0);
  const gapInfo = gap && BRAIN_KINDS.find((k) => k.id === gap.kind);
  const empty = entries.length === 0;

  return (
    <section aria-labelledby="brain-widget"
      className="relative isolate overflow-hidden rounded-[24px] bg-[linear-gradient(135deg,#f7f3ff_0%,var(--color-panel)_55%)] shadow-card ring-1 ring-inset ring-accent/10 dark:bg-[linear-gradient(135deg,rgba(122,90,248,.16)_0%,var(--color-panel)_55%)]">
      <div aria-hidden className="pointer-events-none absolute -start-20 -top-24 -z-10 size-80 rounded-full bg-[radial-gradient(circle,rgba(167,139,250,.3),transparent_65%)]" />
      <div className="grid gap-6 p-5 sm:p-7 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] lg:gap-8">
        {/* The brain and how much it knows */}
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
          <Link href="/app/morgan?tab=brain" aria-label="Open my business brain" className="mx-auto shrink-0 transition hover:scale-[1.03] sm:mx-0">
            <BrainArt className="size-32 sm:size-36" />
          </Link>
          <div className="min-w-0 flex-1 text-center sm:text-start">
            <p className="text-[12.5px] font-medium text-accent">Your business brain</p>
            <h2 id="brain-widget" className="mt-0.5 text-[1.45rem] font-semibold tracking-[-0.025em]">
              {empty ? "Teach Morgan your business" : entries.length === 1 ? "Knows 1 thing" : `Knows ${entries.length.toLocaleString("en-GB")} things`}
            </h2>
            <p className="mt-1 text-[14px] leading-relaxed text-ink-3">
              {empty
                ? "Morgan and your AI team read it before they write anything, so every reply sounds like you."
                : "Morgan and your AI team read it before every job."}
            </p>
            {/* Topics covered */}
            <div className="mt-4">
              <div className="flex items-baseline justify-between gap-2 text-[12.5px]">
                <span className="font-semibold text-ink-2">{`${covered} of ${topics.length} topics covered`}</span>
                <span className="tabular-nums text-ink-3">{`${pct}%`}</span>
              </div>
              <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-ink/[.07]" role="progressbar" aria-valuemin={0} aria-valuemax={topics.length} aria-valuenow={covered} aria-label="Topics covered">
                <div className="h-full rounded-full bg-[linear-gradient(90deg,#f5b4dc,#8b6cf6)] transition-all duration-700" style={{ width: `${Math.max(3, pct)}%` }} />
              </div>
              <ul className="mt-3 flex flex-wrap justify-center gap-1.5 sm:justify-start">
                {topics.map((t) => (
                  <li key={t.kind}
                    className={cn("inline-flex h-7 items-center gap-1 rounded-full px-2.5 text-[12px] font-medium",
                      t.count > 0 ? "bg-accent/10 text-accent dark:bg-accent/20" : "border border-dashed border-line-2 text-ink-3")}>
                    {t.count > 0 ? <Check className="size-3" strokeWidth={3} /> : <Plus className="size-3" />}
                    {kindLabel(t.kind)}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>

        {/* What it learned last, and what to teach it next */}
        <div className="flex flex-col gap-3">
          {empty ? (
            <div className="flex flex-1 flex-col justify-center rounded-2xl bg-panel/80 p-4 ring-1 ring-inset ring-line/70">
              <p className="text-[14px] font-semibold">Start with your website</p>
              <p className="mt-1 text-[13px] leading-relaxed text-ink-3">Morgan reads it for you: your services, prices, opening hours and contact details.</p>
              <Link href="/app/morgan?tab=brain#scan" className="mt-3 inline-flex h-10 w-fit items-center gap-2 rounded-full bg-ink px-4 text-[13.5px] font-semibold text-on-ink transition hover:bg-ink-hover">
                <ScanSearch className="size-4" />Scan my website
              </Link>
            </div>
          ) : (
            <div className="rounded-2xl bg-panel/80 p-1.5 ring-1 ring-inset ring-line/70">
              <p className="px-2.5 pb-1 pt-2 text-[12px] font-medium text-ink-3">Learned most recently</p>
              <ul>
                {latest.map((e) => (
                  <li key={e.id}>
                    <Link href="/app/morgan?tab=brain" className="flex items-center gap-3 rounded-xl px-2.5 py-2 transition hover:bg-soft">
                      <span className="size-2 shrink-0 rounded-full bg-accent" />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[13.5px] font-medium text-ink">{e.title}</span>
                        <span className="block truncate text-[12px] text-ink-3">{`${kindLabel(e.kind)} · ${timeAgo(e.updated_at)}`}</span>
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          )}
          {!empty && gapInfo && (
            <Link href={gapInfo.id === "website" ? "/app/morgan?tab=brain#scan" : "/app/morgan?tab=brain"}
              className="group flex items-center gap-3 rounded-2xl bg-panel/80 p-3.5 border border-dashed border-accent/40 transition hover:bg-panel">
              <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-accent/10 text-accent"><Plus className="size-4" /></span>
              <span className="min-w-0 flex-1">
                <span className="block text-[12px] font-medium text-accent">{`Teach it next: ${gapInfo.label}`}</span>
                <span className="block text-[13.5px] leading-snug text-ink-2">{gapInfo.ask}</span>
              </span>
              <ArrowRight className="size-4 shrink-0 text-ink-3 transition group-hover:translate-x-0.5 rtl:rotate-180" />
            </Link>
          )}
          <Link href="/app/morgan?tab=brain" className="inline-flex h-10 items-center justify-center gap-1.5 self-start rounded-full px-1 text-[13.5px] font-semibold text-ink-2 transition hover:text-ink">
            Open my business brain<ArrowRight className="size-4 rtl:rotate-180" />
          </Link>
        </div>
      </div>
    </section>
  );
}
