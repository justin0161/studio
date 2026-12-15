// Ace, the paid ads teammate: Facebook/Instagram ads, a Google search ad and a budget plan.
// Pure functions shared by the server and the desk, so they're easy to test.
//
// Honest by design: Ace doesn't connect to Meta or Google ad accounts yet. He writes the ads,
// checks them against each platform's character limits, and the owner copies them in.
// Budgets are worked out here from the owner's own number, never by the AI.
import type { BusinessFacts } from "./work";
import { cleanText, type AdChannel, type AdGoal, type AdsResult, type MetaAd } from "./roster";

/** Character limits. Google's are hard limits; Meta's are what shows before "See more" or gets cut off. */
export const LIMITS = {
  metaPrimary: 125, metaHeadline: 40, metaDescription: 30,
  googleHeadline: 30, googleDescription: 90, googlePath: 15,
  googleHeadlines: { min: 3, max: 15 }, googleDescriptions: { min: 2, max: 4 },
} as const;

export const AD_GOALS: { value: AdGoal; label: string; desc: string }[] = [
  { value: "enquiries", label: "More enquiries", desc: "Calls, messages and quotes" },
  { value: "bookings", label: "More bookings", desc: "Fill your diary" },
  { value: "visits", label: "More website visits", desc: "Get people looking" },
  { value: "offer", label: "Promote an offer", desc: "A deal or something new" },
];

/** Meta's own button labels, picked by goal. */
export const META_CTAS = ["Contact us", "Get quote", "Book now", "Learn more", "Get offer", "Call now", "Send message"] as const;
const CTA: Record<AdGoal, string> = { enquiries: "Get quote", bookings: "Book now", visits: "Learn more", offer: "Get offer" };

export const CURRENCIES = ["£", "$", "€"] as const;
export const BUDGET = { min: 1, max: 1000, start: 10 };

export type AdsInput = { goal: AdGoal; promote: string; area: string; budget: number; currency: string; channels: AdChannel[] };

export function cleanAdsInput(b: Record<string, unknown>): AdsInput {
  const goal = AD_GOALS.some((g) => g.value === b.goal) ? (b.goal as AdGoal) : "enquiries";
  const channels = (Array.isArray(b.channels) ? b.channels : []).filter((c): c is AdChannel => c === "meta" || c === "google");
  const n = Math.round(Number(b.budget) * 2) / 2;
  return {
    goal,
    promote: cleanText(b.promote, 200),
    area: cleanText(b.area, 60),
    budget: Number.isFinite(n) ? Math.min(BUDGET.max, Math.max(BUDGET.min, n)) : BUDGET.start,
    currency: (CURRENCIES as readonly string[]).includes(String(b.currency)) ? String(b.currency) : "£",
    channels: channels.length ? [...new Set(channels)] : ["meta", "google"],
  };
}

/* ------------------------------------------------------------ helpers */

/** The town from an address like "12 High Street, Leeds LS1 4AB" (skips postcodes and house numbers). */
export function townFrom(address: string): string {
  const parts = address.split(/[,\n]/).map((p) => p.replace(/\b[A-Z]{1,2}\d[A-Z\d]?\s*\d[A-Z]{2}\b/i, "").trim()).filter(Boolean);
  const town = [...parts].reverse().find((p) => !/\d/.test(p) && !/^(uk|united kingdom|england|scotland|wales|northern ireland)$/i.test(p));
  return town ?? "";
}

/** The first candidate that fits, else the first one cut at a word boundary. */
export function fit(max: number, ...candidates: string[]): string {
  const list = candidates.map((c) => c.replace(/\s+/g, " ").trim()).filter(Boolean);
  const ok = list.find((c) => c.length <= max);
  if (ok) return ok;
  const c = list[0] ?? "";
  const cut = c.slice(0, max + 1);
  const at = cut.lastIndexOf(" ");
  return (at > max * 0.5 ? cut.slice(0, at) : c.slice(0, max)).replace(/[\s,;:.-]+$/, "");
}

const lower = (s: string) => s.charAt(0).toLowerCase() + s.slice(1);
const upper = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const uniqBy = (xs: string[]) => { const seen = new Set<string>(); return xs.filter((x) => { const k = x.toLowerCase(); if (!x || seen.has(k)) return false; seen.add(k); return true; }); };
const slug = (s: string, max: number) => fit(max, s.toLowerCase().replace(/&/g, "and").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")).replace(/-+$/, "");

/** Splits the daily budget: search catches people already looking, so it gets more when you want enquiries or bookings. */
export function splitBudget(daily: number, channels: AdChannel[], goal: AdGoal) {
  if (!channels.includes("google")) return { meta: daily, google: 0 };
  if (!channels.includes("meta")) return { meta: 0, google: daily };
  const share = goal === "enquiries" || goal === "bookings" ? 0.6 : 0.4;
  const google = Math.round(daily * share * 2) / 2;
  return { meta: Math.round((daily - google) * 2) / 2, google };
}

/** About a month's spend at this daily budget (ad platforms average over 30.4 days). */
export const monthly = (daily: number) => Math.round(daily * 30.4);

const NEGATIVES = ["jobs", "careers", "salary", "course", "training", "how to", "diy", "second hand"];

/** "https://www.happypaws.co.uk/about" -> "happypaws.co.uk". */
export const domainOf = (url: string) => url.replace(/^https?:\/\/(www\.)?/i, "").replace(/[/?#].*$/, "").toLowerCase();
const brandOf = (f: BusinessFacts) => ({ name: f.name, domain: domainOf(f.url) });

/* ------------------------------------------------------------ template drafts */

/** Ace's ads without live AI: built only from what the website says and what the owner typed. */
export function draftAds(f: BusinessFacts, m: AdsInput): AdsResult {
  const area = m.area || townFrom(f.address);
  const svc = m.promote || f.services[0] || f.tagline || "what we do";
  const svcL = lower(svc);
  const inArea = area ? ` in ${area}` : "";
  const list = f.services.slice(0, 3).map(lower);
  const offers = list.length > 1 ? `${list.slice(0, -1).join(", ")} and ${list.at(-1)}` : list[0] ?? svcL;
  const next: Record<AdGoal, string> = {
    enquiries: f.phone ? "Call or message us for a quote." : "Message us for a quote.",
    bookings: "Book your spot today.",
    visits: "See what we do on our website.",
    offer: "Grab it while it lasts.",
  };
  const cta = CTA[m.goal];

  const meta: AdsResult["meta"] = m.channels.includes("meta") ? {
    ads: [
      {
        angle: "What you get",
        primary: fit(LIMITS.metaPrimary, `Looking for ${svcL}${inArea}? ${f.name} offers ${offers}. ${next[m.goal]}`, `Looking for ${svcL}${inArea}? Meet ${f.name}. ${next[m.goal]}`, `${upper(svcL)}${inArea} from ${f.name}.`),
        headline: fit(LIMITS.metaHeadline, `${upper(svcL)}${inArea}`, upper(svcL)),
        description: fit(LIMITS.metaDescription, f.name, "See what we do"),
        cta,
      },
      {
        angle: m.promote ? "The offer" : "Local",
        primary: fit(LIMITS.metaPrimary,
          m.promote ? `${upper(m.promote)} at ${f.name}${inArea}. ${next[m.goal]}` : `${area ? `${area}, meet` : "Meet"} ${f.name}: ${offers}. ${next[m.goal]}`,
          m.promote ? `${upper(m.promote)} at ${f.name}. ${next[m.goal]}` : `Meet ${f.name}. ${next[m.goal]}`),
        headline: fit(LIMITS.metaHeadline, m.promote ? upper(m.promote) : `${f.name}${inArea}`, f.name),
        description: fit(LIMITS.metaDescription, area ? `Local to ${area}` : f.name, f.name),
        cta,
      },
      {
        angle: "A question",
        primary: fit(LIMITS.metaPrimary, `Need ${svcL}? ${f.description ? fit(80, f.description) : `${f.name} can help.`} ${next[m.goal]}`, `Need ${svcL}? ${f.name} can help. ${next[m.goal]}`),
        headline: fit(LIMITS.metaHeadline, m.goal === "bookings" ? `Book ${svcL} with ${f.name}` : `${f.name} can help`, f.name),
        description: fit(LIMITS.metaDescription, upper(svcL), f.name),
        cta,
      },
    ],
    audience: {
      area: area || "[your town]",
      radius: area ? "10 miles around " + area : "10 miles around your business",
      ages: "18 to 65+",
      interests: uniqBy([...f.services.slice(0, 3), svc].map(upper)).slice(0, 4),
    },
    image: `A real photo of ${svcL}${f.services.length ? " you've done" : ""}, bright and close up, with no text on it.`,
  } : null;

  const headlines = uniqBy([
    f.name, `${upper(svcL)}${inArea}`, area ? `${upper(svcL)} ${area}` : "", area ? `Local ${svcL}` : "",
    ...f.services.slice(0, 6).map(upper),
    m.promote ? upper(m.promote) : "",
    { enquiries: "Get a quote today", bookings: "Book your appointment", visits: "See what we offer", offer: "See the offer" }[m.goal],
    f.phone ? "Call us today" : "Message us today",
    area ? `Serving ${area}` : "",
    f.tagline,
  ].filter((h) => h && h.length <= LIMITS.googleHeadline)).slice(0, LIMITS.googleHeadlines.max);
  // Always at least three, even for long names
  for (const h of [fit(LIMITS.googleHeadline, f.name), fit(LIMITS.googleHeadline, upper(svcL)), "Contact us today"]) if (headlines.length < LIMITS.googleHeadlines.min && !headlines.includes(h)) headlines.push(h);

  const descriptions = uniqBy([
    fit(LIMITS.googleDescription, `${f.name} offers ${offers}${inArea}. ${next[m.goal]}`, `${f.name} offers ${svcL}${inArea}. ${next[m.goal]}`),
    f.description ? fit(LIMITS.googleDescription, f.description) : "",
    m.promote ? fit(LIMITS.googleDescription, `${upper(m.promote)}. ${next[m.goal]}`) : "",
    fit(LIMITS.googleDescription, `Visit our website to see ${offers} and get in touch.`, "Visit our website to see what we do and get in touch."),
  ]).slice(0, LIMITS.googleDescriptions.max);

  const keyServices = uniqBy([svc, ...f.services].map(lower)).slice(0, 4);
  const google: AdsResult["google"] = m.channels.includes("google") ? {
    headlines,
    descriptions,
    paths: [slug(svc, LIMITS.googlePath), area ? slug(area, LIMITS.googlePath) : ""].filter(Boolean),
    keywords: uniqBy(keyServices.flatMap((k) => [area ? `"${k} ${area.toLowerCase()}"` : "", `"${k} near me"`, `[${k}${area ? ` ${area.toLowerCase()}` : ""}]`])).filter(Boolean).slice(0, 12),
    negatives: NEGATIVES,
  } : null;

  return { goal: m.goal, brand: brandOf(f), meta, google, budget: { daily: m.budget, currency: m.currency, ...splitBudget(m.budget, m.channels, m.goal) }, tips: tipsFor(m, f) };
}

function tipsFor(m: AdsInput, f: BusinessFacts): string[] {
  return [
    "Send people to the page that matches the ad, not just your home page.",
    m.channels.includes("meta") ? "Use a real photo of your work. Real photos look more trustworthy than stock ones." : "",
    m.channels.includes("google") ? "Check the search terms report after a week and add any that don't fit as negative keywords." : "",
    f.phone ? "Add your phone number as a call extension in Google Ads, so people can ring straight from the ad." : "",
    "Run the ads for 2 weeks before you judge them, then move money to whatever brings in the most enquiries.",
  ].filter(Boolean);
}

/* ------------------------------------------------------------ checking the AI's answer */

/** Keeps only what fits each platform's limits. The budget always comes from the owner's number. */
export function checkAds(raw: unknown, m: AdsInput, f: BusinessFacts): AdsResult | null {
  const o = (raw ?? {}) as Record<string, unknown>;
  const arr = (v: unknown) => (Array.isArray(v) ? v : []);
  let meta: AdsResult["meta"] = null;
  if (m.channels.includes("meta")) {
    const mo = (o.meta ?? {}) as Record<string, unknown>;
    const ads: MetaAd[] = arr(mo.ads).map((a) => {
      const x = (a ?? {}) as Record<string, unknown>;
      const cta = (META_CTAS as readonly string[]).find((c) => c.toLowerCase() === String(x.cta ?? "").toLowerCase()) ?? CTA[m.goal];
      return { angle: cleanText(x.angle, 30), primary: cleanText(x.primary, 300), headline: cleanText(x.headline, LIMITS.metaHeadline), description: cleanText(x.description, LIMITS.metaDescription), cta };
    }).filter((a) => a.primary && a.headline).slice(0, 3);
    if (!ads.length) return null;
    const au = (mo.audience ?? {}) as Record<string, unknown>;
    meta = {
      ads,
      audience: { area: cleanText(au.area, 60) || m.area, radius: cleanText(au.radius, 60), ages: cleanText(au.ages, 30) || "18 to 65+", interests: arr(au.interests).map((i) => cleanText(i, 40)).filter(Boolean).slice(0, 6) },
      image: cleanText(mo.image, 200),
    };
  }
  let google: AdsResult["google"] = null;
  if (m.channels.includes("google")) {
    const go = (o.google ?? {}) as Record<string, unknown>;
    const within = (v: unknown, max: number, n: number) => uniqBy(arr(v).map((x) => cleanText(x, 200).replace(/!/g, "")).filter((x) => x && x.length <= max)).slice(0, n);
    const headlines = within(go.headlines, LIMITS.googleHeadline, LIMITS.googleHeadlines.max);
    const descriptions = within(go.descriptions, LIMITS.googleDescription, LIMITS.googleDescriptions.max);
    if (headlines.length < LIMITS.googleHeadlines.min || descriptions.length < LIMITS.googleDescriptions.min) return null;
    google = {
      headlines, descriptions,
      paths: arr(go.paths).map((p) => slug(cleanText(p, 40), LIMITS.googlePath)).filter(Boolean).slice(0, 2),
      keywords: uniqBy(arr(go.keywords).map((k) => cleanText(k, 80).toLowerCase())).filter(Boolean).slice(0, 20),
      negatives: uniqBy(arr(go.negatives).map((k) => cleanText(k, 40).toLowerCase())).filter(Boolean).slice(0, 15),
    };
  }
  const tips = arr(o.tips).map((t) => cleanText(t, 200)).filter(Boolean).slice(0, 5);
  return { goal: m.goal, brand: brandOf(f), meta, google, budget: { daily: m.budget, currency: m.currency, ...splitBudget(m.budget, m.channels, m.goal) }, tips };
}

/** Everything as plain text, for pasting into a doc or an email to whoever runs the ad accounts. */
export function adsText(r: AdsResult): string {
  const out: string[] = [];
  if (r.meta) {
    out.push("FACEBOOK AND INSTAGRAM ADS");
    r.meta.ads.forEach((a, i) => out.push(`Ad ${i + 1}${a.angle ? ` (${a.angle})` : ""}\nPrimary text: ${a.primary}\nHeadline: ${a.headline}\nDescription: ${a.description}\nButton: ${a.cta}`));
    out.push(`Audience: ${r.meta.audience.radius || r.meta.audience.area}, ages ${r.meta.audience.ages}${r.meta.audience.interests.length ? `, interested in ${r.meta.audience.interests.join(", ")}` : ""}`);
    if (r.meta.image) out.push(`Image: ${r.meta.image}`);
  }
  if (r.google) {
    out.push("GOOGLE SEARCH AD");
    out.push(`Headlines:\n${r.google.headlines.join("\n")}`);
    out.push(`Descriptions:\n${r.google.descriptions.join("\n")}`);
    if (r.google.paths.length) out.push(`Display path: /${r.google.paths.join("/")}`);
    out.push(`Keywords:\n${r.google.keywords.join("\n")}`);
    out.push(`Negative keywords:\n${r.google.negatives.join("\n")}`);
  }
  const b = r.budget;
  out.push(`BUDGET\n${b.currency}${b.daily} a day (about ${b.currency}${monthly(b.daily)} a month)${b.meta && b.google ? `: ${b.currency}${b.meta} on Facebook and Instagram, ${b.currency}${b.google} on Google` : ""}`);
  if (r.tips.length) out.push(`TIPS\n${r.tips.map((t) => `- ${t}`).join("\n")}`);
  return out.join("\n\n");
}
