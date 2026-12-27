"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { ArrowRight, Check, ChevronDown, Loader2, MessageCircle, Rocket, Sparkles } from "lucide-react";
import { EmployeeAvatar } from "@/components/employees/EmployeeAvatar";
import { installApp } from "@/app/actions/apps";
import { publishSite } from "@/app/actions/sites";
import { staffById, staffHref } from "@/lib/employees/staff";
import type { GrowthStep } from "@/lib/growth/plan";
import { cn } from "@/lib/utils";

const nameOf = (who: GrowthStep["who"]) => (who === "maxxe" ? "Maxxe" : staffById(who)?.name ?? "Your team");
const chatOf = (who: GrowthStep["who"]) => (who === "maxxe" ? "/app" : staffHref(who));

/**
 * The plan to get more customers: a handful of steps picked for this business, each one done
 * by an employee in one tap. The next step is open; done steps show what they've achieved.
 */
export function GrowthPlan({ steps, siteId, siteName, kindLabel, canEdit, connectHref }: {
  steps: GrowthStep[]; siteId: string; siteName: string; kindLabel: string; canEdit: boolean; connectHref: string | null;
}) {
  const done = steps.filter((s) => s.done).length;
  const next = steps.find((s) => !s.done);
  const [open, setOpen] = useState<string | null>(null);
  const shown = open ?? next?.id ?? null;
  const pct = Math.round((done / steps.length) * 100);
  return (
    <section aria-labelledby="plan-title" className="dash-in relative overflow-hidden rounded-2xl border border-line bg-panel">
      <div className="relative p-5 sm:p-7">
        <p className="text-[13px] font-medium text-ink-3">{`Your plan · made for ${kindLabel}`}</p>
        <h2 id="plan-title" className="mt-1 text-[22px] font-semibold leading-tight tracking-[-0.025em] sm:text-[26px]">{`Get more customers for ${siteName}`}</h2>
        <p className="mt-1.5 max-w-2xl text-[14.5px] leading-relaxed text-ink-3">
          Maxxe made your website. Now your employees each take on a job that brings in work. Tap a step and they set it up for you, from what your website already says.
        </p>
        <div className="mt-4 flex items-center gap-3">
          <div className="h-2 flex-1 overflow-hidden rounded-full bg-soft" role="progressbar" aria-valuenow={done} aria-valuemin={0} aria-valuemax={steps.length} aria-label="Plan progress">
            <div className="h-full rounded-full bg-accent transition-[width] duration-700" style={{ width: `${Math.max(pct, 4)}%` }} />
          </div>
          <span className="shrink-0 text-[13px] font-semibold text-ink-2">{`${done} of ${steps.length} done`}</span>
        </div>
      </div>

      <ol className="relative border-t border-line">
        {steps.map((s, i) => (
          <Step key={s.id} n={i + 1} s={s} open={shown === s.id} isNext={next?.id === s.id} onToggle={() => setOpen(shown === s.id ? "" : s.id)}
            siteId={siteId} canEdit={canEdit} connectHref={connectHref} />
        ))}
      </ol>
      {!next && (
        <p className="border-t border-line bg-good-soft px-5 py-4 text-center text-[14px] font-semibold text-good sm:px-7">Your whole team is working for you. Results show up below as they come in.</p>
      )}
    </section>
  );
}

function Step({ n, s, open, isNext, onToggle, siteId, canEdit, connectHref }: {
  n: number; s: GrowthStep; open: boolean; isNext: boolean; onToggle: () => void; siteId: string; canEdit: boolean; connectHref: string | null;
}) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [error, setError] = useState("");
  const name = nameOf(s.who);
  const appHref = s.app ? `/app/apps/${s.app}/${siteId}` : null;

  const go = () => start(async () => {
    setError("");
    const r = s.app ? await installApp(s.app, siteId) : await publishSite(siteId);
    if (r.ok) router.refresh(); else setError(r.error);
  });

  return (
    <li className={cn("border-b border-line/70 last:border-b-0", open && !s.done && "bg-soft/50")}>
      <button type="button" onClick={onToggle} aria-expanded={open} className="flex w-full items-center gap-3 px-5 py-3.5 text-start sm:gap-4 sm:px-7">
        <span className={cn("grid size-8 shrink-0 place-items-center rounded-full text-[13px] font-bold transition",
          s.done ? "bg-[#10b981] text-white" : isNext ? "bg-accent text-white" : "bg-soft text-ink-3 ring-1 ring-line")}>
          {s.done ? <Check className="size-4" strokeWidth={3} /> : n}
        </span>
        <span className="emp-host relative shrink-0"><EmployeeAvatar id={s.who} still className="size-9" /></span>
        <span className="min-w-0 flex-1">
          <span className={cn("block text-[15px] font-semibold leading-snug", s.done && "text-ink-2")}>{s.title}</span>
          <span className="block truncate text-[12.5px] text-ink-3">{s.done ? `${name} · ${s.result ?? "Working"}` : `${name} does this`}</span>
        </span>
        {s.done && <span className="hidden shrink-0 items-center gap-1 rounded-full bg-[#ecfdf5] px-2.5 py-1 text-[11.5px] font-semibold text-[#047857] sm:inline-flex"><span className="size-1.5 rounded-full bg-[#10b981]" />Working</span>}
        {isNext && !open && <span className="hidden shrink-0 rounded-full bg-accent-soft px-2.5 py-1 text-[11.5px] font-semibold text-accent sm:inline">Next</span>}
        <ChevronDown className={cn("size-4 shrink-0 text-ink-3 transition", open && "rotate-180")} />
      </button>

      {open && (
        <div className="px-5 pb-5 sm:ps-[7.25rem] sm:pe-7">
          <p className="text-[14.5px] leading-relaxed text-ink">{s.benefit}</p>
          <p className="mt-1 text-[13px] text-ink-3">{s.how}</p>
          <div className="mt-3.5 flex flex-wrap items-center gap-2">
            {s.done ? (
              appHref
                ? <Link href={appHref} className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-ink px-4 text-[13.5px] font-semibold text-on-ink transition hover:bg-ink-hover">Open<ArrowRight className="size-4" /></Link>
                : null
            ) : connectHref && !s.app ? (
              <Link href={connectHref} className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-accent px-4 text-[13.5px] font-semibold text-white transition hover:bg-accent-strong">Connect it<ArrowRight className="size-4" /></Link>
            ) : canEdit ? (
              <button type="button" onClick={go} disabled={pending}
                className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-accent px-4 text-[13.5px] font-semibold text-white transition hover:bg-accent-strong disabled:opacity-60">
                {pending ? <Loader2 className="size-4 animate-spin" /> : s.app ? <Sparkles className="size-4" /> : <Rocket className="size-4" />}
                {pending ? (s.app ? `${name} is setting it up…` : "Putting it online…") : s.app ? `Do it for me` : "Put it online"}
              </button>
            ) : <span className="text-[13px] text-ink-3">Ask an owner or editor to do this.</span>}
            <Link href={chatOf(s.who)} className="inline-flex h-10 items-center gap-1.5 rounded-xl px-3 text-[13.5px] font-medium text-ink-2 ring-1 ring-inset ring-line transition hover:bg-soft hover:text-ink">
              <MessageCircle className="size-4" />{`Ask ${name}`}
            </Link>
          </div>
          {error && (
            <p role="alert" className="mt-2 text-[13px] font-medium text-bad">
              {error}{/upgrade/i.test(error) && <> <Link href="/app/billing" className="underline">See plans</Link></>}
            </p>
          )}
        </div>
      )}
    </li>
  );
}
