import type { Font } from "opentype.js";
import { capHeight, iconSvg, initials, measure, safeColour, textPath, type FontSet, type IconShape, type LogoFontId } from "./logo";

/** Business cards, drawn as SVG with text turned into outlines (see logo.ts). Units are 0.1 mm. */

export const CARD_SIZES = {
  uk: { label: "UK and Europe (85 × 55 mm)", w: 850, h: 550 },
  us: { label: "US and Canada (3.5 × 2 in)", w: 889, h: 508 },
} as const;
export type CardSize = keyof typeof CARD_SIZES;

export const CARD_TEMPLATES = [
  { id: "classic", label: "Classic" },
  { id: "split", label: "Split" },
  { id: "minimal", label: "Minimal" },
  { id: "bold", label: "Bold" },
  { id: "stripe", label: "Stripe" },
  { id: "dark", label: "Dark" },
] as const;
export type CardTemplate = (typeof CARD_TEMPLATES)[number]["id"];

export type CardConfig = {
  template: CardTemplate;
  size: CardSize;
  person: string;
  role: string;
  business: string;
  tagline: string;
  phone: string;
  email: string;
  website: string;
  address: string;
  icon: string;
  shape: IconShape;
  monogram: boolean;
  font: LogoFontId;
  bodyFont: LogoFontId;
  text: string;
  accent: string;
  bg: string;
};

export const DEFAULT_CARD: CardConfig = {
  template: "classic", size: "uk", person: "Alex Morgan", role: "Founder", business: "Hazel & Oak", tagline: "Coffee house",
  phone: "07700 900123", email: "alex@example.com", website: "hazelandoak.caspa.website", address: "12 Market Street, Leeds",
  icon: "coffee", shape: "circle", monogram: false, font: "poppins-700", bodyFont: "inter-500", text: "#151420", accent: "#3a2fb4", bg: "#ffffff",
};

/** 3 mm of extra background around the edge for professional printing. */
export const BLEED = 30;
/** Pixels per card unit at 300 dpi (1 unit = 0.1 mm). */
export const PX_300DPI = 300 / 254;

function fit(font: Font, text: string, max: number, width: number, spacing = 0) {
  const w = measure(font, text, max, spacing);
  return w > width ? Math.max(max * (width / w), max * 0.55) : max;
}

function contrast(hex: string) {
  const n = parseInt(hex.slice(1), 16);
  const [r, g, b] = [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255 > 0.6 ? "#151420" : "#ffffff";
}

type Side = { svg: string; width: number; height: number };

export function renderCard(c: CardConfig, fonts: FontSet, side: "front" | "back", bleed = false): Side {
  const hf = fonts(c.font);
  const bf = fonts(c.bodyFont) ?? hf;
  const { w: W, h: H } = CARD_SIZES[c.size];
  const b = bleed ? BLEED : 0;
  if (!hf || !bf) return { svg: "", width: 0, height: 0 };
  const dark = c.template === "dark";
  const accent = safeColour(c.accent, "#3a2fb4");
  const bg = dark ? "#151418" : safeColour(c.bg, "#ffffff");
  const ink = dark ? "#f4f1ea" : safeColour(c.text, "#151420");
  const soft = dark ? "#b9b4a9" : ink;
  const onAccent = contrast(accent);
  // Rectangles that touch the card's edge grow into the bleed area.
  const rect = (x: number, y: number, w: number, h: number, fill: string) => {
    const x0 = x <= 0 ? -b : x, y0 = y <= 0 ? -b : y;
    const x1 = x + w >= W ? W + b : x + w, y1 = y + h >= H ? H + b : y + h;
    return `<rect x="${x0}" y="${y0}" width="${x1 - x0}" height="${y1 - y0}" fill="${fill}"/>`;
  };
  const markAt = (x: number, y: number, s: number, fill: string, fg: string) => {
    let out = "";
    if (c.shape === "circle") out += `<circle cx="${x + s / 2}" cy="${y + s / 2}" r="${s / 2}" fill="${fill}"/>`;
    else if (c.shape === "rounded") out += `<rect x="${x}" y="${y}" width="${s}" height="${s}" rx="${s * 0.26}" fill="${fill}"/>`;
    else if (c.shape === "square") out += `<rect x="${x}" y="${y}" width="${s}" height="${s}" fill="${fill}"/>`;
    const solid = c.shape !== "none";
    const col = solid ? fg : fill;
    if (c.monogram) {
      const letters = initials(c.business || c.person);
      const fs = fit(hf, letters, s * (solid ? 0.46 : 0.7), s * 0.78);
      return out + textPath(hf, letters, fs, x + s / 2, y + s / 2 + capHeight(hf, fs) / 2, col, { align: "center" });
    }
    const inset = solid ? s * 0.22 : 0;
    return out + iconSvg(c.icon, x + inset, y + inset, s - inset * 2, col, solid ? 2 : 1.8);
  };
  const contacts = ([
    ["phone", c.phone], ["mail", c.email], ["globe", c.website], ["map-pin", c.address],
  ] as const).filter(([, v]) => v.trim()).map(([icon, v]) => ({ icon, v: v.trim() }));

  // Contact lines with small icons; returns svg. align left from x, starting baseline y.
  const contactBlock = (x: number, y: number, width: number, colour: string, iconColour: string, size = 27, line = 50, align: "left" | "center" = "left") => {
    let out = "";
    contacts.forEach((ct, i) => {
      const fs = fit(bf, ct.v, size, width - (align === "left" ? 44 : 0));
      const by = y + i * line;
      if (align === "left") {
        out += iconSvg(ct.icon, x, by - capHeight(bf, size) / 2 - 13, 26, iconColour, 2);
        out += textPath(bf, ct.v, fs, x + 42, by, colour);
      } else {
        out += textPath(bf, ct.v, fs, x, by, colour, { align: "center" });
      }
    });
    return out;
  };

  let body = "";
  const P = 60; // safe margin, 6 mm
  if (side === "back") {
    const fill = dark ? "#151418" : accent;
    const fg = dark ? accent : onAccent;
    body += rect(0, 0, W, H, fill);
    const s = 120;
    const name = c.business.trim() || c.person.trim();
    const ns = fit(hf, name, 64, W - P * 2);
    const tag = c.tagline.trim().toUpperCase();
    const ts = tag ? fit(bf, tag, 24, W - P * 2, 0.12) : 0;
    const blockH = s + 40 + capHeight(hf, ns) + (tag ? 26 + capHeight(bf, ts) : 0);
    let y = (H - blockH) / 2;
    body += markAt(W / 2 - s / 2, y, s, fg, fill);
    y += s + 40 + capHeight(hf, ns);
    body += textPath(hf, name, ns, W / 2, y, fg, { align: "center" });
    if (tag) body += textPath(bf, tag, ts, W / 2, y + 26 + capHeight(bf, ts), fg, { spacing: 0.12, align: "center" });
  } else {
    body += rect(0, 0, W, H, bg);
    const person = c.person.trim();
    const role = c.role.trim();
    const biz = c.business.trim();
    if (c.template === "classic" || c.template === "dark") {
      body += markAt(P, P, 84, accent, dark ? "#151418" : onAccent);
      const bs = fit(hf, biz, 34, W / 2 - 40);
      body += textPath(hf, biz, bs, P + 104, P + 42 + capHeight(hf, bs) / 2, ink);
      const ps = fit(hf, person, 46, W * 0.52);
      const yName = H - P - 80;
      body += textPath(hf, person, ps, P, yName, ink);
      if (role) body += textPath(bf, role, fit(bf, role, 26, W * 0.5), P, yName + 44, dark ? accent : soft);
      body += contactBlock(W * 0.56, H - P - (contacts.length - 1) * 50 - 6, W * 0.44 - P, soft, accent, 24, 50);
    } else if (c.template === "split") {
      const L = Math.round(W * 0.38);
      body += rect(0, 0, L, H, accent);
      const s = 130;
      body += markAt(L / 2 - s / 2, H / 2 - s / 2 - 34, s, onAccent, accent);
      const bs = fit(hf, biz, 28, L - 60);
      body += textPath(hf, biz, bs, L / 2, H / 2 + s / 2 + 10, onAccent, { align: "center" });
      const x = L + 56;
      const ps = fit(hf, person, 44, W - x - P);
      body += textPath(hf, person, ps, x, P + 50, ink);
      if (role) body += textPath(bf, role, fit(bf, role, 26, W - x - P), x, P + 94, accent);
      body += contactBlock(x, H - P - (contacts.length - 1) * 50, W - x - P, soft, accent, 24, 50);
    } else if (c.template === "minimal") {
      const ps = fit(hf, person, 50, W - P * 2);
      const top = contacts.length ? 170 : 230;
      body += textPath(hf, person, ps, W / 2, top, ink, { align: "center" });
      if (role || biz) {
        const line = [role, biz].filter(Boolean).join(" · ");
        body += textPath(bf, line, fit(bf, line, 26, W - P * 2), W / 2, top + 50, soft, { align: "center" });
      }
      body += `<rect x="${W / 2 - 40}" y="${top + 84}" width="80" height="5" rx="2.5" fill="${accent}"/>`;
      body += contactBlock(W / 2, top + 150, W - P * 2, soft, accent, 23, 42, "center");
    } else if (c.template === "bold") {
      const T = Math.round(H * 0.46);
      body += rect(0, 0, W, T, accent);
      body += markAt(P, (T - 92) / 2, 92, onAccent, accent);
      const bs = fit(hf, biz, 44, W - P * 2 - 120);
      body += textPath(hf, biz, bs, P + 116, T / 2 + capHeight(hf, bs) / 2, onAccent);
      const ps = fit(hf, person, 36, W * 0.46);
      body += textPath(hf, person, ps, P, T + 80, ink);
      if (role) body += textPath(bf, role, fit(bf, role, 24, W * 0.44), P, T + 120, accent);
      body += contactBlock(W * 0.52, T + 64, W * 0.48 - P, soft, accent, 22, 44);
    } else {
      // stripe
      const S = 22;
      body += rect(0, H - S, W, S, accent);
      body += markAt(W - P - 90, P, 90, accent, onAccent);
      const ps = fit(hf, person, 46, W - P * 2 - 120);
      body += textPath(hf, person, ps, P, P + 46, ink);
      if (role) body += textPath(bf, role, fit(bf, role, 26, W - P * 2 - 120), P, P + 90, accent);
      if (biz) body += textPath(hf, biz, fit(hf, biz, 28, W - P * 2 - 120), P, P + 146, soft);
      body += contactBlock(P, H - S - P - (contacts.length - 1) * 46 + 6, W - P * 2, soft, accent, 23, 46);
    }
  }
  const vw = W + b * 2, vh = H + b * 2;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${vw}" height="${vh}" viewBox="${-b} ${-b} ${vw} ${vh}">${body}</svg>`;
  return { svg, width: vw, height: vh };
}

/** An A4 sheet (210 × 297 mm) of ten cards with crop marks, for printing at home or a print shop. */
export function renderSheet(card: Side, size: CardSize): Side {
  const W = 2100, H = 2970;
  const { w, h } = CARD_SIZES[size];
  const cols = 2, rows = 5;
  const ox = (W - cols * w) / 2, oy = (H - rows * h) / 2;
  const inner = card.svg.replace(/^<svg[^>]*>/, "").replace(/<\/svg>$/, "");
  let body = `<rect width="${W}" height="${H}" fill="#ffffff"/>`;
  for (let r = 0; r < rows; r++) for (let cI = 0; cI < cols; cI++) {
    const x = ox + cI * w, y = oy + r * h;
    body += `<svg x="${x}" y="${y}" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" overflow="hidden">${inner}</svg>`;
  }
  const mark = (x1: number, y1: number, x2: number, y2: number) => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#000" stroke-width="2"/>`;
  for (let cI = 0; cI <= cols; cI++) { const x = ox + cI * w; body += mark(x, oy - 60, x, oy - 15) + mark(x, oy + rows * h + 15, x, oy + rows * h + 60); }
  for (let r = 0; r <= rows; r++) { const y = oy + r * h; body += mark(ox - 60, y, ox - 15, y) + mark(ox + cols * w + 15, y, ox + cols * w + 60, y); }
  return { svg: `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${body}</svg>`, width: W, height: H };
}
