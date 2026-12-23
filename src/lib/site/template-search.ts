// Template search. Forgiving on purpose: people type "bakeries", "hairdresser",
// "cafe" or "resturant", and colours like "dark green", and still get the right
// templates first. Pure functions over the template list, so it's easy to test.

import { INDUSTRIES } from "./industries";
import { BUSINESS_DIRECTORY } from "./business-directory";
import { distance, fold, type Suggestion } from "./template-suggest";
export type { Suggestion };
import { DIMENSIONS, dimensionsOf } from "./three-d";
import { MOTION_FILTERS, PAGE_FILTERS, TEMPLATES, categoryLabel, industryOf, pageCount, type Template } from "./templates";
import { CATEGORY } from "./templates-modern";

export type TemplateSort = "best" | "name" | "most-pages" | "fewest-pages";
export type TemplateFilters = { q?: string; category?: string; pages?: string; look?: string; motion?: string; colour?: string; sort?: string; /** "1": top picks only. */ top?: string; /** "any": every 3D theme, or one kind of 3D (three-d.ts). */ d3?: string };
export type TemplateSearch = {
  results: Template[];
  /** "all": every word matched. "some": nothing matched every word, so these are the closest. */
  match: "all" | "some" | "none";
  /** The query with typos fixed, when that's what found the results. */
  corrected?: string;
};

export const SORTS: { key: TemplateSort; label: string }[] = [
  { key: "best", label: "Best match" },
  { key: "name", label: "Name A–Z" },
  { key: "most-pages", label: "Most pages" },
  { key: "fewest-pages", label: "Fewest pages" },
];

// ---------- colours ----------

export const COLOUR_FILTERS = [
  { key: "light", label: "Light", swatch: "#f6f4ef" },
  { key: "dark", label: "Dark", swatch: "#17161c" },
  { key: "red", label: "Red", swatch: "#d9443a" },
  { key: "orange", label: "Orange", swatch: "#e07a2c" },
  { key: "yellow", label: "Yellow", swatch: "#e2b42b" },
  { key: "green", label: "Green", swatch: "#3d9a5b" },
  { key: "teal", label: "Teal", swatch: "#1f9e9a" },
  { key: "blue", label: "Blue", swatch: "#3567d6" },
  { key: "purple", label: "Purple", swatch: "#7c4ddb" },
  { key: "pink", label: "Pink", swatch: "#d9558f" },
  { key: "neutral", label: "Black & white", swatch: "linear-gradient(135deg,#111 50%,#fff 50%)" },
] as const;

function hsl(hex: string): [number, number, number] {
  const n = parseInt(hex.replace("#", "").slice(0, 6), 16);
  if (Number.isNaN(n)) return [0, 0, 0.5];
  const r = (n >> 16) / 255, g = ((n >> 8) & 255) / 255, b = (n & 255) / 255;
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, d = mx - mn;
  const s = d ? d / (1 - Math.abs(2 * l - 1)) : 0;
  let h = 0;
  if (d) h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [(h * 60 + 360) % 360, s, l];
}

/** The colour words a template answers to: its main colour's family, and light or dark. */
export function colourOf(tpl: Template): string[] {
  const [h, s, l] = hsl(tpl.palette.primary);
  const family = s < 0.18 || l < 0.12 || l > 0.92 ? "neutral"
    : h < 15 || h >= 345 ? "red" : h < 40 ? "orange" : h < 65 ? "yellow" : h < 165 ? "green" : h < 200 ? "teal" : h < 255 ? "blue" : h < 290 ? "purple" : "pink";
  return [family, hsl(tpl.palette.background)[2] < 0.4 ? "dark" : "light"];
}

// ---------- words ----------

const STOP = new Set(("a an the and or for of in on to with my our your me i we need want looking look like website websites site sites template templates theme themes " +
  "design designs business company small local new good nice best modern? page?").split(/\s+/).filter((w) => !w.endsWith("?")));

/** Words people use that our templates call something else. Both directions are searched. */
const SYNONYMS: Record<string, string[]> = {
  cafe: ["coffee"], coffee: ["cafe"], coffeeshop: ["coffee", "cafe"],
  restaurant: ["dining", "bistro", "food"], eatery: ["restaurant"], diner: ["restaurant"], takeaway: ["restaurant", "food"],
  pub: ["bar"], bar: ["pub"], brewery: ["beer", "taproom"],
  hairdresser: ["hair", "salon"], hairdressers: ["hair", "salon"], hairdressing: ["hair", "salon"], barbershop: ["barber"], barbers: ["barber"],
  beautician: ["beauty"], nails: ["nail"], tattoo: ["tattoo", "ink"],
  gym: ["fitness"], fitness: ["gym"], trainer: ["personal training", "fitness"], pt: ["personal training"],
  dentist: ["dental"], dental: ["dentist"], doctor: ["clinic", "health"], gp: ["clinic"], physio: ["physiotherapy"], therapist: ["therapy"],
  vet: ["veterinary", "pets"], dog: ["pet", "dog"], cat: ["pet"], groomer: ["grooming"],
  lawyer: ["law", "solicitor", "legal"], attorney: ["law", "legal"], solicitor: ["law", "legal"], accountant: ["accounting", "accountancy"],
  builder: ["construction", "building"], plumber: ["plumbing"], electrician: ["electrical"], handyman: ["trades", "repairs"], roofer: ["roofing"], cleaner: ["cleaning"],
  gardener: ["garden", "landscap"], landscaper: ["landscap"],
  photographer: ["photography"], photo: ["photography"], artist: ["art", "portfolio"], designer: ["design", "portfolio"], freelancer: ["portfolio"],
  shop: ["store", "retail", "boutique"], store: ["shop", "retail"], ecommerce: ["shop", "store"], boutique: ["shop"],
  hotel: ["hotel", "stay"], bnb: ["b&b", "guesthouse"], airbnb: ["holiday", "stay"], cottage: ["holiday", "stay"],
  realtor: ["estate agent", "property"], estate: ["property"], agent: ["property"],
  wedding: ["weddings", "bridal"], weddings: ["wedding"], party: ["events"], dj: ["music", "events"],
  school: ["education", "tutor"], tutor: ["tutoring", "education"], nursery: ["childcare"], daycare: ["childcare", "nursery"],
  church: ["community", "faith"], charity: ["nonprofit", "community"], nonprofit: ["charity"],
  garage: ["mechanic", "car"], mechanic: ["garage", "car"], car: ["motoring", "garage"],
  saas: ["software", "tech", "app"], startup: ["tech", "saas"], agency: ["agency", "studio"],
  black: ["dark"], white: ["light"], night: ["dark"], gold: ["yellow"], grey: ["neutral"], gray: ["neutral"], monochrome: ["neutral"], minimal: ["minimal", "clean"],
  violet: ["purple"], navy: ["blue"], turquoise: ["teal"], brown: ["orange"], beige: ["light"], cream: ["light"],
  animation: ["animated"], animations: ["animated"], moving: ["animated"], "3-d": ["3d"],
  onepage: ["one page"], single: ["one page"], landing: ["one page"],
  top: ["top pick"], best: ["top pick"], featured: ["top pick"], popular: ["top pick"],
};


/** Plural and verb endings, so "bakeries" finds "bakery" and "salons" finds "salon". */
function stems(w: string): string[] {
  const out = [w];
  if (w.length > 4 && w.endsWith("ies")) out.push(w.slice(0, -3) + "y");
  else if (w.length > 4 && /(sh|ch|x|ss)es$/.test(w)) out.push(w.slice(0, -2));
  else if (w.length > 3 && w.endsWith("s") && !w.endsWith("ss")) out.push(w.slice(0, -1));
  if (w.length > 5 && w.endsWith("ing")) out.push(w.slice(0, -3));
  if (w.length > 4 && w.endsWith("er")) out.push(w.slice(0, -2));
  return out;
}

// ---------- the business directory ----------

/** What people call each business type (e.g. "Arborists" and "Tree surgeons" for one type). */
const DIRECTORY_NAMES = new Map<string, string[]>();
/** A whole query that names a business type, in any spelling of its last word, e.g. "italian restaurant". */
const DIRECTORY_PHRASES = new Map<string, string>();
for (const grp of BUSINESS_DIRECTORY) for (const [label, key] of grp.items) {
  DIRECTORY_NAMES.set(key, [...(DIRECTORY_NAMES.get(key) ?? []), label]);
  const words = fold(label).split(" ");
  const last = words.pop()!;
  for (const form of stems(last)) {
    const phrase = [...words, form].join(" ");
    if (!DIRECTORY_PHRASES.has(phrase)) DIRECTORY_PHRASES.set(phrase, key);
  }
}
const directoryMatch = (q: string): string | undefined => {
  const words = fold(q).split(" ").filter(Boolean);
  if (!words.length) return undefined;
  const last = words.pop()!;
  for (const form of stems(last)) {
    const hit = DIRECTORY_PHRASES.get([...words, form].join(" "));
    if (hit) return hit;
  }
  return undefined;
};

// ---------- index ----------

type Field = { text: string; tokens: string[]; weight: number };
type Entry = { tpl: Template; order: number; fields: Field[]; colours: string[]; dims: string[] };

const field = (text: string, weight: number): Field => { const t = fold(text); return { text: ` ${t} `, tokens: t.split(" ").filter(Boolean), weight }; };

let INDEX: Entry[] | null = null;
let VOCAB: string[] = [];
function index(): Entry[] {
  if (INDEX) return INDEX;
  INDEX = TEMPLATES.map((tpl, order) => {
    const ind = industryOf(tpl);
    const colours = colourOf(tpl);
    const dims: string[] = dimensionsOf(tpl);
    return {
      tpl, order, colours, dims,
      fields: [
        field(tpl.name, 10),
        field(ind.label, 8),
        field((DIRECTORY_NAMES.get(ind.key) ?? []).flatMap((n) => fold(n).split(" ").flatMap(stems)).join(" "), 5),
        field(tpl.tags.join(" "), 6),
        field(ind.keywords.join(" "), 5),
        field(tpl.style, 4),
        field(`${categoryLabel(tpl.category)} ${tpl.look}`, 3),
        field(`${colours.join(" ")} ${pageCount(tpl) === 1 ? "one page single page" : `${pageCount(tpl)} pages multi page`} ${tpl.motion === "subtle" ? "" : `animated ${tpl.motion}`}`, 3),
        field(tpl.location, 2),
        field(tpl.topPick ? "top pick" : "", 3),
        field(dims.length ? `3d ${DIMENSIONS.filter((d) => dims.includes(d.key)).map((d) => d.label).join(" ")}` : "", 4),
      ],
    };
  });
  VOCAB = [...new Set(INDEX.flatMap((e) => e.fields.flatMap((f) => f.tokens)).concat(Object.keys(SYNONYMS)))].filter((w) => w.length >= 3);
  return INDEX;
}

/** How well one query word matches a template, 0 when it doesn't. */
function wordScore(e: Entry, forms: string[]): number {
  let best = 0;
  for (const f of e.fields) {
    for (const w of forms) {
      if (w.includes(" ")) { if (f.text.includes(` ${w} `)) best = Math.max(best, f.weight * 1.2); continue; }
      if (f.tokens.includes(w)) best = Math.max(best, f.weight * 1.2);
      else if (w.length >= 3 && f.tokens.some((t) => t.startsWith(w))) best = Math.max(best, f.weight * 0.9);
      else if (w.length >= 5 && f.text.includes(w)) best = Math.max(best, f.weight * 0.6);
      // Keywords like "landscap" are written as stems on purpose.
      else if (f.weight === 5 && f.tokens.some((t) => t.length >= 4 && w.startsWith(t))) best = Math.max(best, f.weight * 0.9);
    }
  }
  return best;
}

/** Every way a word could be meant: itself, its stems and its synonyms (direct ones weigh a little less). */
function formsOf(word: string): { forms: string[]; alt: string[] } {
  const forms = stems(word);
  const alt = forms.flatMap((f) => SYNONYMS[f] ?? []).flatMap((s) => [fold(s), ...stems(fold(s))]);
  return { forms, alt };
}

function scoreWord(e: Entry, word: string): number {
  const { forms, alt } = formsOf(word);
  return Math.max(wordScore(e, forms), wordScore(e, alt) * 0.5);
}

/** The closest known word, for typos like "resturant" or "phtography". */
function correct(word: string): string | null {
  if (word.length < 4 || /\d/.test(word)) return null;
  const max = word.length >= 7 ? 2 : 1;
  let best: string | null = null, bestD = max + 1;
  for (const v of VOCAB) {
    if (Math.abs(v.length - word.length) > max) continue;
    const d = distance(word, v, max);
    if (d < bestD || (d === bestD && best && v.length < best.length)) { best = v; bestD = d; }
  }
  return best;
}

const queryWords = (q: string) => fold(q).split(" ").filter((w) => w && !STOP.has(w));

// ---------- business types ----------

// Each business type's names and keywords, to tell which kind of business a query is about.
let KINDS: { key: string; e: Entry }[] | null = null;
function industryMatch(words: string[]): string | undefined {
  KINDS ??= INDUSTRIES.filter((i) => CATEGORY[i.key]).map((i) => ({
    key: i.key,
    e: { fields: [field(i.label, 8), field((DIRECTORY_NAMES.get(i.key) ?? []).flatMap((n) => fold(n).split(" ").flatMap(stems)).join(" "), 6), field(i.keywords.join(" "), 5)] } as Entry,
  }));
  // Only when the whole query is a kind of business, so "pink florist" or "one page wedding" still mean what they say.
  const plain = words.filter((w) => !GENERIC.has(w));
  if (!plain.length || plain.some((w) => w.includes(" ") || w.length < 3)) return undefined;
  let best: string | undefined, bestHits = 0, bestTotal = 0;
  for (const k of KINDS) {
    const per = plain.map((w) => Math.max(wordScore(k.e, [w]), wordScore(k.e, stems(w)) * 0.9));
    const hits = per.filter((x) => x > 0).length, total = per.reduce((a, b) => a + b, 0);
    if (hits > bestHits || (hits === bestHits && total > bestTotal)) { best = k.key; bestHits = hits; bestTotal = total; }
  }
  return bestHits === plain.length ? best : undefined;
}
/** Where to look next when a category has only a few themes of its own. */
const NEAR: Partial<Record<string, string[]>> = {
  leisure: ["events", "fitness"], industry: ["trades", "professional"], outdoor: ["trades", "food"], lifestyle: ["beauty", "professional"],
  specialist: ["trades", "professional"], stays: ["events", "food"], property: ["professional", "trades"], motoring: ["trades"], pets: ["health", "trades"],
  community: ["education", "events"], fitness: ["health"], tech: ["professional", "creative"], education: ["community", "professional"], events: ["food", "stays"],
};
const GENERIC = new Set(["business", "businesse", "businesses", "company", "companies", "service", "services", "shop", "website", "theme", "themes", "local", "small"]);

// ---------- search ----------

type Row = { e: Entry; per: number[]; total: number };
// The same words are scored against every template once, then reused for each filter
// count on the page (there are thousands of templates and a few dozen counts).
const scoreCache = new Map<string, Row[]>();
function scoreAll(words: string[]): Row[] {
  const key = words.join("\u0000");
  const hit = scoreCache.get(key);
  if (hit) return hit;
  const rows = index().map((e) => {
    const per = words.map((w) => (w.includes(" ") ? wordScore(e, [w]) : scoreWord(e, w)));
    // Top picks win ties with equally good matches.
    const total = per.reduce((a, b) => a + b, 0) + (e.tpl.topPick && per.every((x) => x > 0) ? 2 : 0);
    return { e, per, total };
  });
  scoreCache.set(key, rows);
  if (scoreCache.size > 50) scoreCache.delete(scoreCache.keys().next().value!);
  return rows;
}

export function searchTemplateLibrary(f: TemplateFilters): TemplateSearch {
  const entries = index();
  const pf = PAGE_FILTERS.find((p) => p.key === f.pages);
  const mf = MOTION_FILTERS.find((m) => m.key === f.motion);
  const keep = (e: Entry) =>
    (!f.category || e.tpl.category === f.category) &&
    (!f.look || e.tpl.look === f.look) &&
    (!pf || pf.test(pageCount(e.tpl))) &&
    (!mf || mf.test(e.tpl.motion)) &&
    (!f.colour || e.colours.includes(f.colour)) &&
    (f.top !== "1" || !!e.tpl.topPick) &&
    (!f.d3 || (f.d3 === "any" ? e.dims.length > 0 : e.dims.includes(f.d3)));

  let words = queryWords(f.q ?? "");
  // "one page" and "top pick" are one idea, not two words.
  const joined = words.join(" ");
  if (/\bone page\b|\bsingle page\b/.test(joined)) words = [...words.filter((w) => w !== "one" && w !== "single" && w !== "page"), "one page"];
  if (/\btop picks?\b/.test(joined)) words = [...words.filter((w) => w !== "top" && w !== "pick" && w !== "picks"), "top pick"];

  let match: TemplateSearch["match"] = "all";
  let corrected: string | undefined;
  let scored: { e: Entry; score: number }[];

  if (!words.length) scored = entries.filter(keep).map((e) => ({ e, score: -e.order }));
  else {
    const run = (ws: string[]) => scoreAll(ws).filter((r) => keep(r.e));
    let rows = run(words);
    let all = rows.filter((r) => r.per.every((s) => s > 0));
    if (!all.length) {
      // Try again with typos fixed.
      const fixed = words.map((w, i) => (w.includes(" ") || rows.some((r) => r.per[i] > 0) ? w : correct(w) ?? w));
      if (fixed.some((w, i) => w !== words[i])) {
        const rows2 = run(fixed);
        const all2 = rows2.filter((r) => r.per.every((s) => s > 0));
        if (all2.length) { rows = rows2; all = all2; corrected = fixed.join(" "); }
      }
    }
    // A query that names a business type exactly ("Pubs", "Tree surgeons") puts that type first.
    const named = directoryMatch(f.q ?? "");
    const bonus = (e: Entry) => (named && e.tpl.industry === named ? 100 : 0);
    if (all.length) scored = all.map((r) => ({ e: r.e, score: (r.total + bonus(r.e)) * 1000 - r.e.order }));
    else {
      // Nothing matches every word: show the closest, best first.
      const some = rows.filter((r) => r.total > 0);
      match = some.length ? "some" : "none";
      scored = some.map((r) => ({ e: r.e, score: r.per.filter((s) => s > 0).length * 100000 + r.total * 1000 - r.e.order }));
    }
    // A business type with few themes of its own also gets the best themes for businesses like it.
    const kind = named ?? (all.length < 3 ? industryMatch(words) : undefined);
    if (kind) {
      const named = kind, cat = CATEGORY[kind];
      const seen = new Set(scored.map((x) => x.e));
      const near = NEAR[cat] ?? [];
      for (const e of entries) if (keep(e) && !seen.has(e) && (e.tpl.industry === named || e.tpl.category === cat || near.includes(e.tpl.category))) scored.push({ e, score: -e.order });
      scored = scored.map((x) => ({ e: x.e, score: x.score + (x.e.tpl.industry === named ? 3e8 : x.e.tpl.category === cat ? 2e8 : near.includes(x.e.tpl.category) ? 1e8 : 0) }));
      match = "all";
    }
  }

  const sort = (f.sort ?? "best") as TemplateSort;
  const byName = (a: Entry, b: Entry) => a.tpl.name.localeCompare(b.tpl.name, "en", { sensitivity: "base" });
  scored.sort((a, b) =>
    sort === "name" ? byName(a.e, b.e)
    : sort === "most-pages" ? pageCount(b.e.tpl) - pageCount(a.e.tpl) || b.score - a.score
    : sort === "fewest-pages" ? pageCount(a.e.tpl) - pageCount(b.e.tpl) || b.score - a.score
    : b.score - a.score);
  return { results: scored.map((s) => s.e.tpl), match: words.length ? match : "all", corrected };
}

/** Matching templates, best first. */
export function searchTemplates(f: TemplateFilters): Template[] {
  const r = searchTemplateLibrary(f);
  return r.match === "all" ? r.results : [];
}

// ---------- suggestions ----------

/**
 * What the search box offers as you type: business types, categories, colours and template
 * names. Sent to the browser once, so of the thousands of templates only the hand-made ones
 * and top picks are named; the rest are found through their business type.
 */
export function suggestionIndex(): Suggestion[] {
  const byIndustry = new Map<string, number>();
  for (const t of TEMPLATES) byIndustry.set(t.industry, (byIndustry.get(t.industry) ?? 0) + 1);
  const entries = index();
  return [
    ...INDUSTRIES.filter((i) => byIndustry.has(i.key)).map((i): Suggestion => ({ kind: "business", label: i.label, count: byIndustry.get(i.key), q: i.label, hint: [...(DIRECTORY_NAMES.get(i.key) ?? []), ...i.keywords.slice(0, 8)].join(" ") })),
    ...[...new Set(TEMPLATES.map((t) => t.category))].map((c): Suggestion => ({ kind: "category", label: categoryLabel(c), category: c, count: TEMPLATES.filter((t) => t.category === c).length })),
    ...COLOUR_FILTERS.map((c): Suggestion => ({ kind: "colour", label: c.label, colour: c.key, count: entries.filter((e) => e.colours.includes(c.key)).length })),
    ...TEMPLATES.filter((t) => t.topPick || !t.styleKey).map((t): Suggestion => ({ kind: "template", label: t.name, id: t.id, hint: industryOf(t).label })),
  ];
}
