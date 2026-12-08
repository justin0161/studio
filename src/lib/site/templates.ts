// The template library: hand-designed starting points for every kind of business.
//
// A template is a business type's hand-written content (industries.ts) combined with a
// fixed design: its own brand name, colours, fonts, corner style, layout personality,
// banner layout and set of pages. No two templates share the same combination, and
// tests/templates.test.ts checks every one passes the full site check.

import type { FontKey, Section, SiteDoc, SpaceVariant, Theme, Tone } from "./schema";
import { createSection } from "./sections";
import { unsplash } from "./photos";
import type { Industry, Look } from "./industries";
import { INDUSTRIES } from "./industries";
import { generateDemoSite, type TemplateDesign } from "./demo-generator";
import { polishSite } from "./quality";
import { MODERN_TEMPLATES } from "./templates-modern";
import { SIGNATURE_TEMPLATES } from "./templates-signature";
import { SPACE_TEMPLATES } from "./templates-3d";
import { DESIGN_STYLES, generateTemplates } from "./templates-generated";

export const TEMPLATE_CATEGORIES = [
  { key: "food", label: "Food & drink" },
  { key: "health", label: "Health & wellbeing" },
  { key: "beauty", label: "Beauty & grooming" },
  { key: "fitness", label: "Fitness & sport" },
  { key: "trades", label: "Home & trades" },
  { key: "professional", label: "Professional services" },
  { key: "creative", label: "Creative & portfolio" },
  { key: "retail", label: "Shops & retail" },
  { key: "stays", label: "Hotels & stays" },
  { key: "events", label: "Events & travel" },
  { key: "property", label: "Property" },
  { key: "tech", label: "Tech & agencies" },
  { key: "education", label: "Education & childcare" },
  { key: "community", label: "Community & charity" },
  { key: "motoring", label: "Motoring" },
  { key: "pets", label: "Pets & animals" },
  { key: "leisure", label: "Entertainment & leisure" },
  { key: "industry", label: "Industrial & manufacturing" },
  { key: "outdoor", label: "Agriculture & outdoor" },
  { key: "lifestyle", label: "Personal & lifestyle" },
  { key: "specialist", label: "Specialist services" },
] as const;
export type TemplateCategory = (typeof TEMPLATE_CATEGORIES)[number]["key"];

export type Template = {
  id: string;
  name: string;
  industry: string;
  category: TemplateCategory;
  /** Short design description shown on the card, e.g. "Dark editorial". */
  style: string;
  look: Look;
  palette: { primary: string; background: string; text: string };
  fonts: [FontKey, FontKey];
  radius: Theme["radius"];
  hero: NonNullable<TemplateDesign["hero"]>;
  /** Pages after home. [] means a single scrolling page. */
  pages: string[];
  home?: NonNullable<Industry["home"]>;
  location: string;
  tags: string[];
  /** How the finished site animates. Older templates use the gentle default. */
  motion: Theme["motion"];
  /** The template's own banner copy (headline, intro). */
  copy?: [headline: string, intro: string];
  /** Scroll-driven 3D scenes added to the home page, straight after the banner. */
  immersive?: Immersive;
  /** Set on generated templates: the design style (templates-generated.ts) it was made from. */
  styleKey?: string;
  /** One of the best few in its category, shown first and badged "Top pick". */
  topPick?: boolean;
};

/** Photos are library photo ids (see photos.ts), so every one has been checked by eye. */
export type Immersive = {
  story?: { eyebrow: string; heading: string; scenes: [title: string, text: string, detail: string, photo: string][] };
  showcase?: { eyebrow: string; heading: string; variant: "word" | "stage"; items: [title: string, value: string, text: string, photo: string, color: string][] };
  orbit?: { eyebrow: string; heading: string; text: string; tone?: Tone; photos: [photo: string, caption: string][] };
  depth?: { eyebrow: string; heading: string; text: string; tone?: Tone; photos: string[] };
  /** A 3D object built from photos: a turning cube, a spiral, a card deck or a tilted wall. */
  space?: { variant: SpaceVariant; eyebrow: string; heading: string; text: string; tone?: Tone; cta?: boolean; items: [title: string, text: string, photo: string][] };
  /** The order they appear in. Defaults to space, story, showcase, orbit, depth. */
  order?: ImmersiveKey[];
};

export type ImmersiveKey = "space" | "story" | "showcase" | "orbit" | "depth";

export function immersivePhotos(im: Immersive): string[] {
  return [
    ...(im.space?.items.map((x) => x[2]) ?? []),
    ...(im.story?.scenes.map((x) => x[3]) ?? []), ...(im.showcase?.items.map((x) => x[3]) ?? []),
    ...(im.orbit?.photos.map((x) => x[0]) ?? []), ...(im.depth?.photos ?? []),
  ];
}

/** Adds a template's scroll scenes to its home page: the first right after the banner, the rest spaced between the other sections. */
function addImmersive(doc: SiteDoc, im: Immersive): void {
  const home = doc.pages[0];
  const slugs = new Set(doc.pages.map((p) => p.slug));
  const contactHref = slugs.has("contact") ? "/contact" : "#contact";
  const made: Section[] = [];
  for (const key of im.order ?? (["space", "story", "showcase", "orbit", "depth"] as const)) {
    if (key === "space" && im.space) made.push(createSection("space", { variant: im.space.variant, eyebrow: im.space.eyebrow, heading: im.space.heading, text: im.space.text, cta: im.space.cta ? { label: "Get in touch", href: contactHref } : { label: "", href: "#" }, items: im.space.items.map(([title, text, photo]) => ({ title, text, image: unsplash(photo, 900, 1100) })) }, { tone: im.space.tone ?? "default" }));
    if (key === "story" && im.story) made.push(createSection("story", { eyebrow: im.story.eyebrow, heading: im.story.heading, scenes: im.story.scenes.map(([title, text, detail, photo]) => ({ title, text, detail, image: unsplash(photo, 2000, 1300) })) }));
    if (key === "showcase" && im.showcase) made.push(createSection("showcase", { eyebrow: im.showcase.eyebrow, heading: im.showcase.heading, variant: im.showcase.variant, items: im.showcase.items.map(([title, value, text, photo, color]) => ({ title, value, text, color, image: unsplash(photo, 900, 900) })) }));
    if (key === "orbit" && im.orbit) made.push(createSection("orbit", { eyebrow: im.orbit.eyebrow, heading: im.orbit.heading, text: im.orbit.text, images: im.orbit.photos.map(([photo, caption]) => ({ src: unsplash(photo, 700, 940), caption })) }, { tone: im.orbit.tone ?? "default" }));
    if (key === "depth" && im.depth) made.push(createSection("depth", { eyebrow: im.depth.eyebrow, heading: im.depth.heading, text: im.depth.text, cta: { label: "Get in touch", href: contactHref }, images: im.depth.photos.map((photo) => ({ src: unsplash(photo, 900, 675), caption: "" })) }, { tone: im.depth.tone ?? "default", align: "center" }));
  }
  // After the banner (and its ticker), then one between each of the following sections.
  let at = home.sections[1]?.type === "marquee" ? 2 : 1;
  for (const sec of made) {
    home.sections.splice(Math.min(at, home.sections.length), 0, sec);
    at += 2;
  }
}

type P = [primary: string, background: string, text: string];
function t(
  id: string, name: string, industry: string, category: TemplateCategory, style: string, look: Look,
  [primary, background, text]: P, fonts: [FontKey, FontKey], radius: Theme["radius"], hero: Template["hero"],
  pages: string[], location: string, extra: { home?: Template["home"]; tags?: string[] } = {},
): Template {
  return { id, name, industry, category, style, look, palette: { primary, background, text }, fonts, radius, hero, pages, location, home: extra.home, tags: extra.tags ?? [], motion: "subtle" };
}


const CLASSIC: Template[] = [
  // ------------------------------------------------------------ food & drink
  t("hearth", "Hearth & Vine", "restaurant", "food", "Warm editorial", "editorial", ["#9c3d22", "#faf5ee", "#2a1a12"], ["fraunces", "dm-sans"], "sm", "editorial", ["menu", "about", "contact"], "Bristol", { tags: ["restaurant", "bistro", "dining"] }),
  t("nonna", "Nonna's Table", "restaurant", "food", "Trattoria, full-bleed photo", "soft", ["#b3261e", "#fffaf2", "#2b1711"], ["playfair", "manrope"], "md", "image-bg", ["menu", "about", "faq", "contact"], "Manchester", { tags: ["italian", "pizza", "family"] }),
  t("kin", "Kin Kitchen", "restaurant", "food", "Dark and moody", "bold", ["#e0a458", "#101012", "#f3ede2"], ["syne", "manrope"], "none", "image-bg", [], "Leeds", { tags: ["one page", "small plates", "dark"] }),
  t("crumb", "Crumb & Co.", "bakery", "food", "Editorial serif", "editorial", ["#9a4a24", "#fbf6ee", "#2a1c14"], ["fraunces", "dm-sans"], "sm", "editorial", ["services", "about", "contact"], "Brighton", { tags: ["bakery", "sourdough", "cakes"] }),
  t("sugarloaf", "Sugarloaf Cakes", "bakery", "food", "Soft pastel", "soft", ["#c2577a", "#fff7f8", "#2a1a20"], ["playfair", "outfit"], "lg", "split", ["services", "portfolio", "faq", "contact"], "Harrogate", { home: ["services", "gallery", "testimonials", "faq"], tags: ["cakes", "wedding cakes", "patisserie"] }),
  t("ground", "Ground Floor Coffee", "cafe", "food", "Minimal split", "soft", ["#5b4636", "#f7f3ee", "#1f1814"], ["outfit", "inter"], "md", "split", ["menu", "about", "contact"], "Glasgow", { tags: ["coffee", "brunch", "cafe"] }),
  t("tidal", "Tidal Café", "cafe", "food", "One page, seaside", "soft", ["#1f6f78", "#f4faf9", "#13282b"], ["bricolage", "dm-sans"], "lg", "image-bg", [], "St Ives", { tags: ["one page", "cafe", "seaside"] }),
  t("velvet", "The Velvet Room", "bar", "food", "Dark luxe", "editorial", ["#b8893b", "#121011", "#f3ede2"], ["cormorant", "manrope"], "none", "editorial", ["menu", "about", "contact"], "London", { tags: ["cocktails", "bar", "late night"] }),
  t("anchor", "The Anchor", "bar", "food", "Classic pub", "soft", ["#1f4d3a", "#f7f4ec", "#1b211c"], ["libre-baskerville", "dm-sans"], "sm", "image-bg", ["menu", "about", "faq", "contact"], "Whitby", { tags: ["pub", "gastropub", "sunday roast"] }),
  t("hopline", "Hopline Brewing", "brewery", "food", "Bold and bright", "bold", ["#d98e04", "#fbf7ef", "#1e1a14"], ["bricolage", "dm-sans"], "lg", "image-bg", ["services", "about", "contact"], "Sheffield", { tags: ["brewery", "craft beer", "taproom"] }),
  t("chalkhill", "Chalk Hill Estate", "vineyard", "food", "Refined serif", "editorial", ["#6d1f2f", "#faf6f1", "#22161a"], ["cormorant", "lora"], "none", "editorial", ["services", "pricing", "about", "contact"], "Sussex", { tags: ["vineyard", "wine", "tastings"] }),
  t("smokestack", "Smokestack BBQ", "streetfood", "food", "Loud and punchy", "bold", ["#e04e1b", "#fff8ec", "#1c130b"], ["syne", "dm-sans"], "lg", "image-bg", [], "Cardiff", { tags: ["one page", "food truck", "bbq"] }),
  t("larder", "The Long Larder", "catering", "food", "Fresh and seasonal", "editorial", ["#2f5d3a", "#fbfaf6", "#1a1f1a"], ["fraunces", "manrope"], "sm", "editorial", ["services", "portfolio", "about", "faq", "contact"], "Cotswolds", { tags: ["catering", "weddings", "events"] }),
  t("gather", "Gather Feasts", "catering", "food", "Bold blocks", "bold", ["#b5452d", "#fff9f3", "#22150f"], ["space-grotesk", "inter"], "md", "image-bg", ["services", "contact"], "Nottingham", { tags: ["catering", "corporate", "parties"] }),

  // ------------------------------------------------------------ health & wellbeing
  t("brightsmile", "Bright Smile Dental", "dental", "health", "Clean and calm", "soft", ["#0f6e8c", "#f6fafb", "#132a33"], ["plus-jakarta", "inter"], "lg", "split", ["services", "pricing", "about", "faq", "contact"], "Leeds", { tags: ["dentist", "invisalign", "family"] }),
  t("marlow-dental", "Marlow Dental Studio", "dental", "health", "Premium serif", "editorial", ["#1d3b4f", "#faf9f6", "#16202a"], ["playfair", "manrope"], "sm", "editorial", ["services", "about", "contact"], "Marlow", { tags: ["cosmetic dentistry", "private"] }),
  t("riverside-clinic", "Riverside Clinic", "health", "health", "Trustworthy blue", "soft", ["#2563a8", "#f7f9fc", "#122033"], ["manrope", "inter"], "md", "image-bg", ["services", "about", "faq", "contact"], "Exeter", { tags: ["clinic", "private gp", "health"] }),
  t("motion", "Motion Physio", "physio", "health", "Active teal", "soft", ["#0f6e78", "#f6fafa", "#13262a"], ["plus-jakarta", "inter"], "lg", "split", ["services", "pricing", "about", "contact"], "Bath", { tags: ["physio", "sports injury", "massage"] }),
  t("align", "Align Osteopathy", "physio", "health", "One page, minimal", "editorial", ["#3d4f5c", "#fbfaf7", "#1a2026"], ["lora", "inter"], "sm", "editorial", [], "Oxford", { tags: ["one page", "osteopath", "chiropractor"] }),
  t("stillwater", "Stillwater Therapy", "counselling", "health", "Gentle and quiet", "soft", ["#5b6b4f", "#f8f6f1", "#25281f"], ["lora", "dm-sans"], "lg", "split", ["services", "pricing", "about", "faq", "contact"], "York", { tags: ["counselling", "therapy", "mental health"] }),
  t("hollis", "Hollis Vets", "vet", "pets", "Friendly blue", "soft", ["#2a6f97", "#f7fafc", "#152532"], ["outfit", "inter"], "lg", "image-bg", ["services", "about", "faq", "contact"], "Chester", { tags: ["vets", "pets", "animal care"] }),
  t("frame", "Frame Opticians", "optician", "health", "Monochrome editorial", "editorial", ["#1d1d1f", "#fbfbf9", "#1d1d1f"], ["syne", "inter"], "none", "editorial", ["services", "about", "contact"], "Edinburgh", { tags: ["optician", "glasses", "eye tests"] }),
  t("northstar", "North Star Coaching", "lifecoach", "health", "Warm editorial", "editorial", ["#c0603d", "#fdf8f3", "#2b1d16"], ["fraunces", "plus-jakarta"], "md", "editorial", ["services", "pricing", "about", "contact"], "Manchester", { tags: ["life coach", "career coach"] }),
  t("lumen-yoga", "Lumen Yoga", "yoga", "health", "Airy and soft", "soft", ["#7c8b6f", "#faf8f3", "#252821"], ["cormorant", "dm-sans"], "lg", "image-bg", ["services", "pricing", "about", "contact"], "Bath", { tags: ["yoga", "pilates", "classes"] }),
  t("core-pilates", "Core Pilates Studio", "yoga", "health", "Bold blush", "bold", ["#c4506a", "#fff6f6", "#2a1519"], ["syne", "inter"], "md", "image-bg", ["services", "pricing", "contact"], "London", { tags: ["pilates", "reformer"] }),
  t("haven-spa", "Haven Spa", "beauty", "beauty", "Serene neutrals", "editorial", ["#8a6f55", "#f9f6f1", "#2a221a"], ["cormorant", "manrope"], "sm", "editorial", ["services", "pricing", "about", "contact"], "Harrogate", { tags: ["spa", "massage", "facials"] }),

  // ------------------------------------------------------------ beauty & grooming
  t("blade", "Blade & Co.", "barber", "beauty", "Dark and bold", "bold", ["#c98a3c", "#111111", "#f2efe8"], ["space-grotesk", "inter"], "sm", "image-bg", ["services", "about", "contact"], "Glasgow", { tags: ["barber", "fades", "shaves"] }),
  t("oldtown-barbers", "Old Town Barbers", "barber", "beauty", "Heritage serif", "editorial", ["#7a2e2e", "#f6f1e8", "#1f1915"], ["libre-baskerville", "dm-sans"], "none", "editorial", [], "Edinburgh", { tags: ["one page", "barber", "traditional"] }),
  t("muse", "Muse Hair Studio", "hair", "beauty", "Blush and black", "soft", ["#b76e79", "#fdf7f6", "#1f1718"], ["playfair", "dm-sans"], "lg", "split", ["services", "pricing", "portfolio", "about", "contact"], "Brighton", { tags: ["hair salon", "colour", "balayage"] }),
  t("salt-hair", "Salt Hair Co.", "hair", "beauty", "Bold minimal", "bold", ["#1a1a1a", "#f4f1ec", "#1a1a1a"], ["syne", "inter"], "none", "image-bg", ["services", "contact"], "Margate", { tags: ["hair", "salon", "minimal"] }),
  t("polished", "Polished Nail Bar", "nails", "beauty", "Pretty in pink", "soft", ["#c2577a", "#fff8f9", "#2a1a1f"], ["playfair", "dm-sans"], "lg", "split", ["services", "portfolio", "contact"], "Leeds", { tags: ["nails", "brows", "lashes"] }),
  t("lacquer", "Lacquer", "nails", "beauty", "One page, chic", "editorial", ["#5c3b2e", "#faf5ef", "#241812"], ["cormorant", "manrope"], "sm", "editorial", [], "Bath", { tags: ["one page", "nail art", "biab"] }),
  t("inkwell", "Inkwell Tattoo", "tattoo", "beauty", "Black and bone", "bold", ["#d9c7a3", "#0e0e0e", "#f2efe8"], ["syne", "inter"], "none", "image-bg", ["portfolio", "services", "faq", "contact"], "Bristol", { tags: ["tattoo", "fine line", "blackwork"] }),
  t("glow", "Glow Skin Clinic", "beauty", "beauty", "Clean clinical", "soft", ["#a35d50", "#fbf8f6", "#2a1c18"], ["plus-jakarta", "inter"], "lg", "image-bg", ["services", "pricing", "faq", "contact"], "Cheltenham", { tags: ["aesthetics", "skin", "facials"] }),

  // ------------------------------------------------------------ fitness & sport
  t("forge", "Forge Fitness", "fitness", "fitness", "High energy", "bold", ["#e8451c", "#0f0f10", "#f2f2f0"], ["space-grotesk", "inter"], "sm", "image-bg", ["services", "pricing", "about", "contact"], "Leeds", { tags: ["gym", "strength", "classes"] }),
  t("strong-pt", "Strong by Sam", "fitness", "fitness", "One page, personal", "bold", ["#1e6fd9", "#f6f8fb", "#0f172a"], ["bricolage", "inter"], "lg", "split", [], "Manchester", { tags: ["one page", "personal trainer"] }),
  t("summit-run", "Summit Running Club", "sportsclub", "fitness", "Fresh green", "bold", ["#0b6e4f", "#f6faf7", "#0f1f18"], ["space-grotesk", "inter"], "md", "image-bg", ["services", "about", "faq", "contact"], "Keswick", { tags: ["running club", "sports club"] }),
  t("parkside-fc", "Parkside FC", "sportsclub", "fitness", "Club colours", "bold", ["#b3261e", "#fbfafa", "#1c1414"], ["syne", "dm-sans"], "sm", "image-bg", ["services", "about", "contact"], "Reading", { tags: ["football club", "juniors"] }),

  // ------------------------------------------------------------ home & trades
  t("evergreen", "Evergreen & Stone", "landscaping", "trades", "Premium dark green", "editorial", ["#1f3d2b", "#f8f6ef", "#1a211c"], ["playfair", "manrope"], "sm", "editorial", ["services", "portfolio", "about", "contact"], "London", { tags: ["landscaping", "garden design"] }),
  t("greenline", "Greenline Gardens", "landscaping", "trades", "Bright and friendly", "bold", ["#3f8f3a", "#f7faf4", "#142012"], ["outfit", "dm-sans"], "lg", "image-bg", ["services", "portfolio", "contact"], "Kent", { tags: ["gardener", "lawn care"] }),
  t("flowright", "Flowright Plumbing", "plumber", "trades", "Bold blue", "bold", ["#1e4fd8", "#f7f9fd", "#111a33"], ["space-grotesk", "inter"], "md", "image-bg", ["services", "pricing", "faq", "contact"], "Cardiff", { tags: ["plumber", "boilers", "emergency"] }),
  t("brassworks", "Brassworks Heating", "plumber", "trades", "One page, quick", "soft", ["#c2410c", "#fffaf5", "#1f140c"], ["outfit", "inter"], "lg", "split", [], "Bolton", { tags: ["one page", "heating", "boiler service"] }),
  t("brightspark", "Brightspark Electrical", "electrician", "trades", "Electric yellow", "bold", ["#eab308", "#111214", "#f4f4f2"], ["space-grotesk", "inter"], "sm", "image-bg", ["services", "about", "contact"], "Birmingham", { tags: ["electrician", "rewires", "ev chargers"] }),
  t("oakbeam", "Oakbeam Builders", "builder", "trades", "Solid and earthy", "bold", ["#8a5a2b", "#faf7f2", "#221a12"], ["bricolage", "inter"], "md", "image-bg", ["services", "portfolio", "about", "faq", "contact"], "Norwich", { tags: ["builder", "extensions", "renovation"] }),
  t("keystone", "Keystone Renovations", "builder", "trades", "Architectural serif", "editorial", ["#2b3a42", "#f7f6f3", "#161c20"], ["libre-baskerville", "inter"], "none", "editorial", ["services", "portfolio", "contact"], "Bath", { tags: ["renovation", "period homes"] }),
  t("topline", "Topline Roofing", "roofer", "trades", "Strong red", "bold", ["#b23a1e", "#fbf8f6", "#1f1412"], ["space-grotesk", "inter"], "md", "image-bg", ["services", "about", "contact"], "Leicester", { tags: ["roofing", "roof repairs"] }),
  t("fine-finish", "Fine Finish Decorating", "decorator", "trades", "Muted editorial", "editorial", ["#3c5a73", "#faf8f4", "#1d242a"], ["libre-baskerville", "dm-sans"], "sm", "editorial", ["services", "portfolio", "contact"], "Hampstead", { tags: ["painter", "decorator", "wallpaper"] }),
  t("sparkle", "Sparkle Cleaning Co.", "cleaning", "trades", "Fresh and light", "soft", ["#0ea5a4", "#f5fbfb", "#102626"], ["outfit", "dm-sans"], "lg", "split", ["services", "pricing", "faq", "contact"], "Reading", { tags: ["cleaning", "domestic", "end of tenancy"] }),
  t("pristine", "Pristine Commercial", "cleaning", "trades", "One page, corporate", "bold", ["#1d4ed8", "#f8fafc", "#0f172a"], ["plus-jakarta", "inter"], "md", "image-bg", [], "Milton Keynes", { tags: ["one page", "office cleaning"] }),
  t("carefully", "Carefully Removals", "removals", "trades", "Reliable blue", "bold", ["#1e4fd8", "#f7f9fd", "#111a33"], ["outfit", "inter"], "lg", "image-bg", ["services", "about", "faq", "contact"], "Leeds", { tags: ["removals", "storage", "movers"] }),
  t("sunward", "Sunward Energy", "solar", "trades", "Clean green tech", "bold", ["#0f7b4f", "#f6fbf7", "#10261b"], ["space-grotesk", "inter"], "md", "image-bg", ["services", "portfolio", "about", "faq", "contact"], "Devon", { tags: ["solar", "heat pumps", "batteries"] }),
  t("handyfix", "Handyfix", "trades", "trades", "One page, handyman", "soft", ["#d97706", "#fffaf2", "#21170a"], ["outfit", "inter"], "lg", "split", [], "Swindon", { tags: ["one page", "handyman", "odd jobs"] }),
  t("hartley-interiors", "Hartley Interiors", "interiors", "creative", "Gallery minimal", "editorial", ["#4b4237", "#f8f5f0", "#211d18"], ["cormorant", "manrope"], "none", "editorial", ["portfolio", "services", "about", "contact"], "Chelsea", { tags: ["interior design", "architect"] }),

  // ------------------------------------------------------------ professional services
  t("ledger", "Ledger & Lane", "accountant", "professional", "Trustworthy navy", "soft", ["#1b3a5b", "#f7f8fa", "#121c27"], ["plus-jakarta", "inter"], "md", "split", ["services", "pricing", "about", "faq", "contact"], "Birmingham", { tags: ["accountant", "bookkeeping", "tax"] }),
  t("tally", "Tally Bookkeeping", "accountant", "professional", "One page, friendly", "soft", ["#0f766e", "#f5fbfa", "#11241f"], ["outfit", "inter"], "lg", "split", [], "Bristol", { tags: ["one page", "bookkeeper", "sole traders"] }),
  t("whitfield", "Whitfield Solicitors", "law", "professional", "Classic law firm", "editorial", ["#14365c", "#fbfaf7", "#121a24"], ["libre-baskerville", "inter"], "none", "editorial", ["services", "about", "faq", "contact"], "Manchester", { tags: ["solicitors", "law firm", "family law"] }),
  t("clearpath", "Clearpath Consulting", "consultant", "professional", "Quiet authority", "editorial", ["#14365c", "#fbfaf7", "#121a24"], ["playfair", "manrope"], "sm", "editorial", ["services", "about", "contact"], "London", { tags: ["consultant", "strategy", "coach"] }),
  t("evermore", "Evermore Wealth", "financial", "professional", "Deep green", "soft", ["#1f4d45", "#f8f7f3", "#14201d"], ["playfair", "inter"], "md", "split", ["services", "about", "faq", "contact"], "Guildford", { tags: ["financial adviser", "pensions", "mortgages"] }),
  t("talentbay", "TalentBay", "recruitment", "professional", "Bold violet", "bold", ["#6a2bd9", "#fbfaff", "#17122a"], ["bricolage", "inter"], "lg", "image-bg", ["services", "about", "contact"], "Leeds", { tags: ["recruitment", "hiring", "jobs"] }),
  t("helpdesk", "Bluebridge IT", "itsupport", "tech", "Crisp and technical", "soft", ["#2357d9", "#f7f9fc", "#0f1a2e"], ["plus-jakarta", "inter"], "md", "split", ["services", "pricing", "about", "faq", "contact"], "Reading", { tags: ["it support", "cyber security"] }),
  t("partners", "Granger Partners", "professional", "professional", "Corporate serif", "editorial", ["#3a3f47", "#fafaf8", "#16181c"], ["libre-baskerville", "manrope"], "none", "editorial", ["services", "about", "contact"], "Edinburgh", { tags: ["consultancy", "advisory"] }),

  // ------------------------------------------------------------ creative & portfolio
  t("lightbox", "Lightbox Photography", "photographer", "creative", "Gallery first", "editorial", ["#1a1a1a", "#fafaf8", "#1a1a1a"], ["cormorant", "inter"], "none", "editorial", ["portfolio", "pricing", "about", "contact"], "Cotswolds", { tags: ["photographer", "weddings", "portraits"] }),
  t("goldenhour", "Golden Hour Studio", "photographer", "creative", "Warm and filmic", "bold", ["#c9822b", "#121010", "#f3ede4"], ["syne", "manrope"], "sm", "image-bg", ["portfolio", "contact"], "Cornwall", { tags: ["photographer", "film", "dark"] }),
  t("reel", "Reel Stories", "videographer", "creative", "Cinematic dark", "editorial", ["#e94f37", "#0d0d0f", "#f4f2ee"], ["syne", "manrope"], "none", "editorial", ["portfolio", "services", "about", "contact"], "Bristol", { tags: ["videographer", "wedding films"] }),
  t("studio-mono", "Studio Mono", "creative", "creative", "Swiss minimal", "bold", ["#111111", "#ffffff", "#111111"], ["inter", "inter"], "none", "split", ["portfolio", "services", "contact"], "London", { tags: ["design studio", "branding"] }),
  t("brushwork", "Brushwork", "artist", "creative", "Painterly warm", "editorial", ["#c8553d", "#fbf7f0", "#221a14"], ["cormorant", "dm-sans"], "sm", "editorial", ["portfolio", "services", "about", "contact"], "St Ives", { tags: ["artist", "paintings", "commissions"] }),
  t("pressed", "Pressed Ceramics", "artist", "creative", "One page, earthy", "soft", ["#8b5e3c", "#f6f1ea", "#231a12"], ["fraunces", "dm-sans"], "lg", "split", [], "Stroud", { tags: ["one page", "ceramics", "pottery"] }),
  t("encore", "Encore Live", "musician", "creative", "Stage lights", "bold", ["#f5c518", "#0c0b10", "#f4f2ec"], ["syne", "dm-sans"], "sm", "image-bg", ["services", "portfolio", "contact"], "Liverpool", { tags: ["wedding band", "live music"] }),
  t("paper-trail", "Paper Trail", "author", "creative", "Literary", "editorial", ["#7a2e2e", "#fbf8f2", "#1f1915"], ["libre-baskerville", "lora"], "none", "editorial", ["services", "about", "contact"], "Hay-on-Wye", { tags: ["author", "writer", "books"] }),
  t("folio", "Folio", "freelancer", "creative", "Personal minimal", "editorial", ["#111111", "#fdfdfc", "#111111"], ["manrope", "manrope"], "none", "editorial", ["portfolio", "about", "contact"], "Remote", { tags: ["portfolio", "cv", "designer"] }),
  t("pixel-dev", "Ada Builds", "freelancer", "creative", "One page, developer", "bold", ["#2563eb", "#0b0f19", "#e8ecf4"], ["space-grotesk", "inter"], "md", "split", [], "Remote", { tags: ["one page", "developer", "portfolio"] }),

  // ------------------------------------------------------------ shops & retail
  t("petal", "Petal & Stem", "florist", "retail", "Romantic florals", "editorial", ["#a8436c", "#fdf7f6", "#2a1820"], ["cormorant", "dm-sans"], "sm", "editorial", ["services", "portfolio", "about", "contact"], "Bath", { tags: ["florist", "wedding flowers"] }),
  t("wildbunch", "Wild Bunch", "florist", "retail", "One page, playful", "bold", ["#e2725b", "#fff8f2", "#24150f"], ["bricolage", "dm-sans"], "lg", "image-bg", [], "Hackney", { tags: ["one page", "flowers", "subscriptions"] }),
  t("hallmark", "Hallmark Jewellers", "jewellery", "retail", "Gold and ivory", "editorial", ["#8c6a3f", "#fbf9f6", "#1c1814"], ["cormorant", "manrope"], "none", "editorial", ["services", "portfolio", "about", "contact"], "Hatton Garden", { tags: ["jewellery", "engagement rings"] }),
  t("dogear", "Dog-Ear Books", "bookshop", "retail", "Cosy bookish", "editorial", ["#2f4a3a", "#fbf8f1", "#1c1d18"], ["fraunces", "dm-sans"], "sm", "editorial", ["services", "about", "contact"], "Ludlow", { tags: ["bookshop", "books", "events"] }),
  t("marlowe", "Marlowe & Daughters", "retail", "retail", "Boutique chic", "editorial", ["#1e1e1e", "#f7f4ef", "#1e1e1e"], ["playfair", "manrope"], "none", "editorial", ["services", "about", "contact"], "Harrogate", { tags: ["boutique", "fashion", "shop"] }),
  t("goodstuff", "Good Stuff Store", "retail", "retail", "Bold and fun", "bold", ["#f45d48", "#fffaf2", "#1b1410"], ["syne", "dm-sans"], "lg", "image-bg", ["services", "faq", "contact"], "Margate", { tags: ["gift shop", "homeware"] }),

  // ------------------------------------------------------------ hotels & stays
  t("ashcombe", "Ashcombe House", "hotel", "stays", "Country house", "editorial", ["#3d4a3a", "#f8f6f0", "#1c201b"], ["cormorant", "lora"], "none", "editorial", ["services", "portfolio", "about", "faq", "contact"], "Cotswolds", { tags: ["hotel", "country house", "boutique"] }),
  t("saltwater", "Saltwater Rooms", "hotel", "stays", "Coastal bright", "soft", ["#1f6f8b", "#f5fafb", "#122630"], ["fraunces", "dm-sans"], "lg", "image-bg", ["services", "about", "contact"], "Padstow", { tags: ["b&b", "seaside", "rooms"] }),
  t("hideaway", "The Hideaway Cabins", "holidaylet", "stays", "Woodland calm", "editorial", ["#3d5a40", "#f9f7f2", "#1b211c"], ["cormorant", "manrope"], "sm", "editorial", ["services", "portfolio", "faq", "contact"], "Lake District", { tags: ["cabins", "holiday let", "hot tubs"] }),
  t("tidesend", "Tide's End Cottage", "holidaylet", "stays", "One page, cottage", "soft", ["#2e5e7a", "#f6f8f8", "#14232c"], ["lora", "dm-sans"], "lg", "image-bg", [], "Northumberland", { tags: ["one page", "holiday cottage"] }),

  // ------------------------------------------------------------ events & travel
  t("evermore-events", "Ever After Events", "events", "events", "Soft romance", "editorial", ["#9b6b6b", "#fcf8f6", "#2a1c1c"], ["cormorant", "manrope"], "sm", "editorial", ["services", "portfolio", "about", "contact"], "York", { tags: ["wedding planner", "events"] }),
  t("oldbarn", "The Old Barn", "venue", "events", "Rustic luxe", "editorial", ["#7d6a4e", "#faf8f3", "#221d16"], ["cormorant", "lora"], "none", "editorial", ["services", "portfolio", "faq", "contact"], "Herefordshire", { tags: ["wedding venue", "barn"] }),
  t("wayfarer", "Wayfarer Journeys", "tours", "events", "Adventure blue", "editorial", ["#0e6b8c", "#f6fafb", "#10232b"], ["fraunces", "inter"], "sm", "editorial", ["services", "portfolio", "about", "faq", "contact"], "Kendal", { tags: ["tours", "walking holidays", "travel"] }),
  t("basecamp", "Basecamp Adventures", "tours", "events", "Bold outdoors", "bold", ["#e46a1c", "#0f1412", "#eef2ef"], ["space-grotesk", "inter"], "md", "image-bg", ["services", "about", "contact"], "Fort William", { tags: ["adventure", "outdoor", "dark"] }),
  t("confetti", "Confetti Parties", "events", "events", "One page, colourful", "bold", ["#d9468f", "#fff7fb", "#2a1020"], ["bricolage", "dm-sans"], "lg", "image-bg", [], "Leeds", { tags: ["one page", "party planner"] }),

  // ------------------------------------------------------------ property
  t("northside", "Northside Homes", "property", "property", "Estate agent classic", "editorial", ["#8a6a3b", "#fbf9f5", "#201b14"], ["fraunces", "manrope"], "sm", "editorial", ["services", "about", "faq", "contact"], "Manchester", { tags: ["estate agent", "lettings"] }),
  t("keyhouse", "Keyhouse Lettings", "property", "property", "Modern blue", "bold", ["#2347b8", "#f6f8fc", "#0f172a"], ["plus-jakarta", "inter"], "md", "image-bg", ["services", "pricing", "faq", "contact"], "Nottingham", { tags: ["lettings", "property management"] }),

  // ------------------------------------------------------------ tech & agencies
  t("lumen", "Lumen", "tech", "tech", "SaaS gradient", "bold", ["#5b5bd6", "#fbfbff", "#14142b"], ["plus-jakarta", "inter"], "lg", "split", ["services", "pricing", "faq", "contact"], "London", { tags: ["saas", "software", "startup"] }),
  t("orbit", "Orbit", "tech", "tech", "One page, dark launch", "bold", ["#22c55e", "#0a0c10", "#e8edf2"], ["space-grotesk", "inter"], "md", "split", [], "Remote", { tags: ["one page", "app", "launch"] }),
  t("loudhouse", "Loudhouse", "agency", "tech", "Agency bold", "bold", ["#ff4d2e", "#f6f4ef", "#141414"], ["syne", "inter"], "none", "image-bg", ["services", "portfolio", "about", "contact"], "Manchester", { tags: ["marketing agency", "branding"] }),
  t("fieldwork", "Fieldwork", "agency", "tech", "Editorial agency", "editorial", ["#22403a", "#f7f5ef", "#141a18"], ["fraunces", "inter"], "sm", "editorial", ["services", "portfolio", "contact"], "Bristol", { tags: ["creative agency", "design"] }),

  // ------------------------------------------------------------ education & childcare
  t("brightminds", "Bright Minds Tutoring", "tutor", "education", "Friendly blue", "soft", ["#2563eb", "#f7f9ff", "#111a33"], ["outfit", "dm-sans"], "lg", "split", ["services", "pricing", "about", "faq", "contact"], "Surrey", { tags: ["tutor", "gcse", "a level"] }),
  t("acorns", "Little Acorns Nursery", "nursery", "education", "Warm and playful", "soft", ["#e07a2f", "#fffaf3", "#2a1d12"], ["outfit", "dm-sans"], "lg", "image-bg", ["services", "about", "faq", "contact"], "Harrogate", { tags: ["nursery", "childcare", "preschool"] }),
  t("greenlight", "Greenlight Driving School", "driving", "education", "Bold orange", "bold", ["#e8451c", "#fafafa", "#161616"], ["space-grotesk", "dm-sans"], "md", "image-bg", ["services", "pricing", "faq", "contact"], "Coventry", { tags: ["driving lessons", "instructor"] }),
  t("noteworthy", "Noteworthy Music", "musicteacher", "education", "Calm and creative", "soft", ["#3a4fb8", "#fafaf7", "#161827"], ["fraunces", "dm-sans"], "md", "split", ["services", "about", "contact"], "Oxford", { tags: ["music lessons", "piano", "guitar"] }),
  t("wordsmith", "Wordsmith Tuition", "tutor", "education", "One page, academic", "editorial", ["#7a2e2e", "#fbf8f2", "#1f1915"], ["libre-baskerville", "inter"], "sm", "editorial", [], "Cambridge", { tags: ["one page", "english tutor"] }),

  // ------------------------------------------------------------ community & charity
  t("open-door", "Open Door Trust", "charity", "community", "Warm and hopeful", "soft", ["#d6462f", "#fffaf5", "#22170f"], ["bricolage", "dm-sans"], "lg", "image-bg", ["services", "about", "faq", "contact"], "Sheffield", { tags: ["charity", "food bank", "volunteers"] }),
  t("stmarys", "St Mary's Church", "church", "community", "Gentle heritage", "soft", ["#365a8c", "#f9f9f7", "#161c26"], ["libre-baskerville", "inter"], "md", "image-bg", ["services", "about", "contact"], "Winchester", { tags: ["church", "parish", "community"] }),
  t("wildlife-trust", "Riverbank Wildlife Trust", "charity", "community", "Nature editorial", "editorial", ["#2f5d3a", "#f8f7f1", "#182018"], ["fraunces", "dm-sans"], "sm", "editorial", ["services", "about", "contact"], "Norfolk", { tags: ["charity", "conservation"] }),

  // ------------------------------------------------------------ motoring
  t("torque", "Torque Garage", "garage", "motoring", "Workshop dark", "bold", ["#e11d48", "#111214", "#f3f3f2"], ["space-grotesk", "inter"], "sm", "image-bg", ["services", "pricing", "about", "contact"], "Coventry", { tags: ["garage", "mot", "servicing"] }),
  t("mirror", "Mirror Finish Detailing", "detailing", "motoring", "Black and gold", "bold", ["#e8b100", "#0b0c0e", "#f2f2f0"], ["space-grotesk", "inter"], "md", "image-bg", ["services", "portfolio", "contact"], "Essex", { tags: ["car detailing", "valeting"] }),
  t("village-motors", "Village Motors", "garage", "motoring", "One page, local", "soft", ["#1f4e79", "#f7f9fb", "#122030"], ["outfit", "inter"], "md", "split", [], "Malton", { tags: ["one page", "mechanic", "mot"] }),

  // ------------------------------------------------------------ pets & animals
  t("happy-paws", "Happy Paws", "pets", "pets", "Playful and bright", "soft", ["#f08a24", "#fffaf3", "#2a1a0c"], ["outfit", "dm-sans"], "lg", "split", ["services", "pricing", "about", "faq", "contact"], "Leeds", { tags: ["dog grooming", "pets"] }),
  t("muddy-boots", "Muddy Boots Dog Walking", "pets", "pets", "One page, outdoorsy", "bold", ["#3f6e3a", "#f7f9f4", "#16210f"], ["bricolage", "dm-sans"], "md", "image-bg", [], "Ilkley", { tags: ["one page", "dog walker", "pet sitting"] }),
];

// ---------------------------------------------------------------- helpers

/** The hand-made collection: signature scroll-driven 3D designs, the animated modern set and the originals. */
export const HANDMADE_TEMPLATES: Template[] = [...SPACE_TEMPLATES, ...SIGNATURE_TEMPLATES, ...MODERN_TEMPLATES, ...CLASSIC];

const TOP_PICKS_PER_CATEGORY = 6;
const FLAGSHIP = new Set(DESIGN_STYLES.filter((s) => s.flagship).map((s) => s.key));

/**
 * The best few in each category: the scroll-driven 3D designs first, then the cinematic
 * modern ones, then the generated collection's flagship styles, spread across business types.
 */
function markTopPicks(all: Template[]): void {
  const rank = (t: Template) => (t.immersive ? 0 : !t.styleKey && t.motion === "cinematic" ? 1 : !t.styleKey && t.motion === "lively" ? 2 : t.styleKey && FLAGSHIP.has(t.styleKey) ? 3 : 9);
  for (const c of TEMPLATE_CATEGORIES) {
    const pool = all.filter((t) => t.category === c.key && rank(t) < 9).sort((a, b) => rank(a) - rank(b));
    const picked: Template[] = [];
    const types = new Set<string>(), styles = new Set<string>();
    // First pass: one per business type and design style; then fill any gaps.
    for (const t of pool) {
      if (picked.length >= TOP_PICKS_PER_CATEGORY) break;
      if (types.has(t.industry) || (t.styleKey && styles.has(t.styleKey))) continue;
      picked.push(t); types.add(t.industry); if (t.styleKey) styles.add(t.styleKey);
    }
    for (const t of pool) if (picked.length < TOP_PICKS_PER_CATEGORY && !picked.includes(t)) picked.push(t);
    for (const t of picked) t.topPick = true;
  }
}

function assemble(): Template[] {
  const generated = generateTemplates(HANDMADE_TEMPLATES);
  const all = [...HANDMADE_TEMPLATES, ...generated];
  markTopPicks(all);
  // Gallery order: top picks, the signature and modern sets, the generated collection, then the originals.
  const tier = (t: Template) => (t.topPick ? 0 : t.immersive || MODERN_TEMPLATES.includes(t) ? 1 : t.styleKey ? 2 : 3);
  return all.map((t, i) => [t, i] as const).sort((a, b) => tier(a[0]) - tier(b[0]) || a[1] - b[1]).map(([t]) => t);
}

/** Every template, in gallery order. Thousands, so look them up with templateById. */
export const TEMPLATES: Template[] = assemble();

const BY_ID = new Map(TEMPLATES.map((t) => [t.id, t]));
export const templateById = (id: string) => BY_ID.get(id);
export const categoryLabel = (key: string) => TEMPLATE_CATEGORIES.find((c) => c.key === key)?.label ?? key;
export const industryOf = (tpl: Template) => INDUSTRIES.find((i) => i.key === tpl.industry)!;

/** Pages a template has, including home (a one-page template has exactly 1). */
export const pageCount = (tpl: Template) => 1 + tpl.pages.length;

// With thousands of templates, only the most recently viewed few hundred are kept built.
const CACHE_MAX = 400;
const cache = new Map<string, SiteDoc>();
/** The finished, polished website for a template. Deterministic, so it's cached per server. */
/** "dm-sans" → "DM Sans", for showing a template's fonts to people. */
export function fontLabel(key: string) {
  return key.split("-").map((w) => (w.length <= 2 ? w.toUpperCase() : w[0].toUpperCase() + w.slice(1))).join(" ");
}

/**
 * Banner copy for templates that share a business type with another template, so no two
 * designs open with the same words. The first template of each type uses that type's own copy.
 */
const OWN_COPY: Record<string, [headline: string, intro: string]> = {
  "nonna": ["Pasta rolled by hand, every single morning", "Proper Italian cooking, big tables and a warm welcome. Bring the whole family, we'll keep the bread coming."],
  "kin": ["Small plates, low lights, good company", "Seasonal sharing plates, natural wines and a kitchen that cooks over fire. Pull up a stool and order a few of everything."],
  "sugarloaf": ["Cakes as lovely as the day they're made for", "Wedding cakes, celebration bakes and patisserie, designed with you and finished entirely by hand in our Harrogate kitchen."],
  "tidal": ["Coffee, cake and the sound of the sea", "A little café a few steps from the harbour. Good coffee, proper breakfasts and homemade cakes, with a view thrown in."],
  "anchor": ["A proper pub with proper food", "Real ales, open fires and a Sunday roast people travel for. Muddy boots and well-behaved dogs are always welcome."],
  "gather": ["Food that brings everyone to the table", "Generous catering for offices, launches and parties of every size, cooked fresh, delivered on time and set up for you."],
  "marlow-dental": ["Considered dentistry, beautifully done", "Private and cosmetic dentistry in a calm, unhurried practice. Time to talk, clear prices and results that look natural."],
  "align": ["Move freely, without the ache", "Hands-on osteopathy for back pain, stiff necks and sports injuries. We find the cause, treat it and help you keep it away."],
  "core-pilates": ["Stronger from the inside out", "Small reformer classes with expert teachers who know your name, your goals and exactly when to push you a little further."],
  "oldtown-barbers": ["Traditional cuts, done the old way", "Hot towel shaves, sharp fades and classic cuts from barbers who've been at it for years. Walk in, sit down, look sharp."],
  "salt-hair": ["Effortless hair that grows out beautifully", "Considered cuts and lived-in colour from a small, friendly team. Low-maintenance hair that still looks great in week eight."],
  "lacquer": ["Nails worth showing off", "BIAB, gel and hand-painted nail art in a calm little studio. Every set is shaped and finished with care, never rushed."],
  "glow": ["Healthy skin, naturally confident", "Expert facials, skin treatments and aesthetics led by qualified practitioners. Honest advice and results that look like you."],
  "strong-pt": ["Get strong. Feel brilliant. Keep it up.", "One-to-one personal training built around your life, not the other way round. Real progress, without the gimmicks."],
  "parkside-fc": ["Everyone plays, everyone belongs", "A friendly community club with teams for juniors, adults and walking football. Come along to a session, your first one's free."],
  "greenline": ["Lawns and gardens, beautifully kept", "Regular mowing, hedges, planting and tidy-ups from a reliable local team, so your garden always looks its best."],
  "brassworks": ["Heating fixed fast. Boilers that last.", "Gas Safe engineers for boiler repairs, servicing and new installs. Clear quotes, tidy work and same-day call-outs."],
  "keystone": ["Period homes, carefully renewed", "Sensitive renovations, extensions and restorations from craftsmen who respect the character of older buildings."],
  "pristine": ["Spotless offices, every morning", "Reliable commercial cleaning that works around your hours, with vetted staff, clear checklists and one point of contact."],
  "tally": ["Bookkeeping that keeps you calm", "Friendly, fixed-fee bookkeeping and tax returns for sole traders and small businesses. No jargon, no nasty surprises."],
  "goldenhour": ["Your story, in warm light and real moments", "Relaxed, documentary photography for weddings and families, with a soft, timeless feel and plenty of real laughter."],
  "pressed": ["Handmade ceramics for everyday use", "Stoneware made slowly in a small studio, thrown, glazed and fired by hand. Pieces meant to be used and loved every day."],
  "pixel-dev": ["Fast, well-made websites and apps", "Independent developer helping startups and small teams ship reliable products, from first prototype to launch day."],
  "wildbunch": ["Flowers with a little bit of wild", "Seasonal bouquets, flower subscriptions and loose, natural arrangements, delivered across east London."],
  "goodstuff": ["Gifts you'll want to keep for yourself", "Bright homeware, cards and treats from independent makers, picked with love and wrapped for free in our Margate shop."],
  "saltwater": ["Wake up to the sea", "Bright, comfortable rooms by the harbour, with a proper breakfast, local tips and the beach right on your doorstep."],
  "tidesend": ["A quiet cottage at the edge of the sea", "A cosy stone cottage with a wood burner, a garden and long beach walks straight from the front door."],
  "basecamp": ["Big days out in wild places", "Guided hikes, scrambles and adventures in the Highlands for every level, led by qualified local mountain guides."],
  "confetti": ["Parties people talk about for years", "Themed parties, decorations and full event planning for birthdays and celebrations. You enjoy it, we sort everything."],
  "keyhouse": ["Letting made simple, for landlords and tenants", "Fair, transparent lettings and full property management, with a local team that answers the phone and fixes things fast."],
  "orbit": ["Your week, finally under control", "A simple planning app that turns scattered to-dos into a calm, achievable week."],
  "fieldwork": ["Brands with substance and a point of view", "An independent studio for branding, websites and campaigns. We do the thinking first, then make it beautiful."],
  "wordsmith": ["Confident readers, brilliant writers", "Patient one-to-one English tuition for GCSE, A level and 11+, helping students find their voice and their best grades."],
  "wildlife-trust": ["Protecting the river and everything that lives in it", "A local charity restoring wetlands, rescuing wildlife and helping people of every age fall in love with nature."],
  "village-motors": ["Your friendly local garage", "MOTs, servicing and honest repairs from mechanics who know the cars, the roads and the people round here."],
  "muddy-boots": ["Happy dogs, muddy paws, tired tails", "Small-group and solo dog walks across the moors, plus pet sitting from a fully insured, dog-mad local walker."],
};

export function buildTemplate(tpl: Template): SiteDoc {
  const hit = cache.get(tpl.id);
  if (hit) {
    // Most recently used last, so the oldest is dropped first.
    cache.delete(tpl.id); cache.set(tpl.id, hit);
    return structuredClone(hit);
  }
  const raw = generateDemoSite({
    prompt: "",
    industry: tpl.industry,
    design: { name: tpl.name, location: tpl.location === "Remote" ? undefined : tpl.location, look: tpl.look, palette: tpl.palette, fonts: tpl.fonts, radius: tpl.radius, hero: tpl.hero, motion: tpl.motion, pages: tpl.pages, home: tpl.home, reservedPhotos: tpl.immersive ? immersivePhotos(tpl.immersive) : undefined, headline: (tpl.copy ?? OWN_COPY[tpl.id])?.[0], intro: (tpl.copy ?? OWN_COPY[tpl.id])?.[1] },
  });
  if (tpl.immersive) addImmersive(raw, tpl.immersive);
  const { doc } = polishSite(raw, { structural: true });
  cache.set(tpl.id, doc);
  if (cache.size > CACHE_MAX) cache.delete(cache.keys().next().value!);
  return structuredClone(doc);
}

export const PAGE_FILTERS = [
  { key: "one", label: "One page", test: (n: number) => n === 1 },
  { key: "small", label: "2–4 pages", test: (n: number) => n >= 2 && n <= 4 },
  { key: "large", label: "5+ pages", test: (n: number) => n >= 5 },
] as const;
export const MOTION_FILTERS = [
  { key: "animated", label: "Animated", test: (m: Template["motion"]) => m !== "subtle" },
  { key: "cinematic", label: "Cinematic", test: (m: Template["motion"]) => m === "cinematic" },
] as const;
export const LOOK_FILTERS = [
  { key: "editorial", label: "Editorial" },
  { key: "bold", label: "Bold" },
  { key: "soft", label: "Soft" },
] as const;

