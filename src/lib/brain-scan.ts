// Morgan reads the owner's website and writes what he learns into the business brain ("From your website").
// Pure functions only: the page has already been fetched safely and turned into plain blocks of text,
// so everything here is easy to test. Page text is untrusted data: it is only ever stored as text.

/** One piece of a page, in the order it appears: a heading, a paragraph, a list item or a picture. */
export type Block = { t: "h1" | "h2" | "h3" | "p" | "li" | "img"; text: string };

export type PageRead = {
  url: string;
  title: string;
  description: string;
  blocks: Block[];
  /** Links to other pages on the same website: label and full address. */
  links: { label: string; url: string }[];
  email: string;
  phone: string;
  postcode: string;
  socials: string[];
  image: string;
  /** The page asks for a password (or a login), so there's nothing public to read. */
  locked?: boolean;
};

export type FindingKind = "name" | "about" | "service" | "price" | "hours" | "phone" | "email" | "address" | "faq" | "social";
/** Something Work Office App spotted, and where (which page, which block), so the scanner can light it up. */
export type Finding = { kind: FindingKind; text: string; page: number; block: number };

export type ScanNote = { title: string; body: string };

export const SCAN_MAX_PAGES = 5;
export const SCAN_BLOCKS = 60;
const NOTE_MAX = 6000;

const clean = (s: string) => s.replace(/\s+/g, " ").trim();
const uniq = <T,>(xs: T[], key: (x: T) => string = String) => {
  const seen = new Set<string>();
  return xs.filter((x) => { const k = key(x).toLowerCase(); if (!k || seen.has(k)) return false; seen.add(k); return true; });
};

/** The address people type: "www.example.com" becomes "https://www.example.com/". Null when it isn't a web address. */
export function normaliseScanUrl(raw: string): string | null {
  const s = clean(String(raw ?? "")).slice(0, 300);
  if (!s || /\s/.test(s)) return null;
  try {
    const u = new URL(/^https?:\/\//i.test(s) ? s : `https://${s}`);
    if (!/^https?:$/.test(u.protocol) || !u.hostname.includes(".")) return null;
    u.hash = "";
    return u.toString();
  } catch { return null; }
}

const sameSite = (a: string, b: string) => {
  try { return new URL(a).hostname.replace(/^www\./, "") === new URL(b).hostname.replace(/^www\./, ""); } catch { return false; }
};

const PAGE_WORDS: [RegExp, number][] = [
  [/about|our[- ]story|who[- ]we[- ]are|meet/i, 10],
  [/service|treatment|menu|price|pricing|rates|tariff|packages|products|what[- ]we[- ]do|shop/i, 9],
  [/faq|questions|help/i, 8],
  [/contact|find[- ]us|visit|location|opening|hours/i, 7],
  [/book|appointment|reservations?/i, 3],
];

/** The other pages worth reading (about, services and prices, questions, contact), best first. */
export function pickPages(home: string, links: { label: string; url: string }[], max = SCAN_MAX_PAGES - 1): string[] {
  const start = new URL(home);
  const scored = links.map((l) => {
    let u: URL;
    try { u = new URL(l.url); } catch { return null; }
    if (!sameSite(u.toString(), home) || !/^https?:$/.test(u.protocol)) return null;
    u.hash = ""; u.search = "";
    if (u.pathname === start.pathname || u.pathname === "/" || /\.(pdf|jpe?g|png|gif|webp|svg|zip|docx?|xlsx?|mp4|mp3)$/i.test(u.pathname)) return null;
    if (u.pathname.split("/").filter(Boolean).length > 3) return null;
    const hay = `${l.label} ${u.pathname}`;
    const hit = PAGE_WORDS.find(([re]) => re.test(hay));
    return hit ? { url: u.toString(), score: hit[1], group: PAGE_WORDS.indexOf(hit) } : null;
  }).filter((x): x is { url: string; score: number; group: number } => !!x);
  // One page per kind first (so we don't read five "services" pages), then the rest.
  const byScore = uniq(scored.sort((a, b) => b.score - a.score), (x) => x.url);
  const first = uniq(byScore, (x) => String(x.group));
  return uniq([...first, ...byScore].map((x) => x.url)).slice(0, max);
}

const PRICE = /(?:£|\$|€)\s?\d[\d,]*(?:\.\d{1,2})?|\b\d[\d,]*(?:\.\d{2})?\s?(?:GBP|USD|EUR|pounds)\b/i;
const DAY = /\b(monday|tuesday|wednesday|thursday|friday|saturday|sunday|mon|tues?|wed|thur?s?|fri|sat|sun)s?\b/i;
const TIME = /\b\d{1,2}([:.]\d{2})?\s?(am|pm)\b|\b\d{1,2}[:.]\d{2}\b|\bclosed\b|\b24\/7\b/i;
const SOCIAL = /(facebook|instagram|tiktok|linkedin|youtube|twitter|x)\.com\//i;

export const hasPrice = (s: string) => PRICE.test(s);
export const isHours = (s: string) => s.length <= 140 && DAY.test(s) && TIME.test(s);

/** Question and answer pairs: a heading (or bold line) ending in "?" and the text just after it. */
export function findFaqs(blocks: Block[]): { q: string; a: string; at: number }[] {
  const out: { q: string; a: string; at: number }[] = [];
  blocks.forEach((b, i) => {
    if (b.t === "img" || !b.text.endsWith("?") || b.text.length > 160 || b.text.length < 8) return;
    const next = blocks.slice(i + 1, i + 3).find((x) => (x.t === "p" || x.t === "li") && !x.text.endsWith("?"));
    if (next) out.push({ q: b.text, a: next.text.slice(0, 600), at: i });
  });
  return uniq(out, (x) => x.q).slice(0, 25);
}

/** Services: list items and headings on a services/prices page, or anything with a price next to it. */
function services(page: PageRead, isServicesPage: boolean): { text: string; at: number; price: boolean }[] {
  const out: { text: string; at: number; price: boolean }[] = [];
  page.blocks.forEach((b, i) => {
    if (b.t === "img" || b.text.length > 160 || b.text.endsWith("?")) return;
    if (hasPrice(b.text)) {
      // "£45" on its own: name it after the heading or item just before.
      const label = b.text.length < 14 ? page.blocks.slice(Math.max(0, i - 2), i).reverse().find((x) => x.t !== "img" && !hasPrice(x.text))?.text : "";
      out.push({ text: label ? `${label}: ${b.text}` : b.text, at: i, price: true });
    } else if (isServicesPage && (b.t === "h2" || b.t === "h3" || b.t === "li") && b.text.length >= 4 && b.text.split(" ").length <= 10) {
      out.push({ text: b.text, at: i, price: false });
    }
  });
  return uniq(out, (x) => x.text).slice(0, 40);
}

const isServicesUrl = (u: string) => /service|treatment|menu|price|pricing|rates|tariff|packages|products|what-we-do|shop/i.test(u);
const isAboutUrl = (u: string) => /about|story|who-we-are|meet/i.test(u);

/** Everything Work Office App spotted across the pages, in reading order, for the scanner to light up one by one. */
export function findings(pages: PageRead[]): Finding[] {
  const out: Finding[] = [];
  const home = pages[0];
  if (!home) return out;
  const name = siteName(home);
  const h1 = home.blocks.findIndex((b) => b.t === "h1");
  if (name) out.push({ kind: "name", text: name, page: 0, block: Math.max(0, h1) });
  pages.forEach((p, pi) => {
    const firstP = p.blocks.findIndex((b) => b.t === "p" && b.text.length > 60);
    if (firstP >= 0 && (pi === 0 || isAboutUrl(p.url))) out.push({ kind: "about", text: p.blocks[firstP].text.slice(0, 140), page: pi, block: firstP });
    for (const s of services(p, isServicesUrl(p.url))) out.push({ kind: s.price ? "price" : "service", text: s.text, page: pi, block: s.at });
    p.blocks.forEach((b, i) => { if (b.t !== "img" && isHours(b.text)) out.push({ kind: "hours", text: b.text, page: pi, block: i }); });
    for (const f of findFaqs(p.blocks)) out.push({ kind: "faq", text: f.q, page: pi, block: f.at });
    // Contact details often sit in links, not text: then point at the end of the page, where the footer is.
    const where = (s: string) => { const i = p.blocks.findIndex((b) => b.t !== "img" && b.text.includes(s)); return i >= 0 ? i : Math.max(0, p.blocks.length - 1); };
    if (p.phone) out.push({ kind: "phone", text: p.phone, page: pi, block: where(p.phone) });
    if (p.email) out.push({ kind: "email", text: p.email, page: pi, block: where(p.email) });
    if (p.postcode) out.push({ kind: "address", text: p.postcode, page: pi, block: where(p.postcode) });
  });
  for (const s of uniq(pages.flatMap((p) => p.socials))) out.push({ kind: "social", text: s.replace(/^https?:\/\/(www\.)?/, ""), page: 0, block: Math.max(0, home.blocks.length - 1) });
  // The same phone number on every page is one finding.
  return uniq(out, (f) => `${f.kind}|${f.text}`).sort((a, b) => a.page - b.page || a.block - b.block).slice(0, 60);
}

export function siteName(home: PageRead): string {
  return clean(home.title.split(/\s[|\-–—:•]\s|\s[|–—•]/)[0] ?? "").slice(0, 80);
}

const list = (xs: string[]) => xs.map((x) => `- ${x}`).join("\n");
const cut = (s: string, max = NOTE_MAX) => (s.length > max ? `${s.slice(0, max - 1).trimEnd()}…` : s);
const pathOf = (u: string) => { try { return new URL(u).pathname.replace(/\/$/, "") || "/"; } catch { return u; } };

/** The notes that go into the business brain: a summary of the business, then one note per page read. */
export function scanNotes(pages: PageRead[]): ScanNote[] {
  if (!pages.length) return [];
  const home = pages[0];
  const name = siteName(home) || new URL(home.url).hostname;
  const found = findings(pages);
  const of = (k: FindingKind) => uniq(found.filter((f) => f.kind === k).map((f) => f.text));
  const about = uniq(pages.filter((p, i) => i === 0 || isAboutUrl(p.url)).flatMap((p) => p.blocks.filter((b) => b.t === "p" && b.text.length > 60).slice(0, 4).map((b) => b.text)));

  const summary = [
    `${name}'s website: ${home.url}`,
    home.description && `In their own words: ${home.description}`,
    about.length && `\nAbout the business:\n${about.slice(0, 5).join("\n\n")}`,
    of("service").length + of("price").length && `\nServices and prices:\n${list([...of("price"), ...of("service")].slice(0, 40))}`,
    of("hours").length && `\nOpening hours:\n${list(of("hours"))}`,
    (of("phone").length || of("email").length || of("address").length) && `\nContact:\n${list([...of("phone").map((x) => `Phone: ${x}`), ...of("email").map((x) => `Email: ${x}`), ...of("address").map((x) => `Postcode: ${x}`)])}`,
    of("social").length && `\nSocial media:\n${list(of("social"))}`,
  ].filter(Boolean).join("\n");

  const notes: ScanNote[] = [{ title: `${name}: what's on the website`, body: cut(summary) }];
  const faqs = uniq(pages.flatMap((p) => findFaqs(p.blocks)), (f) => f.q);
  if (faqs.length) notes.push({ title: "Questions answered on the website", body: cut(faqs.map((f) => `Q: ${f.q}\nA: ${f.a}`).join("\n\n")) });
  for (const p of pages) {
    const text = p.blocks.filter((b) => b.t !== "img").map((b) => (b.t === "li" ? `- ${b.text}` : b.t.startsWith("h") ? `\n${b.text}` : b.text)).join("\n").trim();
    if (text.length < 80) continue;
    notes.push({ title: `Page: ${clean(p.title.split(/\s[|\-–—•]\s/)[0] || pathOf(p.url)).slice(0, 90)}`, body: cut(`From ${p.url}\n\n${text}`) });
  }
  return notes.slice(0, SCAN_MAX_PAGES + 2);
}
