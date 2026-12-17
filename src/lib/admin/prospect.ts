// The prospect report: Ghozio reads a business's public website and shows, honestly, what could be
// winning them more customers and which AI teammate would help. Pure functions only: the pages
// have already been fetched safely, so everything here is easy to test. Page text is untrusted data.
import { parse } from "node-html-parser";
import type { PageRead } from "@/lib/brain-scan";

export type ProspectArea = "found" | "customers" | "social";
export type Helper = "dex" | "pip" | "dot" | "millie" | "ziggy" | "penny" | "ace" | "scout" | "bruno";

export type ProspectCheck = {
  id: string;
  area: ProspectArea;
  title: string;
  ok: boolean;
  /** What we saw, in plain words. */
  found: string;
  /** Why it matters to the business. */
  why: string;
  helper: Helper;
};

export type ProspectReport = {
  v: 1;
  url: string;
  host: string;
  name: string;
  description: string;
  /** The Facebook page the sender typed, cleaned. Empty when none was given. */
  facebook: string;
  /** Whether the website links to that Facebook page (null when none was given). */
  facebookLinked: boolean | null;
  socials: string[];
  pagesRead: number;
  /** How long the home page took to arrive at our server, in milliseconds. */
  ms: number;
  checkedAt: string;
  checks: ProspectCheck[];
  /** 0 to 100: the share of checks that passed. */
  score: number;
  helpers: { id: Helper; points: string[] }[];
};

export const AREA_LABEL: Record<ProspectArea, string> = {
  found: "Getting found on Google",
  customers: "Turning visitors into customers",
  social: "Social media and staying in touch",
};

const clean = (s: string | null | undefined) => (s ?? "").replace(/\s+/g, " ").trim();

/** "facebook.com/bloomleeds" becomes "https://www.facebook.com/bloomleeds". Null when it isn't a Facebook page. */
export function normaliseFacebook(raw: string): string | null {
  const s = clean(raw).slice(0, 300);
  if (!s) return null;
  try {
    const u = new URL(/^https?:\/\//i.test(s) ? s : `https://${s}`);
    if (!/^(www\.|m\.|web\.)?(facebook\.com|fb\.com|fb\.me)$/i.test(u.hostname)) return null;
    const path = u.pathname.replace(/\/+$/, "");
    if (!path || path === "/") return null;
    const id = u.pathname.startsWith("/profile.php") ? `/profile.php?id=${u.searchParams.get("id") ?? ""}` : path;
    return `https://www.facebook.com${id}`;
  } catch { return null; }
}

/** The part of a Facebook address that names the page, for comparing two links. */
export function facebookKey(url: string): string {
  try {
    const u = new URL(url);
    if (u.pathname.startsWith("/profile.php")) return `id:${u.searchParams.get("id") ?? ""}`;
    const parts = u.pathname.split("/").filter(Boolean);
    const page = parts[0] === "pages" ? parts[parts.length - 1] : parts[0];
    return (page ?? "").toLowerCase();
  } catch { return ""; }
}

export type HtmlFacts = {
  viewport: boolean; h1: number; images: number; withAlt: number;
  localBusiness: boolean; structured: boolean; copyright: number | null;
  newsletter: boolean; form: boolean; chat: boolean;
};

const BUSINESS_TYPES = /"@type"\s*:\s*\[?\s*"(LocalBusiness|Organization|Restaurant|Store|ProfessionalService|HealthAndBeautyBusiness|BeautySalon|HairSalon|Dentist|Florist|Bakery|CafeOrCoffeeShop|AutoRepair|HomeAndConstructionBusiness|Plumber|Electrician|LegalService|AccountingService|MedicalBusiness|SportsActivityLocation|FoodEstablishment|LodgingBusiness|[A-Za-z]+Business)"/;

/** Things only the raw page shows: mobile setup, headings, photo descriptions, Google's business details. */
export function htmlFacts(html: string): HtmlFacts {
  const root = parse(html, { blockTextElements: { script: true, style: false, noscript: false, pre: false } });
  const imgs = root.querySelectorAll("img").filter((i) => !/^data:/.test(i.getAttribute("src") ?? "") && !/(pixel|spacer|tracking)/i.test(i.getAttribute("src") ?? ""));
  const ld = root.querySelectorAll('script[type="application/ld+json"]').map((s) => s.text).join("\n");
  const text = clean(root.querySelector("body")?.text ?? "");
  const years = [...text.matchAll(/(?:©|&copy;|copyright)\s*(?:\d{4}\s*[-–]\s*)?((?:19|20)\d{2})/gi)].map((m) => Number(m[1]));
  return {
    viewport: !!root.querySelector('meta[name="viewport"]'),
    h1: root.querySelectorAll("h1").filter((h) => clean(h.text)).length,
    images: imgs.length,
    withAlt: imgs.filter((i) => clean(i.getAttribute("alt")).length > 2).length,
    structured: ld.length > 0,
    localBusiness: BUSINESS_TYPES.test(ld),
    copyright: years.length ? Math.max(...years) : null,
    newsletter: /\b(newsletter|subscribe|sign up for (our )?(news|updates|offers)|mailing list)\b/i.test(text) || !!root.querySelector('input[type="email"]'),
    form: !!root.querySelector("form"),
    chat: /(tawk\.to|intercom|crisp\.chat|livechat|drift\.com|tidio|zendesk|hubspot.*conversations|messenger)/i.test(html),
  };
}

export type ProspectInput = {
  pages: PageRead[];
  /** Raw HTML of the home page. */
  html: string;
  /** Raw HTML of the other pages read. */
  more?: string[];
  facebook: string;
  ms: number;
  today: Date;
};

const has = (s: string, re: RegExp) => re.test(s);

/** The business's name: from the page's own name, the title, or the web address. */
export function businessName(page: PageRead): string {
  const host = new URL(page.url).hostname.replace(/^www\./, "");
  const first = clean(page.title.split(/\s[|\-–—:·]\s|\s[|–—·]\s?/)[0]);
  const h1 = page.blocks.find((b) => b.t === "h1")?.text ?? "";
  const name = first && first.length <= 50 && !/^(home|welcome|homepage)$/i.test(first) ? first : h1.length <= 40 ? h1 : "";
  return (name || host).slice(0, 60);
}

/** Every check, what we saw, and which teammate would help. */
export function buildReport(input: ProspectInput): ProspectReport {
  const home = input.pages[0];
  const url = home.url;
  const host = new URL(url).hostname.replace(/^www\./, "");
  const all = [input.html, ...(input.more ?? [])].join("\n");
  const facts = htmlFacts(input.html);
  const allFacts = (input.more ?? []).map(htmlFacts);
  const text = input.pages.map((p) => [p.title, p.description, ...p.blocks.map((b) => b.text)].join(" ")).join(" ");
  const socials = [...new Set(input.pages.flatMap((p) => p.socials))];
  const fb = input.facebook ? normaliseFacebook(input.facebook) : null;
  const fbOnSite = socials.filter((s) => /facebook\.com/i.test(s));
  const facebookLinked = fb ? fbOnSite.some((s) => facebookKey(s) === facebookKey(fb)) : null;
  const year = input.today.getFullYear();

  const title = clean(home.title);
  const desc = clean(home.description);
  const phone = !!home.phone || input.pages.some((p) => p.phone) || /href=["']tel:/i.test(all) || /(\+44\s?\d{3,4}|\(?0\d{3,4}\)?)[\s-]?\d{3}[\s-]?\d{3,4}/.test(text);
  const email = input.pages.some((p) => p.email) || /href=["']mailto:/i.test(all);
  const form = facts.form || allFacts.some((f) => f.form);
  const booking = has(text, /\b(book (now|online|a|an|your|in)|booking|appointments?|reserve|reservation)\b/i) || /(calendly|fresha|booksy|treatwell|setmore|simplybook|acuityscheduling|opentable|resdiary|square\.site\/book|squareup\.com\/appointments)/i.test(all);
  const prices = (text.match(/(?:£|\$|€)\s?\d{1,5}(?:[.,]\d{2})?/g) ?? []).length;
  const hours = has(text, /\b(opening (hours|times)|open (daily|every day|7 days)|(mon|tue|wed|thu|fri|sat|sun)[a-z]*\s*[-–:to ]+\s*\d{1,2}([:.]\d{2})?\s*(am|pm)?)/i) || input.pages.some((p) => p.blocks.some((b) => /\d{1,2}([:.]\d{2})?\s*(am|pm)\s*[-–]\s*\d{1,2}/i.test(b.text)));
  const reviews = has(text, /\b(reviews?|testimonials?|rated \d|trustpilot|what our (clients|customers) say|stars? from)\b|★/i) || /(trustpilot|elfsight|google-reviews|reviews\.io|feefo)/i.test(all);
  const insta = socials.some((s) => /instagram\.com|tiktok\.com/i.test(s));
  const newsletter = facts.newsletter || allFacts.some((f) => f.newsletter);
  const altShare = facts.images ? facts.withAlt / facts.images : 0;
  const local = facts.localBusiness || allFacts.some((f) => f.localBusiness);

  const checks: ProspectCheck[] = [
    { id: "secure", area: "found", title: "Secure website (https)", ok: url.startsWith("https://"), helper: "dex",
      found: url.startsWith("https://") ? "Your website loads securely." : "Your website doesn't load securely, so browsers can show a 'Not secure' warning.",
      why: "Google prefers secure websites, and a warning makes visitors leave." },
    { id: "title", area: "found", title: "A clear page title for Google", ok: title.length >= 15 && title.length <= 65, helper: "dex",
      found: !title ? "Your home page has no title, so Google has to guess what to show." : title.length < 15 ? `Your title is very short: "${title}".` : title.length > 65 ? `Your title is ${title.length} characters, so Google will cut it off.` : `Your title reads "${title}".`,
      why: "The title is the blue link people click in Google. It should say what you do and where." },
    { id: "description", area: "found", title: "A description for Google", ok: desc.length >= 50 && desc.length <= 170, helper: "dex",
      found: !desc ? "There's no description, so Google picks random words from your page." : desc.length < 50 ? "Your description is too short to sell you." : desc.length > 170 ? "Your description is too long, so Google cuts it off." : "You have a good description.",
      why: "This is the short text under your link in Google. A good one gets more people to click." },
    { id: "heading", area: "found", title: "One main heading", ok: facts.h1 === 1, helper: "dex",
      found: facts.h1 === 0 ? "Your home page has no main heading." : facts.h1 > 1 ? `Your home page has ${facts.h1} main headings, which muddles the message.` : "Your home page has one clear main heading.",
      why: "Google reads the main heading to understand what the page is about." },
    { id: "mobile", area: "found", title: "Set up for phones", ok: facts.viewport, helper: "dex",
      found: facts.viewport ? "Your website is set up to fit phone screens." : "Your website isn't set up for phone screens, so it may look tiny or need zooming.",
      why: "Most local searches happen on a phone, and Google ranks phone-friendly websites higher." },
    { id: "alt", area: "found", title: "Photos described for Google", ok: facts.images > 0 && altShare >= 0.8, helper: "dex",
      found: facts.images === 0 ? "We couldn't find any photos on your home page." : `${facts.withAlt} of your ${facts.images} home page photos have a description.`,
      why: "Photo descriptions help you show up in Google Images and help people using screen readers." },
    { id: "local", area: "found", title: "Business details Google can read", ok: local, helper: "dex",
      found: local ? "Your website tells Google your business details in its own format." : "Your website doesn't give Google your business details (name, address, hours) in the format it reads best.",
      why: "These details help you appear in local results and on Google Maps." },
    { id: "speed", area: "found", title: "Quick to load", ok: input.ms > 0 && input.ms < 1800, helper: "dex",
      found: `Your home page took ${(input.ms / 1000).toFixed(1)} seconds to reach our server.`,
      why: "Slow pages lose visitors, especially on phones. Every second counts." },

    { id: "phone", area: "customers", title: "Phone number easy to find", ok: phone, helper: "dot",
      found: phone ? "Your phone number is on your website." : "We couldn't find a phone number on your website.",
      why: "Lots of customers still want to call. When you can't answer, a missed call is often a lost customer." },
    { id: "contact", area: "customers", title: "A way to send a message", ok: email || form, helper: "pip",
      found: form ? "Your website has a contact form." : email ? "Your website has an email address, but no contact form." : "We couldn't find a contact form or an email address.",
      why: "People who aren't ready to call still want to ask a question. Fast replies win the job." },
    { id: "booking", area: "customers", title: "Book online", ok: booking, helper: "dot",
      found: booking ? "Your website mentions booking or appointments." : "We couldn't see a way to book online.",
      why: "Many customers book outside opening hours. If they can't, they book with someone who lets them." },
    { id: "prices", area: "customers", title: "Prices shown", ok: prices >= 2, helper: "pip",
      found: prices >= 2 ? "Your website shows prices." : "We couldn't see prices on your website.",
      why: "Visitors who can't see a price often leave to find one elsewhere, or send a question and wait." },
    { id: "hours", area: "customers", title: "Opening hours shown", ok: hours, helper: "dot",
      found: hours ? "Your opening hours are on your website." : "We couldn't find your opening hours.",
      why: "'Are you open?' is one of the most common questions. Clear hours save calls and win visits." },
    { id: "reviews", area: "customers", title: "Reviews on your website", ok: reviews, helper: "millie",
      found: reviews ? "Your website shows reviews or testimonials." : "We couldn't see reviews or testimonials on your website.",
      why: "Most people read reviews before choosing a local business. Showing them builds trust fast." },

    ...(fb ? [{
      id: "facebook", area: "social" as const, title: "Facebook page linked from your website", ok: !!facebookLinked, helper: "ziggy" as const,
      found: facebookLinked ? "Your website links to your Facebook page." : fbOnSite.length ? "Your website links to a different Facebook page from the one we were given." : "Your website doesn't link to your Facebook page.",
      why: "Linking the two lets customers check you out on Facebook and helps Google connect them to you.",
    }] : [{
      id: "facebook", area: "social" as const, title: "Facebook page", ok: fbOnSite.length > 0, helper: "ziggy" as const,
      found: fbOnSite.length ? "Your website links to a Facebook page." : "We couldn't find a Facebook page linked from your website.",
      why: "Lots of local customers look for businesses on Facebook before they get in touch.",
    }]),
    { id: "instagram", area: "social", title: "Instagram or TikTok", ok: insta, helper: "ziggy",
      found: insta ? "Your website links to Instagram or TikTok." : "We couldn't find Instagram or TikTok linked from your website.",
      why: "Short videos and photos are how many people find new local businesses now." },
    { id: "newsletter", area: "social", title: "A way to stay in touch by email", ok: newsletter, helper: "penny",
      found: newsletter ? "Your website asks visitors for their email address." : "We couldn't see a newsletter or email sign-up.",
      why: "An email list brings customers back again and again, and you don't pay per message." },
    ...(facts.copyright && facts.copyright < year - 1 ? [{
      id: "fresh", area: "social" as const, title: "Looks up to date", ok: false, helper: "ziggy" as const,
      found: `Your website footer still says ${facts.copyright}.`,
      why: "Old dates make visitors wonder if you're still open. Fresh posts and news show you're busy.",
    }] : []),
  ];

  const passed = checks.filter((c) => c.ok).length;
  return {
    v: 1, url, host, name: businessName(home), description: desc.slice(0, 300),
    facebook: fb ?? "", facebookLinked, socials, pagesRead: input.pages.length, ms: Math.round(input.ms),
    checkedAt: input.today.toISOString(), checks,
    score: Math.round((passed / Math.max(1, checks.length)) * 100),
    helpers: helpersFor(checks),
  };
}

/** What each teammate would do for this business, starting with the ones its gaps call for. */
const HELP: Record<string, string> = {
  secure: "Flag what needs fixing so your website loads securely",
  title: "Write a page title that says what you do and where",
  description: "Write a Google description that makes people click",
  heading: "Check your headings so Google understands each page",
  mobile: "Check your website works properly on phones",
  alt: "Describe your photos so they show up in Google Images",
  local: "Make sure Google can read your business details",
  speed: "Spot what's slowing your website down",
  phone: "Text back missed callers within seconds, so they don't ring someone else",
  booking: "Offer real free times and help customers book",
  hours: "Answer 'are you open?' day and night, using your real hours",
  contact: "Draft a friendly reply to every enquiry in seconds, ready for you to send",
  prices: "Answer price questions quickly using the details you give the team",
  reviews: "Draft a thoughtful reply to every review, good or bad",
  facebook: "Plan and design a week of Facebook posts in your brand",
  instagram: "Turn your photos into posts, carousels and short videos",
  fresh: "Keep your social media fresh every week, so people can see you're busy",
  newsletter: "Write newsletters and offers that bring customers back",
};
const ALWAYS: Record<Helper, string[]> = {
  dex: ["Check how your website looks in Google and what to fix first"],
  pip: ["Reply to enquiries from your website, in your tone of voice"],
  dot: ["Draft text replies to missed calls and customer texts"],
  millie: ["Reply to reviews so every customer feels heard"],
  ziggy: ["Learn which posts get the most likes and comments, and plan more like them"],
  penny: ["Write emails people actually open"],
  ace: ["Write Facebook and Google ads that bring in local customers"],
  scout: ["Look at your competitors and show you where you can win"],
  bruno: ["Run your follow-ups and reminders so nothing slips"],
};
const ORDER: Helper[] = ["pip", "dot", "millie", "ziggy", "dex", "penny", "ace", "scout", "bruno"];

export function helpersFor(checks: ProspectCheck[]): { id: Helper; points: string[] }[] {
  const out = new Map<Helper, string[]>();
  for (const c of checks) if (!c.ok && HELP[c.id]) out.set(c.helper, [...(out.get(c.helper) ?? []), HELP[c.id]]);
  const needed = ORDER.filter((h) => out.has(h));
  const rest = ORDER.filter((h) => !out.has(h));
  return [...needed, ...rest].map((id) => ({ id, points: [...new Set([...(out.get(id) ?? []), ...ALWAYS[id]])].slice(0, 3) }));
}

/** The three gaps most likely to be costing customers, for the cover page. */
export function quickWins(r: ProspectReport): ProspectCheck[] {
  const weight: Record<string, number> = { phone: 10, booking: 9, contact: 9, reviews: 8, mobile: 8, title: 7, hours: 7, description: 6, prices: 6, secure: 6, facebook: 5, instagram: 5, local: 5, speed: 4, newsletter: 4, fresh: 4, heading: 3, alt: 2 };
  return r.checks.filter((c) => !c.ok).sort((a, b) => (weight[b.id] ?? 0) - (weight[a.id] ?? 0)).slice(0, 3);
}

export function scoreWord(score: number): string {
  return score >= 85 ? "Strong" : score >= 65 ? "Good, with room to grow" : score >= 45 ? "Missing some easy wins" : "Lots of room to grow";
}
