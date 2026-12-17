// Ziggy's designer: turns a piece of content into finished images and short videos in the
// browser, in the business's own colours, fonts and photos. Nothing is uploaded anywhere;
// the owner downloads the files and posts them themselves.
import type { BrandKit, SocialPiece } from "@/lib/employees/social";

export const SIZES = {
  post: { w: 1080, h: 1350 },
  carousel: { w: 1080, h: 1350 },
  story: { w: 1080, h: 1920 },
  reel: { w: 1080, h: 1920 },
} as const;

/* ------------------------------------------------------------------ fonts and photos */

const HEAD_FILE: Record<string, string> = {
  playfair: "playfair-display-700", fraunces: "playfair-display-700", lora: "playfair-display-700", cormorant: "dm-serif-display-400",
  "libre-baskerville": "dm-serif-display-400", newsreader: "dm-serif-display-400", "bodoni-moda": "dm-serif-display-400",
  "space-grotesk": "space-grotesk-700", syne: "space-grotesk-700", unbounded: "archivo-black-400", bricolage: "space-grotesk-700",
  outfit: "outfit-600", sora: "outfit-600", figtree: "poppins-700", "plus-jakarta": "poppins-700", manrope: "montserrat-800",
};
const fontsReady = new Map<string, Promise<string>>();

/** Loads a bundled font once and returns the family name to draw with. */
function loadFont(file: string): Promise<string> {
  let p = fontsReady.get(file);
  if (!p) {
    const family = `zig-${file}`;
    p = (async () => {
      try {
        const f = new FontFace(family, `url(/fonts/logo/${file}.woff)`);
        await f.load();
        document.fonts.add(f);
        return family;
      } catch { return "system-ui, sans-serif"; }
    })();
    fontsReady.set(file, p);
  }
  return p;
}

const photoCache = new Map<string, Promise<HTMLImageElement | null>>();
export function loadPhoto(src: string): Promise<HTMLImageElement | null> {
  if (!src) return Promise.resolve(null);
  let p = photoCache.get(src);
  if (!p) {
    p = new Promise((resolve) => {
      const img = new Image();
      img.crossOrigin = "anonymous";
      img.decoding = "async";
      img.onload = () => resolve(img);
      img.onerror = () => resolve(null);
      img.src = src;
    });
    photoCache.set(src, p);
  }
  return p;
}

export type Assets = { head: string; body: string; photos: (HTMLImageElement | null)[]; logo: HTMLImageElement | null };

export async function loadAssets(kit: BrandKit, indexes: number[]): Promise<Assets> {
  const [head, body, logo, ...photos] = await Promise.all([
    loadFont(HEAD_FILE[kit.headingFont] ?? "montserrat-800"),
    loadFont("inter-500"),
    loadPhoto(kit.logoUrl),
    ...[...new Set(indexes)].map((i) => loadPhoto(kit.photos[i] ?? "")),
  ]);
  const map: (HTMLImageElement | null)[] = [];
  [...new Set(indexes)].forEach((i, n) => { map[i] = photos[n] ?? null; });
  return { head, body, logo, photos: map };
}

/* ------------------------------------------------------------------ colour */

function rgb(hex: string) { const n = parseInt(hex.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
function lum(hex: string) {
  const [r, g, b] = rgb(hex).map((v) => { const c = v / 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
/** Readable text on a colour. */
export const inkOn = (hex: string) => (lum(hex) > 0.45 ? "#14121c" : "#ffffff");
const alpha = (hex: string, a: number) => { const [r, g, b] = rgb(hex); return `rgba(${r},${g},${b},${a})`; };
function shade(hex: string, amt: number) {
  const [r, g, b] = rgb(hex).map((v) => Math.max(0, Math.min(255, Math.round(amt < 0 ? v * (1 + amt) : v + (255 - v) * amt))));
  return `#${((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1)}`;
}

/* ------------------------------------------------------------------ drawing helpers */

type C = CanvasRenderingContext2D;

function cover(c: C, img: HTMLImageElement, x: number, y: number, w: number, h: number, zoom = 1, pan = 0) {
  const s = Math.max(w / img.naturalWidth, h / img.naturalHeight) * zoom;
  const iw = img.naturalWidth * s, ih = img.naturalHeight * s;
  c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip();
  c.drawImage(img, x + (w - iw) / 2 + pan * (iw - w) / 2, y + (h - ih) / 2, iw, ih);
  c.restore();
}

/** A brand gradient, used when there's no photo (or it couldn't load). */
function brandFill(c: C, k: BrandKit, x: number, y: number, w: number, h: number) {
  const g = c.createLinearGradient(x, y, x + w, y + h);
  g.addColorStop(0, shade(k.primary, 0.15)); g.addColorStop(1, shade(k.primary, -0.35));
  c.fillStyle = g; c.fillRect(x, y, w, h);
  c.save(); c.globalAlpha = 0.12; c.fillStyle = "#fff";
  c.beginPath(); c.arc(x + w * 0.85, y + h * 0.15, w * 0.35, 0, Math.PI * 2); c.fill();
  c.beginPath(); c.arc(x + w * 0.1, y + h * 0.9, w * 0.25, 0, Math.PI * 2); c.fill();
  c.restore();
}

function lines(c: C, text: string, maxW: number): string[] {
  const out: string[] = [];
  for (const para of text.split("\n")) {
    let cur = "";
    for (const word of para.split(/\s+/).filter(Boolean)) {
      const next = cur ? `${cur} ${word}` : word;
      if (c.measureText(next).width > maxW && cur) { out.push(cur); cur = word; } else cur = next;
    }
    if (cur) out.push(cur);
  }
  return out;
}

/** Writes text that shrinks until it fits the box. Returns the height used. */
function fitText(c: C, text: string, o: { x: number; y: number; w: number; maxH: number; size: number; min: number; font: string; color: string; lh?: number; align?: CanvasTextAlign; maxLines?: number; draw?: boolean }) {
  let size = o.size, ls: string[] = [];
  const lh = o.lh ?? 1.08;
  for (; size >= o.min; size -= 4) {
    c.font = `${size}px ${o.font}`;
    ls = lines(c, text, o.w);
    if (ls.length * size * lh <= o.maxH && (!o.maxLines || ls.length <= o.maxLines)) break;
  }
  size = Math.max(size, o.min);
  c.font = `${size}px ${o.font}`;
  if (o.maxLines && ls.length > o.maxLines) { ls = ls.slice(0, o.maxLines); ls[ls.length - 1] = ls[ls.length - 1].replace(/\s*\S*$/, "…"); }
  if (o.draw !== false) {
    c.fillStyle = o.color; c.textAlign = o.align ?? "left"; c.textBaseline = "top";
    const ax = o.align === "center" ? o.x + o.w / 2 : o.align === "right" ? o.x + o.w : o.x;
    ls.forEach((l, i) => c.fillText(l, ax, o.y + i * size * lh));
  }
  return ls.length * size * lh;
}

function pill(c: C, text: string, x: number, y: number, o: { bg: string; color: string; size: number; font: string; align?: "left" | "center" }) {
  c.font = `${o.size}px ${o.font}`;
  const w = c.measureText(text).width + o.size * 1.6, h = o.size * 2.1;
  const px = o.align === "center" ? x - w / 2 : x;
  c.fillStyle = o.bg; c.beginPath(); c.roundRect(px, y, w, h, h / 2); c.fill();
  c.fillStyle = o.color; c.textAlign = "center"; c.textBaseline = "middle";
  c.fillText(text, px + w / 2, y + h / 2 + 1);
  return { w, h };
}

/** The business's logo or name in a corner, so every image is recognisably theirs. */
function badge(c: C, k: BrandKit, a: Assets, x: number, y: number, light: boolean) {
  if (a.logo) {
    const h = 64, w = Math.min(260, (a.logo.naturalWidth / a.logo.naturalHeight) * h);
    c.fillStyle = "rgba(255,255,255,.92)"; c.beginPath(); c.roundRect(x, y, w + 28, h + 24, 18); c.fill();
    c.drawImage(a.logo, x + 14, y + 12, w, h);
    return;
  }
  pill(c, k.name.slice(0, 32), x, y, { bg: light ? "rgba(255,255,255,.9)" : alpha(k.primary, 0.95), color: light ? "#14121c" : inkOn(k.primary), size: 30, font: a.head });
}

/* ------------------------------------------------------------------ designs */

export type Design = "photo" | "split" | "bold";
export const DESIGNS: Design[] = ["photo", "split", "bold"];

type Frame = { w: number; h: number };

/** The main image for a post or story, or the cover of a carousel. */
export function drawCover(c: C, k: BrandKit, a: Assets, p: SocialPiece, design: Design, f: Frame) {
  const { w, h } = f, pad = 84;
  const img = a.photos[p.photo] ?? null;
  c.clearRect(0, 0, w, h);
  if (design === "photo") {
    if (img) cover(c, img, 0, 0, w, h); else brandFill(c, k, 0, 0, w, h);
    const g = c.createLinearGradient(0, h * 0.3, 0, h);
    g.addColorStop(0, "rgba(0,0,0,0)"); g.addColorStop(1, "rgba(0,0,0,.82)");
    c.fillStyle = g; c.fillRect(0, 0, w, h);
    badge(c, k, a, pad - 20, pad - 20, true);
    let y = h - pad;
    const ctaH = p.cta ? 74 : 0;
    y -= ctaH;
    if (p.cta) pill(c, p.cta, pad, y, { bg: k.primary, color: inkOn(k.primary), size: 34, font: a.head });
    const subH = p.sub ? fitText(c, p.sub, { x: pad, y: 0, w: w - pad * 2, maxH: 130, size: 40, min: 28, font: a.body, color: "#fff", lh: 1.3, maxLines: 3, draw: false }) : 0;
    y -= subH + (p.sub ? 32 : 0);
    if (p.sub) fitText(c, p.sub, { x: pad, y, w: w - pad * 2, maxH: 130, size: 40, min: 28, font: a.body, color: "rgba(255,255,255,.88)", lh: 1.3, maxLines: 3 });
    const hh = fitText(c, p.headline, { x: pad, y: 0, w: w - pad * 2, maxH: h * 0.34, size: 112, min: 56, font: a.head, color: "#fff", draw: false });
    fitText(c, p.headline, { x: pad, y: y - hh - 24, w: w - pad * 2, maxH: h * 0.34, size: 112, min: 56, font: a.head, color: "#fff" });
  } else if (design === "split") {
    const ph = Math.round(h * 0.56);
    if (img) cover(c, img, 0, 0, w, ph); else brandFill(c, k, 0, 0, w, ph);
    c.fillStyle = k.primary; c.fillRect(0, ph, w, h - ph);
    const ink = inkOn(k.primary);
    badge(c, k, a, pad - 20, pad - 20, true);
    let y = ph + 70;
    y += fitText(c, p.headline, { x: pad, y, w: w - pad * 2, maxH: (h - ph) * 0.5, size: 100, min: 52, font: a.head, color: ink }) + 26;
    if (p.sub) fitText(c, p.sub, { x: pad, y, w: w - pad * 2, maxH: 120, size: 38, min: 28, font: a.body, color: alpha(ink === "#ffffff" ? "#ffffff" : "#14121c", 0.85), lh: 1.3, maxLines: 2 });
    if (p.cta) pill(c, p.cta, pad, h - pad - 70, { bg: ink, color: k.primary, size: 32, font: a.head });
  } else {
    // Bold: brand colour, big words, the photo in a circle.
    c.fillStyle = k.primary; c.fillRect(0, 0, w, h);
    c.save(); c.globalAlpha = 0.1; c.fillStyle = inkOn(k.primary);
    for (let i = 0; i < 6; i++) { c.beginPath(); c.arc(w * 0.9, h * 0.08, 180 + i * 120, 0, Math.PI * 2); c.lineWidth = 3; c.strokeStyle = inkOn(k.primary); c.stroke(); }
    c.restore();
    const ink = inkOn(k.primary), r = Math.min(w, h) * 0.24;
    const cx = w - pad - r, cy = h - pad - r - (p.cta ? 40 : 0);
    c.save(); c.beginPath(); c.arc(cx, cy, r, 0, Math.PI * 2); c.closePath(); c.clip();
    if (img) cover(c, img, cx - r, cy - r, r * 2, r * 2); else brandFill(c, k, cx - r, cy - r, r * 2, r * 2);
    c.restore();
    c.lineWidth = 12; c.strokeStyle = ink; c.beginPath(); c.arc(cx, cy, r + 6, 0, Math.PI * 2); c.stroke();
    badge(c, k, a, pad - 20, pad - 20, ink !== "#ffffff");
    let y = pad + 150;
    y += fitText(c, p.headline, { x: pad, y, w: w - pad * 2, maxH: h * 0.38, size: 132, min: 64, font: a.head, color: ink, lh: 1.02 }) + 30;
    if (p.sub) fitText(c, p.sub, { x: pad, y, w: w * 0.58, maxH: 200, size: 40, min: 28, font: a.body, color: ink, lh: 1.3, maxLines: 4 });
    if (p.cta) pill(c, p.cta, pad, h - pad - 74, { bg: ink, color: k.primary, size: 34, font: a.head });
  }
}

/** One inside slide of a carousel. */
export function drawSlide(c: C, k: BrandKit, a: Assets, p: SocialPiece, i: number, f: Frame) {
  const { w, h } = f, pad = 96, total = p.slides.length;
  const s = p.slides[i];
  const last = i === total - 1;
  const bg = last ? k.primary : i % 2 ? k.surface : k.background;
  const ink = inkOn(bg);
  c.fillStyle = bg; c.fillRect(0, 0, w, h);
  c.fillStyle = k.primary; c.fillRect(0, 0, w, 14);
  // Slide number
  c.font = `220px ${a.head}`; c.fillStyle = last ? alpha("#ffffff", 0.14) : alpha(k.primary, 0.14); c.textAlign = "right"; c.textBaseline = "top";
  c.fillText(String(i + 1).padStart(2, "0"), w - pad + 20, pad - 30);
  let y = h * 0.3;
  y += fitText(c, s.title, { x: pad, y, w: w - pad * 2, maxH: h * 0.3, size: 96, min: 52, font: a.head, color: last ? inkOn(k.primary) : ink }) + 40;
  c.fillStyle = last ? inkOn(k.primary) : k.primary; c.fillRect(pad, y, 120, 10); y += 56;
  if (s.text) fitText(c, s.text, { x: pad, y, w: w - pad * 2, maxH: h * 0.32, size: 48, min: 30, font: a.body, color: last ? inkOn(k.primary) : alpha(ink === "#ffffff" ? "#ffffff" : "#14121c", 0.78), lh: 1.35 });
  // Dots and swipe hint
  const dot = 16, gap = 14, dw = total * dot + (total - 1) * gap;
  for (let d = 0; d < total; d++) {
    c.fillStyle = d === i ? (last ? inkOn(k.primary) : k.primary) : alpha(last ? "#ffffff" : ink === "#ffffff" ? "#ffffff" : "#14121c", 0.2);
    c.beginPath(); c.arc(w / 2 - dw / 2 + d * (dot + gap) + dot / 2, h - pad, dot / 2, 0, Math.PI * 2); c.fill();
  }
  c.font = `30px ${a.body}`; c.textBaseline = "middle"; c.textAlign = "left"; c.fillStyle = last ? inkOn(k.primary) : alpha(ink === "#ffffff" ? "#ffffff" : "#14121c", 0.55);
  c.fillText(k.name.slice(0, 40), pad, h - pad);
  if (!last) { c.textAlign = "right"; c.fillText("Swipe →", w - pad, h - pad); }
  else if (k.url) { c.textAlign = "right"; c.fillText(k.url.replace(/^https?:\/\//, "").slice(0, 40), w - pad, h - pad); }
}

/** Every image a piece needs: one for a post or story, all slides for a carousel. */
export function frameCount(p: SocialPiece) { return p.format === "carousel" ? p.slides.length : 1; }

export function drawFrame(c: C, k: BrandKit, a: Assets, p: SocialPiece, design: Design, index: number) {
  const f = SIZES[p.format];
  if (p.format === "carousel" && index > 0) drawSlide(c, k, a, p, index, f);
  else if (p.format === "carousel") drawCover(c, k, a, { ...p, headline: p.slides[0]?.title || p.headline, sub: p.slides[0]?.text || p.sub, cta: "Swipe →" }, design, f);
  else drawCover(c, k, a, p, design, f);
}

/* ------------------------------------------------------------------ video */

export const END_CARD = 2.5;
export function videoLength(p: SocialPiece) { return p.scenes.reduce((s, x) => s + x.seconds, 0) + END_CARD; }
const ease = (t: number) => 1 - (1 - Math.min(1, Math.max(0, t))) ** 3;

/** One frame of the short video at time t (seconds): photos with a slow zoom, words that pop in, a branded ending. */
export function drawVideoFrame(c: C, k: BrandKit, a: Assets, p: SocialPiece, t: number, photoOrder: number[]) {
  const { w, h } = SIZES.reel, pad = 90, total = videoLength(p);
  let start = 0, idx = p.scenes.length;
  for (let i = 0; i < p.scenes.length; i++) { if (t < start + p.scenes[i].seconds) { idx = i; break; } start += p.scenes[i].seconds; }
  c.clearRect(0, 0, w, h);

  if (idx < p.scenes.length) {
    const sc = p.scenes[idx], local = t - start, prog = local / sc.seconds;
    const img = a.photos[photoOrder[idx % photoOrder.length]] ?? null;
    if (img) cover(c, img, 0, 0, w, h, 1.04 + prog * 0.12, idx % 2 ? 0.3 - prog * 0.6 : -0.3 + prog * 0.6);
    else brandFill(c, k, 0, 0, w, h);
    const g = c.createLinearGradient(0, h * 0.25, 0, h);
    g.addColorStop(0, "rgba(0,0,0,.05)"); g.addColorStop(1, "rgba(0,0,0,.75)");
    c.fillStyle = g; c.fillRect(0, 0, w, h);
    // Flash between scenes
    if (local < 0.18 && idx > 0) { c.fillStyle = `rgba(255,255,255,${0.5 * (1 - local / 0.18)})`; c.fillRect(0, 0, w, h); }
    // Words pop in one at a time
    const words = sc.text.split(/\s+/).filter(Boolean);
    c.font = `104px ${a.head}`;
    const ls = lines(c, sc.text, w - pad * 2);
    let size = 104;
    while (ls.length * size * 1.1 > h * 0.4 && size > 60) { size -= 6; c.font = `${size}px ${a.head}`; ls.splice(0, ls.length, ...lines(c, sc.text, w - pad * 2)); }
    const blockH = ls.length * size * 1.1;
    let y = h * 0.62 - blockH / 2, n = 0;
    c.textBaseline = "top"; c.textAlign = "left";
    for (const l of ls) {
      let x = pad;
      for (const word of l.split(" ")) {
        const appear = ease((local - n * 0.12) / 0.35);
        const ww = c.measureText(word + " ").width;
        if (appear > 0) {
          c.save(); c.globalAlpha = appear; c.translate(0, (1 - appear) * 40);
          if (n === 0) { c.fillStyle = k.primary; c.fillRect(x - 12, y - 4, c.measureText(word).width + 24, size * 1.08); c.fillStyle = inkOn(k.primary); }
          else c.fillStyle = "#fff";
          c.shadowColor = "rgba(0,0,0,.35)"; c.shadowBlur = n === 0 ? 0 : 18;
          c.fillText(word, x, y); c.restore();
        }
        x += ww; n++;
      }
      y += size * 1.1;
    }
    void words;
    badge(c, k, a, pad - 30, 150, true);
  } else {
    // Branded ending
    const local = t - start;
    c.fillStyle = k.primary; c.fillRect(0, 0, w, h);
    const ink = inkOn(k.primary), e = ease(local / 0.6);
    c.save(); c.globalAlpha = 0.12; c.strokeStyle = ink; c.lineWidth = 4;
    for (let i = 0; i < 5; i++) { c.beginPath(); c.arc(w / 2, h * 0.45, (200 + i * 140) * (0.8 + e * 0.2), 0, Math.PI * 2); c.stroke(); }
    c.restore();
    c.save(); c.globalAlpha = e; c.translate(0, (1 - e) * 50);
    if (a.logo) {
      const lh = 180, lw = Math.min(600, (a.logo.naturalWidth / a.logo.naturalHeight) * lh);
      c.fillStyle = "#fff"; c.beginPath(); c.roundRect(w / 2 - lw / 2 - 40, h * 0.3 - 40, lw + 80, lh + 80, 40); c.fill();
      c.drawImage(a.logo, w / 2 - lw / 2, h * 0.3, lw, lh);
    }
    fitText(c, k.name, { x: pad, y: h * 0.45, w: w - pad * 2, maxH: 260, size: 120, min: 60, font: a.head, color: ink, align: "center" });
    if (p.cta) pill(c, p.cta, w / 2, h * 0.62, { bg: ink, color: k.primary, size: 46, font: a.head, align: "center" });
    if (k.url) { c.font = `38px ${a.body}`; c.fillStyle = ink; c.textAlign = "center"; c.textBaseline = "top"; c.fillText(k.url.replace(/^https?:\/\//, "").slice(0, 44), w / 2, h * 0.74); }
    c.restore();
  }
  // Progress bar
  c.fillStyle = "rgba(255,255,255,.3)"; c.fillRect(pad, 70, w - pad * 2, 8);
  c.fillStyle = "#fff"; c.fillRect(pad, 70, (w - pad * 2) * Math.min(1, t / total), 8);
}

export function videoPhotos(p: SocialPiece, kit: BrandKit): number[] {
  const n = kit.photos.length;
  if (!n) return [0];
  return p.scenes.map((_, i) => (p.photo + i) % n);
}

/** The best video type this browser can record: MP4 where possible (posts everywhere), otherwise WebM. */
export function videoType(): { mime: string; ext: "mp4" | "webm" } | null {
  if (typeof MediaRecorder === "undefined") return null;
  for (const mime of ["video/mp4;codecs=avc1.42E01E", "video/mp4;codecs=avc1", "video/mp4"]) if (MediaRecorder.isTypeSupported(mime)) return { mime, ext: "mp4" };
  for (const mime of ["video/webm;codecs=vp9", "video/webm;codecs=vp8", "video/webm"]) if (MediaRecorder.isTypeSupported(mime)) return { mime, ext: "webm" };
  return null;
}

/** Records the video in real time on a hidden canvas. */
export async function recordVideo(k: BrandKit, a: Assets, p: SocialPiece, onProgress: (n: number) => void): Promise<{ blob: Blob; ext: string }> {
  const type = videoType();
  if (!type) throw new Error("This browser can't make videos. Try Chrome, Edge or Safari on a computer.");
  const canvas = document.createElement("canvas");
  canvas.width = SIZES.reel.w; canvas.height = SIZES.reel.h;
  const c = canvas.getContext("2d")!;
  const order = videoPhotos(p, k);
  drawVideoFrame(c, k, a, p, 0, order);
  const stream = canvas.captureStream(30);
  const rec = new MediaRecorder(stream, { mimeType: type.mime, videoBitsPerSecond: 8_000_000 });
  const chunks: Blob[] = [];
  rec.ondataavailable = (e) => { if (e.data.size) chunks.push(e.data); };
  const done = new Promise<void>((r) => { rec.onstop = () => r(); });
  const total = videoLength(p);
  rec.start(250);
  const t0 = performance.now();
  await new Promise<void>((resolve) => {
    const tick = () => {
      const t = (performance.now() - t0) / 1000;
      drawVideoFrame(c, k, a, p, Math.min(t, total), order);
      onProgress(Math.min(1, t / total));
      if (t >= total) { resolve(); return; }
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });
  rec.stop();
  await done;
  stream.getTracks().forEach((tr) => tr.stop());
  return { blob: new Blob(chunks, { type: type.mime.split(";")[0] }), ext: type.ext };
}

/* ------------------------------------------------------------------ files */

export function canvasBlob(canvas: HTMLCanvasElement, type = "image/png", q?: number): Promise<Blob> {
  return new Promise((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("Couldn't make the image."))), type, q));
}

export async function renderPng(k: BrandKit, a: Assets, p: SocialPiece, design: Design, index: number): Promise<Blob> {
  const f = SIZES[p.format === "reel" ? "story" : p.format];
  const canvas = document.createElement("canvas");
  canvas.width = f.w; canvas.height = f.h;
  const c = canvas.getContext("2d")!;
  if (p.format === "reel") drawCover(c, k, a, p, design, f); // the video's cover image
  else drawFrame(c, k, a, p, design, index);
  return canvasBlob(canvas);
}

export function saveBlob(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url; link.download = name;
  document.body.appendChild(link); link.click(); link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

export const fileSlug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40) || "post";

/** The design a piece uses: the owner's pick, or the default for its place in the week. */
export function designOf(p: SocialPiece, index: number): Design {
  return DESIGNS[typeof p.design === "number" ? p.design : index % DESIGNS.length] ?? DESIGNS[0];
}

/** Everything needed to post a piece: the images (one per slide), or the video for a reel. */
export async function pieceFiles(kit: BrandKit, p: SocialPiece, design: Design, name: string, onProgress: (n: number) => void = () => {}): Promise<File[]> {
  if (p.video) return [await ownVideoFile(p.video, name)];
  const isVideo = p.format === "reel";
  const a = await loadAssets(kit, [p.photo, ...(isVideo ? videoPhotos(p, kit) : [])]);
  if (isVideo) {
    const { blob, ext } = await recordVideo(kit, a, p, onProgress);
    return [new File([blob], `${name}.${ext}`, { type: blob.type || `video/${ext}` })];
  }
  const n = frameCount(p), out: File[] = [];
  for (let i = 0; i < n; i++) {
    const blob = await renderPng(kit, a, p, design, i);
    out.push(new File([blob], `${name}${n > 1 ? `-${i + 1}` : ""}.png`, { type: "image/png" }));
  }
  return out;
}

/** The owner's own video, as a file ready to share or save. */
export async function ownVideoFile(url: string, name: string): Promise<File> {
  const res = await fetch(url);
  if (!res.ok) throw new Error("Couldn't load your video. Check your connection and try again.");
  const blob = await res.blob();
  const ext = blob.type.includes("quicktime") ? "mov" : blob.type.includes("webm") ? "webm" : "mp4";
  return new File([blob], `${name}.${ext}`, { type: blob.type || "video/mp4" });
}
