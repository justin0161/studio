"use client";

import { useMemo, useState } from "react";
import { AlertCircle, ArrowRight, Dices, Globe, PoundSterling, MapPin, Clock } from "lucide-react";
import { BUDGET_LABEL, filterIdeas, IDEA_INTERESTS, WHERE_LABEL, type Idea, type IdeaBudget, type IdeaInterest, type IdeaWhere } from "@/lib/tools/ideas";
import { rng, shuffle } from "@/lib/tools/rand";
import { card, Chip, createHref, field, HeartButton, NextSteps, primaryBtn, toolHref, useSaved } from "./ui";

function IdeaCard({ idea, saved, onSave }: { idea: Idea; saved: boolean; onSave: () => void }) {
  return (
    <article className="flex flex-col rounded-2xl border border-black/[.08] bg-white p-5">
      <div className="flex items-start justify-between gap-2">
        <h3 className="text-[1.15rem] font-semibold leading-snug tracking-[-0.02em]">{idea.title}</h3>
        <HeartButton on={saved} onClick={onSave} name={idea.title} />
      </div>
      <p className="mt-1.5 text-[14.5px] leading-relaxed text-[#4a4658]">{idea.what}</p>
      <div className="mt-3 flex flex-wrap gap-1.5 text-[12px] font-medium text-[#4a4658]">
        <span className="inline-flex items-center gap-1 rounded-full bg-[#f3f1ec] px-2.5 py-1"><PoundSterling className="size-3" />{BUDGET_LABEL[idea.budget]}</span>
        {idea.where.map((w) => <span key={w} className="inline-flex items-center gap-1 rounded-full bg-[#f3f1ec] px-2.5 py-1"><MapPin className="size-3" />{WHERE_LABEL[w]}</span>)}
        {idea.sideHustle && <span className="inline-flex items-center gap-1 rounded-full bg-[#f3f1ec] px-2.5 py-1"><Clock className="size-3" />Can start part-time</span>}
      </div>
      <details className="group mt-3">
        <summary className="cursor-pointer list-none text-[13.5px] font-semibold text-[#3a2fb4] marker:hidden">How to start <span className="group-open:hidden">+</span><span className="hidden group-open:inline">−</span></summary>
        <ol className="mt-2 list-decimal space-y-1 ps-5 text-[14px] leading-relaxed text-[#2b2938]">{idea.steps.map((s) => <li key={s}>{s}</li>)}</ol>
        <p className="mt-2 flex gap-2 text-[13.5px] leading-relaxed text-[#4a4658]"><Globe className="mt-0.5 size-4 shrink-0" /><span><b>Your website needs:</b> {idea.site}</span></p>
        {idea.note && <p className="mt-2 flex gap-2 rounded-xl bg-[#fff7e6] p-2.5 text-[13px] leading-relaxed text-[#7a4b00]"><AlertCircle className="mt-0.5 size-4 shrink-0" />{idea.note}</p>}
      </details>
      <div className="mt-auto flex flex-wrap gap-x-4 gap-y-1 pt-4 text-[13px] font-semibold">
        <a className="inline-flex items-center gap-1 text-[#151420] hover:underline" href={createHref(`A website for a new ${idea.title.toLowerCase()} business. ${idea.site}`)}>Build a website for this<ArrowRight className="size-3.5" /></a>
        <a className="text-[#3a2fb4] hover:underline" href={toolHref("business-name-generator", { q: idea.title.toLowerCase() })}>Name ideas</a>
      </div>
    </article>
  );
}

export function IdeasGenerator() {
  const [interests, setInterests] = useState<IdeaInterest[]>([]);
  const [budget, setBudget] = useState<IdeaBudget | "">("");
  const [where, setWhere] = useState<IdeaWhere | "">("");
  const [side, setSide] = useState(false);
  const [seed, setSeed] = useState(0);
  const saved = useSaved("caspa-tool-ideas");

  const list = useMemo(() => {
    const l = filterIdeas({ interests, budget, where, sideHustle: side });
    return seed ? shuffle(rng(seed), l) : l;
  }, [interests, budget, where, side, seed]);
  const fav = list.filter((x) => saved.has(x.id));
  const top = saved.items.length ? filterIdeas({}).find((x) => x.id === saved.items[0]) : list[0];

  return (
    <div>
      <div className={card}>
        <p className="text-[13.5px] font-semibold text-[#2b2938]">What are you interested in? <span className="font-normal text-[#77748a]">(pick any)</span></p>
        <div className="mt-2 flex flex-wrap gap-2">{IDEA_INTERESTS.map((x) => <Chip key={x.id} on={interests.includes(x.id)} onClick={() => setInterests((v) => (v.includes(x.id) ? v.filter((y) => y !== x.id) : [...v, x.id]))}>{x.label}</Chip>)}</div>
        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          <label className="grid gap-1.5"><span className="text-[13.5px] font-semibold text-[#2b2938]">Budget to start</span>
            <select className={field} value={budget} onChange={(e) => setBudget(e.target.value as IdeaBudget | "")}><option value="">Any</option><option value="low">Low: mostly your time</option><option value="medium">Up to medium</option><option value="high">Any, including higher</option></select>
          </label>
          <label className="grid gap-1.5"><span className="text-[13.5px] font-semibold text-[#2b2938]">Where you&apos;d work</span>
            <select className={field} value={where} onChange={(e) => setWhere(e.target.value as IdeaWhere | "")}><option value="">Anywhere</option>{(Object.keys(WHERE_LABEL) as IdeaWhere[]).map((w) => <option key={w} value={w}>{WHERE_LABEL[w]}</option>)}</select>
          </label>
          <label className="flex items-end gap-2 pb-3 text-[14px]"><input type="checkbox" checked={side} onChange={(e) => setSide(e.target.checked)} className="size-4" />Can start alongside a job</label>
        </div>
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <button type="button" className={primaryBtn} onClick={() => setSeed(Math.floor(Math.random() * 1e9) + 1)}><Dices className="size-4" />Shuffle ideas</button>
          <span className="text-[13.5px] text-[#77748a]" aria-live="polite">{`${list.length} ideas match`}</span>
        </div>
      </div>

      {fav.length > 0 && <p className="mt-5 text-[13.5px] text-[#77748a]">{`${saved.items.length} saved in this browser. Saved ideas are shown first.`}</p>}
      {list.length ? (
        <div className="mt-5 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {[...fav, ...list.filter((x) => !saved.has(x.id))].map((x) => <IdeaCard key={x.id} idea={x} saved={saved.has(x.id)} onSave={() => saved.toggle(x.id)} />)}
        </div>
      ) : <p className="mt-5 rounded-2xl bg-[#f6f5f2] p-5 text-[15px] text-[#4a4658]">No ideas match all of those. Try removing a filter.</p>}

      <NextSteps
        title={top ? `Ready to test your idea? Get ${top.title.toLowerCase()} online this week.` : "Ready to test your idea? Put it online this week."}
        text="A simple website is the quickest way to see if people want what you offer. Work Office App builds one from a sentence, free, with enquiry and booking forms built in. Already trading with a website? Connect it."
        prompt={top ? `A website for a new ${top.title.toLowerCase()} business. ${top.site}` : "A website for my new business."}
      />
    </div>
  );
}
