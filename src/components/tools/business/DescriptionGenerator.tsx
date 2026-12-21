"use client";

import { useMemo, useState } from "react";
import { RefreshCw } from "lucide-react";
import { describe, type DescribeInput, type DescribeTone } from "@/lib/tools/describe";
import { area, card, Chip, CopyButton, Field, field, NextSteps, primaryBtn, useQueryParam, useAiWriter, AiButton, download, ghostBtn } from "./ui";
import { industryById } from "@/lib/tools/industries";
import { industryPhrase } from "@/lib/tools/launch";

const TONES: { id: DescribeTone; label: string }[] = [
  { id: "friendly", label: "Friendly" },
  { id: "professional", label: "Professional" },
  { id: "premium", label: "Premium" },
];

export function DescriptionGenerator() {
  const [v, setV] = useState<DescribeInput>({
    name: "Bright Clean", what: "home cleaning company", place: "Manchester", services: "weekly cleans, deep cleans, end of tenancy cleaning",
    audience: "busy households and landlords", different: "the same cleaner every visit, with all products supplied", years: "", tone: "friendly", seed: 1,
  });
  const set = (p: Partial<DescribeInput>) => setV((x) => ({ ...x, ...p }));
  useQueryParam("name", (name) => set({ name }));
  useQueryParam("for", (id) => { if (industryById(id)) set({ name: "", what: industryPhrase(id), place: "", services: "", audience: "", different: "" }); });
  const out = useMemo(() => describe(v), [v]);
  const ai = useAiWriter<{ label: string; text: string }>("describe");

  return (
    <div>
      <div className={card}>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Business name"><input className={field} value={v.name} onChange={(e) => set({ name: e.target.value })} maxLength={50} /></Field>
          <Field label="What kind of business is it?"><input className={field} value={v.what} onChange={(e) => set({ what: e.target.value })} maxLength={60} placeholder="e.g. family-run bakery" /></Field>
          <Field label="Town or area"><input className={field} value={v.place} onChange={(e) => set({ place: e.target.value })} maxLength={40} placeholder="Leave empty if you're online only" /></Field>
          <Field label="Who are your customers?"><input className={field} value={v.audience} onChange={(e) => set({ audience: e.target.value })} maxLength={70} placeholder="e.g. new parents, local cafés" /></Field>
          <div className="sm:col-span-2"><Field label="Main services or products" hint="Separate with commas."><input className={field} value={v.services} onChange={(e) => set({ services: e.target.value })} maxLength={200} /></Field></div>
          <div className="sm:col-span-2"><Field label="What makes you different?" hint="Be specific and truthful. This is what persuades people."><textarea className={`${area} h-20`} value={v.different} onChange={(e) => set({ different: e.target.value })} maxLength={160} /></Field></div>
          <Field label="Years in business (optional)"><input className={field} value={v.years} onChange={(e) => set({ years: e.target.value.replace(/\D/g, "").slice(0, 3) })} inputMode="numeric" placeholder="Leave empty if you're new" /></Field>
          <div>
            <span className="text-[13.5px] font-semibold text-[#2b2938]">Tone</span>
            <div className="mt-2 flex flex-wrap gap-2">{TONES.map((t) => <Chip key={t.id} on={v.tone === t.id} onClick={() => set({ tone: t.id })}>{t.label}</Chip>)}</div>
          </div>
        </div>
        <div className="mt-5 flex flex-wrap items-center gap-2">
          <button type="button" className={primaryBtn} onClick={() => set({ seed: (v.seed ?? 1) + 1 })}><RefreshCw className="size-4" />Try different wording</button>
          <AiButton busy={ai.busy} onClick={() => void ai.run({ name: v.name, what: v.what, place: v.place, services: v.services, audience: v.audience, different: v.different, years: v.years, tone: v.tone })} />
          <button type="button" className={ghostBtn} onClick={() => download(`${(v.name.trim() || "business").toLowerCase().replace(/[^a-z0-9]+/g, "-")}-descriptions.txt`, [...(ai.items ?? []), ...out].map((d) => `${d.label}\n\n${d.text}\n`).join("\n----\n\n"))}>Download all</button>
        </div>
        {ai.notice && <p role="status" className="mt-3 rounded-xl bg-[#fff7ed] px-4 py-2.5 text-[13.5px] text-[#7c2d12]">{ai.notice}</p>}
      </div>

      {ai.items && ai.items.length > 0 && (
        <section className="mt-6 rounded-2xl border border-[#3a2fb4]/20 bg-[#f5f4ff] p-4 sm:p-5" aria-label="AI descriptions">
          <div className="flex flex-wrap items-center justify-between gap-2"><h2 className="text-[1.05rem] font-semibold">Written by AI from your answers</h2><button type="button" className={ghostBtn} onClick={ai.clear}>Hide</button></div>
          <p className="mt-1 text-[12.5px] text-[#77748a]">The AI is told to use only the facts you typed. Read it through and check it before you use it.</p>
          <div className="mt-3 grid gap-3">{ai.items.map((d) => (
            <div key={d.label} className="rounded-xl bg-white p-4">
              <div className="flex items-start justify-between gap-3"><h3 className="text-[1rem] font-semibold">{d.label}</h3><CopyButton text={d.text} /></div>
              <p className="mt-2 whitespace-pre-line text-[15px] leading-relaxed">{d.text}</p>
            </div>
          ))}</div>
        </section>
      )}

      <div className="mt-6 grid gap-4 lg:grid-cols-2">
        {out.map((d) => {
          const over = d.limit && d.text.length > d.limit;
          return (
            <section key={d.id} className={`rounded-2xl border border-black/[.08] bg-white p-5 ${d.id === "about" || d.id === "google" ? "lg:col-span-2" : ""}`} aria-label={d.label}>
              <div className="flex items-start justify-between gap-3">
                <div><h3 className="text-[1.05rem] font-semibold">{d.label}</h3><p className="text-[13px] text-[#77748a]">{d.hint}</p></div>
                <CopyButton text={d.text} />
              </div>
              <p className="mt-3 whitespace-pre-line text-[15.5px] leading-relaxed text-[#2b2938]">{d.text}</p>
              <p className={`mt-2 text-[12.5px] ${over ? "text-[#b91c1c]" : "text-[#77748a]"}`}>{d.limit ? `${d.text.length} of ${d.limit} characters` : `${d.text.split(/\s+/).filter(Boolean).length} words`}</p>
            </section>
          );
        })}
      </div>
      <p className="mt-3 text-[13px] text-[#77748a]">Read it through and make it yours: change any words so it sounds like you. Only the facts you typed are used.</p>

      <NextSteps
        title={`Now give ${v.name.trim() || "your business"} a website that says it this well.`}
        text="Work Office App turns a description like this into a complete website in about a minute: homepage, about page, services and contact form. Already have a website? Connect it."
        prompt={out.find((d) => d.id === "about")?.text ?? "A website for my business."}
      />
    </div>
  );
}
