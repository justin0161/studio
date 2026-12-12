import type { Font } from "opentype.js";
import { LOGO_ICONS } from "./logo-icons";

/**
 * Logo and business card drawing. Text is turned into outlines with the font itself, so the
 * downloaded SVG and PNG look exactly like the preview on any device, with no fonts to install.
 * All the fonts are open-licence (SIL Open Font License) and served from /fonts/logo.
 */

export const LOGO_FONTS = [
  { id: "inter-800", label: "Inter Extra Bold", file: "inter-800.woff", feel: "Modern" },
  { id: "inter-500", label: "Inter Medium", file: "inter-500.woff", feel: "Modern" },
  { id: "poppins-700", label: "Poppins Bold", file: "poppins-700.woff", feel: "Friendly" },
  { id: "poppins-600", label: "Poppins Semi Bold", file: "poppins-600.woff", feel: "Friendly" },
  { id: "montserrat-800", label: "Montserrat Extra Bold", file: "montserrat-800.woff", feel: "Bold" },
  { id: "space-grotesk-700", label: "Space Grotesk Bold", file: "space-grotesk-700.woff", feel: "Techy" },
  { id: "outfit-600", label: "Outfit Semi Bold", file: "outfit-600.woff", feel: "Clean" },
  { id: "raleway-600", label: "Raleway Semi Bold", file: "raleway-600.woff", feel: "Elegant" },
  { id: "archivo-black-400", label: "Archivo Black", file: "archivo-black-400.woff", feel: "Strong" },
  { id: "bebas-neue-400", label: "Bebas Neue", file: "bebas-neue-400.woff", feel: "Condensed" },
  { id: "playfair-display-700", label: "Playfair Display", file: "playfair-display-700.woff", feel: "Luxury" },
  { id: "dm-serif-display-400", label: "DM Serif Display", file: "dm-serif-display-400.woff", feel: "Classic" },
  { id: "lora-600", label: "Lora Semi Bold", file: "lora-600.woff", feel: "Warm" },
  { id: "pacifico-400", label: "Pacifico", file: "pacifico-400.woff", feel: "Playful" },
  { id: "caveat-700", label: "Caveat", file: "caveat-700.woff", feel: "Handwritten" },
] as const;
export type LogoFontId = (typeof LOGO_FONTS)[number]["id"];

export const LOGO_PALETTES = [
  { id: "ink", label: "Ink", text: "#151420", accent: "#3a2fb4", bg: "#ffffff" },
  { id: "forest", label: "Forest", text: "#1f3b2c", accent: "#2f855a", bg: "#f6f3ea" },
  { id: "ocean", label: "Ocean", text: "#0b2545", accent: "#1d7fd1", bg: "#ffffff" },
  { id: "terracotta", label: "Terracotta", text: "#3d2418", accent: "#c8553d", bg: "#fbf5ef" },
  { id: "blush", label: "Blush", text: "#4a2433", accent: "#d86f93", bg: "#fff6f8" },
  { id: "gold", label: "Gold on black", text: "#f4ead5", accent: "#c9a227", bg: "#141414" },
  { id: "mint", label: "Mint", text: "#123c3a", accent: "#22a39f", bg: "#effaf8" },
  { id: "sunny", label: "Sunny", text: "#2a2118", accent: "#f2a516", bg: "#fffaf0" },
  { id: "plum", label: "Plum", text: "#ffffff", accent: "#ffd166", bg: "#4b2a6b" },
  { id: "mono", label: "Black and white", text: "#111111", accent: "#111111", bg: "#ffffff" },
] as const;

export type LogoLayout = "side" | "stack" | "wordmark" | "monogram" | "emblem";
export type IconShape = "none" | "circle" | "rounded" | "square";

export type LogoConfig = {
  name: string;
  tagline: string;
  icon: string;
  layout: LogoLayout;
  shape: IconShape;
  font: LogoFontId;
  tagFont: LogoFontId;
  text: string;
  accent: string;
  bg: string;
  transparent: boolean;
  upper: boolean;
  spacing: number; // letter spacing in em, 0 to 0.3
};

export const DEFAULT_LOGO: LogoConfig = {
  name: "Hazel & Oak", tagline: "Coffee house", icon: "coffee", layout: "side", shape: "circle",
  font: "poppins-700", tagFont: "inter-500", text: "#151420", accent: "#3a2fb4", bg: "#ffffff", transparent: false, upper: false, spacing: 0,
};

export type FontSet = (id: LogoFontId) => Font | undefined;

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c] as string);
const HEX = /^#[0-9a-f]{6}$/i;
export const safeColour = (c: string, fallback: string) => (HEX.test(c) ? c : fallback);

/** Height of capital letters for a font at a size. */
export function capHeight(font: Font, size: number) {
  const os2 = font.tables.os2 as { sCapHeight?: number } | undefined;
  return ((os2?.sCapHeight || font.unitsPerEm * 0.7) / font.unitsPerEm) * size;
}

export function measure(font: Font, text: string, size: number, spacing = 0) {
  return text ? font.getAdvanceWidth(text, size, { letterSpacing: spacing }) : 0;
}

/** A line of text as an SVG path. x is the left edge (or centre / right edge), y the baseline. */
export function textPath(font: Font, text: string, size: number, x: number, y: number, fill: string, opts: { spacing?: number; align?: "left" | "center" | "right" } = {}) {
  if (!text) return "";
  const w = measure(font, text, size, opts.spacing);
  const left = opts.align === "center" ? x - w / 2 : opts.align === "right" ? x - w : x;
  const d = font.getPath(text, left, y, size, { letterSpacing: opts.spacing ?? 0 }).toPathData(2);
  return d ? `<path d="${d}" fill="${fill}"/>` : "";
}

/** An icon (24×24 Lucide outline) drawn at (x, y) with the given size. */
export function iconSvg(id: string, x: number, y: number, size: number, colour: string, stroke = 2) {
  const inner = LOGO_ICONS[id];
  if (!inner) return "";
  const s = size / 24;
  return `<g transform="translate(${x.toFixed(2)} ${y.toFixed(2)}) scale(${s.toFixed(4)})" fill="none" stroke="${colour}" stroke-width="${stroke}" stroke-linecap="round" stroke-linejoin="round">${inner}</g>`;
}

function mark(c: LogoConfig, fonts: FontSet, x: number, y: number, size: number, accent: string, bg: string) {
  // The symbol: an icon (or initials) on its own or inside a shape.
  const onShape = c.shape !== "none";
  const fg = onShape ? (bg.toLowerCase() === accent.toLowerCase() ? "#ffffff" : bg) : accent;
  let out = "";
  if (c.shape === "circle") out += `<circle cx="${x + size / 2}" cy="${y + size / 2}" r="${size / 2}" fill="${accent}"/>`;
  if (c.shape === "rounded") out += `<rect x="${x}" y="${y}" width="${size}" height="${size}" rx="${size * 0.26}" fill="${accent}"/>`;
  if (c.shape === "square") out += `<rect x="${x}" y="${y}" width="${size}" height="${size}" fill="${accent}"/>`;
  if (c.layout === "monogram") {
    const f = fonts(c.font);
    const letters = initials(c.name);
    if (f && letters) {
      let fs = size * (onShape ? 0.46 : 0.7);
      const w = measure(f, letters, fs);
      if (w > size * 0.78) fs *= (size * 0.78) / w;
      out += textPath(f, letters, fs, x + size / 2, y + size / 2 + capHeight(f, fs) / 2, fg, { align: "center" });
    }
    return out;
  }
  const inset = onShape ? size * 0.22 : 0;
  return out + iconSvg(c.icon, x + inset, y + inset, size - inset * 2, fg, onShape ? 2 : 1.8);
}

export function initials(name: string) {
  const words = name.replace(/&/g, " ").split(/\s+/).filter((w) => /[a-z0-9]/i.test(w));
  return words.slice(0, 2).map((w) => w.match(/[a-z0-9]/i)?.[0] ?? "").join("").toUpperCase();
}

/** Draws a logo. Returns the SVG markup and its size in pixels. */
export function renderLogo(c: LogoConfig, fonts: FontSet): { svg: string; width: number; height: number } {
  const nf = fonts(c.font);
  const tf = fonts(c.tagFont) ?? nf;
  if (!nf || !tf) return { svg: "", width: 0, height: 0 };
  const text = safeColour(c.text, "#151420");
  const accent = safeColour(c.accent, "#3a2fb4");
  const bg = safeColour(c.bg, "#ffffff");
  const name = (c.upper ? c.name.toUpperCase() : c.name).trim() || "Your business";
  const tag = c.tagline.trim();
  const sp = Math.max(0, Math.min(0.4, c.spacing));
  const pad = 48;
  let ns = 72;
  const ts = 23;
  const tagSp = 0.08;
  let body = "";
  let W = 0, H = 0;

  if (c.layout === "emblem") {
    const D = 400;
    const inner = D * 0.74;
    const nw1 = measure(nf, name, 1, sp);
    ns = Math.min(64, inner / Math.max(nw1, 0.01));
    const tw = Math.min(ts, (inner * 0.9) / Math.max(measure(tf, tag.toUpperCase(), 1, tagSp), 0.01));
    W = H = D + pad * 2;
    const cx = W / 2, cy = H / 2;
    body += `<circle cx="${cx}" cy="${cy}" r="${D / 2}" fill="${accent}"/>`;
    body += `<circle cx="${cx}" cy="${cy}" r="${D / 2 - 12}" fill="none" stroke="${bg}" stroke-opacity=".55" stroke-width="2"/>`;
    const fg = bg.toLowerCase() === accent.toLowerCase() ? "#ffffff" : bg;
    const iconS = 74;
    const capN = capHeight(nf, ns);
    const blockH = iconS + 22 + capN + (tag ? 20 + capHeight(tf, tw) : 0);
    let y = cy - blockH / 2;
    body += iconSvg(c.icon, cx - iconS / 2, y, iconS, fg, 1.8);
    y += iconS + 22 + capN;
    body += textPath(nf, name, ns, cx, y, fg, { spacing: sp, align: "center" });
    if (tag) body += textPath(tf, tag.toUpperCase(), tw, cx, y + 20 + capHeight(tf, tw), fg, { spacing: tagSp, align: "center" });
  } else {
    const capN = capHeight(nf, ns);
    const tagText = tag ? (c.layout === "wordmark" || c.layout === "stack" ? tag.toUpperCase() : tag) : "";
    const tagSpacing = tagText === tag ? 0.01 : tagSp;
    const nw = measure(nf, name, ns, sp);
    const tw = measure(tf, tagText, ts, tagSpacing);
    const capT = tagText ? capHeight(tf, ts) : 0;
    const gapT = tagText ? 18 : 0;
    const textW = Math.max(nw, tw);
    const textH = capN + gapT + capT;
    if (c.layout === "wordmark") {
      const bar = 6;
      W = pad * 2 + textW;
      H = pad * 2 + textH + 22 + bar;
      const x = W / 2;
      body += textPath(nf, name, ns, x, pad + capN, text, { spacing: sp, align: "center" });
      body += `<rect x="${x - Math.min(nw, 120) / 2}" y="${pad + capN + 18}" width="${Math.min(nw, 120)}" height="${bar}" rx="${bar / 2}" fill="${accent}"/>`;
      if (tagText) body += textPath(tf, tagText, ts, x, pad + capN + 22 + bar + gapT + capT, text, { spacing: tagSpacing, align: "center" });
    } else if (c.layout === "stack") {
      const icon = 120;
      W = pad * 2 + Math.max(textW, icon);
      H = pad * 2 + icon + 30 + textH;
      const x = W / 2;
      body += mark(c, fonts, x - icon / 2, pad, icon, accent, bg);
      body += textPath(nf, name, ns, x, pad + icon + 30 + capN, text, { spacing: sp, align: "center" });
      if (tagText) body += textPath(tf, tagText, ts, x, pad + icon + 30 + capN + gapT + capT, text, { spacing: tagSpacing, align: "center" });
    } else {
      // side and monogram
      const icon = Math.max(textH * 1.35, capN * 1.9, 96);
      const gap = 28;
      W = pad * 2 + icon + gap + textW;
      H = pad * 2 + Math.max(icon, textH);
      const tx = pad + icon + gap;
      const top = (H - textH) / 2;
      body += mark(c, fonts, pad, (H - icon) / 2, icon, accent, bg);
      body += textPath(nf, name, ns, tx, top + capN, text, { spacing: sp });
      if (tagText) body += textPath(tf, tagText, ts, tx, top + capN + gapT + capT, text, { spacing: tagSpacing });
    }
  }
  W = Math.ceil(W); H = Math.ceil(H);
  const back = c.transparent ? "" : `<rect width="${W}" height="${H}" fill="${bg}"/>`;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><title>${esc(name)}</title>${back}${body}</svg>`;
  return { svg, width: W, height: H };
}

/** Just the symbol (icon or initials) on a solid shape, as a square: for profile pictures and favicons. */
export function renderMark(c: LogoConfig, fonts: FontSet, size = 512) {
  const accent = safeColour(c.accent, "#3a2fb4");
  const bg = safeColour(c.bg, "#ffffff");
  const cfg: LogoConfig = { ...c, shape: c.shape === "none" ? "rounded" : c.shape, layout: c.layout === "monogram" ? "monogram" : "side" };
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">${mark(cfg, fonts, 0, 0, size, accent, bg)}</svg>`;
}

/** Loads the fonts the browser needs (once) and returns a lookup. Browser only. */
const cache = new Map<string, Promise<Font | undefined>>();
export async function loadFonts(ids: LogoFontId[]): Promise<FontSet> {
  const { parse } = await import("opentype.js");
  const got = new Map<string, Font | undefined>();
  await Promise.all(ids.map(async (id) => {
    if (!cache.has(id)) {
      const def = LOGO_FONTS.find((f) => f.id === id);
      cache.set(id, def ? fetch(`/fonts/logo/${def.file}`).then((r) => (r.ok ? r.arrayBuffer() : Promise.reject())).then((b) => parse(b)).catch(() => undefined) : Promise.resolve(undefined));
    }
    got.set(id, await cache.get(id));
  }));
  return (id) => got.get(id);
}

/** Turns SVG markup into a PNG at the given scale. Browser only. */
export async function svgToPng(svg: string, width: number, height: number, scale = 1): Promise<Blob> {
  const url = URL.createObjectURL(new Blob([svg], { type: "image/svg+xml" }));
  try {
    const img = new Image();
    img.decoding = "sync";
    await new Promise<void>((ok, fail) => { img.onload = () => ok(); img.onerror = () => fail(new Error("image")); img.src = url; });
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(width * scale);
    canvas.height = Math.round(height * scale);
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("canvas");
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    return await new Promise<Blob>((ok, fail) => canvas.toBlob((b) => (b ? ok(b) : fail(new Error("png"))), "image/png"));
  } finally {
    URL.revokeObjectURL(url);
  }
}
