// The plan on the dashboard: the few things that get this business more customers, in order,
// each one done by an employee. Picked from the type of business, ticked off from what has
// really happened. Pure, so it's tested and shared by the server and the browser.
import type { StaffId } from "@/lib/employees/staff";

export type BusinessKind = "trade" | "appointments" | "food" | "retail" | "general";

const KINDS: [BusinessKind, RegExp][] = [
  ["trade", /\b(plumb\w*|electric\w*|builder|building|roof\w*|clean\w*|garden\w*|landscap\w*|decorat\w*|painter|joiner\w*|carpent\w*|lock ?smith|handyman|removal\w*|plaster\w*|tiler|tiling|heating|boiler|gas|kitchen fit\w*|bathroom\w*|window\w*|gutter\w*|pest|mechanic|garage|mot|driveway|fenc\w*|scaffold\w*|construction|renovation\w*|trade\w*|install\w*|repair\w*|skip hire|courier|van)\b/],
  ["appointments", /\b(hair\w*|salon|barber\w*|beauty|beautician|nail\w*|lash\w*|brow\w*|spa|massage|physio\w*|chiro\w*|osteo\w*|dentist|dental|clinic|therap\w*|counsell\w*|tutor\w*|lesson\w*|coach\w*|fitness|gym|yoga|pilates|personal train\w*|photograph\w*|tattoo\w*|groom\w*|vet|optician|aesthetic\w*|driving school|instructor)\b/],
  ["food", /\b(caf[eé]|coffee|restaurant|bistro|bakery|baker|takeaway|pizza\w*|pub|bar|bakehouse|deli|kitchen|catering|caterer|food|street food|chip shop|tea ?room|brunch|burger\w*|curry|grill)\b/],
  ["retail", /\b(shop|store|boutique|florist|gift\w*|jewel\w*|fashion|clothing|books?|bookshop|candle\w*|handmade|craft\w*|makers?|gallery|antique\w*|vintage|homeware|pottery|ceramics)\b/],
];

/** What sort of business this is, from its name and description, for picking the plan. */
export function businessKind(text: string): BusinessKind {
  const t = ` ${text.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "")} `;
  return KINDS.find(([, re]) => re.test(t))?.[0] ?? "general";
}

export const KIND_LABEL: Record<BusinessKind, string> = {
  trade: "trades and home services", appointments: "businesses that take appointments", food: "food and drink",
  retail: "shops and makers", general: "your business",
};

/** What has really happened on this website. */
export type GrowthState = {
  live: boolean;
  /** A website built elsewhere and connected, which is published there. */
  connected: boolean;
  /** Apps switched on for this website. */
  apps: Set<string>;
  counts: { visitors: number; enquiries: number; bookings: number; reviews: number; quotes: number; subscribers: number };
};

export type GrowthStep = {
  id: string;
  /** The app the employee runs (null: putting the website online). */
  app: string | null;
  /** Who does it. */
  who: StaffId | "maxxe";
  title: string;
  /** What the owner gets, in a line. */
  benefit: string;
  /** What setting it up involves. */
  how: string;
  done: boolean;
  /** Once done, what it has achieved so far. */
  result: string | null;
};

const plural = (n: number, one: string, many = `${one}s`) => `${n.toLocaleString("en-GB")} ${n === 1 ? one : many}`;

type Def = Omit<GrowthStep, "done" | "result"> & { result?: (s: GrowthState) => string | null };

const STEPS: Record<string, Def> = {
  seo: { id: "seo", app: "seo", who: "ace", title: "Show up on Google", benefit: "Local people searching for what you do can find you.", how: "Ace sets up every page for search in one go.",
    result: (s) => (s.counts.visitors ? `${plural(s.counts.visitors, "visitor")} this month` : "Working on your pages") },
  quotes: { id: "quotes", app: "quotes", who: "quinn", title: "Send quotes that win the job", benefit: "Professional quotes by WhatsApp, text or email that customers accept in one tap, with a deposit.", how: "Quinn sets up your quotes from your website's details.",
    result: (s) => (s.counts.quotes ? `${plural(s.counts.quotes, "quote")} made` : "Ready for your first quote") },
  bookings: { id: "bookings", app: "bookings", who: "pip", title: "Take bookings day and night", benefit: "Customers book themselves in from your website, even while you sleep.", how: "Pip adds a booking page using your services and opening hours.",
    result: (s) => (s.counts.bookings ? plural(s.counts.bookings, "booking") : "Taking bookings") },
  reviews: { id: "reviews", app: "reviews", who: "millie", title: "Collect five-star reviews", benefit: "Happy customers leave a review in seconds, and the best ones show on your website so new customers trust you.", how: "Millie adds a reviews page and a link you can send customers.",
    result: (s) => (s.counts.reviews ? plural(s.counts.reviews, "review") : "Ready for your first review") },
  whatsapp: { id: "whatsapp", app: "whatsapp", who: "dot", title: "Let customers message you in one tap", benefit: "A WhatsApp button on every page, so nobody leaves without getting in touch.", how: "Dot adds the button. You just need your mobile number.",
    result: () => "On every page" },
  signups: { id: "signups", app: "signups", who: "penny", title: "Build a list of customers to come back to", benefit: "Visitors leave their email, so you can tell them about offers and news.", how: "Penny adds a sign-up box to your website.",
    result: (s) => (s.counts.subscribers ? plural(s.counts.subscribers, "subscriber") : "Collecting sign-ups") },
  qr: { id: "qr", app: "qr", who: "ace", title: "Put your website on tables and windows", benefit: "A QR code for menus, flyers and your window, so walk-ins find you online.", how: "Ace makes a QR code ready to print.",
    result: () => "Ready to print" },
  blog: { id: "blog", app: "blog", who: "ziggy", title: "Answer customers' questions with posts", benefit: "Helpful posts bring people in from Google and show you know your stuff.", how: "Ziggy starts your blog, ready for your first post.",
    result: () => "Blog started" },
  announcement: { id: "announcement", app: "announcement", who: "ziggy", title: "Shout about offers", benefit: "A bar across the top of your website for sales, news and new opening times.", how: "Ziggy adds the bar. Change the words any time.",
    result: () => "Showing on your website" },
};

const ORDER: Record<BusinessKind, string[]> = {
  trade: ["seo", "quotes", "reviews", "whatsapp", "blog"],
  appointments: ["seo", "bookings", "reviews", "whatsapp", "signups"],
  food: ["seo", "bookings", "reviews", "qr", "signups"],
  retail: ["seo", "signups", "reviews", "whatsapp", "announcement"],
  general: ["seo", "whatsapp", "reviews", "signups", "blog"],
};

/** The plan for this business: online first, then the jobs that bring in customers. */
export function growthPlan(kind: BusinessKind, s: GrowthState): GrowthStep[] {
  const first: GrowthStep = s.connected
    ? { id: "online", app: null, who: "maxxe", title: "Connect your website", benefit: "Your visitors and messages show up here.", how: "Add the install code to your website.", done: s.live, result: s.live ? "Connected" : null }
    : { id: "online", app: null, who: "maxxe", title: "Put your website online", benefit: "Customers can find you, and messages from your contact form come straight to you.", how: "One tap. You can keep changing it after.", done: s.live,
      result: s.live ? (s.counts.enquiries ? plural(s.counts.enquiries, "enquiry", "enquiries") : "Online") : null };
  return [first, ...ORDER[kind].map((id) => {
    const d = STEPS[id];
    const done = !!d.app && s.apps.has(d.app);
    return { id: d.id, app: d.app, who: d.who, title: d.title, benefit: d.benefit, how: d.how, done, result: done ? d.result?.(s) ?? null : null };
  })];
}
