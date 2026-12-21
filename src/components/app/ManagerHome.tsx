"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";
import { ArrowRight, Check, Clock, Crown, Globe, Inbox, MessageCircle, PenLine, ScanSearch } from "lucide-react";
import { askCaspa } from "@/components/helper/CaspaHelper";
import { EmployeeAvatar } from "@/components/employees/EmployeeAvatar";
import { AskMorganBar } from "@/components/helper/AskMorganBar";
import { cn } from "@/lib/utils";

/** One job in the marketing plan. `locked` names the plan it needs, when this account can't do it yet. */
export type ManagerStep = {
  id: string;
  title: string;
  why: string;
  minutes: number;
  href: string;
  cta: string;
  /** What Morgan is asked when someone wants him to explain this step. */
  ask: string;
  done: boolean;
  locked?: string;
  /** For "Tell Morgan about your business": ask for the web address right here (prefilled with this). */
  scan?: string;
};

type Props = {
  firstName: string;
  siteName: string;
  steps: ManagerStep[];
  unread: number;
  drafts: number;
  /** Their website, being scanned, shown beside Morgan on wide screens. */
  preview?: ReactNode;
  /** Shown between Morgan and the plan: the team widgets. */
  team?: ReactNode;
};

/**
 * Home: Work Office App says the one thing to do next, with a big button to do it and
 * an offer to explain. Under him, the short plan he's working through with you.
 */
export function ManagerHome({ firstName, siteName, steps, unread, drafts, preview, team }: Props) {
  const open = steps.filter((s) => !s.locked);
  const next = open.find((s) => !s.done) ?? null;
  const done = steps.filter((s) => s.done).length;
  const hi = firstName ? `Hi ${firstName}!` : "Hi there!";

  return (
    <div className="space-y-5">
      {/* Morgan and the one next step */}
      <section className="relative isolate overflow-hidden rounded-[24px] bg-panel shadow-card">
        <div aria-hidden className="pointer-events-none absolute -end-24 -top-28 -z-10 size-80 rounded-full bg-accent/[.07] blur-3xl" />
        <div className="flex flex-col gap-5 p-5 sm:flex-row sm:items-center sm:gap-7 sm:p-8">
          <div className="flex items-center gap-3 sm:block">
            <EmployeeAvatar id="caspa" mood={next ? "happy" : "idle"} className="size-20 sm:size-32" />
            <p className="text-[13px] font-medium text-ink-3 sm:hidden">Morgan, your manager</p>
          </div>
          <div className="min-w-0 flex-1">
            <p className="hidden text-[13px] font-medium text-ink-3 sm:block">Morgan, your manager</p>
            {next ? (
              <>
                {/* Where you are: one segment per step, so it's always clear how far there is to go */}
                <div className="mt-2 flex items-center gap-3">
                  <span className="shrink-0 rounded-full bg-accent-soft px-2.5 py-0.5 text-[12px] font-semibold text-accent">{`Step ${steps.indexOf(next) + 1} of ${steps.length}`}</span>
                  <ol aria-label="Your setup" className="flex max-w-[260px] flex-1 gap-1">
                    {steps.map((s) => (
                      <li key={s.id} title={s.title} className={cn("h-1.5 flex-1 rounded-full", s.done ? "bg-ink" : s === next ? "bg-accent" : "bg-ink/10")} />
                    ))}
                  </ol>
                </div>
                <p className="mt-3 text-[15px] text-ink-2">{`${hi} Here's what we'll do next for ${siteName}:`}</p>
                <h1 className="mt-1.5 text-[1.7rem] font-semibold leading-[1.1] tracking-[-0.035em] text-balance sm:text-[2.1rem]">{next.title}</h1>
                <p className="mt-2 max-w-xl text-[14.5px] leading-relaxed text-ink-3">{next.why}</p>
                {next.scan !== undefined && <ScanAsk initial={next.scan} />}
                <div className={cn("mt-5 flex flex-wrap items-center gap-2", next.scan !== undefined && "mt-3")}>
                  {next.scan !== undefined ? (
                    <Link href="/app/morgan?tab=brain" className="inline-flex h-9 items-center gap-1.5 rounded-xl px-1 text-[13.5px] font-medium text-ink-2 hover:text-ink">
                      <PenLine className="size-4" />No website? Add notes yourself
                    </Link>
                  ) : (
                  <Link href={next.href} className="inline-flex h-11 items-center gap-2 rounded-xl bg-ink px-5 text-[14.5px] font-semibold text-on-ink transition hover:bg-ink-hover">
                    {next.cta}<ArrowRight className="size-4" />
                  </Link>
                  )}
                  <button type="button" onClick={() => askCaspa(next.ask)} className="inline-flex h-11 items-center gap-2 rounded-xl px-4 text-[14px] font-medium text-ink-2 ring-1 ring-inset ring-line transition hover:bg-soft hover:text-ink">
                    <MessageCircle className="size-4" />Show me how
                  </button>
                  <span className="ms-1 inline-flex items-center gap-1.5 text-[12.5px] text-ink-3"><Clock className="size-3.5" />{`About ${next.minutes} min`}</span>
                </div>
              </>
            ) : (
              <>
                <p className="mt-1 text-[15px] text-ink-2">{`${hi} Great work.`}</p>
                <h1 className="mt-1.5 text-[1.7rem] font-semibold leading-[1.1] tracking-[-0.035em] text-balance sm:text-[2.1rem]">{`${siteName} is all set up to win customers.`}</h1>
                <p className="mt-2 max-w-xl text-[14.5px] leading-relaxed text-ink-3">Keep it going: reply to new enquiries quickly and post something every week. Ask me anything, any time.</p>
                <div className="mt-5 flex flex-wrap gap-2">
                  <Link href="/app/employees/social" className="inline-flex h-11 items-center gap-2 rounded-xl bg-ink px-5 text-[14.5px] font-semibold text-on-ink transition hover:bg-ink-hover"><PenLine className="size-4" />Plan this week&apos;s posts</Link>
                  <button type="button" onClick={() => askCaspa("What should I do next to get more customers?")} className="inline-flex h-11 items-center gap-2 rounded-xl px-4 text-[14px] font-medium text-ink-2 ring-1 ring-inset ring-line transition hover:bg-soft hover:text-ink">
                    <MessageCircle className="size-4" />Ask Morgan
                  </button>
                </div>
              </>
            )}
          </div>
          {preview && <div className="-m-2 hidden w-[300px] shrink-0 self-center lg:block xl:w-[340px]">{preview}</div>}
        </div>

        {/* Help is always one sentence away */}
        <div className="border-t border-line/80 px-5 py-4 sm:px-8">
          <AskMorganBar suggestions={next ? [next.ask, "What does each AI teammate do?", "How do I get more customers?"] : ["How do I get more customers?", "What should I post this week?", "How do I reply to an enquiry?"]} />
        </div>

        {/* Things waiting for you right now */}
        {(unread > 0 || drafts > 0) && (
          <div className="flex flex-wrap gap-2 border-t border-line/80 bg-soft/40 px-5 py-3 sm:px-8">
            <span className="me-1 self-center text-[12.5px] font-medium text-ink-3">Waiting for you</span>
            {unread > 0 && <Link href="/app/leads" className="inline-flex h-8 items-center gap-1.5 rounded-full bg-panel px-3 text-[12.5px] font-semibold text-ink shadow-card transition hover:bg-soft"><Inbox className="size-3.5" />{unread === 1 ? "1 new enquiry" : `${unread} new enquiries`}</Link>}
            {drafts > 0 && <Link href="/app/employees" className="inline-flex h-8 items-center gap-1.5 rounded-full bg-panel px-3 text-[12.5px] font-semibold text-ink shadow-card transition hover:bg-soft"><PenLine className="size-3.5" />{drafts === 1 ? "1 draft to check" : `${drafts} drafts to check`}</Link>}
          </div>
        )}
      </section>

      {team}

      {/* The plan, one line per job */}
      <section className="rounded-[24px] bg-panel p-2 shadow-card">
        <div className="flex items-center justify-between gap-3 px-4 pb-2 pt-3">
          <h2 className="text-[15px] font-semibold tracking-[-0.01em]">Your marketing plan</h2>
          <span className="flex items-center gap-2 text-[12.5px] text-ink-3">{`${done} of ${steps.length} done`}
            <span className="h-1.5 w-20 overflow-hidden rounded-full bg-ink/[.07]" aria-hidden><span className="block h-full rounded-full bg-ink transition-[width] duration-500" style={{ width: `${(done / steps.length) * 100}%` }} /></span>
          </span>
        </div>
        <ol>
          {steps.map((s, i) => {
            const isNext = s === next;
            return (
              <li key={s.id}>
                <Link href={s.href} aria-current={isNext ? "step" : undefined}
                  className={cn("group flex items-center gap-3.5 rounded-2xl px-3 py-3 transition sm:px-4", isNext ? "bg-soft" : "hover:bg-soft/60")}>
                  <span className={cn("flex size-7 shrink-0 items-center justify-center rounded-full text-[12px] font-semibold",
                    s.done ? "bg-ink text-on-ink" : isNext ? "bg-panel text-ink ring-[1.5px] ring-ink" : "bg-soft text-ink-3")}>
                    {s.done ? <Check className="size-3.5" strokeWidth={3} /> : i + 1}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className={cn("block text-[14px]", s.done ? "text-ink-3" : "font-medium text-ink")}>{s.title}</span>
                    {isNext && <span className="mt-0.5 block text-[12.5px] text-ink-3">{`Next up · about ${s.minutes} min`}</span>}
                  </span>
                  {s.done
                    ? <span className="text-[12px] font-medium text-ink-3">Done</span>
                    : s.locked
                      ? <span className="inline-flex items-center gap-1 rounded-full bg-soft px-2 py-0.5 text-[11.5px] font-semibold text-ink-3"><Crown className="size-3" />{s.locked}</span>
                      : <span className={cn("inline-flex shrink-0 items-center gap-1 text-[12.5px] font-semibold", isNext ? "text-ink" : "text-ink-3 sm:opacity-0 sm:transition sm:group-hover:opacity-100")}><span className="hidden sm:inline">{s.cta}</span><ArrowRight className="size-3.5 transition group-hover:translate-x-0.5" /></span>}
                </Link>
              </li>
            );
          })}
        </ol>
      </section>
    </div>
  );
}

/** The web address box on Home: Morgan opens the business brain and starts reading straight away. */
function ScanAsk({ initial }: { initial: string }) {
  const router = useRouter();
  const [url, setUrl] = useState(initial);
  const [error, setError] = useState("");
  return (
    <form className="mt-5 max-w-xl" onSubmit={(e) => {
      e.preventDefault();
      if (!url.trim()) { setError("Type your web address first, like yourbusiness.co.uk"); return; }
      router.push(`/app/morgan?tab=brain&scan=${encodeURIComponent(url.trim())}#scan`);
    }}>
      <div className="flex flex-col gap-2 rounded-2xl bg-soft p-1.5 ring-1 ring-inset ring-line/70 focus-within:ring-2 focus-within:ring-accent sm:flex-row">
        <label className="relative flex-1">
          <span className="sr-only">Your web address</span>
          <Globe className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-ink-3" />
          <input value={url} onChange={(e) => { setUrl(e.target.value); setError(""); }} inputMode="url" autoComplete="url" spellCheck={false} placeholder="yourbusiness.co.uk"
            className="h-11 w-full bg-transparent ps-9 pe-2 text-[15px] outline-none placeholder:text-ink-3" />
        </label>
        <button type="submit" className="inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-xl bg-ink px-5 text-[14.5px] font-semibold text-on-ink transition hover:bg-ink-hover">
          <ScanSearch className="size-4" />Scan my website
        </button>
      </div>
      {error && <p role="alert" className="mt-1.5 text-[13px] font-medium text-bad">{error}</p>}
    </form>
  );
}
