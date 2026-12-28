// Draws Ziggy's posts at any platform size, in the business's own colours, fonts and photos.
// Everything happens in the browser; the owner saves the finished images and posts them.
import type { BrandKit } from "@/lib/employees/social";
import type { MadeFrame, MadeStyle } from "@/lib/social/maker";
import type { SocialSize } from "@/lib/social/sizes";
import { canvasBlob, inkOn, type Assets } from "./render";

type C = CanvasRenderingContext2D;
type Box = { x: number; y: number; w: number; h: number };

const font = (family: string, px: number, weight = 700) => `${weight} ${Math.round(px)}px ${family.startsWith("zig-") ? `"${family}"` : family}`;

function rgb(hex: string) { const n = parseInt(hex.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
const alpha = (hex: string, a: number) => { const [r, g, b] = rgb(hex); return `rgba(${r},${g},${b},${a})`; };
function lum(hex: string) { const [r, g, b] = rgb(hex).map((v) => { const s = v / 255; return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; }

function wrap(c: C, text: string, maxW: number): string[] {
  const out: string[] = [];
  for (const para of text.split("\n")) {
    let line = "";
    for (const word of para.split(/\s+/).filter(Boolean)) {
      const next = line ? `${line} ${word}` : word;
      if (c.measureText(next).width <= maxW || !line) line = next;
      else { out.push(line); line = word; }
    }
    if (line) out.push(line);
  }
  return out;
}

/** The biggest size (from start down to min) at which the text fits the box. */
function fit(c: C, text: string, family: string, weight: number, maxW: number, maxH: number, start: number, min: number, lh: number, maxLines = 6) {
  let size = start;
  for (; size > min; size -= Math.max(1, size * 0.04)) {
    c.font = font(family, size, weight);
    const ls = wrap(c, text, maxW);
    if (ls.length <= maxLines && ls.length * size * lh <= maxH && ls.every((l) => c.measureText(l).width <= maxW)) return { size, lines: ls };
  }
  c.font = font(family, min, weight);
  let ls = wrap(c, text, maxW);
  const room = Math.max(1, Math.min(maxLines, Math.floor(maxH / (min * lh))));
  if (ls.length > room) { ls = ls.slice(0, room); ls[room - 1] = ls[room - 1].replace(/\s*\S*$/, "…"); }
  return { size: min, lines: ls };
}

function roundRect(c: C, x: number, y: number, w: number, h: number, r: number) {
  c.beginPath();
  c.roundRect(x, y, w, h, Math.min(r, w / 2, h / 2));
}

function cover(c: C, img: HTMLImageElement, b: Box) {
  const s = Math.max(b.w / img.width, b.h / img.height);
  const w = img.width * s, h = img.height * s;
  c.save();
  c.beginPath(); c.rect(b.x, b.y, b.w, b.h); c.clip();
  c.drawImage(img, b.x + (b.w - w) / 2, b.y + (b.h - h) / 2, w, h);
  c.restore();
}

function photoIn(c: C, img: HTMLImageElement, b: Box, r: number) {
  c.save();
  roundRect(c, b.x, b.y, b.w, b.h, r);
  c.clip();
  cover(c, img, b);
  c.restore();
}

type Palette = { bg: string; ink: string; soft: string; accent: string; onAccent: string };

/** The words of a frame, laid out in a box: eyebrow, headline, body, then the button. */
function block(c: C, a: Assets, f: MadeFrame, b: Box, p: Palette, u: number, o: { align: "left" | "center"; anchor: "top" | "center" | "bottom"; head: number; number?: string }) {
  const eyeSize = Math.max(11, 31 * u), bodySize = Math.max(11, 39 * u), ctaH = Math.max(18, 86 * u), gap = Math.max(4, 28 * u);
  const parts: { h: number; draw: (y: number) => void }[] = [];
  const x = o.align === "center" ? b.x + b.w / 2 : b.x;
  c.textAlign = o.align;
  c.textBaseline = "alphabetic";

  if (o.number) {
    const ns = Math.max(18, 150 * u);
    parts.push({ h: ns * 0.82, draw: (y) => { c.font = font(a.head, ns, 800); c.fillStyle = p.accent; c.fillText(o.number!, x, y + ns * 0.78); } });
  }
  if (f.eyebrow) {
    parts.push({ h: eyeSize * 1.2, draw: (y) => {
      c.font = font(a.body, eyeSize, 600);
      c.fillStyle = p.accent === p.bg ? p.soft : p.accent;
      if ("letterSpacing" in c) (c as C & { letterSpacing: string }).letterSpacing = `${(eyeSize * 0.14).toFixed(1)}px`;
      c.fillText(f.eyebrow.toUpperCase(), x, y + eyeSize);
      if ("letterSpacing" in c) (c as C & { letterSpacing: string }).letterSpacing = "0px";
    } });
  }
  const bodyFit = f.body ? fit(c, f.body, a.body, 500, b.w, b.h * 0.28, bodySize, Math.max(10, bodySize * 0.7), 1.38, 4) : null;
  const fixed = parts.reduce((s, x) => s + x.h + gap, 0) + (bodyFit ? bodyFit.lines.length * bodyFit.size * 1.38 + gap : 0) + (f.cta ? ctaH + gap * 1.3 : 0);
  const head = fit(c, f.headline, a.head, 800, b.w, Math.max(20 * u, b.h - fixed), o.head, Math.max(12, o.head * 0.36), 1.06, 6);
  parts.push({ h: head.lines.length * head.size * 1.06, draw: (y) => {
    c.font = font(a.head, head.size, 800); c.fillStyle = p.ink;
    head.lines.forEach((l, i) => c.fillText(l, x, y + head.size * 0.88 + i * head.size * 1.06));
  } });
  if (bodyFit) {
    parts.push({ h: bodyFit.lines.length * bodyFit.size * 1.38, draw: (y) => {
      c.font = font(a.body, bodyFit.size, 500); c.fillStyle = p.soft;
      bodyFit.lines.forEach((l, i) => c.fillText(l, x, y + bodyFit.size * 1.02 + i * bodyFit.size * 1.38));
    } });
  }
  if (f.cta) {
    parts.push({ h: ctaH, draw: (y) => {
      const size = ctaH * 0.36;
      c.font = font(a.body, size, 700);
      const w = c.measureText(f.cta).width + ctaH * 0.9;
      const left = o.align === "center" ? x - w / 2 : x;
      roundRect(c, left, y + gap * 0.3, w, ctaH, ctaH / 2); c.fillStyle = p.accent; c.fill();
      c.fillStyle = p.onAccent; c.textAlign = "center";
      c.fillText(f.cta, left + w / 2, y + gap * 0.3 + ctaH / 2 + size * 0.36);
      c.textAlign = o.align;
    } });
  }
  const total = parts.reduce((s, x, i) => s + x.h + (i ? gap : 0), 0) + (f.cta ? gap * 0.3 : 0);
  let y = o.anchor === "top" ? b.y : o.anchor === "center" ? b.y + (b.h - total) / 2 : b.y + b.h - total;
  parts.forEach((part, i) => { if (i) y += gap; part.draw(y); y += part.h; });
}

function brandMark(c: C, a: Assets, k: BrandKit, x: number, y: number, u: number, color: string, align: "left" | "center" = "left") {
  const size = Math.max(10, 33 * u);
  c.font = font(a.head, size, 800);
  c.fillStyle = color; c.textAlign = align;
  c.fillText(k.name, x, y + size);
}

function counter(c: C, a: Assets, x: number, y: number, u: number, i: number, total: number, color: string) {
  const size = Math.max(10, 24 * u);
  c.font = font(a.body, size, 600); c.fillStyle = color; c.textAlign = "right";
  c.fillText(`${i + 1}/${total}`, x, y + size);
}

/** Draws one frame of a post onto a canvas already sized to the platform. */
export function drawMade(c: C, k: BrandKit, a: Assets, size: SocialSize, style: MadeStyle, f: MadeFrame, i: number, total: number, photo: HTMLImageElement | null) {
  const W = size.w, H = size.h, r = W / H;
  const u = Math.min(W, H) / 1080;
  const pad = Math.min(W, H) * 0.075;
  const sf = size.safe ?? { l: 0, t: 0, r: 0, b: 0 };
  const safe: Box = { x: Math.max(pad, W * sf.l), y: Math.max(pad, H * sf.t), w: 0, h: 0 };
  safe.w = W - safe.x - Math.max(pad, W * sf.r);
  safe.h = H - safe.y - Math.max(pad, H * sf.b);
  const shape = r < 0.86 ? "tall" : r <= 1.3 ? "square" : r <= 2.3 ? "wide" : "strip";
  const primary = k.primary;
  const onPrimary = inkOn(primary);
  c.clearRect(0, 0, W, H);
  c.textBaseline = "alphabetic";

  // A profile photo: the logo, or the initials, made to sit inside a circle.
  if (size.kind === "profile") {
    c.fillStyle = primary; c.fillRect(0, 0, W, H);
    if (a.logo) {
      const s = W * 0.58; const ratio = a.logo.width / a.logo.height;
      const w = ratio >= 1 ? s : s * ratio, h = ratio >= 1 ? s / ratio : s;
      c.fillStyle = "#ffffff"; c.beginPath(); c.arc(W / 2, H / 2, W * 0.4, 0, Math.PI * 2); c.fill();
      c.drawImage(a.logo, (W - w) / 2, (H - h) / 2, w, h);
    } else {
      const initials = k.name.split(/\s+/).filter((w) => /[A-Za-z0-9]/.test(w[0] ?? "")).slice(0, 2).map((w) => w[0].toUpperCase()).join("") || "M";
      c.font = font(a.head, W * (initials.length > 1 ? 0.36 : 0.46), 800);
      c.fillStyle = onPrimary; c.textAlign = "center"; c.textBaseline = "middle";
      c.fillText(initials, W / 2, H / 2 + W * 0.02);
    }
    return;
  }

  const head = size.kind === "cover" ? (shape === "strip" ? 210 * u : 150 * u) : shape === "tall" ? 118 * u : shape === "square" ? 104 * u : shape === "wide" ? 96 * u : 150 * u;
  const number = f.role === "point" && f.n ? String(f.n).padStart(2, "0") : undefined;
  const showCount = total > 1;
  const markH = Math.max(14, 28 * u) * 2.2;
  const usePhoto = style === "photo" && photo ? photo : null;
  const st: MadeStyle = style === "photo" && !photo ? "brand" : style;

  if (st === "photo" && usePhoto) {
    cover(c, usePhoto, { x: 0, y: 0, w: W, h: H });
    if (size.kind === "cover") { c.fillStyle = "rgba(8,8,12,.5)"; c.fillRect(0, 0, W, H); }
    else if (shape === "wide" || shape === "strip") {
      const g = c.createLinearGradient(0, 0, W, 0);
      g.addColorStop(0, "rgba(8,8,12,.8)"); g.addColorStop(0.55, "rgba(8,8,12,.45)"); g.addColorStop(1, "rgba(8,8,12,.06)");
      c.fillStyle = g; c.fillRect(0, 0, W, H);
    } else {
      const g = c.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, "rgba(8,8,12,.34)"); g.addColorStop(0.36, "rgba(8,8,12,.06)"); g.addColorStop(0.6, "rgba(8,8,12,.42)"); g.addColorStop(1, "rgba(8,8,12,.88)");
      c.fillStyle = g; c.fillRect(0, 0, W, H);
    }
    const p: Palette = { bg: "#000", ink: "#ffffff", soft: "rgba(255,255,255,.86)", accent: primary, onAccent: onPrimary };
    if (f.eyebrow && lum(primary) < 0.06) p.accent = "#ffffff", p.onAccent = "#111111";
    if (size.kind !== "cover") brandMark(c, a, k, safe.x, safe.y, u, "#ffffff");
    if (showCount) counter(c, a, safe.x + safe.w, safe.y, u, i, total, "rgba(255,255,255,.8)");
    const area: Box = shape === "wide" ? { x: safe.x, y: safe.y + markH, w: safe.w * 0.6, h: safe.h - markH } : size.kind === "cover" ? safe : { x: safe.x, y: safe.y + markH, w: safe.w, h: safe.h - markH };
    block(c, a, f, area, p, u, { align: size.kind === "cover" ? "center" : "left", anchor: size.kind === "cover" ? "center" : "bottom", head, number });
    return;
  }

  if (st === "bold") {
    const bg = lum(primary) < 0.03 ? "#15151b" : "#0f0f13";
    c.fillStyle = bg; c.fillRect(0, 0, W, H);
    // A thick bar of the brand colour along one edge.
    c.fillStyle = primary;
    if (shape === "tall" || shape === "square") c.fillRect(0, H - Math.max(6, 22 * u), W, Math.max(6, 22 * u));
    else c.fillRect(0, 0, Math.max(6, 22 * u), H);
    const accent = lum(primary) < 0.05 ? "#ffffff" : primary;
    const p: Palette = { bg, ink: "#ffffff", soft: "rgba(255,255,255,.72)", accent, onAccent: inkOn(accent) };
    if (size.kind !== "cover") brandMark(c, a, k, safe.x, safe.y, u, "rgba(255,255,255,.92)");
    if (showCount) counter(c, a, safe.x + safe.w, safe.y, u, i, total, "rgba(255,255,255,.6)");
    const area: Box = size.kind === "cover" ? safe : { x: safe.x, y: safe.y + markH, w: shape === "wide" ? safe.w * 0.78 : safe.w, h: safe.h - markH };
    block(c, a, f, area, p, u, { align: size.kind === "cover" ? "center" : "left", anchor: size.kind === "cover" ? "center" : f.role === "point" ? "center" : "bottom", head: size.kind === "cover" ? head : head * 1.5, number });
    return;
  }

  // Brand and Clean: a solid background with the photo set into the layout.
  const clean = st === "clean";
  const bg = clean ? (lum(k.background) > 0.6 ? k.background : "#fafaf8") : primary;
  const ink = clean ? (lum(bg) > 0.45 ? (lum(k.text) < 0.2 ? k.text : "#141418") : "#ffffff") : onPrimary;
  const accent = clean ? (lum(primary) > 0.7 ? "#141418" : primary) : (onPrimary === "#ffffff" ? "#ffffff" : "#141418");
  const p: Palette = { bg, ink, soft: alpha(ink === "#ffffff" ? "#ffffff" : "#141418", ink === "#ffffff" ? 0.8 : 0.66), accent, onAccent: clean ? inkOn(accent) : primary };
  c.fillStyle = bg; c.fillRect(0, 0, W, H);

  const withPhoto = photo && f.role !== "point" && size.kind !== "cover";
  let area: Box = { x: safe.x, y: safe.y + markH, w: safe.w, h: safe.h - markH };
  if (withPhoto && photo) {
    if (shape === "tall") {
      const ph = H * (size.kind === "story" ? 0.5 : 0.52);
      if (clean) cover(c, photo, { x: 0, y: 0, w: W, h: ph });
      else photoIn(c, photo, { x: safe.x, y: safe.y + markH, w: safe.w, h: ph - safe.y - markH }, 36 * u);
      area = { x: safe.x, y: ph + pad * 0.7, w: safe.w, h: safe.y + safe.h - ph - pad * 0.7 };
    } else if (shape === "square") {
      const pw = W * 0.46;
      if (clean) cover(c, photo, { x: W - pw, y: 0, w: pw, h: H });
      else photoIn(c, photo, { x: W - pw - pad * 0.6, y: pad * 0.6, w: pw, h: H - pad * 1.2 }, 36 * u);
      area = { x: safe.x, y: safe.y + markH, w: W - pw - safe.x - pad * (clean ? 0.9 : 1.4), h: safe.h - markH };
    } else {
      const pw = W * (shape === "strip" ? 0.32 : 0.44);
      if (clean) cover(c, photo, { x: W - pw, y: 0, w: pw, h: H });
      else photoIn(c, photo, { x: W - pw - pad * 0.5, y: pad * 0.5, w: pw, h: H - pad }, 28 * u);
      area = { x: safe.x, y: safe.y + (shape === "strip" ? 0 : markH), w: W - pw - safe.x - pad * 1.2, h: safe.h - (shape === "strip" ? 0 : markH) };
    }
  }
  const markColor = clean ? (withPhoto && shape === "tall" ? "#ffffff" : ink) : ink;
  if (size.kind !== "cover" && shape !== "strip") brandMark(c, a, k, safe.x, safe.y, u, markColor);
  if (showCount) counter(c, a, safe.x + safe.w, safe.y, u, i, total, withPhoto && clean && shape !== "tall" ? p.soft : p.soft);
  if (size.kind === "cover") area = safe;
  block(c, a, f, area, p, u, {
    align: size.kind === "cover" || (!withPhoto && f.role !== "point" && shape !== "strip") ? "center" : "left",
    anchor: size.kind === "cover" || !withPhoto ? "center" : shape === "tall" ? "top" : "center",
    head: withPhoto && shape !== "tall" ? head * 0.86 : head, number,
  });
}

/** One frame as a PNG at the platform's full size. */
export async function madePng(k: BrandKit, a: Assets, size: SocialSize, style: MadeStyle, f: MadeFrame, i: number, total: number, photo: HTMLImageElement | null) {
  const canvas = document.createElement("canvas");
  canvas.width = size.w; canvas.height = size.h;
  drawMade(canvas.getContext("2d")!, k, a, size, style, f, i, total, photo);
  return canvasBlob(canvas);
}
