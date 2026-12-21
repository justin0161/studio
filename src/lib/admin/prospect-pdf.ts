// Draws the prospect report as a branded A4 PDF. Runs in the browser (and in tests): the caller
// passes the fonts and avatar pictures as bytes, so nothing here fetches anything.
import { PDFDocument, PDFName, PDFString, rgb, type PDFFont, type PDFImage, type PDFPage, type RGB } from "pdf-lib";
import fontkit from "@pdf-lib/fontkit";
import { AREA_LABEL, quickWins, scoreWord, type Helper, type ProspectArea, type ProspectCheck, type ProspectReport } from "./prospect";

export type PdfAssets = {
  regular: ArrayBuffer | Uint8Array;
  bold: ArrayBuffer | Uint8Array;
  /** PNG bytes for "caspa" (Morgan) and each teammate, by member id. Missing ones get a coloured circle. */
  avatars?: Partial<Record<string, Uint8Array>>;
};
export type PdfOptions = {
  /** Who is sending it, e.g. "Justin at Work Office App". Optional. */
  preparedBy?: string;
  /** Where to sign up, e.g. https://app.example.com/signup */
  signupUrl: string;
  /** The plan that includes the AI team. */
  teamPlan: string;
  /** Name, title and colour of each teammate, from the roster. */
  team: Record<string, { name: string; title: string; color: string }>;
};

const hex = (h: string): RGB => {
  const m = /^#?([0-9a-f]{6})$/i.exec(h);
  const n = m ? parseInt(m[1], 16) : 0x5a48e0;
  return rgb(((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255);
};
const C = {
  brand: hex("#5a48e0"), deep: hex("#1d1550"), ink: hex("#151420"), ink2: hex("#4a4658"), ink3: hex("#7c7889"),
  line: hex("#e7e5ee"), soft: hex("#f5f3ff"), white: rgb(1, 1, 1), good: hex("#15803d"), goodSoft: hex("#e8f7ee"),
  warn: hex("#c2410c"), warnSoft: hex("#fff1e6"), lilac: hex("#b9b0ff"),
};
const W = 595.28, H = 841.89, M = 48;

/** Keep only characters the font can draw (Latin text and common punctuation). */
export function pdfSafe(s: string): string {
  return String(s ?? "")
    .replace(/[\u2018\u2019]/g, "'").replace(/[\u201C\u201D]/g, '"')
    .replace(/[^\u0020-\u024F\u2013\u2014\u2022\u2026\u00A3\u20AC\n]/g, "")
    .replace(/[ \t]+/g, " ").trim();
}

function wrap(text: string, font: PDFFont, size: number, width: number): string[] {
  const out: string[] = [];
  for (const para of pdfSafe(text).split("\n")) {
    let line = "";
    for (const word of para.split(" ")) {
      const next = line ? `${line} ${word}` : word;
      if (font.widthOfTextAtSize(next, size) <= width) { line = next; continue; }
      if (line) out.push(line);
      // A single word longer than the line (like a long web address) is cut into pieces.
      let w = word;
      while (font.widthOfTextAtSize(w, size) > width && w.length > 1) {
        let k = w.length - 1;
        while (k > 1 && font.widthOfTextAtSize(w.slice(0, k), size) > width) k--;
        out.push(w.slice(0, k)); w = w.slice(k);
      }
      line = w;
    }
    out.push(line);
  }
  return out;
}

type Ctx = { pdf: PDFDocument; reg: PDFFont; bold: PDFFont; pages: PDFPage[]; avatars: Map<string, PDFImage> };

function text(p: PDFPage, s: string, x: number, y: number, font: PDFFont, size: number, color: RGB = C.ink) {
  p.drawText(pdfSafe(s), { x, y, size, font, color });
}
/** Draws wrapped text and returns the y below it. */
function para(p: PDFPage, s: string, x: number, y: number, width: number, font: PDFFont, size: number, color: RGB = C.ink2, lead = 1.45): number {
  for (const line of wrap(s, font, size, width)) { p.drawText(line, { x, y, size, font, color }); y -= size * lead; }
  return y;
}
const height = (s: string, font: PDFFont, size: number, width: number, lead = 1.45) => wrap(s, font, size, width).length * size * lead;

function tick(p: PDFPage, x: number, y: number, ok: boolean, r = 9) {
  p.drawCircle({ x, y, size: r, color: ok ? C.good : C.warn });
  if (ok) p.drawSvgPath(`M ${-r * 0.45} 0 L ${-r * 0.1} ${r * 0.38} L ${r * 0.5} ${-r * 0.4}`, { x, y, borderColor: C.white, borderWidth: 1.8 });
  else {
    p.drawLine({ start: { x, y: y + r * 0.45 }, end: { x, y: y - r * 0.12 }, thickness: 1.9, color: C.white });
    p.drawCircle({ x, y: y - r * 0.45, size: 1.1, color: C.white });
  }
}

function avatar(c: Ctx, p: PDFPage, id: string, x: number, y: number, size: number, color: RGB, name = "") {
  const img = c.avatars.get(id);
  if (img) { p.drawImage(img, { x, y, width: size, height: size }); return; }
  p.drawCircle({ x: x + size / 2, y: y + size / 2, size: size / 2, color });
  const ch = pdfSafe(name.charAt(0).toUpperCase() || "?");
  const s = size * 0.42;
  text(p, ch, x + size / 2 - c.bold.widthOfTextAtSize(ch, s) / 2, y + size / 2 - s * 0.36, c.bold, s, C.white);
}

function link(c: Ctx, p: PDFPage, url: string, x: number, y: number, w: number, h: number) {
  if (!/^https?:\/\//.test(url)) return;
  const annot = c.pdf.context.register(c.pdf.context.obj({
    Type: "Annot", Subtype: "Link", Rect: [x, y, x + w, y + h], Border: [0, 0, 0],
    A: { Type: "Action", S: "URI", URI: PDFString.of(url) },
  }));
  const existing = p.node.lookup(PDFName.of("Annots"));
  if (existing && "push" in existing) (existing as unknown as { push: (v: unknown) => void }).push(annot);
  else p.node.set(PDFName.of("Annots"), c.pdf.context.obj([annot]));
}

function footer(c: Ctx, r: ProspectReport, o: PdfOptions) {
  const n = c.pages.length;
  c.pages.forEach((p, i) => {
    p.drawLine({ start: { x: M, y: 38 }, end: { x: W - M, y: 38 }, thickness: 0.6, color: C.line });
    text(p, `Work Office App  ·  Website and growth report for ${r.name}`, M, 24, c.reg, 8, C.ink3);
    const right = `${i + 1} of ${n}`;
    text(p, right, W - M - c.reg.widthOfTextAtSize(right, 8), 24, c.reg, 8, C.ink3);
    void o;
  });
}

const dateText = (iso: string) => new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });

/** The cover: who it's for, the score and the three quick wins. */
function cover(c: Ctx, r: ProspectReport, o: PdfOptions) {
  const p = c.pdf.addPage([W, H]); c.pages.push(p);
  const band = 330;
  p.drawRectangle({ x: 0, y: H - band, width: W, height: band, color: C.deep });
  p.drawCircle({ x: W - 40, y: H - 30, size: 190, color: C.brand, opacity: 0.55 });
  text(p, "Work Office App", M, H - 70, c.bold, 22, C.white);
  text(p, "WEBSITE AND GROWTH REPORT", M, H - 92, c.bold, 8.5, C.lilac);
  avatar(c, p, "caspa", W - M - 150, H - 250, 150, C.brand, "G");
  const nameSize = r.name.length > 26 ? 26 : 32;
  let y = H - 170;
  for (const line of wrap(r.name, c.bold, nameSize, W - 2 * M - 170).slice(0, 3)) { text(p, line, M, y, c.bold, nameSize, C.white); y -= nameSize * 1.12; }
  text(p, r.host, M, y - 6, c.reg, 12, C.lilac);
  text(p, `Checked on ${dateText(r.checkedAt)}`, M, y - 24, c.reg, 10, C.lilac);
  if (o.preparedBy) text(p, `Prepared by ${o.preparedBy}`, M, H - band + 26, c.reg, 10, C.white);

  // Score ring
  const cx = M + 70, cy = H - band - 105, rad = 56;
  p.drawCircle({ x: cx, y: cy, size: rad, borderColor: C.line, borderWidth: 11 });
  const share = Math.max(0.001, Math.min(0.999, r.score / 100));
  const end = -Math.PI / 2 + share * 2 * Math.PI;
  const sx = 0, sy = -rad, ex = rad * Math.cos(end), ey = rad * Math.sin(end);
  p.drawSvgPath(`M ${sx} ${sy} A ${rad} ${rad} 0 ${share > 0.5 ? 1 : 0} 1 ${ex} ${ey}`, { x: cx, y: cy, borderColor: r.score >= 65 ? C.good : r.score >= 45 ? C.brand : C.warn, borderWidth: 11 });
  const sc = String(r.score);
  text(p, sc, cx - c.bold.widthOfTextAtSize(sc, 30) / 2, cy - 4, c.bold, 30, C.ink);
  text(p, "out of 100", cx - c.reg.widthOfTextAtSize("out of 100", 8.5) / 2, cy - 18, c.reg, 8.5, C.ink3);

  const passed = r.checks.filter((x) => x.ok).length, failed = r.checks.length - passed;
  const tx = M + 160;
  text(p, scoreWord(r.score), tx, cy + 34, c.bold, 17, C.ink);
  para(p, `We checked ${r.checks.length} things on ${r.host} that help a local business get found and win customers. ${passed} ${passed === 1 ? "is" : "are"} working well, and ${failed} could be bringing you more customers.`, tx, cy + 12, W - tx - M, c.reg, 10.5, C.ink2);

  // Quick wins
  y = cy - rad - 52;
  text(p, failed ? "Your three quickest wins" : "Everything we checked looks good", M, y, c.bold, 15, C.ink);
  y -= 22;
  quickWins(r).forEach((w, i) => {
    const body = `${w.found} ${w.why}`;
    const h = Math.max(46, height(body, c.reg, 9.5, W - 2 * M - 74) + 28);
    p.drawRectangle({ x: M, y: y - h + 12, width: W - 2 * M, height: h, color: C.soft });
    p.drawCircle({ x: M + 24, y: y - 8, size: 12, color: C.brand });
    const n = String(i + 1);
    text(p, n, M + 24 - c.bold.widthOfTextAtSize(n, 11) / 2, y - 12, c.bold, 11, C.white);
    text(p, w.title, M + 48, y - 4, c.bold, 11.5, C.ink);
    para(p, body, M + 48, y - 20, W - 2 * M - 74, c.reg, 9.5, C.ink2);
    y -= h + 10;
  });
  if (!failed) para(p, "Your website covers the basics well. Your AI team can still save you hours every week: see the next pages.", M, y, W - 2 * M, c.reg, 10.5);
}

/** Every check, grouped by area, over as many pages as it takes. */
function findings(c: Ctx, r: ProspectReport) {
  let p = c.pdf.addPage([W, H]); c.pages.push(p);
  let y = H - M - 10;
  text(p, "What we found", M, y, c.bold, 24, C.ink);
  y -= 22;
  y = para(p, `Green means it's working. Orange means it could be winning ${r.name} more customers.`, M, y, W - 2 * M, c.reg, 10.5) - 8;
  const areas: ProspectArea[] = ["found", "customers", "social"];
  for (const area of areas) {
    const list = r.checks.filter((x) => x.area === area);
    if (!list.length) continue;
    if (y < 180) { p = c.pdf.addPage([W, H]); c.pages.push(p); y = H - M - 10; }
    p.drawRectangle({ x: M, y: y - 8, width: 4, height: 20, color: C.brand });
    text(p, AREA_LABEL[area], M + 14, y - 2, c.bold, 14, C.ink);
    const ok = list.filter((x) => x.ok).length;
    const tally = `${ok} of ${list.length} working`;
    text(p, tally, W - M - c.reg.widthOfTextAtSize(tally, 9.5), y - 1, c.reg, 9.5, C.ink3);
    y -= 26;
    for (const ch of list) {
      const tw = W - 2 * M - 40;
      const h = 18 + height(ch.found, c.reg, 9.5, tw) + (ch.ok ? 0 : height(ch.why, c.reg, 9, tw)) + 12;
      if (y - h < 60) { p = c.pdf.addPage([W, H]); c.pages.push(p); y = H - M - 10; }
      p.drawRectangle({ x: M, y: y - h + 10, width: W - 2 * M, height: h, color: ch.ok ? C.white : C.warnSoft, borderColor: ch.ok ? C.line : undefined, borderWidth: ch.ok ? 0.7 : 0 });
      tick(p, M + 18, y - 6, ch.ok);
      text(p, ch.title, M + 36, y - 9, c.bold, 11, C.ink);
      let yy = para(p, ch.found, M + 36, y - 25, tw, c.reg, 9.5, C.ink2);
      if (!ch.ok) yy = para(p, ch.why, M + 36, yy, tw, c.reg, 9, C.warn);
      y -= h + 8;
      void yy;
    }
    y -= 10;
  }
}

/** The AI team: who would help, and with what. */
function team(c: Ctx, r: ProspectReport, o: PdfOptions) {
  const p = c.pdf.addPage([W, H]); c.pages.push(p);
  let y = H - M - 10;
  text(p, `How your AI team would help`, M, y, c.bold, 24, C.ink);
  y -= 22;
  y = para(p, `Work Office App gives ${r.name} a team of AI employees who learn your business from your website, then get on with the jobs that eat your day. They draft, you decide: nothing is sent or posted until you say so.`, M, y, W - 2 * M, c.reg, 10.5) - 14;
  const cols = 2, gap = 14, cw = (W - 2 * M - gap) / cols;
  const list = r.helpers.slice(0, 6);
  const rows: { id: Helper; points: string[] }[][] = [];
  for (let i = 0; i < list.length; i += cols) rows.push(list.slice(i, i + cols));
  for (const row of rows) {
    const hs = row.map((hlp) => 70 + hlp.points.reduce((s, pt) => s + height(pt, c.reg, 9.5, cw - 40) + 4, 0));
    const h = Math.max(...hs);
    row.forEach((hlp, i) => {
      const t = o.team[hlp.id] ?? { name: hlp.id, title: "", color: "#5a48e0" };
      const x = M + i * (cw + gap);
      const needed = r.checks.some((ch) => !ch.ok && ch.helper === hlp.id);
      p.drawRectangle({ x, y: y - h, width: cw, height: h, color: needed ? C.soft : C.white, borderColor: C.line, borderWidth: 0.7 });
      avatar(c, p, hlp.id, x + 12, y - 58, 46, hex(t.color), t.name);
      text(p, t.name, x + 66, y - 26, c.bold, 13, C.ink);
      text(p, t.title, x + 66, y - 41, c.reg, 9, C.ink3);
      if (needed) {
        const tag = "Fixes a gap we found";
        const tw = c.bold.widthOfTextAtSize(tag, 7) + 12;
        p.drawRectangle({ x: x + cw - tw - 10, y: y - 22, width: tw, height: 13, color: C.brand });
        text(p, tag, x + cw - tw - 4, y - 18, c.bold, 7, C.white);
      }
      let yy = y - 76;
      for (const pt of hlp.points) {
        p.drawCircle({ x: x + 20, y: yy + 3, size: 2.2, color: hex(t.color) });
        yy = para(p, pt, x + 30, yy, cw - 40, c.reg, 9.5, C.ink2) - 4;
      }
    });
    y -= h + gap;
  }
}

/** What happens next, with the sign-up link. */
function next(c: Ctx, r: ProspectReport, o: PdfOptions) {
  const p = c.pdf.addPage([W, H]); c.pages.push(p);
  let y = H - M - 10;
  text(p, "What happens next", M, y, c.bold, 24, C.ink);
  y -= 34;
  const steps = [
    ["Start free", "Create a free Work Office App account. It takes about a minute."],
    ["Morgan learns your business", `Give Morgan your web address and he reads ${r.host}, so your team knows your services, hours and tone of voice.`],
    ["Put your AI team to work", `Upgrade to the ${o.teamPlan} plan when you're ready, and your teammates start drafting replies, posts, emails and fixes for you to approve.`],
  ];
  steps.forEach(([t, d], i) => {
    p.drawCircle({ x: M + 16, y: y - 4, size: 16, color: C.brand });
    const n = String(i + 1);
    text(p, n, M + 16 - c.bold.widthOfTextAtSize(n, 14) / 2, y - 9, c.bold, 14, C.white);
    text(p, t, M + 46, y, c.bold, 13, C.ink);
    y = para(p, d, M + 46, y - 17, W - 2 * M - 46, c.reg, 10.5) - 18;
  });

  // The call to action
  y -= 6;
  const bh = 120;
  p.drawRectangle({ x: M, y: y - bh, width: W - 2 * M, height: bh, color: C.deep });
  p.drawCircle({ x: W - M - 60, y: y - bh / 2, size: 44, color: C.brand, opacity: 0.5 });
  avatar(c, p, "caspa", W - M - 104, y - bh + 16, 88, C.brand, "G");
  text(p, "Ready when you are", M + 22, y - 34, c.bold, 18, C.white);
  para(p, "Start free today. Morgan, your manager, helps on every plan.", M + 22, y - 54, W - 2 * M - 180, c.reg, 10.5, C.lilac);
  const label = "Start free";
  const lw = c.bold.widthOfTextAtSize(label, 12) + 36;
  p.drawRectangle({ x: M + 22, y: y - bh + 20, width: lw, height: 30, color: C.white });
  text(p, label, M + 40, y - bh + 30, c.bold, 12, C.deep);
  link(c, p, o.signupUrl, M + 22, y - bh + 20, lw, 30);
  const shown = o.signupUrl.replace(/^https?:\/\//, "");
  text(p, shown, M + 32 + lw, y - bh + 30, c.reg, 10, C.white);
  link(c, p, o.signupUrl, M + 32 + lw, y - bh + 26, c.reg.widthOfTextAtSize(shown, 10), 16);
  y -= bh + 26;

  // Honest small print
  p.drawRectangle({ x: M, y: y - 92, width: W - 2 * M, height: 92, color: C.soft });
  text(p, "Good to know", M + 16, y - 20, c.bold, 10.5, C.ink);
  para(p, `Your AI team writes drafts and you decide what goes out. AI can make mistakes, so you always check first. The AI team comes with the ${o.teamPlan} plan; you can start on the free plan and upgrade any time.`, M + 16, y - 36, W - 2 * M - 32, c.reg, 9.5);
  y -= 120;
  text(p, "How we made this report", M, y, c.bold, 10.5, C.ink);
  const fb = r.facebook ? ` We were given the Facebook page ${r.facebook.replace(/^https:\/\/www\./, "")}; we checked that your website links to it, but we didn't read Facebook itself.` : "";
  para(p, `On ${dateText(r.checkedAt)} we read ${r.pagesRead === 1 ? "1 public page" : `${r.pagesRead} public pages`} of ${r.host}, the same way a visitor would, without logging in.${fb} Load time was measured from our server and can vary. Some things, like booking through another website, may not show up in a check like this.`, M, y - 16, W - 2 * M, c.reg, 9, C.ink3);
}

export async function makeProspectPdf(r: ProspectReport, assets: PdfAssets, o: PdfOptions): Promise<Uint8Array> {
  const pdf = await PDFDocument.create();
  pdf.registerFontkit(fontkit);
  pdf.setTitle(pdfSafe(`Website and growth report for ${r.name}`));
  pdf.setAuthor("Work Office App");
  pdf.setSubject(pdfSafe(r.host));
  pdf.setCreator("Work Office App");
  const reg = await pdf.embedFont(assets.regular, { subset: true });
  const bold = await pdf.embedFont(assets.bold, { subset: true });
  const avatars = new Map<string, PDFImage>();
  for (const [id, bytes] of Object.entries(assets.avatars ?? {})) {
    if (bytes) try { avatars.set(id, await pdf.embedPng(bytes)); } catch { /* skip a picture that won't load */ }
  }
  const c: Ctx = { pdf, reg, bold, pages: [], avatars };
  cover(c, r, o);
  findings(c, r);
  team(c, r, o);
  next(c, r, o);
  footer(c, r, o);
  return pdf.save();
}

export const pdfFileName = (r: ProspectReport) => `${r.host.replace(/[^a-z0-9.-]+/gi, "-")}-work-office-report.pdf`;
export type { ProspectCheck };
