"use client";

import { useMemo, useState } from "react";
import { RefreshCw } from "lucide-react";
import { generateSlogans, SLOGAN_TONES, type SloganTone } from "@/lib/tools/slogans";
import { card, Chip, CopyButton, Field, field, ghostBtn, HeartButton, NextSteps, primaryBtn, useQueryParam, useSaved, useAiWriter, AiButton } from "./ui";
import { industryById } from "@/lib/tools/industries";
import { industryPhrase } from "@/lib/tools/launch";

export function SloganGenerator() {
  const [name, setName] = useState("Bright Clean");
  const [about, setAbout] = useState("home cleaning");
  const [benefit, setBenefit] = useState("");
  const [place, setPlace] = useState("");
  const [tones, setTones] = useState<SloganTone[]>([]);
  const [seed, setSeed] = useState(1);
  const [limit, setLimit] = useState(24);
  const saved = useSaved("caspa-tool-slogans");
  const ai = useAiWriter<string>("slogans");
  useQueryParam("name", setName);
  useQueryParam("for", (id) => { const ind = industryById(id); if (ind) { setName("Your Business"); setAbout(industryPhrase(id)); setBenefit(ind.benefits[0] ?? ""); } });

  const list = useMemo(() => generateSlogans({ name, about, benefit, place, tones, seed }), [name, about, benefit, place, tones, seed]);

  return (
    <div>
      <div className={card}>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Business name"><input className={field} value={name} onChange={(e) => setName(e.target.value)} maxLength={40} /></Field>
          <Field label="What you do" hint="A few words, e.g. &quot;wedding cakes&quot;."><input className={field} value={about} onChange={(e) => setAbout(e.target.value)} maxLength={40} /></Field>
          <Field label="What customers get (optional)" hint="e.g. &quot;a spotless home&quot;, &quot;stress-free tax&quot;"><input className={field} value={benefit} onChange={(e) => setBenefit(e.target.value)} maxLength={40} /></Field>
          <Field label="Town or area (optional)"><input className={field} value={place} onChange={(e) => setPlace(e.target.value)} maxLength={30} placeholder="e.g. Brighton" /></Field>
        </div>
        <p className="mt-4 text-[13.5px] font-semibold text-[#2b2938]">Tone <span className="font-normal text-[#77748a]">(pick any, or leave for a mix)</span></p>
        <div className="mt-2 flex flex-wrap gap-2">
          {SLOGAN_TONES.filter((t) => t.id !== "local" || place.trim()).map((t) => <Chip key={t.id} on={tones.includes(t.id)} onClick={() => setTones((v) => (v.includes(t.id) ? v.filter((x) => x !== t.id) : [...v, t.id]))}>{t.label}</Chip>)}
        </div>
        <div className="mt-5 flex flex-wrap items-center gap-2">
          <button type="button" className={primaryBtn} onClick={() => { setSeed((s) => s + 1); setLimit(24); }}><RefreshCw className="size-4" />New slogans</button>
          <AiButton busy={ai.busy} onClick={() => void ai.run({ name, about, benefit, place, tone: tones.map((t) => SLOGAN_TONES.find((x) => x.id === t)?.label ?? t).join(", ") })} />
        </div>
        {ai.notice && <p role="status" className="mt-3 rounded-xl bg-[#fff7ed] px-4 py-2.5 text-[13.5px] text-[#7c2d12]">{ai.notice}</p>}
      </div>

      {ai.items && ai.items.length > 0 && (
        <section className="mt-6 rounded-2xl border border-[#3a2fb4]/20 bg-[#f5f4ff] p-4 sm:p-5" aria-label="AI slogans">
          <div className="flex flex-wrap items-center justify-between gap-2"><h2 className="text-[1.05rem] font-semibold">Written by AI for your business</h2><button type="button" className={ghostBtn} onClick={ai.clear}>Hide</button></div>
          <p className="mt-1 text-[12.5px] text-[#77748a]">Check every line is true for your business before you use it.</p>
          <ul className="mt-3 grid gap-2 sm:grid-cols-2">{ai.items.map((s) => <li key={s} className="flex items-start justify-between gap-2 rounded-xl bg-white p-3 text-[15px] font-semibold">{s}<span className="-me-1 flex shrink-0"><HeartButton on={saved.has(s)} onClick={() => saved.toggle(s)} name={s} /><CopyButton text={s} small /></span></li>)}</ul>
        </section>
      )}

      <ul className="mt-6 grid gap-3 sm:grid-cols-2" aria-label="Slogan ideas">
        {list.slice(0, limit).map((s) => (
          <li key={s.text} className="flex items-start justify-between gap-3 rounded-2xl border border-black/[.08] bg-white p-4">
            <div><p className="text-[1.1rem] font-semibold leading-snug tracking-[-0.015em]">{s.text}</p><p className="mt-1 text-[12.5px] text-[#77748a]">{SLOGAN_TONES.find((t) => t.id === s.tone)?.label}</p></div>
            <div className="-me-1 flex shrink-0"><HeartButton on={saved.has(s.text)} onClick={() => saved.toggle(s.text)} name={s.text} /><CopyButton text={s.text} small /></div>
          </li>
        ))}
      </ul>
      {list.length > limit && <button type="button" className={`${ghostBtn} mt-4`} onClick={() => setLimit((l) => l + 24)}>{`Show more (${list.length - limit} left)`}</button>}

      {saved.items.length > 0 && (
        <section className="mt-6 rounded-2xl border border-[#e11d48]/20 bg-[#fff5f7] p-4 sm:p-5" aria-label="Your favourites">
          <div className="flex flex-wrap items-center justify-between gap-2"><h2 className="text-[1.05rem] font-semibold">{`Your favourites (${saved.items.length})`}</h2><div className="flex gap-2"><CopyButton text={saved.items.join("\n")} what="Copy all" /><button type="button" className={ghostBtn} onClick={saved.clear}>Clear</button></div></div>
          <ul className="mt-3 grid gap-1.5">{saved.items.map((s) => <li key={s} className="flex items-center justify-between gap-2 rounded-xl bg-white px-3 py-2 text-[14.5px] font-medium">{s}<HeartButton on onClick={() => saved.toggle(s)} name={s} /></li>)}</ul>
        </section>
      )}

      <NextSteps
        title="A great slogan deserves a great homepage."
        text="Work Office App builds your website from a sentence, with your slogan front and centre, plus bookings, enquiries and reviews. Already have a website? Connect it to manage it here."
        prompt={`A website for ${name.trim() || "my business"}, ${about.trim() || "a small business"}${place.trim() ? ` in ${place.trim()}` : ""}.${saved.items[0] ? ` Slogan: "${saved.items[0]}"` : ""}`}
      />
    </div>
  );
}
