// Employees the owner makes themselves. Pure and shared by the server and the browser:
// - the look (colour, accessory, expression), read from a description in their own words;
// - the job, matched to skills Maxxe really has (the website's apps, and marketing advice),
//   or an honest "can't do that yet", with the reason and the best things to use instead.
import { appById } from "@/lib/apps/catalog";
import { staffForApp, staffHref } from "./staff";

/* ------------------------------------------------------------------ the look */

export type ColorId = "slate" | "navy" | "blue" | "teal" | "sage" | "forest" | "olive" | "walnut" | "copper" | "mustard" | "charcoal" | "brick" | "plum" | "rose";
export type AccessoryId = "none" | "glasses" | "sunglasses" | "cap" | "hardhat" | "beanie" | "headset" | "bowtie" | "beret" | "chef";
export type ExpressionId = "happy" | "calm" | "cheeky";
export type CustomLook = { color: ColorId; accessory: AccessoryId; expression: ExpressionId };

/** body/sheen/line/iris draw the ghost; soft/from/to/rim colour the app around them. */
export const COLORS: Record<ColorId, { label: string; body: string; sheen: string; line: string; iris: string; soft: string; from: string; to: string; rim: string }> = {
  slate: { label: "Slate", body: "#d3dbe6", sheen: "#f1f4f8", line: "#475569", iris: "#334155", soft: "#f1f5f9", from: "#94a3b8", to: "#475569", rim: "#475569" },
  navy: { label: "Navy", body: "#c9d3e8", sheen: "#eef2fa", line: "#1e3a8a", iris: "#1e3a8a", soft: "#eef2fb", from: "#6f86c6", to: "#1e3a8a", rim: "#1e3a8a" },
  blue: { label: "Blue", body: "#b7c6ee", sheen: "#eaf0fc", line: "#1d4ed8", iris: "#1d4ed8", soft: "#eef2fd", from: "#7f9cf0", to: "#1d4ed8", rim: "#1d4ed8" },
  teal: { label: "Teal", body: "#b9dcd6", sheen: "#eaf5f3", line: "#0f766e", iris: "#0f766e", soft: "#ecf6f4", from: "#6fb8ae", to: "#0f766e", rim: "#0f766e" },
  sage: { label: "Sage", body: "#cddccb", sheen: "#f0f5ee", line: "#4d7c5a", iris: "#3f6b4a", soft: "#f1f6f0", from: "#93b89b", to: "#4d7c5a", rim: "#4d7c5a" },
  forest: { label: "Forest", body: "#b5d6bf", sheen: "#ebf5ee", line: "#15803d", iris: "#166534", soft: "#eef7f1", from: "#7fbf95", to: "#15803d", rim: "#15803d" },
  olive: { label: "Olive", body: "#d4d1ad", sheen: "#f3f2e3", line: "#6b6a2a", iris: "#55541c", soft: "#f6f5ea", from: "#b3b07a", to: "#6b6a2a", rim: "#6b6a2a" },
  walnut: { label: "Walnut", body: "#d9c2a3", sheen: "#f3ebe0", line: "#8b5e34", iris: "#7a4f2a", soft: "#f8f2ea", from: "#c9a57e", to: "#8b5e34", rim: "#8b5e34" },
  copper: { label: "Copper", body: "#e4c0a2", sheen: "#f7ece2", line: "#b0541f", iris: "#9a4a1c", soft: "#faf1ea", from: "#dc9a6c", to: "#b0541f", rim: "#b0541f" },
  mustard: { label: "Mustard", body: "#f0d27c", sheen: "#fbf3d8", line: "#b7791f", iris: "#a16207", soft: "#fcf6e3", from: "#e6c05a", to: "#b7791f", rim: "#b7791f" },
  charcoal: { label: "Charcoal", body: "#b9bec6", sheen: "#eceef1", line: "#1f2937", iris: "#1f2937", soft: "#f3f4f6", from: "#9ca3af", to: "#374151", rim: "#374151" },
  brick: { label: "Brick red", body: "#e4b3a8", sheen: "#f8ebe7", line: "#b91c1c", iris: "#991b1b", soft: "#fbefec", from: "#dd8a7c", to: "#b91c1c", rim: "#b91c1c" },
  plum: { label: "Plum", body: "#d3c2d6", sheen: "#f4eef5", line: "#6b2f6f", iris: "#5b2160", soft: "#f6f0f7", from: "#b08ab6", to: "#6b2f6f", rim: "#6b2f6f" },
  rose: { label: "Rose", body: "#ebc9cf", sheen: "#faeff1", line: "#a8435a", iris: "#8f2f45", soft: "#fbf1f3", from: "#d898a5", to: "#a8435a", rim: "#a8435a" },
};
export const COLOR_IDS = Object.keys(COLORS) as ColorId[];

export const ACCESSORIES: Record<AccessoryId, string> = {
  none: "Just the cap", glasses: "Glasses", sunglasses: "Sunglasses", cap: "Cap", hardhat: "Hard hat", beanie: "Beanie",
  headset: "Headset", bowtie: "Bow tie", beret: "Beret", chef: "Chef's hat",
};
export const ACCESSORY_IDS = Object.keys(ACCESSORIES) as AccessoryId[];
/** What the builder offers: everyone already wears a cap with their letter, so "cap" itself is not a choice. */
export const ACCESSORY_CHOICES = ACCESSORY_IDS.filter((a) => a !== "cap");
export const EXPRESSIONS: Record<ExpressionId, string> = { happy: "Big smile", calm: "Calm", cheeky: "Cheeky wink" };
export const EXPRESSION_IDS = Object.keys(EXPRESSIONS) as ExpressionId[];
export const DEFAULT_LOOK: CustomLook = { color: "teal", accessory: "none", expression: "happy" };

const COLOR_WORDS: [ColorId, RegExp][] = [
  ["navy", /\bnavy|dark blue|midnight\b/], ["blue", /\b(blue|cobalt|azure|sky)\b/], ["teal", /\b(teal|turquoise|aqua|mint|cyan)\b/],
  ["forest", /\b(forest|dark green|emerald|bottle green)\b/], ["sage", /\b(sage|green|pistachio)\b/], ["olive", /\b(olive|khaki|army)\b/],
  ["walnut", /\b(brown|walnut|coffee|chocolate|tan|beige|sand)\b/], ["copper", /\b(copper|orange|bronze|peach|terracotta|rust)\b/],
  ["mustard", /\b(yellow|mustard|gold|golden|honey)\b/], ["charcoal", /\b(black|charcoal|dark grey|dark gray|graphite)\b/],
  ["slate", /\b(grey|gray|silver|slate|white|stone)\b/], ["brick", /\b(red|brick|crimson|burgundy|maroon)\b/],
  ["plum", /\b(purple|plum|violet|lilac|lavender|mauve)\b/], ["rose", /\b(pink|rose|blush|coral)\b/],
];
const ACCESSORY_WORDS: [AccessoryId, RegExp][] = [
  ["sunglasses", /\b(sunglasses|shades)\b/], ["glasses", /\b(glasses|specs|spectacles|geeky|nerdy|clever)\b/],
  ["hardhat", /\b(hard ?hat|helmet|builder|construction|tradie|tradesman|site hat)\b/], ["chef", /\b(chef|cook|kitchen|baker)\b/],
  ["headset", /\b(headset|headphones|receptionist|call centre)\b/], ["beanie", /\b(beanie|woolly hat|bobble)\b/],
  ["beret", /\b(beret|artist|arty|french)\b/], ["bowtie", /\b(bow ?tie|smart|posh|formal|suit)\b/], ["cap", /\b(cap|baseball|sporty)\b/],
];
const EXPRESSION_WORDS: [ExpressionId, RegExp][] = [
  ["cheeky", /\b(cheeky|wink|winking|funny|playful|mischievous|cool)\b/], ["calm", /\b(calm|serious|chilled|relaxed|professional|wise)\b/],
  ["happy", /\b(happy|smiley|smiling|cheerful|friendly|bubbly|excited)\b/],
];

/** The look, read from words like "navy with glasses and a cheeky grin". Only what it finds. */
export function lookFrom(text: string): Partial<CustomLook> {
  const t = text.toLowerCase();
  const out: Partial<CustomLook> = {};
  const c = COLOR_WORDS.find(([, re]) => re.test(t)); if (c) out.color = c[0];
  const a = ACCESSORY_WORDS.find(([, re]) => re.test(t)); if (a) out.accessory = a[0];
  const e = EXPRESSION_WORDS.find(([, re]) => re.test(t)); if (e) out.expression = e[0];
  return out;
}

export function cleanLook(v: unknown): CustomLook {
  const o = (v && typeof v === "object" ? v : {}) as Record<string, unknown>;
  return {
    color: COLOR_IDS.includes(o.color as ColorId) ? (o.color as ColorId) : DEFAULT_LOOK.color,
    accessory: ACCESSORY_IDS.includes(o.accessory as AccessoryId) ? (o.accessory as AccessoryId) : DEFAULT_LOOK.accessory,
    expression: EXPRESSION_IDS.includes(o.expression as ExpressionId) ? (o.expression as ExpressionId) : DEFAULT_LOOK.expression,
  };
}

/* ------------------------------------------------------------------ what they can do */

/** A skill is one of the website's apps, or "advice" (marketing advice made for the business, like Scout). */
export type SkillId = string;
type Skill = { id: SkillId; words: RegExp; does: string; title: string; chip: string; example: string };

export const SKILLS: Skill[] = [
  { id: "advice", words: /\b(marketing|advice|advise|adviser|advisor|ideas?|strategy|grow(th)?|more (customers|clients|sales|bookings)|competitors?|promot(e|ion|ing)|brand(ing)?|get the word out|footfall)\b/, does: "give you marketing advice made for your business", title: "Marketing Adviser", chip: "What should I do first to get more customers?", example: "How do I get more customers?" },
  { id: "bookings", words: /\b(book(ing|ings)?|appointments?|diary|calendar|schedul\w*|slots?|reservations?|reserve)\b/, does: "take bookings on your website", title: "Bookings Manager", chip: "Switch on bookings", example: "Take bookings for haircuts…" },
  { id: "quotes", words: /\b(quotes?|quoting|estimates?|price (up|jobs)|pricing jobs|deposits?)\b/, does: "send quotes and take deposits", title: "Quotes Manager", chip: "Switch on quotes", example: "Quote £120 for a full colour…" },
  { id: "reviews", words: /\b(reviews?|testimonials?|ratings?|stars?|feedback|reputation)\b/, does: "collect reviews and show off the best ones", title: "Reviews Manager", chip: "Switch on reviews", example: "Ask customers for reviews…" },
  { id: "seo", words: /\b(google|seo|search engines?|be found|get found|rank(ing)?|keywords?|visib(le|ility))\b/, does: "set your website up to be found on Google", title: "SEO Specialist", chip: "Set up my website for Google", example: "Help me show up on Google…" },
  { id: "signups", words: /\b(sign[- ]?ups?|subscribers?|mailing list|email list|newsletter|collect emails|grow (my|our|the) list)\b/, does: "collect email sign-ups on your website", title: "Email List Builder", chip: "Add an email sign-up box", example: "Start a newsletter list…" },
  { id: "contacts", words: /\b(contacts?|customer list|client list|crm|leads?|enquir(y|ies)|keep track of (customers|clients)|organis\w*)\b/, does: "keep every customer who gets in touch in one list", title: "Customer Manager", chip: "Show my contacts", example: "Who got in touch this week?" },
  { id: "whatsapp", words: /\b(whatsapp|chat button|messages?|messaging|instant messag\w*|reply to customers)\b/, does: "add a WhatsApp button so customers can message you", title: "Messages Assistant", chip: "Add a WhatsApp button", example: "Add WhatsApp to my site…" },
  { id: "blog", words: /\b(blog|articles?|blog posts?|write (posts|articles|content)|content|news ?posts?|guides?)\b/, does: "run your blog", title: "Content Writer", chip: "Start my blog", example: "Write about our new menu…" },
  { id: "announcement", words: /\b(announce\w*|banner|top bar|offers?|promo(tion)?s?|sales?|opening hours change)\b/, does: "put news and offers in a bar across your website", title: "Announcements Manager", chip: "Add an announcement bar", example: "Announce a weekend sale…" },
  { id: "events", words: /\b(events?|tickets?|workshops?|classes|courses|gigs?|meetups?)\b/, does: "list your events and take places", title: "Events Manager", chip: "Add an event", example: "Add a pottery workshop…" },
  { id: "jobs", words: /\b(hiring|hire|recruit\w*|vacanc(y|ies)|job adverts?|job ads?|applications?|cvs?|careers)\b/, does: "post your jobs and collect applications", title: "Hiring Manager", chip: "Post a job", example: "I'm hiring an assistant…" },
  { id: "qr", words: /\b(qr( codes?)?|flyers?|posters?|leaflets?|window stickers?)\b/, does: "make QR codes for flyers, menus and windows", title: "QR Code Maker", chip: "Make a QR code", example: "A QR code for my menu…" },
  { id: "directory", words: /\b(director(y|ies)|listings? of (businesses|places)|local guide)\b/, does: "run a searchable directory on your website", title: "Directory Manager", chip: "Make a directory", example: "List local cafés…" },
  { id: "properties", words: /\b(propert(y|ies)|lettings?|rentals?|flats to rent|houses for sale|estate agent)\b/, does: "list homes to buy or rent", title: "Lettings Manager", chip: "List a property", example: "List my flats to rent…" },
];
export const SKILL_IDS = SKILLS.map((s) => s.id);
export const skillById = (id: string) => SKILLS.find((s) => s.id === id);
export const skillName = (id: string) => (id === "advice" ? "Marketing advice" : appById(id)?.name ?? id);
/** The app ids among some skills (everything except advice). */
export const appSkills = (skills: string[]) => skills.filter((s) => s !== "advice" && appById(s));

export type Alternative = { label: string; why: string; href?: string; skill?: SkillId };
export type CantHit = { topic: string; reason: string; alternatives: Alternative[] };

const viaStaff = (app: string, why: string): Alternative => {
  const st = staffForApp(app);
  return { label: st ? `${st.name}, ${st.job.toLowerCase()}` : skillName(app), why, href: st ? staffHref(st.id) : undefined, skill: app };
};
const MAXXE: Alternative = { label: "Maxxe", why: "Maxxe builds and edits your website whenever you ask.", href: "/app" };
const SCOUT: Alternative = { label: "Scout, marketing expert", why: "Ask anything about getting more customers.", href: staffHref("scout"), skill: "advice" };

/** Things people ask for that Maxxe can't do (yet), checked before the skills so the answer is honest. */
const CANT: { words: RegExp; topic: string; reason: string; alternatives: Alternative[] }[] = [
  { words: /\b(phone calls?|answer(ing)? (the )?(phone|calls)|take calls|ring (customers|people|clients)|call (customers|people|clients|them back)|cold call\w*|voicemail)\b/, topic: "Phone calls",
    reason: "Employees can't make or answer phone calls yet.", alternatives: [viaStaff("whatsapp", "Customers message you in one tap instead of ringing."), viaStaff("bookings", "People book themselves in online, day or night.")] },
  { words: /\b(instagram|facebook|tiktok|twitter|linkedin|social media|social posts?|post(ing)? on social|reels?)\b/, topic: "Posting on social media",
    reason: "Posting to social media from Maxxe isn't switched on yet.", alternatives: [viaStaff("blog", "Write posts on your own website, which Google can find."), viaStaff("announcement", "Share offers and news right across your website."), SCOUT] },
  { words: /\b(bookkeeping|accounting|accountant|invoices?|invoicing|tax returns?|vat|payroll|expenses|receipts|xero|quickbooks|sage accounting)\b/, topic: "Accounts and invoices",
    reason: "Bookkeeping, invoices, VAT and payroll aren't something Maxxe does, so keep using your accounting software or accountant for those.", alternatives: [viaStaff("quotes", "Send prices and take deposits before the job.")] },
  { words: /\b(take payments?|card payments?|payments?|checkout|charge (customers|cards|people)|direct debits?|subscriptions? billing)\b/, topic: "Taking payments",
    reason: "Taking card payments inside Maxxe is coming soon.", alternatives: [viaStaff("quotes", "Customers see your own payment link or bank details when they accept a quote.")] },
  { words: /\b(online (shop|store)|sell (products|things|stuff|online|goods)|e-?commerce|stock|inventory|shipping|parcels|dispatch)\b/, topic: "Selling products online",
    reason: "Selling products online isn't available in Maxxe yet.", alternatives: [viaStaff("quotes", "Price up orders and take a deposit."), viaStaff("whatsapp", "Let customers message you to order.")] },
  { words: /\b(send (emails?|newsletters?|campaigns?)|email (my |our |the )?(customers|clients|list|subscribers)|email campaigns?|mailchimp|email marketing)\b/, topic: "Sending emails to your list",
    reason: "Sending emails and newsletters to your list is coming soon.", alternatives: [viaStaff("signups", "Start collecting your email list now, ready for when sending arrives.")] },
  { words: /\b(send (texts?|sms|reminders?)|text (my |our )?(customers|clients)|sms|automatic reminders?|reminders?)\b/, topic: "Sending texts or reminders",
    reason: "Sending texts or reminders automatically isn't available yet.", alternatives: [viaStaff("quotes", "Quotes and confirmations are written for you to send by WhatsApp or text in one tap."), viaStaff("bookings", "Customers pick their own time online.")] },
  { words: /\b(google ads|facebook ads|run (ads|adverts)|paid ads|ad campaigns?|ppc|adwords)\b/, topic: "Running paid ads",
    reason: "Running paid ads isn't connected to Maxxe yet.", alternatives: [viaStaff("seo", "Get found on Google without paying for every click."), SCOUT] },
  { words: /\b(legal|lawyer|solicitor|contracts?|medical|diagnos\w*|prescri\w*|financial advice|mortgage advice|investment advice)\b/, topic: "Legal, medical or financial advice",
    reason: "That needs a qualified professional, so an AI employee shouldn't do it.", alternatives: [SCOUT] },
  { words: /\b(clean(ing)?|driv(e|ing|er)|deliver(ing)? (food|parcels|orders)|fix (boilers|cars|things)|repairs?|cook(ing)? (food|meals)|serve customers|stack shelves|plumbing work|wiring)\b/, topic: "Jobs in the real world",
    reason: "AI employees work on your website and in Maxxe, so they can't do hands-on jobs.", alternatives: [viaStaff("bookings", "Fill your diary with the work."), viaStaff("quotes", "Price up the jobs and take deposits.")] },
  { words: /\b((build|design|edit|change|update|redo|make) (my |our |the |a )?(website|site|web ?pages?|home ?page|menu page))\b/, topic: "Building or editing your website",
    reason: "Maxxe already does this for you, so you don't need another employee for it.", alternatives: [MAXXE] },
];

export type JobPlan = {
  /** Skills the job matches, in the order of the list above. */
  skills: SkillId[];
  /** The parts of the job that can't be done, each with a reason and alternatives. */
  cant: CantHit[];
  /** Nothing matched at all: the reason, and the closest skills instead. */
  unknown: null | { reason: string; alternatives: Alternative[] };
  /** A job title to start from. */
  title: string;
};

/** Reads a job described in the owner's words and works out what of it Maxxe can really do. */
export function planJob(text: string): JobPlan {
  const t = ` ${text.toLowerCase().replace(/[’']/g, "'")} `;
  const cant: CantHit[] = [];
  let rest = t;
  for (const c of CANT) {
    if (c.words.test(rest)) {
      cant.push({ topic: c.topic, reason: c.reason, alternatives: c.alternatives });
      // Words already explained don't also count as a skill ("take payments" isn't the quotes skill).
      rest = rest.replace(new RegExp(c.words.source, "g"), " ");
    }
  }
  const skills = SKILLS.filter((s) => s.words.test(rest)).map((s) => s.id).slice(0, 6);
  const unknown = !skills.length && !cant.length && t.trim().length > 0
    ? { reason: "None of Maxxe's tools does that yet, so an employee couldn't really do it, and we won't pretend. Here's what works today:", alternatives: closest(t) }
    : null;
  return { skills, cant, unknown, title: titleFor(skills) };
}

function closest(t: string): Alternative[] {
  const words = new Set(t.split(/[^a-z]+/).filter((w) => w.length > 3));
  const scored = SKILLS.map((s) => ({ s, n: `${s.does} ${s.title}`.toLowerCase().split(/[^a-z]+/).filter((w) => words.has(w)).length }))
    .filter((x) => x.n > 0).sort((a, b) => b.n - a.n).slice(0, 2).map((x) => x.s.id);
  const pick = [...new Set([...scored, "advice", "contacts", "whatsapp"])].slice(0, 3);
  return pick.map((id) => ({ label: skillName(id), why: cap(skillById(id)!.does) + ".", skill: id }));
}

export function titleFor(skills: SkillId[]): string {
  if (!skills.length) return "Assistant";
  if (skills.length === 1) return skillById(skills[0])!.title;
  const s = new Set(skills);
  if (s.has("advice") && skills.length <= 2) return "Marketing Manager";
  if ([...s].every((x) => ["bookings", "reviews", "contacts", "whatsapp", "quotes"].includes(x))) return "Customer Assistant";
  if ([...s].every((x) => ["blog", "announcement", "signups", "seo", "qr", "advice"].includes(x))) return "Marketing Assistant";
  return "Business Assistant";
}

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const list = (xs: string[]) => (xs.length <= 1 ? xs.join("") : `${xs.slice(0, -1).join(", ")} and ${xs[xs.length - 1]}`);

/** Their first message, quick replies and example, written from their skills. */
export function introFor(name: string, skills: SkillId[]) {
  const ss = skills.map((id) => skillById(id)!).filter(Boolean);
  return {
    lead: ss.length ? `I ${ss[0].does}.` : "I'm here to help.",
    intro: `I'm ${name}. I ${list(ss.map((s) => s.does))}. Ask me any time.`,
    chips: [...ss.slice(0, 2).map((s) => s.chip), "What can you do?"],
    placeholder: ss[0]?.example ?? "Ask me anything…",
    short: ss.length ? cap(list(ss.slice(0, 2).map((s) => skillName(s.id).toLowerCase()))) : "Your assistant",
  };
}

/* ------------------------------------------------------------------ saved employees */

export type CustomEmployee = {
  id: string; name: string; job: string; brief: string; look: CustomLook; skills: SkillId[]; personality: string;
};
export const CUSTOM_PREFIX = "c_";
const KEY = /^c_[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
export const customKey = (id: string) => `${CUSTOM_PREFIX}${id}`;
export const isCustomKey = (v: unknown): v is string => typeof v === "string" && KEY.test(v);
export const customIdOf = (key: string) => key.slice(CUSTOM_PREFIX.length);
export const customHref = (id: string) => `/app/staff/${customKey(id)}`;
export const MAX_CUSTOM = 12;

export function cleanName(v: unknown) {
  return typeof v === "string" ? v.replace(/[^\p{L}\p{N} '\-.]/gu, "").replace(/\s+/g, " ").trim().slice(0, 24) : "";
}
export function cleanText(v: unknown, max: number) {
  return typeof v === "string" ? v.replace(/\s+/g, " ").trim().slice(0, max) : "";
}
export const cleanSkills = (v: unknown): SkillId[] => (Array.isArray(v) ? [...new Set(v.filter((x): x is string => typeof x === "string" && SKILL_IDS.includes(x)))].slice(0, 6) : []);

/** A saved row, tidied. */
export function rowToCustom(r: Record<string, unknown>): CustomEmployee {
  return { id: String(r.id), name: cleanName(r.name) || "Assistant", job: cleanText(r.job, 40) || "Assistant", brief: cleanText(r.brief, 600), look: cleanLook(r.look), skills: cleanSkills(r.skills), personality: cleanText(r.personality, 160) };
}

/** Did the owner ask a custom employee for something they can't do? The first such thing. */
export function cantIn(text: string): CantHit | null {
  return planJob(text).cant[0] ?? null;
}
