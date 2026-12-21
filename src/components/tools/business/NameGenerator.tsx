"use client";

import { useMemo, useState, type FormEvent } from "react";
import { Bot, Globe2, Hammer, PenTool, RefreshCw, Sparkles, Wand2 } from "lucide-react";
import { generateNames, NAME_STYLES, type NameStyle } from "@/lib/tools/names";
import { TOOL_INDUSTRIES, industryById } from "@/lib/tools/industries";
import { domainLabel } from "@/lib/tools/domains";
import { card, Chip, CopyButton, createHref, Field, field, area, ghostBtn, HeartButton, NextSteps, primaryBtn, toolHref, useQueryParam, useSaved } from "./ui";
import { industryPhrase } from "@/lib/tools/launch";

type Variant = "business" | "website" | "ai";
type Result = { name: string; tag: string; why?: string };

const SITE_KINDS = [
  { id: "business", label: "Business website" },
  { id: "blog", label: "Blog" },
  { id: "portfolio", label: "Portfolio" },
  { id: "shop", label: "Online shop" },
  { id: "community", label: "Club or community" },
];
const FEELS = ["A mix", "Clear and descriptive", "Short and brandable", "Friendly and playful", "Premium and elegant", "Traditional and trusted"];

const styleLabel = (s: NameStyle) => NAME_STYLES.find((x) => x.id === s)?.label ?? s;

export function NameGenerator({ variant }: { variant: Variant }) {
  const web = variant === "website";
  const ai = variant === "ai";
  const [about, setAbout] = useState(ai ? "" : web ? "hiking and walking routes" : "dog grooming");
  const [industry, setIndustry] = useState("");
  const [place, setPlace] = useState("");
  const [siteKind, setSiteKind] = useState("business");
  const [feel, setFeel] = useState(FEELS[0]);
  const [styles, setStyles] = useState<NameStyle[]>([]);
  const [seed, setSeed] = useState(1);
  const [results, setResults] = useState<Result[] | null>(null);
  const [engine, setEngine] = useState<"ai" | "built-in" | null>(null);
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const saved = useSaved(web ? "caspa-tool-website-names" : "caspa-tool-business-names");
  useQueryParam("q", setAbout);
  useQueryParam("for", (id) => { if (industryById(id)) { setIndustry(id); setAbout(industryPhrase(id)); } });

  const builtIn = (s = seed): Result[] => {
    const words = web && siteKind !== "business" ? `${about} ${siteKind}` : about;
    return generateNames({ about: words, industry: industry || undefined, place, styles, kind: web ? "website" : "business", seed: s, count: ai ? 30 : 48 })
      .map((n) => ({ name: n.name, tag: styleLabel(n.style) }));
  };

  // The business and website tools show ideas straight away and update as you type.
  const live = useMemo(() => (ai ? null : builtIn()), [ai, about, industry, place, styles, seed, siteKind]); // eslint-disable-line react-hooks/exhaustive-deps
  const shown = ai ? results : live;

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!ai) { setSeed((s) => s + 1); return; }
    if (about.trim().length < 3) { setNotice("Tell us a little about your business first."); return; }
    setBusy(true); setNotice("");
    try {
      const res = await fetch("/api/tools/names", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ about, place, style: feel }) });
      const json = await res.json().catch(() => ({}));
      if (res.ok && Array.isArray(json.names)) {
        setResults(json.names.map((n: { name: string; why: string }) => ({ name: n.name, why: n.why, tag: "AI idea" })));
        setEngine("ai");
      } else {
        setResults(builtIn(seed + 1)); setSeed((s) => s + 1); setEngine("built-in");
        setNotice(typeof json.error === "string" ? json.error : "The AI couldn't answer just now, so these ideas come from our built-in generator.");
      }
    } catch {
      setResults(builtIn(seed + 1)); setSeed((s) => s + 1); setEngine("built-in");
      setNotice("We couldn't reach the AI, so these ideas come from our built-in generator.");
    } finally { setBusy(false); }
  }

  const prompt = (name: string) => `A website for ${name}${about ? `, ${web ? "about" : "a business offering"} ${about.trim()}` : ""}${place ? ` in ${place.trim()}` : ""}.`;
  const first = saved.items[0] ?? shown?.[0]?.name ?? "your business";

  return (
    <div>
      <form onSubmit={submit} className={card}>
        <div className="grid gap-4 md:grid-cols-2">
          <div className="md:col-span-2">
            <Field label={ai ? "Describe your business in a sentence or two" : web ? "What's your website about?" : "What does your business do?"} hint={ai ? "The more you tell the AI (what you sell, who for, the feel you want), the better the names." : "A few words is plenty, e.g. \"wedding cakes\" or \"mobile bike repairs\"."}>
              {ai
                ? <textarea className={`${area} h-28`} value={about} onChange={(e) => setAbout(e.target.value)} maxLength={400} placeholder="e.g. A family-run bakery in Leeds making sourdough and celebration cakes, warm and a little bit fun." />
                : <input className={field} value={about} onChange={(e) => setAbout(e.target.value)} maxLength={120} placeholder={web ? "e.g. vegan recipes, my photography, a running club" : "e.g. dog grooming"} />}
            </Field>
          </div>
          {web ? (
            <div className="md:col-span-2">
              <span className="text-[13.5px] font-semibold text-[#2b2938]">Type of website</span>
              <div className="mt-2 flex flex-wrap gap-2">{SITE_KINDS.map((k) => <Chip key={k.id} on={siteKind === k.id} onClick={() => setSiteKind(k.id)}>{k.label}</Chip>)}</div>
            </div>
          ) : !ai && (
            <Field label="Type of business (optional)">
              <select className={field} value={industry} onChange={(e) => setIndustry(e.target.value)}>
                <option value="">Work it out from my words</option>
                {TOOL_INDUSTRIES.map((i) => <option key={i.id} value={i.id}>{i.label}</option>)}
              </select>
            </Field>
          )}
          {!web && <Field label="Town or area (optional)"><input className={field} value={place} onChange={(e) => setPlace(e.target.value)} maxLength={40} placeholder="e.g. Bristol" /></Field>}
          {ai && (
            <Field label="Feel">
              <select className={field} value={feel} onChange={(e) => setFeel(e.target.value)}>{FEELS.map((f) => <option key={f}>{f}</option>)}</select>
            </Field>
          )}
          {!ai && (
            <div className="md:col-span-2">
              <span className="text-[13.5px] font-semibold text-[#2b2938]">Styles <span className="font-normal text-[#77748a]">(pick any, or leave for a mix)</span></span>
              <div className="mt-2 flex flex-wrap gap-2">
                {NAME_STYLES.filter((s) => s.id !== "local" || place.trim()).map((s) => (
                  <Chip key={s.id} on={styles.includes(s.id)} onClick={() => setStyles((v) => (v.includes(s.id) ? v.filter((x) => x !== s.id) : [...v, s.id]))}>
                    <span title={s.hint}>{s.label}</span>
                  </Chip>
                ))}
              </div>
            </div>
          )}
        </div>
        <div className="mt-5 flex flex-wrap items-center gap-3">
          <button type="submit" className={primaryBtn} disabled={busy}>
            {ai ? <Bot className="size-4" /> : <RefreshCw className="size-4" />}
            {ai ? (busy ? "Thinking of names…" : results ? "Get more AI names" : "Generate names with AI") : "Show more names"}
          </button>
          {!ai && <span className="text-[13px] text-[#77748a]">Ideas update as you type. Free, unlimited, nothing to sign up for.</span>}
        </div>
      </form>

      {notice && <p role="status" className="mt-4 rounded-2xl bg-[#fff7e6] px-4 py-3 text-[14px] text-[#7a4b00]">{notice}</p>}

      {shown && shown.length > 0 && (
        <section aria-label="Name ideas" className="mt-6">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="text-[1.25rem] font-semibold tracking-[-0.02em]">{`${shown.length} name ideas`}</h2>
            {engine && <p className="inline-flex items-center gap-1.5 text-[13px] text-[#77748a]">{engine === "ai" ? <><Sparkles className="size-3.5" />Suggested by AI (Claude). Check every name before you use it.</> : <><Wand2 className="size-3.5" />From our built-in generator</>}</p>}
          </div>
          <ul className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {shown.map((n) => {
              const label = domainLabel(n.name).replace(/[.-]/g, "");
              return (
                <li key={n.name} className="group flex flex-col rounded-2xl border border-black/[.08] bg-white p-4 transition hover:border-black/20 hover:shadow-[0_12px_30px_-20px_rgba(17,17,24,.35)]">
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-[1.2rem] font-semibold leading-tight tracking-[-0.02em] text-[#151420]">{n.name}</p>
                    <div className="-me-1 -mt-1 flex shrink-0"><HeartButton on={saved.has(n.name)} onClick={() => saved.toggle(n.name)} name={n.name} /><CopyButton text={n.name} small /></div>
                  </div>
                  {n.why && <p className="mt-1.5 text-[13.5px] leading-snug text-[#4a4658]">{n.why}</p>}
                  <p className="mt-2 text-[12.5px] text-[#77748a]">{n.tag}{label && <> · <span className="font-mono">{label}.com</span></>}</p>
                  <div className="mt-3 flex flex-wrap gap-x-3 gap-y-1 text-[13px] font-semibold">
                    {label && <a className="inline-flex items-center gap-1 text-[#3a2fb4] hover:underline" href={toolHref("domain-name-checker", { q: label })}><Globe2 className="size-3.5" />Check domains</a>}
                    <a className="inline-flex items-center gap-1 text-[#3a2fb4] hover:underline" href={toolHref("logo-maker", { name: n.name })}><PenTool className="size-3.5" />Make a logo</a>
                    <a className="inline-flex items-center gap-1 text-[#3a2fb4] hover:underline" href={createHref(prompt(n.name))}><Hammer className="size-3.5" />Build the website</a>
                  </div>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      {saved.items.length > 0 && (
        <section aria-label="Your favourites" className="mt-6 rounded-2xl border border-[#e11d48]/20 bg-[#fff5f7] p-4 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-[1.05rem] font-semibold">{`Your favourites (${saved.items.length})`}</h2>
            <div className="flex gap-2"><CopyButton text={saved.items.join("\n")} what="Copy all" /><button type="button" className={ghostBtn} onClick={saved.clear}>Clear</button></div>
          </div>
          <p className="mt-1 text-[13px] text-[#77748a]">Saved in this browser only.</p>
          <ul className="mt-3 flex flex-wrap gap-2">{saved.items.map((s) => <li key={s} className="inline-flex items-center gap-1 rounded-full bg-white py-1 pe-1 ps-3 text-[14px] font-medium shadow-[0_1px_2px_rgba(0,0,0,.06)]">{s}<HeartButton on onClick={() => saved.toggle(s)} name={s} /></li>)}</ul>
        </section>
      )}

      <NextSteps
        title={web ? `Picked a name? Put ${first} online today.` : `Love a name? Give ${first} a website.`}
        text={web ? "Work Office App builds the whole site from a sentence and gives you a free web address straight away. Or connect a website you already have." : "Work Office App writes and designs your website in about a minute, with bookings, enquiries and reviews built in. Already have a site? Connect it instead."}
        prompt={prompt(first)}
      />
    </div>
  );
}
