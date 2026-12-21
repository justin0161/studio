/**
 * Long-form pages (guides, industry pages, glossary, announcements).
 *
 * Writing rules for everything in src/lib/content:
 * - Written for people first: answer the question in the first lines, then explain.
 * - Plain English, short sentences, one idea per paragraph.
 * - No made-up statistics, quotes, reviews or customers. If a fact needs a source, link to it.
 * - Only say Work Office App does something if it really does today. Paid plans and your own domain
 *   are "coming soon"; card payments aren't taken on websites yet.
 * - Link to other pages on this site where it genuinely helps, and to official sources
 *   (GOV.UK, the ICO, Google's own documentation) for rules and facts.
 *
 * Inline markup inside text: [link text](href) and **bold**. An href can be:
 *   /path         a page on the marketing site (checked by a test, so it must exist)
 *   app:/path     a page in the app (sign up, create)
 *   https://...   another website (opens normally, with rel="noopener")
 */
export type Block =
  | { p: string }
  | { h2: string }
  | { h3: string }
  | { list: string[] }
  | { steps: string[] }
  | { tip: string }
  | { table: { head: string[]; rows: string[][] } }
  | { cta: string };

export type Faq = { q: string; a: string };

export type Article = {
  slug: string;
  /** The page title (also used for search results unless seoTitle is set). */
  title: string;
  seoTitle?: string;
  /** Meta description: 140 to 160 characters, says what the reader gets. */
  description: string;
  /** YYYY-MM-DD */
  published: string;
  updated?: string;
  /** "In short": 2 to 4 one-line answers, shown first. Helps busy readers and AI answers. */
  summary?: string[];
  body: Block[];
  faq?: Faq[];
  /** Other pages to suggest, as marketing paths, e.g. "/blog/how-to-get-on-google". */
  related?: string[];
  /** Blog only: which topic hub it belongs to. */
  topic?: TopicId;
  /** Industry pages: what to pre-fill in the website builder. */
  prompt?: string;
};

export type TopicId = "start" | "found" | "customers" | "sell" | "rules" | "agencies";

export const TOPICS: Record<TopicId, { title: string; description: string; intro: string }> = {
  start: {
    title: "Getting started",
    description: "Plain-English guides to planning, building and launching a small business website, from what to put on each page to choosing a web address.",
    intro: "Everything you need to plan your first website and get it online, without jargon.",
  },
  found: {
    title: "Getting found",
    description: "How to get your small business website found on Google, in Google Maps and in AI answers, explained step by step without jargon.",
    intro: "How people find businesses online today, and the practical steps that help them find yours.",
  },
  customers: {
    title: "Winning customers",
    description: "Practical guides to turning website visitors into enquiries, bookings and repeat customers: reviews, contact forms, email lists and follow-up.",
    intro: "Getting visitors is half the job. These guides cover turning them into customers.",
  },
  sell: {
    title: "Selling and bookings",
    description: "Guides to selling products online and taking bookings from your website: what to set up, what to write and the rules to follow.",
    intro: "Taking orders and appointments online, set up properly from day one.",
  },
  rules: {
    title: "Rules and trust",
    description: "The rules UK small business websites need to follow, in plain English: privacy notices, cookies, business details, reviews and accessibility.",
    intro: "The legal and trust basics, explained simply, with links to the official guidance.",
  },
  agencies: {
    title: "For agencies and freelancers",
    description: "Guides for agencies and freelancers who build websites for clients: quoting, briefs, handing over, and running more client sites with less work.",
    intro: "Building websites for other people? These guides are for you.",
  },
};
