import { TOOL_INDUSTRIES, industryById, type ToolIndustry } from "./industries";

/**
 * The free Business Launch Centre: every free tool in one ordered journey,
 * from finding an idea to growing the business. Pure data, used by the hub and every tool page.
 */

export type LaunchStage = "idea" | "brand" | "online" | "found" | "grow";

export const LAUNCH_STAGES: { id: LaunchStage; step: number; title: string; text: string }[] = [
  { id: "idea", step: 1, title: "Find your idea", text: "Choose what to sell and check that the numbers work." },
  { id: "brand", step: 2, title: "Name and brand", text: "Pick a name, a slogan and a logo, and print your cards." },
  { id: "online", step: 3, title: "Get online", text: "Choose a web address and write the words for your website." },
  { id: "found", step: 4, title: "Get found", text: "Help Google and customers understand and read your website." },
  { id: "grow", step: 5, title: "Grow", text: "Bring people from print and posts to your website, and see what works." },
];

export type LaunchTool = {
  slug: string;
  stage: LaunchStage;
  /** Short name for menus and checklists. */
  name: string;
  /** The job this tool does in the launch, as a checklist item. */
  task: string;
  /** Tools that make sense to open next, in order. */
  related: string[];
  /** Whether the tool can be pre-filled for a type of business with ?for=<industry id>. */
  prefill?: boolean;
};

export const LAUNCH_TOOLS: LaunchTool[] = [
  { slug: "business-ideas-generator", stage: "idea", name: "Business ideas", task: "Choose a business idea", related: ["business-plan-generator", "business-name-generator", "domain-name-checker"] },
  { slug: "business-plan-generator", stage: "idea", name: "Business plan", task: "Write a one-page plan and check the numbers", related: ["business-ideas-generator", "business-name-generator", "business-description-generator"], prefill: true },
  { slug: "business-name-generator", stage: "brand", name: "Business names", task: "Shortlist business names", related: ["ai-business-name-generator", "domain-name-checker", "logo-maker", "slogan-generator"], prefill: true },
  { slug: "ai-business-name-generator", stage: "brand", name: "AI business names", task: "Get personalised name ideas", related: ["business-name-generator", "domain-name-checker", "logo-maker"], prefill: true },
  { slug: "slogan-generator", stage: "brand", name: "Slogans", task: "Write a slogan", related: ["logo-maker", "business-card-maker", "business-description-generator"], prefill: true },
  { slug: "logo-maker", stage: "brand", name: "Logo", task: "Make a logo", related: ["business-card-maker", "qr-code-generator", "colour-contrast-checker"], prefill: true },
  { slug: "business-card-maker", stage: "brand", name: "Business cards", task: "Design business cards", related: ["qr-code-generator", "logo-maker", "utm-link-builder"], prefill: true },
  { slug: "website-name-generator", stage: "online", name: "Website names", task: "Find a name for your website", related: ["domain-name-checker", "business-name-generator", "business-description-generator"], prefill: true },
  { slug: "domain-name-checker", stage: "online", name: "Domain checker", task: "Check your web address is free", related: ["website-name-generator", "business-description-generator", "google-search-preview"] },
  { slug: "business-description-generator", stage: "online", name: "Descriptions", task: "Write your business description", related: ["plain-english-checker", "google-search-preview", "slogan-generator"], prefill: true },
  { slug: "google-search-preview", stage: "found", name: "Search preview", task: "Write your Google titles and descriptions", related: ["plain-english-checker", "local-business-schema-generator", "business-description-generator"] },
  { slug: "local-business-schema-generator", stage: "found", name: "Business schema", task: "Add your details for search engines", related: ["google-search-preview", "qr-code-generator", "domain-name-checker"], prefill: true },
  { slug: "plain-english-checker", stage: "found", name: "Plain English", task: "Make your website text easy to read", related: ["google-search-preview", "business-description-generator", "colour-contrast-checker"] },
  { slug: "colour-contrast-checker", stage: "found", name: "Colour contrast", task: "Check your colours are readable", related: ["logo-maker", "plain-english-checker", "business-card-maker"] },
  { slug: "qr-code-generator", stage: "grow", name: "QR codes", task: "Make QR codes for print", related: ["utm-link-builder", "business-card-maker", "logo-maker"] },
  { slug: "utm-link-builder", stage: "grow", name: "Campaign links", task: "Tag your marketing links", related: ["qr-code-generator", "google-search-preview", "business-description-generator"] },
];

export const launchTool = (slug: string) => LAUNCH_TOOLS.find((t) => t.slug === slug);
export const stageOf = (id: LaunchStage) => LAUNCH_STAGES.find((s) => s.id === id)!;

/** The tool before and after this one in the journey. */
export function launchNeighbours(slug: string) {
  const i = LAUNCH_TOOLS.findIndex((t) => t.slug === slug);
  return { index: i, prev: i > 0 ? LAUNCH_TOOLS[i - 1] : undefined, next: i >= 0 && i < LAUNCH_TOOLS.length - 1 ? LAUNCH_TOOLS[i + 1] : undefined };
}

/** Link to a tool, pre-filled for a type of business where the tool supports it. */
export function launchPath(slug: string, industry?: string) {
  const t = launchTool(slug);
  return `/tools/${slug}${industry && t?.prefill && industryById(industry) ? `?for=${encodeURIComponent(industry)}` : ""}`;
}

/* ---------------------------------------------------------------- industries */

type Group = "visit" | "callout" | "remote" | "shop";

/** How customers usually find and buy from each type of business. */
const GROUP: Record<string, Group> = {
  bakery: "visit", cafe: "visit", restaurant: "visit", hair: "visit", beauty: "visit", fitness: "visit", health: "visit", retail: "shop",
  cleaning: "callout", plumbing: "callout", electrical: "callout", building: "callout", garden: "callout", pets: "callout", auto: "callout", property: "callout",
  photography: "remote", creative: "remote", tech: "remote", consulting: "remote", finance: "remote", events: "remote", education: "remote", travel: "remote",
};

/** Why each tool matters for each kind of business. Honest, practical reasons, no statistics. */
const PICKS: Record<Group, { slug: string; why: string }[]> = {
  visit: [
    { slug: "business-name-generator", why: "A name people remember when they walk past or tell a friend." },
    { slug: "logo-maker", why: "A logo for your sign, menu or price list, window and social media." },
    { slug: "qr-code-generator", why: "QR codes on tables, counters and windows that open your menu, bookings or reviews." },
    { slug: "local-business-schema-generator", why: "Tells search engines your address and opening hours, so people nearby can find you." },
    { slug: "business-description-generator", why: "Ready-made text for your Google Business Profile and social media bios." },
  ],
  callout: [
    { slug: "business-name-generator", why: "A clear name that says what you do, for your van and your listings." },
    { slug: "business-card-maker", why: "Cards to leave with every customer, so they call you again or pass you on." },
    { slug: "local-business-schema-generator", why: "Tells search engines the areas and hours you work, for \"near me\" searches." },
    { slug: "google-search-preview", why: "Search titles that say your trade and town, so the right people click." },
    { slug: "qr-code-generator", why: "A QR code on your van, flyers and invoices that opens your reviews or quote form." },
  ],
  remote: [
    { slug: "ai-business-name-generator", why: "Distinctive name ideas that work online and are easier to find a web address for." },
    { slug: "domain-name-checker", why: "Your website is your shop window, so a good web address matters most." },
    { slug: "business-description-generator", why: "A clear, specific description for your website, profiles and proposals." },
    { slug: "plain-english-checker", why: "Explain what you do without jargon, so visitors understand it quickly." },
    { slug: "utm-link-builder", why: "Find out which posts, emails and adverts actually bring you enquiries." },
  ],
  shop: [
    { slug: "business-name-generator", why: "A brandable name for your shop, labels and packaging." },
    { slug: "logo-maker", why: "A logo for labels, packaging, your stall and your website." },
    { slug: "slogan-generator", why: "A short line for your labels, stall banner and homepage." },
    { slug: "qr-code-generator", why: "QR codes on packaging and at markets that send people to your website." },
    { slug: "utm-link-builder", why: "See whether Instagram, markets or emails sell the most." },
  ],
};

export type IndustryPick = { slug: string; name: string; why: string; href: string };

/** Five tools worth starting with for a type of business, with a reason and a pre-filled link for each. */
export function industryPicks(id: string): IndustryPick[] {
  const ind = industryById(id);
  if (!ind) return [];
  return PICKS[GROUP[id] ?? "remote"].map((p) => ({ slug: p.slug, name: launchTool(p.slug)?.name ?? p.slug, why: p.why, href: launchPath(p.slug, id) }));
}

/** Industries for pickers, in the order they're listed in the word banks. */
export const LAUNCH_INDUSTRIES: Pick<ToolIndustry, "id" | "label">[] = TOOL_INDUSTRIES.map((i) => ({ id: i.id, label: i.label }));

/** A short "what you do" phrase for pre-filling tools, e.g. "bakery", "hair salon". */
export function industryPhrase(id: string): string {
  const ind = industryById(id);
  if (!ind) return "";
  return ind.label.split(/ or | and /)[0].toLowerCase();
}

/** The closest schema.org type for each industry, for the schema generator. */
export const SCHEMA_TYPE: Record<string, string> = {
  bakery: "Bakery", cafe: "CafeOrCoffeeShop", restaurant: "Restaurant", plumbing: "Plumber", electrical: "Electrician", building: "HomeAndConstructionBusiness",
  garden: "HomeAndConstructionBusiness", hair: "HairSalon", beauty: "BeautySalon", fitness: "HealthClub", finance: "AccountingService", property: "RealEstateAgent",
  auto: "AutoRepair", retail: "Store", cleaning: "HomeAndConstructionBusiness", consulting: "ProfessionalService", creative: "ProfessionalService", tech: "ProfessionalService",
  photography: "ProfessionalService", events: "ProfessionalService", education: "ProfessionalService", travel: "LocalBusiness", health: "LocalBusiness", pets: "LocalBusiness",
};

/** Browser storage key for the launch checklist. */
export const LAUNCH_PROGRESS_KEY = "caspa-launch-progress";
export const LAUNCH_INDUSTRY_KEY = "caspa-launch-industry";

/** A logo icon that suits each industry. */
export const INDUSTRY_ICON: Record<string, string> = {
  bakery: "croissant", cafe: "coffee", restaurant: "utensils", cleaning: "sparkles", plumbing: "droplet", electrical: "zap", building: "hammer",
  garden: "sprout", hair: "scissors", beauty: "flower", fitness: "dumbbell", health: "heart-pulse", pets: "paw-print", photography: "camera",
  creative: "palette", tech: "code-xml", consulting: "compass", finance: "chart-line", retail: "shopping-bag", property: "house", auto: "car",
  events: "sparkles", education: "graduation-cap", travel: "plane",
};
