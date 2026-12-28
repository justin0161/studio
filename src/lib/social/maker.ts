// Ziggy's post maker: turns a request like "Instagram carousel with 3 tips for healthy beards"
// into the words for each slide, sized for the platform. It writes from the request and the
// business's own website, and never invents reviews, prices or numbers the owner didn't give.
import { sizeFor, isCarousel, type SocialSize } from "./sizes";

export type MadeStyle = "photo" | "brand" | "clean" | "bold";
export const MADE_STYLES: { id: MadeStyle; label: string }[] = [
  { id: "photo", label: "Photo" }, { id: "brand", label: "Brand" }, { id: "clean", label: "Clean" }, { id: "bold", label: "Bold" },
];

export type MadeFrame = { eyebrow: string; headline: string; body: string; cta: string; role: "single" | "cover" | "point" | "end"; n?: number };
export type Intent = "offer" | "new" | "hiring" | "event" | "opening" | "review" | "thanks" | "seasonal" | "tips" | "services" | "general";

export type MadePost = {
  v: 1;
  size: string;
  intent: Intent;
  topic: string;
  frames: MadeFrame[];
  caption: string;
  hashtags: string[];
  style: MadeStyle;
  /** Slides that still need the owner's own words (tips nobody told Ziggy). */
  blanks: number;
};

export type MakerFacts = { name: string; tagline: string; services: string[]; phone: string; hours: string; url: string };

const NUM: Record<string, number> = { two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10 };
const LIST_WORDS = "tips|ways|reasons|steps|things|mistakes|ideas|facts|myths|questions|signs|rules|secrets|hacks";

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const squash = (s: string) => s.replace(/\s+/g, " ").replace(/\s+([,.!?])/g, "$1").trim();
const clip = (s: string, n: number) => (s.length <= n ? s : `${s.slice(0, n - 1).replace(/\s+\S*$/, "")}…`);

/** The part of the request that says what the post is about. */
export function topicOf(text: string): string {
  let t = ` ${text.replace(/[“”]/g, '"')} `;
  const drop = [
    /^\s*(hi|hey|hello)[,!.]?\s+/i,
    /\b(please|can you|could you|would you|i want|i'd like|i need|ziggy)\b[,]?/gi,
    /\b(make|create|design|do|give|build|write|generate)( me| us)?( an?| some| the)?\b/gi,
    /\b(instagram|insta|ig|facebook|fb|tik ?tok|linked ?in|pinterest|youtube|yt|threads|snapchat|whats ?app|google business|google|twitter|x)\b('s)?/gi,
    /\b(feed |square |portrait |landscape |photo |image )?(post|posts|carousel|slides?|story|stories|status|reels?|shorts?|cover( photo)?|banner|header|thumbnail|graphic|image|picture|pin|design|profile (photo|picture|pic))\b/gi,
    /\b(for|on|about|promoting|advertising|announcing|to announce|to promote|that says|saying|with|of)\b\s*(?=$|[,.:])/gi,
  ];
  for (const re of drop) t = t.replace(re, " ");
  t = squash(t).replace(/^(for|about|on|promoting|advertising|announcing|to announce|to promote|that says|saying|with|of|and)\s+/i, "");
  t = t.replace(/^(for|about|on|with|of)\s+/i, "").replace(/[\s,:;-]+$/, "").replace(/^[\s,:;-]+/, "");
  return t;
}

/** Items the owner listed: "tips: a, b, c", one per line, or "1. a 2. b". */
export function itemsIn(text: string): string[] {
  const lines = text.split(/\n+/).map((l) => l.replace(/^\s*(\d+[.)]|[-•*])\s*/, "").trim()).filter(Boolean);
  if (lines.length >= 3) return lines.slice(1).map((l) => cap(l.replace(/[.;]+$/, "")));
  const numbered = text.split(/\s(?=\d+[.)]\s)/).slice(1).map((x) => x.replace(/^\d+[.)]\s*/, "").trim()).filter(Boolean);
  if (numbered.length >= 2) return numbered.map((l) => cap(l.replace(/[.;,]+$/, "")));
  const colon = text.match(/:\s*([\s\S]+)$/);
  if (colon) {
    const parts = colon[1].split(/\s*(?:;|,|\band\b)\s*/i).map((x) => x.trim()).filter((x) => x.length > 1);
    if (parts.length >= 2) return parts.map((l) => cap(l.replace(/[.]+$/, "")));
  }
  return [];
}

function intentOf(t: string): Intent {
  if (/(\d{1,2}\s?% ?off|half price|\bsale\b|discount|\boffer\b|\bdeals?\b|£\s?\d+\s?off|\bfree\b|2 for 1|two for one|bogof|voucher|promo)/.test(t)) return "offer";
  if (new RegExp(`\\b(${LIST_WORDS}|how to|guide)\\b`).test(t)) return "tips";
  if (/\b(hiring|vacanc|job opening|join (our|the) team|we're looking for|recruiting|apprentice)/.test(t)) return "hiring";
  if (/\b(christmas|xmas|easter|halloween|valentine|mother'?s day|father'?s day|new year|black friday|bonfire|diwali|eid|summer|spring|autumn|winter)\b/.test(t)) return "seasonal";
  if (/\b(opening hours|our hours|open (late|on|from|till|until)|bank holiday|closed|reopen|now open)\b/.test(t)) return "opening";
  if (/\b(event|workshop|class|tasting|party|launch night|open day|pop[- ]?up|market|live music|quiz)\b/.test(t)) return "event";
  if (/\b(new|launch|introducing|now (offering|doing|available|stocking))\b/.test(t)) return "new";
  if (/\b(reviews?|testimonials?|feedback|what (our )?customers say)\b/.test(t)) return "review";
  if (/\b(thank|anniversary|birthday|milestone|followers|years in business)\b/.test(t)) return "thanks";
  if (/\b(services|what we do|menu|prices|price list|about us|meet the team|who we are)\b/.test(t)) return "services";
  return "general";
}

const WHEN = /\b(this (weekend|week|month|friday|saturday|sunday|monday|tuesday|wednesday|thursday)|today( only)?|tonight|tomorrow|all (week|month|weekend)|until [a-z]+day|until the end of [a-z]+|on (mon|tues|wednes|thurs|fri|satur|sun)days?|every (mon|tues|wednes|thurs|fri|satur|sun)day|(mon|tues|wednes|thurs|fri|satur|sun)day|\d{1,2}(st|nd|rd|th)? (of )?(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*)\b/i;

function ctaFor(t: string, f: MakerFacts): string {
  if (/\b(book|appointment|slots?|availability|table)\b/.test(t)) return "Book now";
  if (/\b(shop|buy|order|stock|online)\b/.test(t)) return "Shop now";
  if (/\b(call|ring)\b/.test(t) && f.phone) return `Call ${f.phone}`;
  if (/\b(visit|come in|pop in|drop in|walk[- ]?ins?)\b/.test(t)) return "Pop in and see us";
  return f.url ? "Find out more" : "Message us";
}

function hashtagsFor(name: string, topic: string, services: string[]): string[] {
  const stop = new Set(["this", "that", "with", "your", "our", "from", "only", "weekend", "week", "today", "tonight", "tomorrow", "post", "about", "the", "and", "for", "off", "new", "all", "every", "until", "month", "tips", "ways", "things"]);
  const words = `${topic} ${services.slice(0, 2).join(" ")}`.toLowerCase().replace(/[^a-z\s]/g, " ").split(/\s+/).filter((w) => w.length > 3 && !stop.has(w));
  const tags = [name.replace(/[^A-Za-z0-9]/g, ""), ...[...new Set(words)].slice(0, 3).map(cap), "SmallBusiness", "ShopLocal"];
  return [...new Set(tags.filter(Boolean))].slice(0, 6).map((x) => `#${x}`);
}

/** Writes a post for a request, at the size the request asks for (or the size given). */
export function makePost(text: string, f: MakerFacts, sizeId?: string): MadePost {
  const size: SocialSize = sizeId ? sizeFor(sizeId) : sizeFor(text);
  const raw = text.trim();
  const t = raw.toLowerCase();
  const topic = clip(topicOf(raw.split("\n")[0]) || f.tagline || f.name, 110);
  let intent = intentOf(t);
  if (size.kind === "profile") intent = "general";
  const name = f.name || "us";
  const cta = ctaFor(t, f);
  const when = (raw.match(WHEN)?.[0] ?? "").replace(/^./, (c) => c.toUpperCase());
  const plainTopic = squash(topic.replace(WHEN, "")).replace(/[,\s]+$/, "");
  const frames: MadeFrame[] = [];
  let blanks = 0;
  const one = (eyebrow: string, headline: string, body: string, c = cta) => frames.push({ eyebrow, headline: clip(headline, 90), body: clip(body, 160), cta: c, role: "single" });

  if (size.kind === "cover") {
    one("", name, plainTopic && plainTopic.toLowerCase() !== name.toLowerCase() ? cap(plainTopic) : f.tagline, "");
  } else if (size.kind === "profile") {
    one("", name, "", "");
  } else if (intent === "offer") {
    const pct = t.match(/(\d{1,2})\s?% ?off/)?.[1];
    const pounds = t.match(/£\s?(\d+)\s?off/)?.[1];
    const half = /half price/.test(t);
    const big = pct ? `${pct}% off` : pounds ? `£${pounds} off` : half ? "Half price" : "";
    const thing = cap(squash(plainTopic.replace(/\d{1,2}\s?% ?off|£\s?\d+\s?off|half price/gi, "")).replace(/^(on|for|all|any)\s+/i, "")) || "";
    if (big) one(when || "Limited offer", thing ? `${big} ${thing.toLowerCase()}` : big, when ? `At ${name}. Don't miss it.` : `At ${name}, for a limited time.`);
    else one(when || "Special offer", cap(plainTopic), `At ${name}.`);
  } else if (intent === "new") {
    const thing = cap(squash(plainTopic.replace(/\b(new|launching|launch|introducing|now (offering|doing|available|stocking))\b/gi, ""))) || cap(plainTopic);
    one("New", thing, when ? `${when} at ${name}.` : `Now at ${name}.`, /book/.test(t) ? "Book yours" : cta);
  } else if (intent === "hiring") {
    const role = raw.match(/hiring (?:an? )?([a-z][a-z -]{2,30}?)(?:\s+(?:to|in|at|for)\b|[.,!]|$)/i)?.[1];
    one("We're hiring", role ? `${cap(role.trim())} wanted` : `Join the ${name} team`, role ? `Come and work with us at ${name}.` : cap(plainTopic.replace(/\b(we're )?hiring\b/i, "").trim()) || `We're looking for great people.`, "Apply today");
  } else if (intent === "event") {
    one(when || "Save the date", cap(plainTopic), `At ${name}.`, /book|ticket/.test(t) ? "Book your place" : "See you there");
  } else if (intent === "opening") {
    one("Opening hours", cap(plainTopic) || "We're open", f.hours ? clip(f.hours, 150) : `Come and see us at ${name}.`, "See you soon");
  } else if (intent === "seasonal") {
    const season = raw.match(/\b(christmas|xmas|easter|halloween|valentine'?s?( day)?|mother'?s day|father'?s day|new year|black friday|bonfire night|diwali|eid|summer|spring|autumn|winter)\b/i)?.[0] ?? "";
    const greet: Record<string, string> = { christmas: "Merry Christmas", xmas: "Merry Christmas", easter: "Happy Easter", halloween: "Happy Halloween", "new year": "Happy New Year", diwali: "Happy Diwali", eid: "Eid Mubarak" };
    const g = greet[season.toLowerCase()] ?? cap(season);
    const rest = cap(squash(plainTopic.replace(new RegExp(season, "i"), "")).replace(/^(at|for|on)\s+/i, ""));
    one(g, rest || `${g} from ${name}`, rest ? `From all of us at ${name}.` : f.tagline, cta);
  } else if (intent === "review") {
    const quote = raw.match(/"([^"]{8,220})"/)?.[1];
    const who = raw.match(/"\s*[-,]?\s*(?:by|from)?\s*([A-Z][a-z]+)/)?.[1];
    if (quote) one(/5[ -]?star|five[ -]?star/.test(t) ? "★★★★★" : "What our customers say", `“${quote}”`, who ? who : "", "Read more reviews");
    else one("Reviews", "What our customers say", `Read real reviews from customers of ${name} on our website.`, "Read our reviews");
  } else if (intent === "thanks") {
    one(name, cap(plainTopic), `From all of us at ${name}.`, cta);
  }

  // Carousels: a cover, the points, then a last slide that says what to do next.
  const listed = itemsIn(raw);
  if (isCarousel(size) || (intent === "tips" && frames.length === 0) || (intent === "services" && frames.length === 0)) {
    const max = Math.max(3, Math.min(size.maxSlides ?? 10, 10));
    const countWord = t.match(new RegExp(`\\b(\\d+|two|three|four|five|six|seven|eight|nine|ten)\\s+(?:[a-z]+\\s+)?(${LIST_WORDS})\\b`));
    const asked = countWord ? (NUM[countWord[1]] ?? Number(countWord[1])) : 0;
    let points: { headline: string; body: string }[] = [];
    let coverHead = "", coverEye = "";
    if (intent === "tips" || listed.length) {
      const n = Math.min(max - 2, listed.length || asked || 3);
      const subject = squash(plainTopic.replace(/^(\d+|two|three|four|five|six|seven|eight|nine|ten)\s+/i, "").split(":")[0]);
      coverEye = name;
      coverHead = cap(subject) || "A few tips";
      points = Array.from({ length: n }, (_, i) => listed[i]
        ? { headline: clip(listed[i], 80), body: "" }
        : { headline: `Tip ${i + 1}`, body: "Tap Edit words to write this tip." });
      blanks = points.filter((p) => p.body.startsWith("Tap")).length;
    } else if (frames.length) {
      // An offer, event or news as a carousel: the main slide, then what's included, then how to get it.
      const main = frames.splice(0)[0];
      coverEye = main.eyebrow; coverHead = main.headline;
      points = f.services.slice(0, Math.min(3, max - 2)).map((s) => ({ headline: s, body: main.body }));
      if (!points.length) points = [{ headline: main.body || `At ${name}`, body: f.tagline }];
    } else {
      coverEye = name;
      coverHead = intent === "services" || !plainTopic ? `What we do at ${name}` : cap(plainTopic);
      points = (f.services.length ? f.services : [f.tagline || name]).slice(0, Math.min(4, max - 2)).map((s) => ({ headline: s, body: "" }));
    }
    frames.length = 0;
    frames.push({ eyebrow: coverEye, headline: clip(coverHead, 90), body: "", cta: "Swipe", role: "cover" });
    points.forEach((p, i) => frames.push({ eyebrow: "", headline: p.headline, body: clip(p.body, 160), cta: "", role: "point", n: i + 1 }));
    frames.push({ eyebrow: name, headline: intent === "tips" ? "Found this useful?" : "Want to know more?", body: intent === "tips" ? `Save it for later, and follow ${name} for more.` : f.tagline || `Get in touch with ${name}.`, cta, role: "end" });
  }

  if (!frames.length) {
    one(name, cap(plainTopic) || f.tagline || name, plainTopic && f.tagline ? f.tagline : `At ${name}.`);
  }

  const lead = frames[0];
  const hook = lead.role === "cover" ? lead.headline : [lead.eyebrow && lead.eyebrow !== name ? lead.eyebrow : "", lead.headline].filter(Boolean).join(": ");
  const hashtags = hashtagsFor(name, plainTopic, f.services);
  const ctaLine = frames[frames.length - 1].cta || cta;
  const lines: string[] = [];
  const add = (x: string) => { const v = x.trim(); if (v && !lines.some((l) => l.toLowerCase().includes(v.toLowerCase().replace(/[.!?]$/, "")))) lines.push(/[.!?…”]$/.test(v) ? v : `${v}.`); };
  add(hook);
  add(lead.role === "cover" ? `Swipe through for all ${frames.length - 2}` : lead.body);
  if (lead.role !== "cover" && size.kind === "cover" && f.tagline) add(f.tagline);
  add([ctaLine && ctaLine !== "Swipe" ? ctaLine : "", f.url].filter(Boolean).join(": "));
  const caption = lines.join("\n\n");

  const style: MadeStyle = size.kind === "profile" || size.kind === "cover" ? "brand" : intent === "offer" ? "bold" : intent === "tips" || intent === "services" ? "clean" : "photo";
  return { v: 1, size: size.id, intent, topic: plainTopic, frames, caption: size.kind === "profile" ? "" : caption, hashtags: size.kind === "profile" ? [] : hashtags, style, blanks };
}

/** Is this message asking Ziggy for a social media design? */
export function wantsSocialDesign(text: string): boolean {
  const t = ` ${text.toLowerCase()} `;
  if (/\b(announcement bar|top bar|announcement on my (site|website))\b/.test(t)) return false;
  if (/\b(instagram|insta|facebook|tik ?tok|linked ?in|pinterest|youtube|threads|snapchat|twitter|social( media)?)\b/.test(t)) return true;
  return /\b(carousel|slides|story|stories|reel cover|thumbnail|cover photo|banner|header image|graphic|post (for|about|promoting)|a post\b|pin\b|profile (photo|picture))/.test(t);
}

/** Is this message asking what sizes to use? */
export const asksSizes = (text: string) => /\b(sizes?|dimensions?|what size|how big|pixels?|aspect ratio|resolution)\b/i.test(text);
