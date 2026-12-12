"use client";

import { useEffect, useMemo, useState } from "react";
import { Download, Loader2, Shuffle } from "lucide-react";
import { DEFAULT_LOGO, LOGO_FONTS, LOGO_PALETTES, loadFonts, renderLogo, renderMark, svgToPng, type FontSet, type IconShape, type LogoConfig, type LogoLayout } from "@/lib/tools/logo";
import { LOGO_ICONS } from "@/lib/tools/logo-icons";
import { keywords, rng, pick } from "@/lib/tools/rand";
import { detectToolIndustry } from "@/lib/tools/industries";
import { card, Chip, download, Field, field, ghostBtn, labelCls, NextSteps, primaryBtn, useLocalState, useQueryParam } from "./ui";

export const LOGO_STORAGE = "caspa-tool-logo";

const LAYOUTS: { id: LogoLayout; label: string }[] = [
  { id: "side", label: "Icon beside" },
  { id: "stack", label: "Icon above" },
  { id: "monogram", label: "Initials" },
  { id: "emblem", label: "Badge" },
  { id: "wordmark", label: "Text only" },
];
const SHAPES: { id: IconShape; label: string }[] = [
  { id: "circle", label: "Circle" },
  { id: "rounded", label: "Rounded" },
  { id: "square", label: "Square" },
  { id: "none", label: "No shape" },
];

const INDUSTRY_ICON: Record<string, string> = {
  bakery: "croissant", cafe: "coffee", restaurant: "utensils", cleaning: "sparkles", plumbing: "droplet", electrical: "zap", building: "hammer",
  garden: "sprout", hair: "scissors", beauty: "flower", fitness: "dumbbell", health: "heart-pulse", pets: "paw-print", photography: "camera",
  creative: "palette", tech: "code-xml", consulting: "compass", finance: "chart-line", retail: "shopping-bag", property: "house", auto: "car",
  events: "sparkles", education: "graduation-cap", travel: "plane",
};

function Svg({ svg, className }: { svg: string; className?: string }) {
  // The markup is built by renderLogo from escaped text and path data only.
  return <div className={className} dangerouslySetInnerHTML={{ __html: svg }} />;
}

export function LogoMaker() {
  const [c, setC] = useLocalState<LogoConfig>(LOGO_STORAGE, DEFAULT_LOGO, (v) => (v && typeof v === "object" ? { ...DEFAULT_LOGO, ...(v as Partial<LogoConfig>) } : null));
  const [fonts, setFonts] = useState<FontSet | null>(null);
  const [busy, setBusy] = useState("");
  const [seed, setSeed] = useState(1);
  const set = (p: Partial<LogoConfig>) => setC((v) => ({ ...v, ...p }));

  useEffect(() => { void loadFonts(LOGO_FONTS.map((f) => f.id)).then((f) => setFonts(() => f)); }, []);
  useQueryParam("name", (v) => {
    const ind = detectToolIndustry(keywords(v, 8));
    set({ name: v, tagline: ind ? ind.label.split(" or ")[0] : "", icon: ind ? INDUSTRY_ICON[ind.id] ?? "star" : "star" });
  });

  const logo = useMemo(() => (fonts ? renderLogo(c, fonts) : null), [c, fonts]);

  // Six alternative looks to choose from, built from the same name.
  const ideas = useMemo(() => {
    if (!fonts) return [];
    const r = rng(seed * 97);
    const layouts: LogoLayout[] = ["side", "stack", "monogram", "emblem", "wordmark", "side"];
    return layouts.map((layout) => {
      const p = pick(r, LOGO_PALETTES);
      const font = pick(r, LOGO_FONTS).id;
      const cfg: LogoConfig = { ...c, layout, font, text: p.text, accent: p.accent, bg: p.bg, shape: layout === "stack" ? pick(r, ["circle", "rounded", "none"] as IconShape[]) : pick(r, ["circle", "rounded", "square", "none"] as IconShape[]), upper: font === "bebas-neue-400" || r() < 0.2, spacing: r() < 0.25 ? 0.12 : 0 };
      return { cfg, ...renderLogo(cfg, fonts) };
    });
  }, [fonts, seed, c.name, c.tagline, c.icon]); // eslint-disable-line react-hooks/exhaustive-deps

  const file = (c.name.trim() || "logo").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "logo";

  async function png(scale: number) {
    if (!logo) return;
    setBusy("png");
    try { download(`${file}-logo.png`, await svgToPng(logo.svg, logo.width, logo.height, scale)); } finally { setBusy(""); }
  }
  async function iconPng() {
    if (!fonts) return;
    setBusy("icon");
    try { download(`${file}-icon-512.png`, await svgToPng(renderMark(c, fonts, 512), 512, 512, 1)); } finally { setBusy(""); }
  }

  return (
    <div>
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
        <div className={`${card} grid content-start gap-5`}>
          <Field label="Business name"><input className={field} value={c.name} onChange={(e) => set({ name: e.target.value })} maxLength={32} /></Field>
          <Field label="Tagline (optional)"><input className={field} value={c.tagline} onChange={(e) => set({ tagline: e.target.value })} maxLength={40} placeholder="e.g. Bakery · Leeds" /></Field>
          <div>
            <span className={labelCls}>Layout</span>
            <div className="mt-2 flex flex-wrap gap-2">{LAYOUTS.map((l) => <Chip key={l.id} on={c.layout === l.id} onClick={() => set({ layout: l.id })}>{l.label}</Chip>)}</div>
          </div>
          {c.layout !== "wordmark" && c.layout !== "monogram" && (
            <div>
              <span className={labelCls}>Icon</span>
              <div className="mt-2 grid max-h-44 grid-cols-8 gap-1.5 overflow-y-auto rounded-xl border border-black/[.08] bg-white p-2 sm:grid-cols-10">
                {Object.keys(LOGO_ICONS).map((id) => (
                  <button key={id} type="button" title={id.replace(/-/g, " ")} aria-label={`Icon: ${id.replace(/-/g, " ")}`} aria-pressed={c.icon === id} onClick={() => set({ icon: id })}
                    className={`flex aspect-square items-center justify-center rounded-lg transition ${c.icon === id ? "bg-[#151420] text-white" : "text-[#2b2938] hover:bg-black/[.06]"}`}>
                    <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" dangerouslySetInnerHTML={{ __html: LOGO_ICONS[id] }} />
                  </button>
                ))}
              </div>
            </div>
          )}
          {c.layout !== "wordmark" && c.layout !== "emblem" && (
            <div>
              <span className={labelCls}>Icon shape</span>
              <div className="mt-2 flex flex-wrap gap-2">{SHAPES.map((s) => <Chip key={s.id} on={c.shape === s.id} onClick={() => set({ shape: s.id })}>{s.label}</Chip>)}</div>
            </div>
          )}
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Name font">
              <select className={field} value={c.font} onChange={(e) => set({ font: e.target.value as LogoConfig["font"] })}>{LOGO_FONTS.map((f) => <option key={f.id} value={f.id}>{`${f.label} (${f.feel})`}</option>)}</select>
            </Field>
            <Field label="Tagline font">
              <select className={field} value={c.tagFont} onChange={(e) => set({ tagFont: e.target.value as LogoConfig["font"] })}>{LOGO_FONTS.map((f) => <option key={f.id} value={f.id}>{f.label}</option>)}</select>
            </Field>
          </div>
          <div>
            <span className={labelCls}>Colours</span>
            <div className="mt-2 flex flex-wrap gap-2">
              {LOGO_PALETTES.map((p) => (
                <button key={p.id} type="button" title={p.label} aria-label={`Colours: ${p.label}`} onClick={() => set({ text: p.text, accent: p.accent, bg: p.bg })}
                  className={`flex h-9 items-center gap-0.5 rounded-full border px-1.5 transition ${c.accent === p.accent && c.bg === p.bg ? "border-[#151420] ring-2 ring-[#151420]/15" : "border-black/[.12] hover:border-black/30"}`} style={{ background: p.bg }}>
                  <span className="size-5 rounded-full" style={{ background: p.accent }} /><span className="size-5 rounded-full" style={{ background: p.text }} />
                </button>
              ))}
            </div>
            <div className="mt-3 grid grid-cols-3 gap-3">
              {([["accent", "Icon"], ["text", "Text"], ["bg", "Background"]] as const).map(([k, l]) => (
                <label key={k} className="flex items-center gap-2 rounded-xl border border-black/[.12] bg-white px-2.5 py-2 text-[13px] font-medium">
                  <input type="color" value={c[k]} onChange={(e) => set({ [k]: e.target.value })} className="size-7 cursor-pointer rounded border-0 bg-transparent p-0" />{l}
                </label>
              ))}
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-3 text-[14px]">
            <label className="inline-flex items-center gap-2"><input type="checkbox" checked={c.upper} onChange={(e) => set({ upper: e.target.checked })} className="size-4" />Capital letters</label>
            <label className="inline-flex items-center gap-2"><input type="checkbox" checked={c.transparent} onChange={(e) => set({ transparent: e.target.checked })} className="size-4" />Transparent background</label>
            <label className="inline-flex items-center gap-2">Letter spacing<input type="range" min={0} max={0.3} step={0.02} value={c.spacing} onChange={(e) => set({ spacing: Number(e.target.value) })} className="w-28" /></label>
          </div>
        </div>

        <div className="lg:sticky lg:top-24 lg:self-start">
          <div className={`flex min-h-[320px] items-center justify-center overflow-hidden rounded-[24px] border border-black/[.08] p-6 ${c.transparent ? "bg-[length:20px_20px] [background-image:linear-gradient(45deg,#eee_25%,transparent_25%),linear-gradient(-45deg,#eee_25%,transparent_25%),linear-gradient(45deg,transparent_75%,#eee_75%),linear-gradient(-45deg,transparent_75%,#eee_75%)] [background-position:0_0,0_10px,10px_-10px,-10px_0]" : ""}`} style={c.transparent ? undefined : { background: c.bg }}>
            {logo?.svg ? <Svg svg={logo.svg.replace(/width="\d+" height="\d+"/, 'width="100%" height="100%"')} className="w-full max-w-[520px] [&>svg]:h-auto [&>svg]:max-h-[360px]" /> : <Loader2 className="size-6 animate-spin text-[#77748a]" aria-label="Loading fonts" />}
          </div>
          <div className="mt-4 flex flex-wrap gap-2">
            <button type="button" className={primaryBtn} disabled={!logo?.svg || !!busy} onClick={() => png(3)}>{busy === "png" ? <Loader2 className="size-4 animate-spin" /> : <Download className="size-4" />}Download PNG</button>
            <button type="button" className={ghostBtn} disabled={!logo?.svg} onClick={() => logo && download(`${file}-logo.svg`, logo.svg, "image/svg+xml")}><Download className="size-4" />SVG (for print)</button>
            {c.layout !== "wordmark" && <button type="button" className={ghostBtn} disabled={!fonts || !!busy} onClick={iconPng}><Download className="size-4" />Square icon</button>}
          </div>
          <p className="mt-2 text-[12.5px] leading-relaxed text-[#77748a]">PNG is high resolution, for websites and social media. SVG scales to any size for printing. The square icon suits profile pictures. Free to use for your business, no watermark.</p>

          {ideas.length > 0 && (
            <div className="mt-6">
              <div className="flex items-center justify-between">
                <p className="text-[14px] font-semibold">Other looks for your logo</p>
                <button type="button" className="inline-flex items-center gap-1.5 text-[13.5px] font-semibold text-[#3a2fb4] hover:underline" onClick={() => setSeed((s) => s + 1)}><Shuffle className="size-3.5" />Shuffle</button>
              </div>
              <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3">
                {ideas.map((i, n) => (
                  <button key={n} type="button" aria-label={`Use look ${n + 1}`} onClick={() => setC(i.cfg)} className="flex aspect-[4/3] items-center justify-center overflow-hidden rounded-xl border border-black/[.08] p-2 transition hover:border-black/30" style={{ background: i.cfg.bg }}>
                    <Svg svg={i.svg.replace(/width="\d+" height="\d+"/, 'width="100%" height="100%"')} className="h-full w-full [&>svg]:h-full [&>svg]:w-full" />
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      <NextSteps
        title={`Put your ${c.name.trim() || "new"} logo to work on a real website.`}
        text="Caspa Studio builds a website around your business in about a minute, ready for your logo, with bookings, enquiries and reviews built in. Already have a website? Connect it instead."
        prompt={`A website for ${c.name.trim() || "my business"}${c.tagline.trim() ? `, ${c.tagline.trim()}` : ""}.`}
      />
    </div>
  );
}
