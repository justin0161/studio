// QR Codes: designs QR codes for a website (or anything else) and keeps the ones you save.
// Everything here is pure, so the same code draws the preview, the downloads and the tests.
import QRCode from "qrcode";

export const QR_KINDS = {
  page: "A page on this website",
  url: "Any web link",
  text: "Plain text",
  email: "Email",
  phone: "Phone call",
  sms: "Text message",
  wifi: "Wi-Fi network",
  vcard: "Contact card",
} as const;
export type QrKind = keyof typeof QR_KINDS;

export type QrDots = "square" | "rounded" | "soft" | "dots";
export type QrEyes = "square" | "rounded" | "circle";
export type QrLevel = "L" | "M" | "Q" | "H";

export type QrStyle = {
  fg: string;
  /** Second colour for a gradient, or "" for a solid colour. */
  fg2: string;
  /** Colour of the three corner squares. */
  eye: string;
  /** Background colour, or "transparent". */
  bg: string;
  dots: QrDots;
  eyes: QrEyes;
  level: QrLevel;
  /** Quiet zone around the code, in modules. */
  margin: number;
  /** A small logo in the middle (a data URL), or "". */
  logo: string;
  /** Short call to action under the code, such as "Scan to book". */
  caption: string;
};

export type QrCode = { id: string; name: string; kind: QrKind; fields: Record<string, string>; style: QrStyle; created: string };
export type QrSettings = { codes: QrCode[] };

export const MAX_CODES = 30;
export const MAX_LOGO = 30_000;
/** Saved settings must stay under the database's size limit for app settings. */
export const MAX_SETTINGS_BYTES = 190_000;

export const defaultStyle = (fg = "#111111"): QrStyle => ({
  fg, fg2: "", eye: fg, bg: "#ffffff", dots: "rounded", eyes: "rounded", level: "M", margin: 4, logo: "", caption: "",
});

export const PRESETS: { name: string; style: Partial<QrStyle> }[] = [
  { name: "Classic", style: { fg: "#111111", fg2: "", eye: "#111111", bg: "#ffffff", dots: "square", eyes: "square" } },
  { name: "Soft", style: { fg: "#1f2937", fg2: "", eye: "#1f2937", bg: "#ffffff", dots: "rounded", eyes: "rounded" } },
  { name: "Violet", style: { fg: "#5b21b6", fg2: "#db2777", eye: "#4c1d95", bg: "#ffffff", dots: "dots", eyes: "circle" } },
  { name: "Ocean", style: { fg: "#0c4a6e", fg2: "#0891b2", eye: "#0c4a6e", bg: "#f0f9ff", dots: "soft", eyes: "rounded" } },
  { name: "Forest", style: { fg: "#14532d", fg2: "#15803d", eye: "#14532d", bg: "#f7fee7", dots: "rounded", eyes: "rounded" } },
  { name: "Sunset", style: { fg: "#9a3412", fg2: "#be123c", eye: "#7c2d12", bg: "#fff7ed", dots: "dots", eyes: "rounded" } },
];

const HEX = /^#[0-9a-f]{6}$/i;
const str = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");
const color = (v: unknown, d: string) => (typeof v === "string" && HEX.test(v) ? v.toLowerCase() : d);
const pick = <T extends string>(v: unknown, list: readonly T[], d: T): T => (list.includes(v as T) ? (v as T) : d);

export const FIELD_LIMITS: Record<string, number> = {
  url: 1000, page: 200, text: 1000, to: 200, subject: 200, body: 800, phone: 40, message: 600,
  ssid: 32, password: 63, security: 10, hidden: 5, first: 60, last: 60, org: 100, title: 100, email: 200, website: 300, address: 300, note: 300,
};

export function normalizeStyle(raw: unknown): QrStyle {
  const o = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const d = defaultStyle();
  const fg = color(o.fg, d.fg);
  const logo = typeof o.logo === "string" && /^data:image\/(png|jpeg|webp);base64,[a-z0-9+/=]+$/i.test(o.logo) && o.logo.length <= MAX_LOGO ? o.logo : "";
  const margin = Number(o.margin);
  return {
    fg,
    fg2: o.fg2 === "" ? "" : color(o.fg2, ""),
    eye: color(o.eye, fg),
    bg: o.bg === "transparent" ? "transparent" : color(o.bg, d.bg),
    dots: pick(o.dots, ["square", "rounded", "soft", "dots"] as const, d.dots),
    eyes: pick(o.eyes, ["square", "rounded", "circle"] as const, d.eyes),
    // A logo covers part of the code, so it always gets the strongest error correction.
    level: logo ? "H" : pick(o.level, ["L", "M", "Q", "H"] as const, d.level),
    margin: Number.isFinite(margin) ? Math.min(8, Math.max(2, Math.round(margin))) : d.margin,
    logo,
    caption: str(o.caption, 40),
  };
}

export function normalizeQr(raw: unknown): QrSettings {
  const o = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const list = Array.isArray(o.codes) ? o.codes : [];
  const seen = new Set<string>();
  const codes: QrCode[] = [];
  for (const c of list.slice(0, MAX_CODES)) {
    if (!c || typeof c !== "object") continue;
    const x = c as Record<string, unknown>;
    const id = str(x.id, 40);
    if (!/^[a-z0-9-]{4,40}$/i.test(id) || seen.has(id)) continue;
    seen.add(id);
    const fieldsIn = (x.fields && typeof x.fields === "object" ? x.fields : {}) as Record<string, unknown>;
    const fields: Record<string, string> = {};
    for (const [k, max] of Object.entries(FIELD_LIMITS)) {
      const v = typeof fieldsIn[k] === "string" ? (fieldsIn[k] as string).slice(0, max) : "";
      if (v) fields[k] = v;
    }
    const created = typeof x.created === "string" && !Number.isNaN(Date.parse(x.created)) ? new Date(x.created).toISOString() : new Date(0).toISOString();
    codes.push({ id, name: str(x.name, 60) || "QR code", kind: pick(x.kind, Object.keys(QR_KINDS) as QrKind[], "url"), fields, style: normalizeStyle(x.style), created });
  }
  // Logos make settings big. Drop the oldest logos rather than failing to save at all.
  let size = JSON.stringify({ codes }).length;
  for (let i = codes.length - 1; i >= 0 && size > MAX_SETTINGS_BYTES; i--) {
    if (codes[i].style.logo) { size -= codes[i].style.logo.length; codes[i] = { ...codes[i], style: { ...codes[i].style, logo: "" } }; }
  }
  return { codes };
}

// ---------- What the code says ----------

/** Escapes text for Wi-Fi codes (the format used by phone cameras). */
const wifiEsc = (s: string) => s.replace(/([\\;,:"])/g, "\\$1");
/** Escapes text for vCard 3.0 fields. */
const vcEsc = (s: string) => s.replace(/\\/g, "\\\\").replace(/\n/g, "\\n").replace(/([,;])/g, "\\$1");

/** Adds https:// to a web address that has no scheme, and refuses anything that isn't a web link. */
export function webLink(raw: string): string | null {
  const v = raw.trim();
  if (!v) return null;
  const withScheme = /^[a-z][a-z0-9+.-]*:/i.test(v) ? v : `https://${v}`;
  try {
    const u = new URL(withScheme);
    if (u.protocol !== "https:" && u.protocol !== "http:") return null;
    if (!u.hostname.includes(".") && u.hostname !== "localhost") return null;
    return u.toString();
  } catch { return null; }
}

/** The text a code holds, or an error to show while something required is missing. */
export function qrPayload(kind: QrKind, f: Record<string, string>, siteBase = ""): { text: string } | { error: string } {
  const v = (k: string) => (f[k] ?? "").trim();
  switch (kind) {
    case "page": {
      if (!siteBase) return { error: "Publish your website to make codes for its pages." };
      const slug = v("page").replace(/^\/+/, "");
      return { text: slug ? `${siteBase}/${slug}` : siteBase };
    }
    case "url": {
      if (!v("url")) return { error: "Add the web address." };
      const link = webLink(v("url"));
      return link ? { text: link } : { error: "That doesn't look like a web address. Try something like example.com/menu." };
    }
    case "text":
      return v("text") ? { text: f.text.trim() } : { error: "Add the text to show." };
    case "email": {
      const to = v("to");
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(to)) return { error: "Add a valid email address." };
      const q = [v("subject") && `subject=${encodeURIComponent(v("subject"))}`, v("body") && `body=${encodeURIComponent(v("body"))}`].filter(Boolean).join("&");
      return { text: `mailto:${to}${q ? `?${q}` : ""}` };
    }
    case "phone": {
      const n = v("phone").replace(/[^\d+]/g, "");
      return n.replace(/\D/g, "").length >= 5 ? { text: `tel:${n}` } : { error: "Add a phone number." };
    }
    case "sms": {
      const n = v("phone").replace(/[^\d+]/g, "");
      if (n.replace(/\D/g, "").length < 5) return { error: "Add the number to text." };
      return { text: `SMSTO:${n}:${v("message")}` };
    }
    case "wifi": {
      const ssid = f.ssid ?? "";
      if (!ssid.trim()) return { error: "Add the network name." };
      const sec = pick(v("security"), ["WPA", "WEP", "nopass"] as const, "WPA");
      if (sec !== "nopass" && !(f.password ?? "")) return { error: "Add the Wi-Fi password, or choose \"No password\"." };
      return { text: `WIFI:T:${sec};S:${wifiEsc(ssid)};${sec === "nopass" ? "" : `P:${wifiEsc(f.password ?? "")};`}${v("hidden") === "yes" ? "H:true;" : ""};` };
    }
    case "vcard": {
      if (!v("first") && !v("last") && !v("org")) return { error: "Add a name or a business name." };
      const fn = [v("first"), v("last")].filter(Boolean).join(" ") || v("org");
      const lines = [
        "BEGIN:VCARD", "VERSION:3.0",
        `N:${vcEsc(v("last"))};${vcEsc(v("first"))};;;`,
        `FN:${vcEsc(fn)}`,
        v("org") && `ORG:${vcEsc(v("org"))}`,
        v("title") && `TITLE:${vcEsc(v("title"))}`,
        v("phone") && `TEL;TYPE=CELL:${v("phone").replace(/[^\d+ ]/g, "")}`,
        v("email") && `EMAIL:${vcEsc(v("email"))}`,
        v("website") && `URL:${vcEsc(webLink(v("website")) ?? v("website"))}`,
        v("address") && `ADR;TYPE=WORK:;;${vcEsc(v("address"))};;;;`,
        v("note") && `NOTE:${vcEsc(v("note"))}`,
        "END:VCARD",
      ].filter(Boolean);
      return { text: lines.join("\r\n") };
    }
  }
}

// ---------- Drawing ----------

export type QrMatrix = { size: number; dark: (x: number, y: number) => boolean };

/** Works out the QR modules. Throws a friendly error when the content is too long for one code. */
export function qrMatrix(text: string, level: QrLevel): QrMatrix {
  try {
    const q = QRCode.create(text, { errorCorrectionLevel: level });
    const { size, data } = q.modules;
    return { size, dark: (x, y) => x >= 0 && y >= 0 && x < size && y < size && Boolean(data[y * size + x]) };
  } catch {
    throw new Error("That's too much to fit in one QR code. Try making it shorter.");
  }
}

const n = (v: number) => Number(v.toFixed(3)).toString();
const xmlEsc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

function roundRect(x: number, y: number, w: number, h: number, r: number) {
  r = Math.min(r, w / 2, h / 2);
  return `M${n(x + r)} ${n(y)}H${n(x + w - r)}A${n(r)} ${n(r)} 0 0 1 ${n(x + w)} ${n(y + r)}V${n(y + h - r)}A${n(r)} ${n(r)} 0 0 1 ${n(x + w - r)} ${n(y + h)}H${n(x + r)}A${n(r)} ${n(r)} 0 0 1 ${n(x)} ${n(y + h - r)}V${n(y + r)}A${n(r)} ${n(r)} 0 0 1 ${n(x + r)} ${n(y)}Z`;
}
const circle = (cx: number, cy: number, r: number) => `M${n(cx - r)} ${n(cy)}a${n(r)} ${n(r)} 0 1 0 ${n(2 * r)} 0a${n(r)} ${n(r)} 0 1 0 ${n(-2 * r)} 0Z`;

/** A module whose corners round off only where nothing touches them, so neighbouring modules flow together. */
function fluid(dark: (x: number, y: number) => boolean, x: number, y: number, X: number, Y: number) {
  const t = dark(x, y - 1), r = dark(x + 1, y), b = dark(x, y + 1), l = dark(x - 1, y);
  const R = 0.5;
  const tl = !t && !l ? R : 0, tr = !t && !r ? R : 0, br = !b && !r ? R : 0, bl = !b && !l ? R : 0;
  const arc = (rad: number, ex: number, ey: number) => (rad ? `A${rad} ${rad} 0 0 1 ${n(ex)} ${n(ey)}` : `L${n(ex)} ${n(ey)}`);
  return `M${n(X + tl)} ${Y}H${n(X + 1 - tr)}${arc(tr, X + 1, Y + tr)}V${n(Y + 1 - br)}${arc(br, X + 1 - br, Y + 1)}H${n(X + bl)}${arc(bl, X, Y + 1 - bl)}V${n(Y + tl)}${arc(tl, X + tl, Y)}Z`;
}

function eyePaths(style: QrStyle, ox: number, oy: number) {
  if (style.eyes === "circle") return { frame: `${circle(ox + 3.5, oy + 3.5, 3.5)}${circle(ox + 3.5, oy + 3.5, 2.5)}`, ball: circle(ox + 3.5, oy + 3.5, 1.5) };
  if (style.eyes === "rounded") return { frame: `${roundRect(ox, oy, 7, 7, 2.2)}${roundRect(ox + 1, oy + 1, 5, 5, 1.4)}`, ball: roundRect(ox + 2, oy + 2, 3, 3, 0.9) };
  return { frame: `M${ox} ${oy}h7v7h-7Z M${ox + 1} ${oy + 1}v5h5v-5Z`, ball: `M${ox + 2} ${oy + 2}h3v3h-3Z` };
}

/** Centres of the small alignment squares (version 2 and up), as the QR standard places them. */
export function alignmentCentres(size: number): [number, number][] {
  const version = (size - 17) / 4;
  if (version < 2) return [];
  const count = Math.floor(version / 7) + 2;
  const step = size === 145 ? 26 : Math.ceil((size - 13) / (2 * count - 2)) * 2;
  const pos = [size - 7];
  for (let i = 1; i < count - 1; i++) pos[i] = pos[i - 1] - step;
  pos.push(6);
  pos.reverse();
  const out: [number, number][] = [];
  for (const y of pos) for (const x of pos) {
    if ((x === 6 && y === 6) || (x === 6 && y === size - 7) || (x === size - 7 && y === 6)) continue;
    out.push([x, y]);
  }
  return out;
}

function alignPaths(style: QrStyle, cx: number, cy: number) {
  if (style.eyes === "circle") return { frame: `${circle(cx + 0.5, cy + 0.5, 2.5)}${circle(cx + 0.5, cy + 0.5, 1.5)}`, ball: circle(cx + 0.5, cy + 0.5, 0.6) };
  if (style.eyes === "rounded") return { frame: `${roundRect(cx - 2, cy - 2, 5, 5, 1.4)}${roundRect(cx - 1, cy - 1, 3, 3, 0.7)}`, ball: roundRect(cx, cy, 1, 1, 0.3) };
  return { frame: `M${cx - 2} ${cy - 2}h5v5h-5Z M${cx - 1} ${cy - 1}v3h3v-3Z`, ball: `M${cx} ${cy}h1v1h-1Z` };
}

/** The share of the code a logo covers, in modules, kept small enough for error correction to cope. */
export function logoBox(size: number) {
  let s = Math.round(size * 0.22);
  if (s % 2 !== size % 2) s += 1;
  return { start: (size - s) / 2, size: s };
}

/**
 * Draws the code as a standalone SVG document.
 * idPrefix keeps gradient ids unique when several codes are on one page.
 */
export function qrSvg(text: string, style: QrStyle, opts: { idPrefix?: string; px?: number } = {}): string {
  const m = qrMatrix(text, style.level);
  const N = m.size, M = style.margin;
  const W = N + M * 2;
  const capH = style.caption ? Math.max(4, W * 0.16) : 0;
  const H = W + capH;
  const id = (opts.idPrefix ?? "qr").replace(/[^a-z0-9-]/gi, "");
  // The corner squares and the small alignment squares are drawn as solid shapes, never as loose dots,
  // because scanners find the code by them.
  const aligns = alignmentCentres(N);
  const inEye = (x: number, y: number) => (x < 7 && y < 7) || (x >= N - 7 && y < 7) || (x < 7 && y >= N - 7)
    || aligns.some(([ax, ay]) => Math.abs(x - ax) <= 2 && Math.abs(y - ay) <= 2);
  const logo = style.logo ? logoBox(N) : null;
  const underLogo = (x: number, y: number) => !!logo && x >= logo.start - 0.5 && x < logo.start + logo.size + 0.5 && y >= logo.start - 0.5 && y < logo.start + logo.size + 0.5;

  const shown = (x: number, y: number) => m.dark(x, y) && !inEye(x, y) && !underLogo(x, y);
  let dots = "";
  for (let y = 0; y < N; y++) {
    for (let x = 0; x < N; x++) {
      if (!shown(x, y)) continue;
      const X = x + M, Y = y + M;
      if (style.dots === "square") dots += `M${X} ${Y}h1v1h-1Z`;
      else if (style.dots === "dots") dots += circle(X + 0.5, Y + 0.5, 0.45);
      else if (style.dots === "soft") dots += roundRect(X + 0.07, Y + 0.07, 0.86, 0.86, 0.28);
      else dots += fluid(shown, x, y, X, Y);
    }
  }
  const eyes = [
    ...[[0, 0], [N - 7, 0], [0, N - 7]].map(([ex, ey]) => eyePaths(style, ex + M, ey + M)),
    ...aligns.filter(([ax, ay]) => !underLogo(ax, ay)).map(([ax, ay]) => alignPaths(style, ax + M, ay + M)),
  ];
  const fill = style.fg2 ? `url(#${id}-g)` : style.fg;
  const px = opts.px;
  const parts = [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${n(W)} ${n(H)}"${px ? ` width="${px}" height="${Math.round((px * H) / W)}"` : ""} shape-rendering="geometricPrecision">`,
    style.fg2 ? `<defs><linearGradient id="${id}-g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${style.fg}"/><stop offset="1" stop-color="${style.fg2}"/></linearGradient></defs>` : "",
    style.bg !== "transparent" ? `<rect width="${n(W)}" height="${n(H)}" fill="${style.bg}"/>` : "",
    `<path fill="${fill}" d="${dots}"/>`,
    `<path fill="${style.eye}" fill-rule="evenodd" d="${eyes.map((e) => e.frame).join("")}"/>`,
    `<path fill="${style.eye}" d="${eyes.map((e) => e.ball).join("")}"/>`,
  ];
  if (logo) {
    const s = logo.size, x0 = logo.start + M;
    parts.push(`<rect x="${n(x0 - 0.3)}" y="${n(x0 - 0.3)}" width="${n(s + 0.6)}" height="${n(s + 0.6)}" rx="${n(s * 0.18)}" fill="${style.bg === "transparent" ? "#ffffff" : style.bg}"/>`);
    parts.push(`<image href="${style.logo}" x="${n(x0 + 0.4)}" y="${n(x0 + 0.4)}" width="${n(s - 0.8)}" height="${n(s - 0.8)}" preserveAspectRatio="xMidYMid meet"/>`);
  }
  if (style.caption) {
    parts.push(`<text x="${n(W / 2)}" y="${n(W + capH * 0.42)}" text-anchor="middle" dominant-baseline="middle" font-family="Inter, 'Segoe UI', Helvetica, Arial, sans-serif" font-weight="700" font-size="${n(Math.min(capH * 0.55, (W * 1.6) / Math.max(8, style.caption.length)))}" fill="${style.eye}">${xmlEsc(style.caption)}</text>`);
  }
  parts.push("</svg>");
  return parts.join("");
}

// ---------- Checks ----------

const lum = (hex: string) => {
  const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
};
export const contrast = (a: string, b: string) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };

/** Plain-English problems with a design that make codes hard for phone cameras to read. */
export function styleWarnings(style: QrStyle): string[] {
  const bg = style.bg === "transparent" ? "#ffffff" : style.bg;
  const out: string[] = [];
  const darkest = [style.fg, style.fg2, style.eye].filter(Boolean);
  if (darkest.some((c) => lum(c) > lum(bg))) out.push("The code is lighter than its background. Many phones can only read dark codes on a light background.");
  else if (darkest.some((c) => contrast(c, bg) < 4)) out.push("The colours are quite close together. Use a darker code or a lighter background so every phone can read it.");
  if (style.bg === "transparent") out.push("With a see-through background, print it on something light and plain.");
  return out;
}
