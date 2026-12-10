"use client";

import { useState } from "react";
import { ArrowRight, Check, Lock, Sparkles, X } from "lucide-react";
import { cleanSiteName, siteNameIdeas, siteNameProblem } from "@/lib/site-names";

/**
 * Type a business name and see it as a live web address. Checks the shape and reserved names
 * here; whether it's free is checked when the website is published, and the page says so.
 */
export function AddressPicker({ domain, createHref }: { domain: string; createHref: string }) {
  const [raw, setRaw] = useState("");
  const name = cleanSiteName(raw).replace(/-+$/, "");
  const shown = name || "yourbusiness";
  const problem = name ? siteNameProblem(name) : null;
  const ok = Boolean(name) && !problem;
  const ideas = ok || problem?.status === "reserved" ? siteNameIdeas(name).slice(0, 4) : [];
  const prompt = raw.trim() ? `A business called ${raw.trim()}` : "";
  const go = `${createHref}${prompt ? `?prompt=${encodeURIComponent(prompt)}` : ""}`;

  return (
    <div className="mx-auto w-full max-w-2xl">
      <form action={createHref} method="get" onSubmit={(e) => { e.preventDefault(); window.location.href = go; }}
        className="flex items-center gap-2 rounded-2xl bg-white p-2 shadow-[0_0_0_1px_rgba(19,16,41,.08),0_24px_60px_-24px_rgba(116,40,234,.5)] focus-within:shadow-[0_0_0_2px_#7428ea,0_24px_60px_-24px_rgba(116,40,234,.5)]">
        <Sparkles className="ms-3 size-5 shrink-0 text-[#7428ea]" />
        <label htmlFor="addr-name" className="sr-only">Your business name</label>
        <input id="addr-name" value={raw} onChange={(e) => setRaw(e.target.value)} maxLength={60} autoComplete="off" placeholder="Type your business name…"
          className="min-w-0 flex-1 bg-transparent py-3 text-[16px] text-[#151420] outline-none placeholder:text-[#8a8796]" />
        <button className="inline-flex h-12 shrink-0 items-center gap-2 rounded-xl bg-[#151420] px-5 text-[15px] font-semibold text-white transition hover:bg-[#2b2938]">
          <span className="hidden sm:inline">Claim it free</span><ArrowRight className="size-4" />
        </button>
      </form>

      {/* The address, live in a browser bar */}
      <div className="mt-6 overflow-hidden rounded-2xl bg-white text-start shadow-[0_30px_70px_-30px_rgba(31,26,77,.45)] ring-1 ring-black/[.06]">
        <div className="flex items-center gap-1.5 border-b border-black/5 bg-[#f6f5f8] px-3.5 py-2.5">
          <span className="size-2.5 rounded-full bg-[#ff5f57]" /><span className="size-2.5 rounded-full bg-[#febc2e]" /><span className="size-2.5 rounded-full bg-[#28c840]" />
          <span className="ms-3 flex min-w-0 flex-1 items-center gap-1.5 rounded-lg bg-white px-3 py-1.5 text-[14px] ring-1 ring-black/[.05] sm:text-[15px]">
            <Lock className="size-3.5 shrink-0 text-[#1f7a4d]" />
            <span className="truncate" dir="ltr"><span className="text-[#77748a]">https://</span><span className="font-semibold text-[#7428ea]">{shown}</span><span className="text-[#151420]">.{domain}</span></span>
          </span>
        </div>
        <div className="flex min-h-[64px] flex-wrap items-center gap-x-4 gap-y-2 px-5 py-4 text-[14px]" aria-live="polite">
          {!name && <span className="text-[#5d596b]">Your free address appears here as you type.</span>}
          {ok && <span className="inline-flex items-center gap-1.5 font-medium text-[#1f7a4d]"><Check className="size-4" strokeWidth={3} />Looks great. We check it&apos;s free when you publish.</span>}
          {problem && <span className="inline-flex items-center gap-1.5 font-medium text-[#b42318]"><X className="size-4" strokeWidth={3} />{problem.message}</span>}
          {ideas.length > 0 && (
            <span className="flex flex-wrap items-center gap-1.5">
              <span className="text-[#77748a]">Or try</span>
              {ideas.map((i) => <button key={i} type="button" onClick={() => setRaw(i)} className="rounded-full bg-[#f4f0ff] px-2.5 py-1 text-[13px] font-medium text-[#5b21b6] transition hover:bg-[#ebe3ff]" dir="ltr">{i}</button>)}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
