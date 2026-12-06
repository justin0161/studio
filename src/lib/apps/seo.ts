// The SEO app: settings, the one-click optimiser, the audit, and the helpers
// the public site uses to print titles, descriptions, structured data and sitemaps.
// Everything here is pure (no I/O), so it runs the same on the server and in tests.

import type { HeroProps, Page, SiteDoc } from "@/lib/site/schema";
import { detectIndustry } from "@/lib/site/industries";

// ------------------------------------------------------------------ types

export type SeoPage = { title: string; description: string; noindex: boolean; keyword: string };

export type SeoSettings = {
  version: 1;
  separator: "|" | "–" | "·";
  pages: Record<string, SeoPage>;
  business: {
    type: string; name: string; description: string; phone: string; email: string;
    street: string; city: string; region: string; postcode: string; country: string;
    priceRange: string; hours: string; sameAs: string[];
  };
  social: { image: string; twitter: string };
  search: { indexing: boolean; sitemap: boolean; google: string; bing: string };
  /** Image descriptions (alt text) keyed by image URL. */
  images: Record<string, string>;
  optimisedAt: string | null;
};

/** schema.org business types people can pick from, with friendly names. */
export const BUSINESS_TYPES: { value: string; label: string }[] = [
  { value: "LocalBusiness", label: "Local business (general)" },
  { value: "ProfessionalService", label: "Professional service" },
  { value: "Restaurant", label: "Restaurant" },
  { value: "CafeOrCoffeeShop", label: "Café or coffee shop" },
  { value: "Bakery", label: "Bakery" },
  { value: "BarOrPub", label: "Bar or pub" },
  { value: "Hotel", label: "Hotel" },
  { value: "BedAndBreakfast", label: "Bed & breakfast" },
  { value: "HairSalon", label: "Hair salon or barber" },
  { value: "BeautySalon", label: "Beauty salon" },
  { value: "DaySpa", label: "Spa" },
  { value: "HealthClub", label: "Gym, yoga or Pilates studio" },
  { value: "ExerciseGym", label: "Gym" },
  { value: "SportsClub", label: "Sports club" },
  { value: "Dentist", label: "Dentist" },
  { value: "MedicalClinic", label: "Medical or health clinic" },
  { value: "Physiotherapy", label: "Physiotherapy" },
  { value: "VeterinaryCare", label: "Vet" },
  { value: "AccountingService", label: "Accountant" },
  { value: "LegalService", label: "Solicitor or legal service" },
  { value: "RealEstateAgent", label: "Estate agent" },
  { value: "InsuranceAgency", label: "Insurance" },
  { value: "Electrician", label: "Electrician" },
  { value: "Plumber", label: "Plumber" },
  { value: "GeneralContractor", label: "Builder" },
  { value: "RoofingContractor", label: "Roofer" },
  { value: "HousePainter", label: "Painter & decorator" },
  { value: "Locksmith", label: "Locksmith" },
  { value: "HomeAndConstructionBusiness", label: "Home services & trades" },
  { value: "AutoRepair", label: "Garage or mechanic" },
  { value: "Florist", label: "Florist" },
  { value: "PetStore", label: "Pet shop or pet care" },
  { value: "Store", label: "Shop" },
  { value: "ClothingStore", label: "Clothing shop" },
  { value: "EducationalOrganization", label: "Tutor or school" },
  { value: "ChildCare", label: "Childcare" },
  { value: "EventVenue", label: "Event venue" },
  { value: "Organization", label: "Company (no premises)" },
];
const TYPE_SET = new Set(BUSINESS_TYPES.map((t) => t.value));

/** What each detected kind of business is called in a search result, and its schema.org type. */
const KIND: Record<string, { noun: string; type: string }> = {
  landscaping: { noun: "Landscaper", type: "HomeAndConstructionBusiness" },
  restaurant: { noun: "Restaurant", type: "Restaurant" },
  trades: { noun: "Trades & repairs", type: "HomeAndConstructionBusiness" },
  cleaning: { noun: "Cleaning services", type: "ProfessionalService" },
  beauty: { noun: "Beauty salon", type: "BeautySalon" },
  fitness: { noun: "Personal training", type: "HealthClub" },
  health: { noun: "Health clinic", type: "MedicalClinic" },
  professional: { noun: "Professional services", type: "ProfessionalService" },
  creative: { noun: "Creative studio", type: "ProfessionalService" },
  property: { noun: "Estate agent", type: "RealEstateAgent" },
  tech: { noun: "Software & IT", type: "Organization" },
  events: { noun: "Events", type: "LocalBusiness" },
  general: { noun: "", type: "LocalBusiness" },
  bakery: { noun: "Bakery", type: "Bakery" },
  cafe: { noun: "Café", type: "CafeOrCoffeeShop" },
  hotel: { noun: "Hotel", type: "Hotel" },
  hair: { noun: "Hair salon", type: "HairSalon" },
  barber: { noun: "Barber", type: "HairSalon" },
  yoga: { noun: "Yoga & Pilates", type: "HealthClub" },
  dental: { noun: "Dentist", type: "Dentist" },
  accountant: { noun: "Accountants", type: "AccountingService" },
  law: { noun: "Solicitors", type: "LegalService" },
  photographer: { noun: "Photographer", type: "ProfessionalService" },
  interiors: { noun: "Interior design", type: "ProfessionalService" },
  electrician: { noun: "Electrician", type: "Electrician" },
  plumber: { noun: "Plumber", type: "Plumber" },
  builder: { noun: "Builders", type: "GeneralContractor" },
  garage: { noun: "Garage", type: "AutoRepair" },
  florist: { noun: "Florist", type: "Florist" },
  pets: { noun: "Pet care", type: "PetStore" },
  retail: { noun: "Shop", type: "Store" },
  tutor: { noun: "Tutor", type: "EducationalOrganization" },
  pizzeria: { noun: "Pizzeria", type: "Restaurant" },
  deli: { noun: "Deli", type: "FoodEstablishment" },
  dessert: { noun: "Dessert parlour", type: "IceCreamShop" },
  privatechef: { noun: "Private chef", type: "FoodEstablishment" },
  wineshop: { noun: "Wine merchant", type: "Store" },
  chiropractor: { noun: "Chiropractor", type: "MedicalBusiness" },
  nutritionist: { noun: "Nutritionist", type: "MedicalBusiness" },
  spa: { noun: "Spa & massage", type: "DaySpa" },
  lashes: { noun: "Lash & brow studio", type: "BeautySalon" },
  boxing: { noun: "Boxing gym", type: "SportsActivityLocation" },
  pilates: { noun: "Pilates studio", type: "SportsActivityLocation" },
  sportscoach: { noun: "Sports coaching", type: "SportsActivityLocation" },
  handyman: { noun: "Handyman", type: "HomeAndConstructionBusiness" },
  joinery: { noun: "Joiner", type: "HomeAndConstructionBusiness" },
  kitchens: { noun: "Kitchen fitter", type: "HomeAndConstructionBusiness" },
  windows: { noun: "Window cleaner", type: "HomeAndConstructionBusiness" },
  treesurgeon: { noun: "Tree surgeon", type: "HomeAndConstructionBusiness" },
  locksmith: { noun: "Locksmith", type: "Locksmith" },
  architect: { noun: "Architect", type: "ProfessionalService" },
  mortgage: { noun: "Mortgage adviser", type: "FinancialService" },
  webdesign: { noun: "Web designer", type: "ProfessionalService" },
  socialmedia: { noun: "Social media marketing", type: "ProfessionalService" },
  fashion: { noun: "Fashion boutique", type: "ClothingStore" },
  homeware: { noun: "Homeware shop", type: "HomeGoodsStore" },
  bridal: { noun: "Bridal boutique", type: "ClothingStore" },
  guesthouse: { noun: "B&B", type: "BedAndBreakfast" },
  glamping: { noun: "Glamping", type: "Campground" },
  weddingplanner: { noun: "Wedding planner", type: "ProfessionalService" },
  dj: { noun: "DJ", type: "EntertainmentBusiness" },
  travelagent: { noun: "Travel agent", type: "TravelAgency" },
  kidsparty: { noun: "Children's parties", type: "EntertainmentBusiness" },
  kidsclub: { noun: "Kids' clubs", type: "ChildCare" },
  language: { noun: "Language school", type: "EducationalOrganization" },
  groomer: { noun: "Dog groomer", type: "LocalBusiness" },
  dogtrainer: { noun: "Dog trainer", type: "LocalBusiness" },
  kennels: { noun: "Kennels & cattery", type: "LocalBusiness" },
  carsales: { noun: "Used cars", type: "AutoDealer" },
  chauffeur: { noun: "Taxi & chauffeur", type: "TaxiService" },
  tyres: { noun: "Tyres & MOT", type: "AutoRepair" },
  community: { noun: "Community centre", type: "CivicStructure" },
  coworking: { noun: "Coworking space", type: "LocalBusiness" },
};

/**
 * More specific business types spotted from the site's own words. A "strong" hint
 * also names the business in titles; a weak one only fills in when nothing else did.
 */
const TYPE_HINTS: [RegExp, string, string, boolean?][] = [
  [/\bvets? (practice|surgery|clinic|hospital)|veterinar/, "VeterinaryCare", "Vets", true],
  [/osteopath/, "MedicalClinic", "Osteopath", true],
  [/chiropract/, "MedicalClinic", "Chiropractor", true],
  [/physio/, "Physiotherapy", "Physiotherapy", true],
  [/\b(running|football|cricket|rugby|tennis|golf|sports|athletics|swimming|cycling) club\b/, "SportsClub", "Sports club", true],
  [/\b(marketing|brand|branding|creative|design|digital|growth|advertising) agency\b/, "ProfessionalService", "Marketing agency", true],
  [/\bpub\b|\bbar\b|cocktail|brewery|taproom/, "BarOrPub", "Bar"],
  [/\bspa\b/, "DaySpa", "Spa"],
  [/b&b|bed and breakfast|bed & breakfast/, "BedAndBreakfast", "B&B", true],
  [/nursery|childcare|childminder/, "ChildCare", "Childcare"],
  [/wedding venue|event venue|venue hire/, "EventVenue", "Venue"],
  [/locksmith/, "Locksmith", "Locksmith", true],
  [/decorat/, "HousePainter", "Painter & decorator"],
  [/roofing|roofer/, "RoofingContractor", "Roofer", true],
  [/insurance/, "InsuranceAgency", "Insurance"],
  [/wealth management|financial (advice|adviser|advisor|planning|planner)|mortgage adviser|independent financial/, "ProfessionalService", "Financial adviser", true],
  [/\bit support\b|managed it\b|\bit services\b|computer repair/, "ProfessionalService", "IT support", true],
  [/consultan(cy|t)|consulting/, "ProfessionalService", "Business consultant"],
  [/clothing|fashion|boutique/, "ClothingStore", "Boutique"],
  [/solar|heat pump|renewable/, "HomeAndConstructionBusiness", "Solar & heat pumps"],
];

export const TITLE_MIN = 30, TITLE_MAX = 60, DESC_MIN = 70, DESC_MAX = 160;

// ------------------------------------------------------------------ sanitising

const clean = (v: unknown, max: number) =>
  typeof v === "string" ? v.replace(/[\u0000-\u001F\u007F]/g, " ").replace(/<[^>]*>/g, "").replace(/\s+/g, " ").trim().slice(0, max) : "";
const httpsUrl = (v: unknown) => {
  const s = clean(v, 500);
  try { const u = new URL(s); return u.protocol === "https:" || u.protocol === "http:" ? u.toString() : ""; } catch { return ""; }
};

/**
 * Search engine verification codes. People often paste the whole meta tag, so
 * the content="..." value is pulled out; anything else unusual is rejected.
 */
export function verificationCode(v: unknown): string {
  const raw = typeof v === "string" ? v.slice(0, 400) : "";
  const m = /content\s*=\s*["']([^"']+)["']/i.exec(raw);
  const s = m ? m[1].trim() : clean(raw, 400);
  return /^[A-Za-z0-9_\-=.]{8,120}$/.test(s) ? s : "";
}

/** Opening hours in schema.org form, e.g. "Mo-Fr 09:00-17:30, Sa 10:00-16:00". */
export function validHours(v: string): boolean {
  if (!v) return true;
  const day = "(Mo|Tu|We|Th|Fr|Sa|Su)";
  const part = `${day}(-${day})?(,${day})*( \\d{2}:\\d{2}-\\d{2}:\\d{2})?`;
  return new RegExp(`^${part}(, ?${part})*$`).test(v.trim());
}

export function emptySeo(): SeoSettings {
  return {
    version: 1, separator: "|", pages: {},
    business: { type: "LocalBusiness", name: "", description: "", phone: "", email: "", street: "", city: "", region: "", postcode: "", country: "GB", priceRange: "", hours: "", sameAs: [] },
    social: { image: "", twitter: "" },
    search: { indexing: true, sitemap: true, google: "", bing: "" },
    images: {}, optimisedAt: null,
  };
}

/** Whitelists and clamps everything; the only way settings enter storage. */
export function normalizeSeo(raw: unknown): SeoSettings {
  const o = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const d = emptySeo();
  const obj = (v: unknown) => (v && typeof v === "object" && !Array.isArray(v) ? (v as Record<string, unknown>) : {});
  const b = obj(o.business), so = obj(o.social), se = obj(o.search);

  const pages: Record<string, SeoPage> = {};
  for (const [id, v] of Object.entries(obj(o.pages)).slice(0, 40)) {
    if (!/^[A-Za-z0-9_-]{1,40}$/.test(id)) continue;
    const p = obj(v);
    pages[id] = { title: clean(p.title, 90), description: clean(p.description, 200), noindex: p.noindex === true, keyword: clean(p.keyword, 60) };
  }
  const images: Record<string, string> = {};
  for (const [url, alt] of Object.entries(obj(o.images)).slice(0, 200)) {
    const u = httpsUrl(url), a = clean(alt, 150);
    if (u && a) images[u] = a;
  }
  const twitter = clean(so.twitter, 30).replace(/^@/, "");
  const hours = clean(b.hours, 200);
  return {
    version: 1,
    separator: o.separator === "–" || o.separator === "·" ? o.separator : "|",
    pages,
    business: {
      type: TYPE_SET.has(String(b.type)) ? String(b.type) : d.business.type,
      name: clean(b.name, 100), description: clean(b.description, 300),
      phone: clean(b.phone, 40).replace(/[^\d+()\s-]/g, ""), email: /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clean(b.email, 254)) ? clean(b.email, 254) : "",
      street: clean(b.street, 120), city: clean(b.city, 80), region: clean(b.region, 80), postcode: clean(b.postcode, 20).toUpperCase(),
      country: /^[A-Z]{2}$/.test(clean(b.country, 2).toUpperCase()) ? clean(b.country, 2).toUpperCase() : "GB",
      priceRange: clean(b.priceRange, 10).replace(/[^£$€]/g, "").slice(0, 4),
      hours: validHours(hours) ? hours : "",
      sameAs: (Array.isArray(b.sameAs) ? b.sameAs : []).map(httpsUrl).filter((u) => u.startsWith("https://")).slice(0, 8),
    },
    social: { image: httpsUrl(so.image), twitter: /^[A-Za-z0-9_]{1,15}$/.test(twitter) ? twitter : "" },
    search: { indexing: se.indexing !== false, sitemap: se.sitemap !== false, google: verificationCode(se.google), bing: verificationCode(se.bing) },
    images,
    optimisedAt: typeof o.optimisedAt === "string" && !Number.isNaN(Date.parse(o.optimisedAt)) ? o.optimisedAt : null,
  };
}

// ------------------------------------------------------------------ reading the site

const heroOf = (page: Page) => page.sections.find((s) => s.type === "hero")?.props as HeroProps | undefined;

/** Readable text from a page, in order, used to write descriptions. */
function pageText(page: Page): string[] {
  const out: string[] = [];
  for (const s of page.sections) {
    const p = s.props as unknown as Record<string, unknown>;
    for (const k of ["subheading", "text", "intro"]) if (typeof p[k] === "string" && (p[k] as string).length > 30) out.push(p[k] as string);
  }
  return out;
}

const UK_POSTCODE = /\b([A-Z]{1,2}\d[A-Z\d]?)\s*(\d[A-Z]{2})\b/i;

/** Splits a one-line address into parts: "12 High St, Bath, BA1 1AA". */
export function parseAddress(addr: string): { street: string; city: string; postcode: string } {
  const pc = UK_POSTCODE.exec(addr);
  const postcode = pc ? `${pc[1]} ${pc[2]}`.toUpperCase() : "";
  const parts = addr.replace(UK_POSTCODE, "").split(/[,\n]/).map((x) => x.trim()).filter(Boolean);
  const city = parts.length > 1 ? parts[parts.length - 1] : "";
  const street = parts.length > 1 ? parts.slice(0, -1).join(", ") : parts[0] ?? "";
  return { street, city: /\d/.test(city) ? "" : city, postcode };
}

/** Finds the town the business is in: from the address, or from phrases like "in Bath" / "· Bath". */
function findCity(doc: SiteDoc, addressCity: string): string {
  if (addressCity) return addressCity;
  const home = doc.pages[0];
  const hero = home ? heroOf(home) : undefined;
  const sources = [hero?.eyebrow ?? "", doc.brand.tagline, doc.seo.description, hero?.subheading ?? ""];
  for (const s of sources) {
    const m = /(?:\bin|·|—|-)\s+([A-Z][a-z]+(?:[ -][A-Z][a-z]+)?)\b/.exec(s);
    if (m && !/^(The|Our|Your|Every|All|And|With)$/.test(m[1])) return m[1];
  }
  return "";
}

function contactInfo(doc: SiteDoc) {
  let phone = doc.footer.phone, email = doc.footer.email, address = doc.footer.address, hours = "";
  for (const p of doc.pages) for (const s of p.sections) if (s.type === "contact") {
    const c = s.props as { phone: string; email: string; address: string; hours: string };
    phone ||= c.phone; email ||= c.email; address ||= c.address; hours ||= c.hours;
  }
  return { phone, email, address, hours };
}

/** Cuts text to a length on a word boundary, ending cleanly. */
export function fit(text: string, max: number): string {
  const t = text.replace(/\s+/g, " ").trim();
  if (t.length <= max) return t;
  const cut = t.slice(0, max - 1);
  const sentence = cut.lastIndexOf(". ");
  if (sentence > max * 0.6) return cut.slice(0, sentence + 1);
  return cut.slice(0, cut.lastIndexOf(" ")).replace(/[,;:\-–—]+$/, "") + "…";
}

// ------------------------------------------------------------------ the optimiser

/** "Software & IT" → "software & IT": lower case mid-sentence, but keep acronyms. */
const nounCase = (noun: string) => noun.split(" ").map((w) => (w.length > 1 && w === w.toUpperCase() ? w : w.toLowerCase())).join(" ");

/**
 * Configures SEO for the whole site from its own content: a search-friendly
 * title and description for every page, business details for Google, image
 * descriptions and a sharing image. Search engine codes the owner added are kept.
 */
export function optimiseSeo(doc: SiteDoc, current?: SeoSettings | null, now = new Date()): SeoSettings {
  const prev = current ?? emptySeo();
  const brand = doc.brand.name.trim() || "Our business";
  const home = doc.pages[0];
  const homeHero = home ? heroOf(home) : undefined;
  const ind = detectIndustry([brand, doc.brand.tagline, homeHero?.eyebrow, homeHero?.heading, homeHero?.subheading, doc.seo.description].filter(Boolean).join(" "));
  const base = KIND[ind.key] ?? KIND.general;
  const about = [brand, doc.brand.tagline, homeHero?.eyebrow, homeHero?.subheading].join(" ").toLowerCase();
  const hint = TYPE_HINTS.find(([re]) => re.test(about));
  const kind = hint ? { noun: hint[3] ? hint[2] : base.noun || hint[2], type: hint[1] } : base;
  const info = contactInfo(doc);
  const addr = parseAddress(info.address);
  const city = findCity(doc, addr.city);
  const sep = prev.separator;
  const noun = kind.noun;
  // A town on its own is too vague to target, so only suggest a phrase when we know what the business is.
  const keyword = noun ? [nounCase(noun), city].filter(Boolean).join(" ") : "";

  const homeTitle = (() => {
    const tries = [
      noun && city ? `${brand} ${sep} ${noun} in ${city}` : "",
      noun && city ? `${brand} ${sep} ${noun} based in ${city}` : "",
      noun ? `${brand} ${sep} ${noun}` : "",
      doc.brand.tagline ? `${brand} ${sep} ${doc.brand.tagline}` : "",
      doc.brand.tagline ? `Welcome to ${brand} ${sep} ${doc.brand.tagline}` : "",
      noun && city && doc.brand.tagline ? `${brand} ${sep} ${noun} in ${city}. ${doc.brand.tagline.replace(/[.!]$/, "")}` : "",
      city ? `${brand} ${sep} ${city}` : "",
      brand,
    ].filter((t) => t && t.length <= TITLE_MAX);
    return tries.find((t) => t.length >= TITLE_MIN) ?? tries[0] ?? fit(brand, TITLE_MAX);
  })();

  const describe = (page: Page, isHome: boolean) => {
    const text = pageText(page);
    let d = text[0] ?? doc.seo.description ?? doc.brand.tagline;
    if (!d) d = `${brand}${noun ? `, ${nounCase(noun)}` : ""}${city ? ` in ${city}` : ""}.`;
    // Make sure the business, and where it is, are mentioned at least once.
    const lower = d.toLowerCase();
    const mentionsBrand = lower.includes(brand.toLowerCase());
    const mentionsCity = !city || d.includes(city);
    const mentionsNoun = !noun || lower.includes(noun.toLowerCase());
    if (isHome && (!mentionsBrand || !mentionsCity || !mentionsNoun)) {
      // Lead with who, what and where (the home page's search phrase), trimming the page's own words to fit.
      const intro = `${brand}${noun ? `, ${nounCase(noun)}` : ""}${city ? ` in ${city}` : ""}.`;
      d = intro.length + 1 + d.length <= DESC_MAX - 2 ? `${intro} ${d}` : fit(`${intro} ${d}`, DESC_MAX - 2);
    }
    // Too short to win the click: add more of the page's own words, then a call to action.
    const extras = [...text.slice(1), doc.brand.tagline, `${brand}${city ? ` in ${city}` : ""}.`, info.phone ? `Call ${info.phone}.` : "", "Get in touch today."];
    for (const extra of extras) {
      if (d.length >= DESC_MIN) break;
      if (extra && !d.includes(extra)) d = `${d.replace(/[.!?…]?$/, ".")} ${extra}`;
    }
    d = fit(d, DESC_MAX - 2);
    return /[.!?…]$/.test(d) ? d : `${d}.`;
  };

  const pages: Record<string, SeoPage> = {};
  doc.pages.forEach((page, i) => {
    const isHome = i === 0 || page.slug === "";
    const name = page.title.trim() || "Page";
    const tries = [
      city && /servic|menu|treatment|class|room|work|portfolio|price/i.test(name) ? `${name} in ${city} ${sep} ${brand}` : "",
      `${name} ${sep} ${brand}`,
      // Short titles waste space Google would show: add what the business is and where.
      noun && city ? `${name} ${sep} ${brand}, ${noun} in ${city}` : "",
      noun ? `${name} ${sep} ${brand}, ${noun}` : "",
      city ? `${name} ${sep} ${brand}, ${city}` : "",
      city ? `${name} ${sep} ${brand}, based in ${city}` : "",
      doc.brand.tagline ? `${name} ${sep} ${brand}. ${doc.brand.tagline.replace(/[.!]$/, "")}` : "",
    ].filter((t) => t && t.length <= TITLE_MAX);
    const title = isHome ? homeTitle : tries.find((t) => t.length >= TITLE_MIN) ?? tries[0] ?? fit(name, TITLE_MAX);
    const kept = prev.pages[page.id];
    pages[page.id] = { title, description: describe(page, isHome), noindex: kept?.noindex ?? false, keyword: isHome ? keyword : "" };
  });

  // Image descriptions: what the picture is about, in the site's own words.
  const images: Record<string, string> = { ...prev.images };
  for (const page of doc.pages) for (const s of page.sections) {
    const p = s.props as unknown as Record<string, unknown>;
    const heading = typeof p.heading === "string" ? p.heading : "";
    const alt = (what: string) => fit(`${what}${what.includes(brand) ? "" : ` — ${brand}`}`, 125);
    if (typeof p.image === "string" && p.image && !images[p.image]) images[p.image] = alt(heading || page.title);
    if (s.type === "gallery") for (const im of (p.images as { src: string; caption: string }[]) ?? []) if (im.src && !im.caption && !images[im.src]) images[im.src] = alt(heading || "Gallery");
  }

  const homeDesc = pages[home?.id ?? ""]?.description ?? "";
  // Only suggest a search phrase the home page already uses, so the health check starts green.
  if (home && pages[home.id]) {
    const words = keyword.toLowerCase().split(/\s+/).filter((w) => w.length > 2);
    const used = (t: string) => words.every((w) => t.toLowerCase().includes(w));
    if (!used(pages[home.id].title) || !used(homeDesc)) pages[home.id].keyword = "";
  }
  return normalizeSeo({
    ...prev,
    pages,
    business: {
      ...prev.business,
      type: prev.business.type !== "LocalBusiness" ? prev.business.type : kind.type,
      name: prev.business.name || brand,
      description: prev.business.description || homeDesc,
      phone: prev.business.phone || info.phone,
      email: prev.business.email || info.email,
      street: prev.business.street || (addr.street.toLowerCase() !== city.toLowerCase() ? addr.street : ""),
      city: prev.business.city || city,
      postcode: prev.business.postcode || addr.postcode,
      hours: prev.business.hours,
    },
    social: { ...prev.social, image: prev.social.image || homeHero?.image || "" },
    search: { ...prev.search, indexing: true, sitemap: true },
    images,
    optimisedAt: now.toISOString(),
  });
}

// ------------------------------------------------------------------ what the public site prints

export type PageMeta = { title: string; description: string; noindex: boolean };

/** The title and description a page actually uses, with or without the SEO app. */
export function resolvePageMeta(doc: SiteDoc, page: Page, seo?: SeoSettings | null): PageMeta {
  const isHome = page.slug === "";
  const own = seo?.pages[page.id];
  const sep = seo?.separator ?? "|";
  const fallbackTitle = page.seo.title || (isHome ? doc.seo.title || doc.brand.name : `${page.title} ${sep} ${doc.brand.name}`);
  return {
    title: own?.title || fallbackTitle,
    description: own?.description || page.seo.description || doc.seo.description || doc.brand.tagline,
    noindex: Boolean(seo && (!seo.search.indexing || own?.noindex)),
  };
}

export function pageUrl(base: string, page: Page) {
  return page.slug ? `${base}/${page.slug}` : base;
}

/** Structured data (JSON-LD) so Google understands the business and the page. */
export function buildJsonLd(doc: SiteDoc, page: Page, seo: SeoSettings, base: string, rating?: { average: number | null; count: number } | null) {
  const b = seo.business;
  const url = pageUrl(base, page);
  const business: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": b.type,
    "@id": `${base}#business`,
    name: b.name || doc.brand.name,
    url: base,
  };
  if (b.description) business.description = b.description;
  if (b.phone) business.telephone = b.phone;
  if (b.email) business.email = b.email;
  if (doc.brand.logoUrl) business.logo = doc.brand.logoUrl;
  if (seo.social.image) business.image = seo.social.image;
  if (b.priceRange) business.priceRange = b.priceRange;
  if (b.hours) business.openingHours = b.hours.split(/,\s*(?=[A-Z][a-z])/).map((x) => x.trim());
  if (b.sameAs.length) business.sameAs = b.sameAs;
  if (b.street || b.city || b.postcode) {
    business.address = { "@type": "PostalAddress", streetAddress: b.street || undefined, addressLocality: b.city || undefined, addressRegion: b.region || undefined, postalCode: b.postcode || undefined, addressCountry: b.country };
  }
  if (b.type === "Organization") delete business.priceRange;
  // From the Reviews app: the average of the reviews published on this website.
  if (rating && rating.count > 0 && rating.average) business.aggregateRating = { "@type": "AggregateRating", ratingValue: rating.average, reviewCount: rating.count, bestRating: 5, worstRating: 1 };
  const out: Record<string, unknown>[] = [
    business,
    { "@context": "https://schema.org", "@type": "WebSite", "@id": `${base}#website`, name: doc.brand.name, url: base, publisher: { "@id": `${base}#business` } },
  ];
  if (page.slug) {
    out.push({
      "@context": "https://schema.org", "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: doc.pages[0]?.title || "Home", item: base },
        { "@type": "ListItem", position: 2, name: page.title, item: url },
      ],
    });
  }
  const faq = page.sections.find((s) => s.type === "faq")?.props as { items: { q: string; a: string }[] } | undefined;
  if (faq?.items.length) {
    out.push({ "@context": "https://schema.org", "@type": "FAQPage", mainEntity: faq.items.filter((i) => i.q && i.a).map((i) => ({ "@type": "Question", name: i.q, acceptedAnswer: { "@type": "Answer", text: i.a } })) });
  }
  return out;
}

/** JSON for a <script> tag: escaped so page text can never close the tag. */
export function jsonLdScript(data: unknown) {
  return JSON.stringify(data).replace(/</g, "\\u003c").replace(/>/g, "\\u003e").replace(/&/g, "\\u0026").replace(/\u2028/g, "\\u2028").replace(/\u2029/g, "\\u2029");
}

export function sitemapXml(doc: SiteDoc, seo: SeoSettings | null, base: string, lastmod: string, extra: { path: string; lastmod?: string }[] = []) {
  const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  const urls = doc.pages
    .filter((p) => !resolvePageMeta(doc, p, seo).noindex)
    .map((p) => `  <url><loc>${esc(pageUrl(base, p))}</loc><lastmod>${esc(lastmod.slice(0, 10))}</lastmod><priority>${p.slug ? "0.8" : "1.0"}</priority></url>`);
  // App pages: the shop, each product, property, event, job...
  for (const e of extra) urls.push(`  <url><loc>${esc(`${base}/${e.path}`)}</loc><lastmod>${esc((e.lastmod || lastmod).slice(0, 10))}</lastmod><priority>${e.path.includes("/") ? "0.6" : "0.7"}</priority></url>`);
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join("\n")}\n</urlset>\n`;
}

// ------------------------------------------------------------------ the audit

export type CheckStatus = "pass" | "warn" | "fail";
export type SeoCheck = { id: string; group: "Pages" | "Business" | "Search engines" | "Content"; label: string; detail: string; status: CheckStatus; weight: number; fix?: "pages" | "business" | "social" | "search" | "images" | "publish" | "domain" };

/** Every image URL on the site, with whether it has a description. */
export function siteImages(doc: SiteDoc, seo?: SeoSettings | null) {
  const out: { src: string; page: string; alt: string; context: string }[] = [];
  const seen = new Set<string>();
  for (const page of doc.pages) for (const s of page.sections) {
    const p = s.props as unknown as Record<string, unknown>;
    const heading = typeof p.heading === "string" ? p.heading : "";
    const add = (src: string, own: string) => {
      if (!src || seen.has(src)) return;
      seen.add(src);
      out.push({ src, page: page.title, alt: seo?.images[src] || own, context: heading });
    };
    if (s.type === "hero") add((p as unknown as HeroProps).image, "");
    if (s.type === "textImage") add(p.image as string, heading);
    if (s.type === "gallery") for (const im of (p.images as { src: string; caption: string }[]) ?? []) add(im.src, im.caption);
    if (s.type === "team") for (const m of (p.members as { image: string; name: string }[]) ?? []) add(m.image, m.name);
  }
  return out;
}

export function auditSeo(doc: SiteDoc, seo: SeoSettings | null, site: { published: boolean; customDomain: boolean }) {
  const checks: SeoCheck[] = [];
  const add = (c: SeoCheck) => checks.push(c);
  const metas = doc.pages.map((p) => ({ page: p, ...resolvePageMeta(doc, p, seo) }));
  const s = seo ?? emptySeo();

  add({ id: "published", group: "Search engines", label: "Website is live", weight: 12, fix: "publish",
    status: site.published ? "pass" : "fail",
    detail: site.published ? "Search engines can reach it." : "Search engines can only find a website once it's published." });
  add({ id: "indexing", group: "Search engines", label: "Search engines are allowed in", weight: 12, fix: "search",
    status: seo && !s.search.indexing ? "fail" : "pass",
    detail: seo && !s.search.indexing ? "The whole site is hidden from search results." : "Google and Bing may list your pages." });

  const badTitles = metas.filter((m) => m.title.length < TITLE_MIN || m.title.length > TITLE_MAX);
  add({ id: "titles", group: "Pages", label: "Page titles are the right length", weight: 10, fix: "pages",
    status: badTitles.length === 0 ? "pass" : badTitles.length === metas.length ? "fail" : "warn",
    detail: badTitles.length === 0 ? `All ${metas.length} titles are ${TITLE_MIN}–${TITLE_MAX} characters.` : `${badTitles.map((m) => m.page.title).join(", ")}: aim for ${TITLE_MIN}–${TITLE_MAX} characters so Google shows the whole title.` });
  const dupT = metas.filter((m, i) => metas.findIndex((x) => x.title.toLowerCase() === m.title.toLowerCase()) !== i);
  add({ id: "unique-titles", group: "Pages", label: "Every page has its own title", weight: 8, fix: "pages",
    status: dupT.length ? "fail" : "pass", detail: dupT.length ? `${dupT.length} page${dupT.length === 1 ? " shares" : "s share"} a title with another page.` : "No two pages compete with the same title." });

  const badDesc = metas.filter((m) => m.description.length < DESC_MIN || m.description.length > DESC_MAX);
  add({ id: "descriptions", group: "Pages", label: "Search descriptions are written", weight: 10, fix: "pages",
    status: badDesc.length === 0 ? "pass" : badDesc.length === metas.length ? "fail" : "warn",
    detail: badDesc.length === 0 ? `All ${metas.length} descriptions are ${DESC_MIN}–${DESC_MAX} characters.` : `${badDesc.map((m) => m.page.title).join(", ")}: write ${DESC_MIN}–${DESC_MAX} characters to win the click.` });
  const dupD = metas.filter((m, i) => m.description && metas.findIndex((x) => x.description === m.description) !== i);
  add({ id: "unique-descriptions", group: "Pages", label: "Descriptions are unique", weight: 5, fix: "pages",
    status: dupD.length ? "warn" : "pass", detail: dupD.length ? "Some pages repeat the same description." : "Each page describes itself." });

  const noH1 = doc.pages.filter((p) => !(heroOf(p)?.heading));
  add({ id: "headings", group: "Content", label: "Each page has a main heading", weight: 6,
    status: noH1.length ? "warn" : "pass", detail: noH1.length ? `${noH1.map((p) => p.title).join(", ")} ${noH1.length === 1 ? "has" : "have"} no main heading. Add a hero section in the editor.` : "Every page opens with one clear heading." });

  const imgs = siteImages(doc, seo);
  const missing = imgs.filter((i) => !i.alt);
  add({ id: "images", group: "Content", label: "Images are described", weight: 7, fix: "images",
    status: missing.length === 0 ? "pass" : missing.length > imgs.length / 2 ? "fail" : "warn",
    detail: imgs.length === 0 ? "No images to describe." : missing.length === 0 ? `All ${imgs.length} images have descriptions for Google Images and screen readers.` : `${missing.length} of ${imgs.length} images have no description.` });

  const b = s.business;
  const missingBiz = [!b.name && "name", !b.phone && "phone", !(b.street && b.city) && "address", b.type === "LocalBusiness" && "business type"].filter(Boolean) as string[];
  add({ id: "business", group: "Business", label: "Business details for Google", weight: 10, fix: "business",
    status: !seo ? "fail" : missingBiz.length === 0 ? "pass" : missingBiz.length >= 3 ? "fail" : "warn",
    detail: !seo ? "Not set up yet." : missingBiz.length === 0 ? "Google can show your phone, address and business type." : `Add your ${missingBiz.join(", ")} so you can appear in local results and on Maps.` });
  add({ id: "hours", group: "Business", label: "Opening hours", weight: 3, fix: "business",
    status: b.hours ? "pass" : "warn", detail: b.hours ? b.hours : "Add your hours so Google can show when you're open." });

  add({ id: "social", group: "Content", label: "Sharing image", weight: 4, fix: "social",
    status: s.social.image ? "pass" : "warn", detail: s.social.image ? "Links shared on WhatsApp, Facebook and LinkedIn show a picture." : "Shared links will show without a picture." });
  add({ id: "sitemap", group: "Search engines", label: "Sitemap", weight: 5, fix: "search",
    status: !seo || s.search.sitemap ? "pass" : "warn", detail: !seo || s.search.sitemap ? "A sitemap lists every page for search engines." : "The sitemap is switched off." });
  add({ id: "google", group: "Search engines", label: "Connected to Google Search Console", weight: 5, fix: "search",
    status: s.search.google ? "pass" : "warn", detail: s.search.google ? "Verification code added." : "Recommended: see how people find you and submit your sitemap." });
  add({ id: "domain", group: "Search engines", label: "Your own domain", weight: 3, fix: "domain",
    status: site.customDomain ? "pass" : "warn", detail: site.customDomain ? "Your site has its own address." : "Websites on their own domain build trust and rank better over time." });

  const homeMeta = metas[0];
  const kw = seo?.pages[doc.pages[0]?.id ?? ""]?.keyword ?? "";
  if (kw) {
    const words = kw.toLowerCase().split(/\s+/).filter((w) => w.length > 2);
    const inTitle = words.every((w) => homeMeta.title.toLowerCase().includes(w));
    const inDesc = words.every((w) => homeMeta.description.toLowerCase().includes(w));
    add({ id: "keyword", group: "Pages", label: `Home page targets “${kw}”`, weight: 5, fix: "pages",
      status: inTitle && inDesc ? "pass" : inTitle || inDesc ? "warn" : "fail",
      detail: inTitle && inDesc ? "The phrase appears in the home title and description." : `Use “${kw}” in the home page ${!inTitle ? "title" : ""}${!inTitle && !inDesc ? " and " : ""}${!inDesc ? "description" : ""}.` });
  }

  const total = checks.reduce((n, c) => n + c.weight, 0);
  const got = checks.reduce((n, c) => n + (c.status === "pass" ? c.weight : c.status === "warn" ? c.weight / 2 : 0), 0);
  return { score: Math.round((got / total) * 100), checks };
}
