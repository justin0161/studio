"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { ArrowRight, Clock, Crown, Loader2, MessageCircle, Rocket } from "lucide-react";
import { askCaspa } from "@/components/helper/CaspaHelper";
import { publishSite } from "@/app/actions/sites";
import { cn } from "@/lib/utils";

/** Puts the website online from Home, without opening the editor. */
export function PublishButton({ siteId, className }: { siteId: string; className?: string }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [error, setError] = useState("");
  return (
    <span className="inline-flex flex-col">
      <button type="button" disabled={pending} className={className}
        onClick={() => start(async () => {
          setError("");
          const r = await publishSite(siteId);
          if (r.ok) router.refresh(); else setError(r.error);
        })}>
        {pending ? <Loader2 className="size-4 animate-spin" /> : <Rocket className="size-4" />}{pending ? "Publishing…" : "Publish"}
      </button>
      {error && <span role="alert" className="mt-1.5 text-[12.5px] font-medium text-bad">{error}</span>}
    </span>
  );
}

export type HomeStep = { id: string; title: string; why: string; minutes: number; href: string; cta: string; ask: string; done: boolean; locked?: string };

/** The one thing to do next to grow the website, with an offer to explain it. */
export function NextStep({ steps }: { steps: HomeStep[] }) {
  const next = steps.find((s) => !s.done && !s.locked) ?? null;
  const done = steps.filter((s) => s.done).length;
  if (!next) return null;
  return (
    <section aria-label="Next step" className="rounded-[24px] bg-panel p-5 shadow-card sm:p-6">
      <div className="flex items-center gap-3">
        <p className="text-[12.5px] font-semibold text-accent">Next step</p>
        <ol aria-label={`${done} of ${steps.length} done`} className="flex max-w-[180px] flex-1 gap-1">
          {steps.map((s) => <li key={s.id} title={s.title} className={cn("h-1.5 flex-1 rounded-full", s.done ? "bg-ink" : s === next ? "bg-accent" : "bg-ink/10")} />)}
        </ol>
        <span className="text-[12px] text-ink-3">{`${done} of ${steps.length} done`}</span>
      </div>
      <div className="mt-3 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <h2 className="text-[18px] font-semibold tracking-[-0.02em]">{next.title}</h2>
          <p className="mt-1 max-w-xl text-[14px] leading-relaxed text-ink-3">{next.why}</p>
        </div>
        <div className="flex shrink-0 flex-wrap items-center gap-2">
          <button type="button" onClick={() => askCaspa(next.ask)} className="inline-flex h-10 items-center gap-2 rounded-xl px-3.5 text-[13.5px] font-medium text-ink-2 ring-1 ring-inset ring-line transition hover:bg-soft hover:text-ink">
            <MessageCircle className="size-4" />Show me how
          </button>
          <Link href={next.href} className="inline-flex h-10 items-center gap-2 rounded-xl bg-ink px-4 text-[13.5px] font-semibold text-on-ink transition hover:bg-ink-hover">
            {next.cta}<ArrowRight className="size-4 rtl:rotate-180" />
          </Link>
        </div>
      </div>
      <p className="mt-3 inline-flex items-center gap-1.5 text-[12px] text-ink-3"><Clock className="size-3.5" />{`About ${next.minutes} min`}</p>
      {steps.some((s) => s.locked && !s.done) && (
        <p className="mt-1 inline-flex items-center gap-1.5 ps-3 text-[12px] text-ink-3"><Crown className="size-3.5" />More steps open on the Business plan</p>
      )}
    </section>
  );
}
