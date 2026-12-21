"use client";

import { useEffect, useMemo, useState } from "react";
import { Download, Loader2, RotateCw, Wand2 } from "lucide-react";
import { CARD_SIZES, CARD_TEMPLATES, DEFAULT_CARD, PX_300DPI, renderCard, renderSheet, type CardConfig, type CardSize } from "@/lib/tools/card";
import { LOGO_FONTS, LOGO_PALETTES, loadFonts, svgToPng, type FontSet, type LogoConfig } from "@/lib/tools/logo";
import { LOGO_ICONS } from "@/lib/tools/logo-icons";
import { card, Chip, download, Field, field, ghostBtn, labelCls, NextSteps, primaryBtn, useLocalState, useQueryParam } from "./ui";
import { industryById } from "@/lib/tools/industries";
import { cap } from "@/lib/tools/rand";
import { INDUSTRY_ICON, industryPhrase } from "@/lib/tools/launch";
import { LOGO_STORAGE } from "./LogoMaker";

const CARD_STORAGE = "caspa-tool-card";

function Svg({ svg, className }: { svg: string; className?: string }) {
  // Built by renderCard from escaped text and path data only.
  return <div className={className} dangerouslySetInnerHTML={{ __html: svg.replace(/width="\d+" height="\d+"/, 'width="100%" height="100%"') }} />;
}

export function CardMaker() {
  const [c, setC] = useLocalState<CardConfig>(CARD_STORAGE, DEFAULT_CARD, (v) => (v && typeof v === "object" ? { ...DEFAULT_CARD, ...(v as Partial<CardConfig>) } : null));
  const [fonts, setFonts] = useState<FontSet | null>(null);
  const [logo] = useLocalState<LogoConfig | null>(LOGO_STORAGE, null, (l) => (l && typeof (l as LogoConfig).name === "string" && (l as LogoConfig).name !== "Hazel & Oak" ? (l as LogoConfig) : null));
  const [bleed, setBleed] = useState(false);
  const [busy, setBusy] = useState("");
  const [flip, setFlip] = useState(false);
  const set = (p: Partial<CardConfig>) => setC((v) => ({ ...v, ...p }));
  useQueryParam("for", (id) => {
    if (industryById(id)) setC((v) => (v.business === DEFAULT_CARD.business ? { ...v, business: "Your Business", tagline: cap(industryPhrase(id)), icon: INDUSTRY_ICON[id] ?? "star", website: "yourbusiness.caspa.website" } : v));
  });

  useEffect(() => { void loadFonts(LOGO_FONTS.map((f) => f.id)).then((f) => setFonts(() => f)); }, []);

  const front = useMemo(() => (fonts ? renderCard(c, fonts, "front") : null), [c, fonts]);
  const back = useMemo(() => (fonts ? renderCard(c, fonts, "back") : null), [c, fonts]);
  const file = (c.business.trim() || c.person.trim() || "business").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "business";

  function useLogo() {
    if (!logo) return;
    set({ business: logo.name, tagline: logo.tagline, icon: logo.icon, shape: logo.shape, monogram: logo.layout === "monogram", font: logo.font, accent: logo.accent, text: logo.text, bg: logo.bg });
  }

  async function png(side: "front" | "back") {
    if (!fonts) return;
    setBusy(side);
    try {
      const s = renderCard(c, fonts, side, bleed);
      download(`${file}-card-${side}${bleed ? "-with-bleed" : ""}.png`, await svgToPng(s.svg, s.width, s.height, PX_300DPI));
    } finally { setBusy(""); }
  }
  async function sheet() {
    if (!fonts || !front) return;
    setBusy("sheet");
    try {
      const s = renderSheet(front, c.size);
      download(`${file}-cards-a4-sheet.png`, await svgToPng(s.svg, s.width, s.height, PX_300DPI));
    } finally { setBusy(""); }
  }

  const text = (k: keyof CardConfig, label: string, ph?: string, max = 48) => (
    <Field label={label}><input className={field} value={String(c[k])} onChange={(e) => set({ [k]: e.target.value } as Partial<CardConfig>)} maxLength={max} placeholder={ph} /></Field>
  );

  return (
    <div>
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)]">
        <div className={`${card} grid content-start gap-5`}>
          {logo && (
            <button type="button" onClick={useLogo} className="flex items-center gap-3 rounded-2xl border border-[#3a2fb4]/25 bg-[#f4f2ff] p-3 text-start text-[14px] transition hover:border-[#3a2fb4]/50">
              <Wand2 className="size-5 shrink-0 text-[#3a2fb4]" /><span><b>{`Use your ${logo.name} logo`}</b><br /><span className="text-[#4a4658]">From the free logo maker, saved in this browser.</span></span>
            </button>
          )}
          <div className="grid gap-4 sm:grid-cols-2">
            {text("person", "Your name")}
            {text("role", "Job title", "e.g. Owner")}
            {text("business", "Business name")}
            {text("tagline", "Tagline (back of card)", "e.g. Coffee house")}
            {text("phone", "Phone", "", 30)}
            {text("email", "Email", "", 60)}
            {text("website", "Website", "e.g. yourname.caspa.website", 60)}
            {text("address", "Address (optional)", "", 60)}
          </div>
          <div>
            <span className={labelCls}>Design</span>
            <div className="mt-2 flex flex-wrap gap-2">{CARD_TEMPLATES.map((t) => <Chip key={t.id} on={c.template === t.id} onClick={() => set({ template: t.id })}>{t.label}</Chip>)}</div>
          </div>
          <div>
            <span className={labelCls}>Colours</span>
            <div className="mt-2 flex flex-wrap gap-2">
              {LOGO_PALETTES.map((p) => (
                <button key={p.id} type="button" title={p.label} aria-label={`Colours: ${p.label}`} onClick={() => set({ text: p.text, accent: p.accent, bg: p.bg })}
                  className={`flex h-9 items-center gap-0.5 rounded-full border px-1.5 ${c.accent === p.accent && c.bg === p.bg ? "border-[#151420] ring-2 ring-[#151420]/15" : "border-black/[.12]"}`} style={{ background: p.bg }}>
                  <span className="size-5 rounded-full" style={{ background: p.accent }} /><span className="size-5 rounded-full" style={{ background: p.text }} />
                </button>
              ))}
            </div>
            <div className="mt-3 grid grid-cols-3 gap-3">
              {([["accent", "Accent"], ["text", "Text"], ["bg", "Card"]] as const).map(([k, l]) => (
                <label key={k} className="flex items-center gap-2 rounded-xl border border-black/[.12] bg-white px-2.5 py-2 text-[13px] font-medium"><input type="color" value={c[k]} onChange={(e) => set({ [k]: e.target.value })} className="size-7 cursor-pointer rounded border-0 bg-transparent p-0" />{l}</label>
              ))}
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Heading font"><select className={field} value={c.font} onChange={(e) => set({ font: e.target.value as CardConfig["font"] })}>{LOGO_FONTS.map((f) => <option key={f.id} value={f.id}>{f.label}</option>)}</select></Field>
            <Field label="Card size"><select className={field} value={c.size} onChange={(e) => set({ size: e.target.value as CardSize })}>{(Object.keys(CARD_SIZES) as CardSize[]).map((k) => <option key={k} value={k}>{CARD_SIZES[k].label}</option>)}</select></Field>
          </div>
          <div>
            <span className={labelCls}>Symbol</span>
            <label className="ms-4 inline-flex items-center gap-2 text-[14px]"><input type="checkbox" checked={c.monogram} onChange={(e) => set({ monogram: e.target.checked })} className="size-4" />Use initials</label>
            {!c.monogram && (
              <div className="mt-2 grid max-h-32 grid-cols-8 gap-1.5 overflow-y-auto rounded-xl border border-black/[.08] bg-white p-2 sm:grid-cols-10">
                {Object.keys(LOGO_ICONS).map((id) => (
                  <button key={id} type="button" aria-label={`Icon: ${id.replace(/-/g, " ")}`} aria-pressed={c.icon === id} onClick={() => set({ icon: id })} className={`flex aspect-square items-center justify-center rounded-lg ${c.icon === id ? "bg-[#151420] text-white" : "text-[#2b2938] hover:bg-black/[.06]"}`}>
                    <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" dangerouslySetInnerHTML={{ __html: LOGO_ICONS[id] }} />
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="lg:sticky lg:top-24 lg:self-start">
          <div className="rounded-[24px] bg-[linear-gradient(135deg,#ece9e2,#f7f5f0)] p-6 sm:p-10">
            {front && back ? (
              <div className="grid gap-5">
                <div className={`overflow-hidden rounded-[10px] shadow-[0_24px_50px_-24px_rgba(17,17,24,.45)] ${flip ? "hidden sm:block" : ""}`}><Svg svg={front.svg} className="[&>svg]:block [&>svg]:h-auto [&>svg]:w-full" /></div>
                <div className={`overflow-hidden rounded-[10px] shadow-[0_24px_50px_-24px_rgba(17,17,24,.45)] ${flip ? "" : "hidden sm:block"}`}><Svg svg={back.svg} className="[&>svg]:block [&>svg]:h-auto [&>svg]:w-full" /></div>
              </div>
            ) : <div className="flex h-60 items-center justify-center"><Loader2 className="size-6 animate-spin text-[#77748a]" aria-label="Loading fonts" /></div>}
            <button type="button" onClick={() => setFlip((v) => !v)} className="mt-4 inline-flex items-center gap-1.5 text-[13.5px] font-semibold text-[#3a2fb4] sm:hidden"><RotateCw className="size-3.5" />{flip ? "Show the front" : "Show the back"}</button>
          </div>
          <div className="mt-4 flex flex-wrap gap-2">
            <button type="button" className={primaryBtn} disabled={!fonts || !!busy} onClick={() => png("front")}>{busy === "front" ? <Loader2 className="size-4 animate-spin" /> : <Download className="size-4" />}Front (PNG)</button>
            <button type="button" className={ghostBtn} disabled={!fonts || !!busy} onClick={() => png("back")}>{busy === "back" ? <Loader2 className="size-4 animate-spin" /> : <Download className="size-4" />}Back (PNG)</button>
            <button type="button" className={ghostBtn} disabled={!fonts || !!busy} onClick={sheet}>{busy === "sheet" ? <Loader2 className="size-4 animate-spin" /> : <Download className="size-4" />}A4 sheet of 10</button>
          </div>
          <label className="mt-3 inline-flex items-center gap-2 text-[14px]"><input type="checkbox" checked={bleed} onChange={(e) => setBleed(e.target.checked)} className="size-4" />Add 3 mm bleed (most print shops ask for this)</label>
          <p className="mt-2 text-[12.5px] leading-relaxed text-[#77748a]">Files are 300 dpi, print quality. Keep important text away from the edges. The A4 sheet has crop marks for cutting at home. Everything is made in your browser; nothing is uploaded.</p>
        </div>
      </div>

      <NextSteps
        title="Your card needs a website to point to."
        text="Most people check a business online after they get a card. Work Office App builds yours in about a minute, with a free web address you can print on the card today. Already have a site? Connect it."
        prompt={`A website for ${c.business.trim() || "my business"}${c.tagline.trim() ? `, ${c.tagline.trim()}` : ""}${c.address.trim() ? `, based at ${c.address.trim()}` : ""}.`}
      />
    </div>
  );
}
