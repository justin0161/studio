"use client";

import { useEffect } from "react";
import { ArrowRight, Check, CheckCircle2, Circle, RotateCcw } from "lucide-react";
import { industryPicks, LAUNCH_INDUSTRIES, LAUNCH_INDUSTRY_KEY, LAUNCH_PROGRESS_KEY, LAUNCH_STAGES, LAUNCH_TOOLS, launchPath, industryPhrase } from "@/lib/tools/launch";
import { industryById } from "@/lib/tools/industries";
import { marketingHref } from "@/lib/domains";
import { createHref, useLocalState } from "../business/ui";
import { TOOL_ICONS } from "./icons";

const slugList = (v: unknown) => (Array.isArray(v) ? v.filter((x): x is string => typeof x === "string" && LAUNCH_TOOLS.some((t) => t.slug === x)) : null);
const industryId = (v: unknown) => (typeof v === "string" && (v === "" || industryById(v)) ? v : null);

/** Which launch steps this visitor has ticked off. Kept in this browser only. */
export function useLaunchProgress() {
  const [done, setDone] = useLocalState<string[]>(LAUNCH_PROGRESS_KEY, [], slugList);
  return {
    done,
    isDone: (slug: string) => done.includes(slug),
    toggle: (slug: string) => setDone((d) => (d.includes(slug) ? d.filter((x) => x !== slug) : [...d, slug])),
    reset: () => setDone([]),
  };
}

/** The visitor's type of business: from ?for= in the address, else what they picked before. */
export function useLaunchIndustry() {
  const [id, setId] = useLocalState<string>(LAUNCH_INDUSTRY_KEY, "", industryId);
  useEffect(() => {
    try { const v = new URLSearchParams(window.location.search).get("for"); if (v && industryById(v)) setId(v); } catch { /* ignore */ }
  }, [setId]);
  return [id, setId] as const;
}

export function IndustrySelect({ value, onChange, id = "launch-industry" }: { value: string; onChange: (v: string) => void; id?: string }) {
  return (
    <select id={id} value={value} onChange={(e) => onChange(e.target.value)}
      className="h-11 w-full rounded-xl border border-black/[.12] bg-white px-3.5 text-[15px] outline-none transition focus:border-[#151420] focus:ring-4 focus:ring-black/[.06] sm:w-72">
      <option value="">Choose your type of business</option>
      {LAUNCH_INDUSTRIES.map((i) => <option key={i.id} value={i.id}>{i.label}</option>)}
    </select>
  );
}

/** "Mark this step done" on a tool page. */
export function MarkDone({ slug }: { slug: string }) {
  const p = useLaunchProgress();
  const on = p.isDone(slug);
  return (
    <button type="button" aria-pressed={on} onClick={() => p.toggle(slug)}
      className={`inline-flex h-9 items-center gap-1.5 rounded-full px-3.5 text-[13.5px] font-semibold transition ${on ? "bg-[#ecfdf5] text-[#047857]" : "bg-white text-[#151420] ring-1 ring-black/[.12] hover:ring-black/30"}`}>
      {on ? <CheckCircle2 className="size-4" /> : <Circle className="size-4" />}{on ? "Step done" : "Mark step done"}
    </button>
  );
}

/** A thin progress bar showing how many launch steps are done. */
export function ProgressCount() {
  const p = useLaunchProgress();
  const n = p.done.length, total = LAUNCH_TOOLS.length;
  return (
    <span className="inline-flex items-center gap-2 text-[13px] text-[#4a4658]">
      <span className="h-1.5 w-20 overflow-hidden rounded-full bg-black/[.08]" aria-hidden><span className="block h-full rounded-full bg-[#16a34a]" style={{ width: `${(n / total) * 100}%` }} /></span>
      {`${n} of ${total} done`}
    </span>
  );
}

/** Tools picked for the visitor's type of business, with links that pre-fill each tool. */
export function IndustryPicks({ current }: { current?: string }) {
  const [id, setId] = useLaunchIndustry();
  const picks = id ? industryPicks(id).filter((p) => p.slug !== current) : [];
  const ind = industryById(id);
  return (
    <section aria-labelledby="industry-picks" className="rounded-[24px] border border-black/[.08] bg-[#faf9f6] p-5 sm:p-7">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 id="industry-picks" className="text-[1.35rem] font-semibold tracking-[-0.02em]">Recommended for your business</h2>
          <p className="mt-1 text-[14.5px] text-[#4a4658]">Choose your type of business to see the tools that matter most for it.</p>
        </div>
        <label htmlFor="picks-industry" className="sr-only">Type of business</label>
        <IndustrySelect id="picks-industry" value={id} onChange={setId} />
      </div>
      {ind && (
        <ul className="mt-5 grid gap-3 md:grid-cols-2">
          {picks.map((p) => {
            const Icon = TOOL_ICONS[p.slug];
            return (
              <li key={p.slug}>
                <a href={marketingHref(p.href)} className="group flex h-full gap-3 rounded-2xl bg-white p-4 ring-1 ring-black/[.06] transition hover:ring-black/20">
                  {Icon && <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-[#151420] text-white"><Icon className="size-4" /></span>}
                  <span className="min-w-0">
                    <span className="flex items-center gap-1 text-[15px] font-semibold">{p.name}<ArrowRight className="size-3.5 transition group-hover:translate-x-0.5" /></span>
                    <span className="mt-0.5 block text-[13.5px] leading-snug text-[#4a4658]">{p.why}</span>
                  </span>
                </a>
              </li>
            );
          })}
          <li className="md:col-span-2">
            <a href={createHref(`A website for my ${industryPhrase(id)} business.`)} className="group flex items-center justify-between gap-3 rounded-2xl bg-[#151420] p-4 text-white transition hover:bg-[#2b2938]">
              <span><span className="block text-[15px] font-semibold">{`Build a free website for your ${industryPhrase(id)} business`}</span><span className="block text-[13.5px] text-white/70">Describe it in a sentence and Work Office App builds it. Free plan, no card needed.</span></span>
              <ArrowRight className="size-4 shrink-0 transition group-hover:translate-x-0.5" />
            </a>
          </li>
        </ul>
      )}
    </section>
  );
}

type HubTool = { slug: string; name: string; blurb: string };

/** The Launch Centre checklist: every tool in order, grouped by stage, with ticks saved in this browser. */
export function LaunchChecklist({ tools }: { tools: HubTool[] }) {
  const p = useLaunchProgress();
  const [industry, setIndustry] = useLaunchIndustry();
  const picks = new Set(industry ? industryPicks(industry).map((x) => x.slug) : []);
  const info = (slug: string) => tools.find((t) => t.slug === slug);
  const n = p.done.length, total = LAUNCH_TOOLS.length;
  const nextUp = LAUNCH_TOOLS.find((t) => !p.isDone(t.slug) && (!industry || picks.has(t.slug))) ?? LAUNCH_TOOLS.find((t) => !p.isDone(t.slug));

  return (
    <div>
      <div className="grid gap-4 rounded-[24px] bg-[#f6f5f2] p-5 sm:p-7 lg:grid-cols-[1fr_auto] lg:items-center">
        <div>
          <p className="text-[13px] font-semibold uppercase tracking-[0.12em] text-[#77748a]">Your launch</p>
          <p className="mt-2 text-[1.5rem] font-semibold tracking-[-0.02em]">{n === total ? "Every step done. Time to go live." : `${n} of ${total} steps done`}</p>
          <div className="mt-3 h-2 overflow-hidden rounded-full bg-black/[.08]" role="progressbar" aria-valuemin={0} aria-valuemax={total} aria-valuenow={n} aria-label="Launch progress">
            <div className="h-full rounded-full bg-[#16a34a] transition-all" style={{ width: `${(n / total) * 100}%` }} />
          </div>
          {nextUp && n < total && (
            <a href={marketingHref(launchPath(nextUp.slug, industry))} className="mt-4 inline-flex items-center gap-1.5 text-[15px] font-semibold text-[#3a2fb4] hover:underline">
              {`Next: ${nextUp.task}`}<ArrowRight className="size-4" />
            </a>
          )}
          <p className="mt-2 text-[12.5px] text-[#77748a]">Your ticks are saved in this browser only.</p>
        </div>
        <div className="grid gap-2">
          <label htmlFor="hub-industry" className="text-[13.5px] font-semibold text-[#2b2938]">Your type of business</label>
          <IndustrySelect id="hub-industry" value={industry} onChange={setIndustry} />
          {industry && <p className="text-[12.5px] text-[#77748a]">Steps marked “Recommended” matter most for you. Links open pre-filled where the tool supports it.</p>}
        </div>
      </div>

      <ol className="mt-10 grid gap-10">
        {LAUNCH_STAGES.map((s) => {
          const list = LAUNCH_TOOLS.filter((t) => t.stage === s.id);
          const stageDone = list.filter((t) => p.isDone(t.slug)).length;
          return (
            <li key={s.id} aria-labelledby={`stage-${s.id}`}>
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h2 id={`stage-${s.id}`} className="text-[1.5rem] font-semibold tracking-[-0.03em]"><span className="me-2 text-[#77748a]">{`${s.step}.`}</span>{s.title}</h2>
                <span className="text-[13px] text-[#77748a]">{`${stageDone} of ${list.length} done`}</span>
              </div>
              <p className="mt-1 text-[15px] text-[#4a4658]">{s.text}</p>
              <ul className="mt-4 grid gap-3 md:grid-cols-2 lg:grid-cols-3">
                {list.map((t) => {
                  const d = info(t.slug);
                  const Icon = TOOL_ICONS[t.slug];
                  const done = p.isDone(t.slug);
                  return (
                    <li key={t.slug} className={`relative flex flex-col rounded-[22px] p-5 transition ${done ? "bg-[#f0fdf4] ring-1 ring-[#16a34a]/25" : "bg-white ring-1 ring-black/[.08] hover:ring-black/20"}`}>
                      <div className="flex items-start justify-between gap-3">
                        {Icon && <span className="flex size-10 items-center justify-center rounded-2xl bg-[#151420] text-white"><Icon className="size-5" /></span>}
                        <button type="button" onClick={() => p.toggle(t.slug)} aria-pressed={done} aria-label={done ? `Mark "${t.task}" not done` : `Mark "${t.task}" done`}
                          className={`relative z-10 flex size-8 items-center justify-center rounded-full ring-1 transition ${done ? "bg-[#16a34a] text-white ring-[#16a34a]" : "bg-white text-transparent ring-black/20 hover:text-black/30"}`}>
                          <Check className="size-4" />
                        </button>
                      </div>
                      {picks.has(t.slug) && <span className="mt-3 w-fit rounded-full bg-[#eef0ff] px-2.5 py-0.5 text-[12px] font-semibold text-[#3a2fb4]">Recommended</span>}
                      <h3 className="mt-3 text-[1.1rem] font-semibold tracking-[-0.015em]">
                        <a href={marketingHref(launchPath(t.slug, industry))} className="after:absolute after:inset-0 after:rounded-[22px] focus:outline-none focus-visible:after:ring-2 focus-visible:after:ring-[#3a2fb4]">{d?.name ?? t.name}</a>
                      </h3>
                      <p className="mt-1 flex-1 text-[14px] leading-relaxed text-[#4a4658]">{d?.blurb}</p>
                      <p className={`mt-3 text-[13px] font-medium ${done ? "text-[#047857]" : "text-[#77748a]"}`}>{done ? `Done: ${t.task}` : t.task}</p>
                    </li>
                  );
                })}
              </ul>
            </li>
          );
        })}
      </ol>
      {n > 0 && <button type="button" onClick={p.reset} className="mt-8 inline-flex items-center gap-1.5 text-[13.5px] font-medium text-[#77748a] hover:text-[#151420]"><RotateCcw className="size-3.5" />Clear my ticks</button>}
    </div>
  );
}
