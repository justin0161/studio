// Website chat: Poppy's chat assistant on the live website. It reads every page of the site plus
// the things the owner tells it, answers visitors' questions from that and nothing else, and when
// it doesn't know, says so and offers to pass their question on (it lands in Enquiries).
// Pure: shared by the server, the owner's screen (to test it) and the live website.
import type { SiteDoc } from "@/lib/site/schema";

const text = (v: unknown, max: number, d = "") => (typeof v === "string" ? v.replace(/\s+/g, " ").trim().slice(0, max) : d);
const longText = (v: unknown, max: number) => (typeof v === "string" ? v.replace(/\r/g, "").replace(/[ \t]+/g, " ").replace(/\n{3,}/g, "\n\n").trim().slice(0, max) : "");

export type ChatFact = { q: string; a: string };
export type SiteChatSettings = {
  on: boolean;
  /** What the assistant is called on the website, like "Ask Sharp Cuts". */
  name: string;
  greeting: string;
  /** Questions and answers the owner added. */
  facts: ChatFact[];
  /** Anything else it should know, in the owner's words. */
  about: string;
  /** What it says when it doesn't know, before offering to pass the question on. */
  unknown: string;
  /** Up to four questions offered as buttons when the chat opens. */
  suggestions: string[];
  side: "right" | "left";
};

export const MAX_FACTS = 40;
export const MAX_SUGGESTIONS = 4;

export function defaultChat(brand = "us"): SiteChatSettings {
  return {
    on: false,
    name: brand && brand !== "us" ? `Ask ${brand}`.slice(0, 40) : "Ask us",
    greeting: "Hi! Ask me anything about us: what we do, prices, opening times or how to get in touch.",
    facts: [],
    about: "",
    unknown: "I'm not sure about that one, sorry. Leave your details and we'll get back to you with an answer.",
    suggestions: [],
    side: "right",
  };
}

export function normalizeChat(raw: unknown, brand = "us"): SiteChatSettings {
  const d = defaultChat(brand);
  const o = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const facts = Array.isArray(o.facts)
    ? (o.facts as unknown[]).slice(0, MAX_FACTS).map((f) => {
      const x = (f && typeof f === "object" ? f : {}) as Record<string, unknown>;
      return { q: text(x.q, 200), a: longText(x.a, 1200) };
    }).filter((f) => f.q || f.a)
    : [];
  const suggestions = Array.isArray(o.suggestions)
    ? [...new Set((o.suggestions as unknown[]).map((s) => text(s, 80)).filter(Boolean))].slice(0, MAX_SUGGESTIONS)
    : [];
  return {
    on: typeof o.on === "boolean" ? o.on : false,
    name: text(o.name, 40) || d.name,
    greeting: text(o.greeting, 300) || d.greeting,
    facts,
    about: longText(o.about, 6000),
    unknown: text(o.unknown, 300) || d.unknown,
    suggestions,
    side: o.side === "left" ? "left" : "right",
  };
}

// ------------------------------------------------------------------ what it knows

export type Chunk = {
  /** Where it came from, for the visitor: a page title, or "From the owner". */
  title: string;
  text: string;
  /** The page it's on ("/" + slug), when it comes from the website. */
  href: string | null;
  /** A question this chunk answers directly (FAQ items and the owner's facts). */
  q?: string;
  kind: "owner" | "faq" | "page" | "contact" | "prices";
};

export type Contact = { phone: string; email: string; address: string; hours: string };

const SKIP_KEYS = new Set(["id", "image", "src", "href", "icon", "layout", "variant", "imageSide", "columns", "logoUrl", "highlighted", "showPhoneField", "submitLabel", "formTitle"]);
// Sample reviews and headline numbers are often placeholders, so the chat never repeats them as fact.
const SKIP_SECTIONS = new Set(["testimonials", "stats", "marquee", "gallery", "team"]);

function strings(v: unknown, out: string[], key = "") {
  if (SKIP_KEYS.has(key)) return;
  if (typeof v === "string") { const t = v.trim(); if (t && !/^(https?:|\/|#|mailto:|tel:)/.test(t)) out.push(t); }
  else if (Array.isArray(v)) for (const x of v) strings(x, out);
  else if (v && typeof v === "object") for (const [k, x] of Object.entries(v)) strings(x, out, k);
}

const punct = (s: string) => (/[.!?:]$/.test(s) ? s : `${s}.`);

export function contactFrom(doc: SiteDoc): Contact {
  const c: Contact = { phone: text(doc.footer.phone, 60), email: text(doc.footer.email, 254), address: text(doc.footer.address, 300), hours: "" };
  for (const p of doc.pages) for (const s of p.sections) {
    if (s.type !== "contact") continue;
    const o = s.props as unknown as Record<string, unknown>;
    c.phone ||= text(o.phone, 60); c.email ||= text(o.email, 254); c.address ||= text(o.address, 300); c.hours ||= text(o.hours, 300);
  }
  return c;
}

/** Everything the chat may answer from: the owner's own words first, then every page of the website. */
export function knowledge(doc: SiteDoc, s: SiteChatSettings): Chunk[] {
  const out: Chunk[] = [];
  for (const f of s.facts) if (f.a) out.push({ kind: "owner", title: "From us", text: f.a, href: null, q: f.q });
  for (const para of s.about.split(/\n\s*\n|\n(?=[-•*])/)) {
    const t = para.replace(/^[-•*]\s*/, "").trim();
    if (t) out.push({ kind: "owner", title: "From us", text: t.slice(0, 1500), href: null });
  }
  const c = contactFrom(doc);
  const bits = [c.phone && `Phone: ${c.phone}`, c.email && `Email: ${c.email}`, c.address && `Address: ${c.address}`, c.hours && `Opening hours: ${c.hours}`].filter(Boolean);
  if (bits.length) out.push({ kind: "contact", title: "Contact", text: bits.join(". ") + ".", href: doc.pages.find((p) => p.sections.some((x) => x.type === "contact")) ? "/" + (doc.pages.find((p) => p.sections.some((x) => x.type === "contact"))!.slug) : null });
  const about = [text(doc.brand.name, 80), text(doc.brand.tagline, 200), text(doc.seo.description, 400), text(doc.footer.text, 300)].filter(Boolean);
  if (about.length > 1) out.push({ kind: "page", title: "About", text: about.map(punct).join(" "), href: "/" });
  // Every price on the website in one line, for "how much" questions the price list doesn't name exactly.
  const prices: string[] = []; let pricesHref: string | null = null;
  for (const p of doc.pages) for (const sec of p.sections) {
    if (sec.type !== "pricing") continue;
    pricesHref ??= "/" + p.slug;
    for (const pl of ((sec.props as unknown as { plans?: { name?: unknown; price?: unknown; period?: unknown }[] }).plans ?? [])) {
      const n = text(pl.name, 60), pr = text(pl.price, 30), per = text(pl.period, 20);
      if (n && pr) prices.push(`${n} ${pr}${per ? ` ${per}` : ""}`);
    }
  }
  if (prices.length) out.push({ kind: "prices", title: "Prices", text: `Our prices: ${prices.join(", ")}.`, href: pricesHref, q: "price list" });
  for (const p of doc.pages) {
    const href = "/" + p.slug;
    const title = text(p.title, 60) || "Home";
    for (const sec of p.sections) {
      if (SKIP_SECTIONS.has(sec.type) || sec.type === "contact") continue;
      const o = sec.props as unknown as Record<string, unknown>;
      if (sec.type === "faq" && Array.isArray(o.items)) {
        for (const it of o.items as { q?: unknown; a?: unknown }[]) {
          const q = text(it.q, 200), a = longText(it.a, 1200);
          if (q && a) out.push({ kind: "faq", title, text: a, href, q });
        }
        continue;
      }
      const heading = text(o.heading, 120);
      const lists = ["items", "plans", "bullets"].filter((k) => Array.isArray(o[k]));
      if (lists.length) {
        // One chunk per item (a service, a price plan), each carrying the section heading for context.
        const lead: string[] = []; strings({ ...o, items: undefined, plans: undefined, bullets: undefined }, lead);
        if (lead.length) out.push({ kind: "page", title, text: lead.map(punct).join(" ").slice(0, 1500), href });
        for (const k of lists) for (const it of o[k] as unknown[]) {
          const t: string[] = []; strings(it, t);
          if (t.length) out.push({ kind: "page", title, text: (heading ? punct(heading) + " " : "") + t.map(punct).join(" ").slice(0, 1200), href });
        }
        continue;
      }
      const t: string[] = []; strings(o, t);
      if (t.length) out.push({ kind: "page", title, text: t.map(punct).join(" ").slice(0, 1500), href });
    }
  }
  return out;
}

/** The whole knowledge base as plain text, for the AI. */
export function knowledgeText(chunks: Chunk[], max = 30_000) {
  let out = "";
  for (const c of chunks) {
    const line = `[${c.kind === "owner" ? "From the owner" : c.title}${c.href ? ` | ${c.href}` : ""}] ${c.q ? `Q: ${c.q} A: ` : ""}${c.text}\n`;
    if (out.length + line.length > max) break;
    out += line;
  }
  return out;
}

// ------------------------------------------------------------------ answering without AI

const STOP = new Set(("a an the and or but if of to in on at for from by with about as is are was were be been am do does did have has had i me my we us our you your it its this that these those " +
  "what which who whom when where why how can could would should will shall may might must there here please tell know want need get got any some many more most very just also " +
  "hi hello hey thanks thank ok okay yes no not dont im ive id youre whats wheres hows").split(" "));

const SYN: Record<string, string> = {
  cost: "price", costs: "price", charge: "price", charges: "price", fee: "price", fees: "price", prices: "price", pricing: "price", much: "price", quote: "price", rate: "price", rates: "price", cheap: "price", expensive: "price",
  open: "hour", opening: "hour", close: "hour", closing: "hour", closed: "hour", hours: "hour", time: "hour", times: "hour", today: "hour", tomorrow: "hour", weekend: "hour", saturday: "hour", sunday: "hour", monday: "hour",
  located: "address", location: "address", find: "address", directions: "address", where: "address", postcode: "address", based: "address",
  call: "phone", ring: "phone", number: "phone", telephone: "phone", mobile: "phone", whatsapp: "phone",
  mail: "email", "e-mail": "email",
  appointment: "book", appointments: "book", booking: "book", bookings: "book", reserve: "book", reservation: "book", slot: "book",
  deliver: "delivery", delivering: "delivery", shipping: "delivery", ship: "delivery", postage: "delivery",
  park: "parking", car: "parking",
  services: "service", offer: "service", offers: "service", provide: "service", treatments: "service", treatment: "service",
};

const stem = (w: string) => w.length > 4 ? w.replace(/(ies)$/, "y").replace(/(ing|ed|es|s)$/, "") : w;

export function tokens(s: string): string[] {
  return s.toLowerCase().replace(/[’']/g, "").split(/[^a-z0-9£@.+-]+/).map((w) => w.replace(/^[.+-]+|[.+-]+$/g, ""))
    .filter((w) => w && !STOP.has(w)).map((w) => SYN[w] ?? stem(w));
}

export type ChatLink = { label: string; href: string };
export type ChatAnswer = { answer: string; known: boolean; links: ChatLink[] };

const sentences = (t: string) => t.match(/[^.!?]+[.!?]+|[^.!?]+$/g)?.map((x) => x.trim()).filter(Boolean) ?? [t];

/** Contact questions get the details straight away, if the website has them. */
function contactAnswer(q: string[], c: Contact): string | null {
  const has = (w: string) => q.includes(w);
  if (has("hour") && c.hours) return `Our opening hours: ${c.hours}.`.replace(/\.\.$/, ".");
  if (has("address") && c.address) return `You'll find us at ${c.address}.`.replace(/\.\.$/, ".");
  if (has("phone") && c.phone) return `You can call us on ${c.phone}.`;
  if (has("email") && c.email) return `You can email us at ${c.email}.`;
  if ((has("contact") || has("touch") || has("reach")) && (c.phone || c.email)) {
    return [c.phone && `call us on ${c.phone}`, c.email && `email ${c.email}`].filter(Boolean).join(" or ").replace(/^./, (m) => m.toUpperCase()) + ".";
  }
  return null;
}

const SMALL_TALK: [RegExp, string][] = [
  [/^\s*(hi|hello|hey|hiya|good (morning|afternoon|evening))\b[\s!.?]*$/i, "Hello! What can I help you with?"],
  [/^\s*(thanks|thank you|cheers|ta|great|perfect|brilliant|lovely)\b[\s!.?]*$/i, "You're welcome. Anything else I can help with?"],
  [/^\s*(bye|goodbye|see you)\b/i, "Thanks for stopping by. Have a lovely day!"],
];

/**
 * Finds the best answer in what the chat knows by matching words. Used when live AI isn't
 * switched on, in the owner's test box, and if the AI fails. Never makes anything up: if nothing
 * matches well, it says it doesn't know.
 */
export function answerLocally(question: string, chunks: Chunk[], c: Contact, s: Pick<SiteChatSettings, "unknown">): ChatAnswer {
  for (const [re, reply] of SMALL_TALK) if (re.test(question)) return { answer: reply, known: true, links: [] };
  const q = [...new Set(tokens(question))];
  if (!q.length) return { answer: "Could you tell me a bit more about what you'd like to know?", known: true, links: [] };
  const direct = contactAnswer(q, c);
  if (direct) return { answer: direct, known: true, links: [] };

  // Rarer words count for more, so "parking" outweighs "service".
  const toks = chunks.map((ch) => new Set(tokens(`${ch.q ?? ""} ${ch.text}`)));
  const df = (w: string) => toks.reduce((n, t) => n + (t.has(w) ? 1 : 0), 0);
  const weight = new Map(q.map((w) => [w, Math.log(1 + chunks.length / (1 + df(w)))]));
  const total = [...weight.values()].reduce((a, b) => a + b, 0) || 1;
  let best = -1, bestScore = 0, bestCover = 0;
  chunks.forEach((ch, i) => {
    const qset = ch.q ? new Set(tokens(ch.q)) : null;
    let score = 0, hits = 0;
    for (const w of q) {
      if (toks[i].has(w)) { score += weight.get(w)!; hits++; }
      if (qset?.has(w)) score += weight.get(w)! * 0.8; // matching the question itself counts extra
    }
    if (ch.kind === "owner") score *= 1.25;
    if (score > bestScore) { best = i; bestScore = score; bestCover = hits / q.length; }
  });
  const sure = best >= 0 && bestCover >= (q.length <= 2 ? 0.5 : 0.6) && bestScore / total >= 0.45;
  const priceList = chunks.find((x) => x.kind === "prices");
  // A price question whose best match has no price in it: give the real price list instead.
  if (q.includes("price") && priceList && (!sure || !/[£$€]\s?\d|\d+(\.\d\d)?\s?(p|pounds?)\b/i.test(chunks[best]?.text ?? ""))) {
    return { answer: priceList.text, known: true, links: priceList.href ? [{ label: "See all prices", href: priceList.href }] : [] };
  }
  if (!sure) return { answer: s.unknown, known: false, links: [] };
  const ch = chunks[best];
  let answer = ch.text;
  if (ch.kind === "page" && answer.length > 280) {
    // Long page text: just the sentences that match, in their original order.
    const ss = sentences(answer);
    const scored = ss.map((x, i) => ({ i, x, n: tokens(x).filter((w) => q.includes(w)).length }));
    const top = scored.filter((x) => x.n > 0).sort((a, b) => b.n - a.n).slice(0, 2).sort((a, b) => a.i - b.i);
    answer = (top.length ? top.map((x) => x.x) : ss.slice(0, 2)).join(" ");
  }
  const links = ch.href && ch.kind !== "owner" ? [{ label: ch.title === "Contact" ? "Contact page" : `See ${ch.title}`, href: ch.href }] : [];
  return { answer: answer.slice(0, 700), known: true, links };
}

/** Questions to offer as buttons when the owner hasn't picked any: what this website can actually answer. */
export function suggestedQuestions(doc: SiteDoc, s: SiteChatSettings): string[] {
  const own = s.suggestions.map((x) => x.trim()).filter(Boolean);
  if (own.length) return own;
  const out: string[] = [];
  const c = contactFrom(doc);
  const types = new Set(doc.pages.flatMap((p) => p.sections.map((x) => x.type)));
  if (types.has("pricing")) out.push("How much does it cost?");
  else if (types.has("features")) out.push("What do you offer?");
  if (c.hours) out.push("When are you open?");
  if (c.address) out.push("Where are you?");
  const faq = doc.pages.flatMap((p) => p.sections).find((x) => x.type === "faq")?.props as unknown as { items?: { q?: unknown }[] } | undefined;
  const fq = text(faq?.items?.[0]?.q, 80);
  if (fq) out.push(fq);
  if (s.facts[0]?.q) out.push(s.facts[0].q.slice(0, 80));
  if (c.phone || c.email) out.push("How do I get in touch?");
  return [...new Set(out)].slice(0, 3);
}

/** Links the AI may use: the website's own pages. */
export const pageLinks = (doc: SiteDoc): ChatLink[] => doc.pages.map((p) => ({ label: text(p.title, 40) || "Home", href: "/" + p.slug }));

/** A visitor's chat history, cleaned: the last few turns, short. */
export function cleanHistory(raw: unknown): { role: "user" | "assistant"; text: string }[] {
  if (!Array.isArray(raw)) return [];
  return raw.slice(-8).map((m) => {
    const o = (m && typeof m === "object" ? m : {}) as Record<string, unknown>;
    return { role: o.role === "assistant" ? "assistant" as const : "user" as const, text: text(o.text, 700) };
  }).filter((m) => m.text);
}

/** Does a message to Poppy ask about, or for, the chat on the website? ("Add a chat to my
 *  website", "How does the chat work?", "I want a chatbot"), but not "can I chat with you". */
export const WANTS_CHAT = /\b(chat ?bot|chat ?box|website chat|live chat|chat assistant|chat (on|to|for) (my|the|our) (website|site)|(a|the|my|our|website's) chat\b(?! with)|answers? (customers'?|visitors'?|people'?s?)? ?questions|answer questions|faq bot|ai assistant)/;
