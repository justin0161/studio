import { TOPICS, type Article, type TopicId } from "./types";
import { GUIDES as ALL_GUIDES } from "./guides";
import { INDUSTRIES as ALL_INDUSTRIES } from "./industries";
import { GLOSSARY as ALL_GLOSSARY } from "./glossary";
import { ANNOUNCEMENTS as ALL_ANNOUNCEMENTS } from "./announcements";
import { TOOL_PAGES as ALL_TOOL_PAGES } from "./tools";
import { BLOG_POSTS } from "@/lib/blog";
import { COMPARISONS } from "@/lib/compare";
import { SWITCH_GUIDES } from "@/lib/switch-guides";
import { LEARN_ON } from "@/lib/features";
import { TEAM_HUB, TEAM_PAGES } from "./ai-team";

/**
 * The long-form pages that are live. Everything else in src/lib/content is a finished draft:
 * we publish a few at a time so the site grows steadily. To publish a page, add its slug here.
 * Links to drafts from live pages show as plain text until the draft goes live.
 */
export const LIVE: Record<"guides" | "industries" | "glossary" | "announcements" | "tools", string[]> = {
  guides: [
    "how-to-make-a-website-for-your-small-business",
    "what-pages-should-a-small-business-website-have",
    "how-much-does-a-small-business-website-cost",
    "how-to-get-your-business-on-google",
    "google-business-profile-guide",
    "local-seo-for-small-businesses",
    "how-to-get-found-in-ai-search",
    "how-to-get-more-reviews",
    "how-to-get-more-enquiries-from-your-website",
    "online-booking-for-small-businesses",
  ],
  industries: ["plumbers", "electricians", "cleaners", "hairdressers", "cafes-and-coffee-shops"],
  glossary: [],
  announcements: ["built-in-business-apps", "free-web-addresses-on-caspa-website"],
  tools: [
    "google-search-preview", "colour-contrast-checker", "local-business-schema-generator", "plain-english-checker", "utm-link-builder",
    "business-name-generator", "logo-maker", "business-ideas-generator", "domain-name-checker", "ai-business-name-generator",
    "business-plan-generator", "slogan-generator", "business-card-maker", "website-name-generator", "business-description-generator",
  ],
};

const live = <T extends { slug: string }>(list: T[], slugs: string[]) => list.filter((a) => slugs.includes(a.slug));
export const GUIDES = live(ALL_GUIDES, LIVE.guides);
export const INDUSTRIES = live(ALL_INDUSTRIES, LIVE.industries);
export const GLOSSARY = live(ALL_GLOSSARY, LIVE.glossary);
export const ANNOUNCEMENTS = live(ALL_ANNOUNCEMENTS, LIVE.announcements);
export const TOOL_PAGES = live(ALL_TOOL_PAGES, LIVE.tools);
/** Drafts included, for tests that check every page is ready to publish. */
export const DRAFTS = { guides: ALL_GUIDES, industries: ALL_INDUSTRIES, glossary: ALL_GLOSSARY, announcements: ALL_ANNOUNCEMENTS, tools: ALL_TOOL_PAGES };

export type PageInfo = { title: string; description: string; kind: string; updated?: string };

const STATIC: Record<string, PageInfo> = {
  "/": { title: "Work Office App: your business, built smarter", description: "Create your website with AI, then manage everything your business needs: bookings, enquiries, customers, reviews and automation.", kind: "Home" },
  "/blog": { title: "Guides for small business websites", description: "Plain-English guides to building, growing and getting found.", kind: "Blog" },
  "/ai-team": { title: TEAM_HUB.title, description: TEAM_HUB.description, kind: "AI team" },
  "/websites-for": { title: "Websites for every kind of business", description: "What a website needs for your type of business, and how to build it.", kind: "Industries" },
  "/compare": { title: "Compare Work Office App", description: "Work Office App side by side with other website builders.", kind: "Compare" },
  "/alternatives": { title: "Alternatives to closing website builders", description: "Moving from a builder that's shutting down.", kind: "Alternatives" },
  "/privacy": { title: "Privacy policy", description: "How Work Office App collects, uses and protects personal information.", kind: "Legal" },
  "/tools": { title: "Free AI Business Launch Centre", description: "Every free tool you need to start a business, step by step: ideas, a plan, names, a logo, a web address, descriptions and search basics.", kind: "Free tools" },
  "/tools/qr-code-generator": { title: "Free QR code generator", description: "QR codes for your website, Wi-Fi, email, phone or texts.", kind: "Free tool" },
  "/free-website-address": { title: "Free website address: yourname.caspa.website", description: "A free, secure web address with hosting included, on every plan.", kind: "Free tool" },
  "/learn": { title: "Free website courses", description: "Learn to build and grow your website, step by step.", kind: "Courses" },
  "/about": { title: "About Work Office App", description: "Who we are and what we're building.", kind: "About" },
  "/enterprise": { title: "Work Office App for larger teams", description: "Custom plans for bigger organisations.", kind: "Enterprise" },
  "/press": { title: "Press and news", description: "News from Work Office App.", kind: "Press" },
};

/** Every blog article, newest first: the original posts plus the guides. */
export const ALL_BLOG: Article[] = [
  ...BLOG_POSTS.map((p): Article => ({
    slug: p.slug, title: p.title, description: p.description, published: p.published, topic: p.topic,
    body: [{ p: p.intro }, ...p.sections.flatMap((s) => [{ h2: s.heading }, ...s.paragraphs.map((t) => ({ p: t })), ...(s.list ? [{ list: s.list }] : [])])],
    related: p.related,
  })),
  ...GUIDES,
].sort((a, b) => (b.updated ?? b.published).localeCompare(a.updated ?? a.published) || a.title.localeCompare(b.title));

/** Topics with enough live guides to deserve their own page. */
export const HUB_TOPICS = (Object.keys(TOPICS) as TopicId[]).filter((id) => ALL_BLOG.filter((a) => a.topic === id).length >= 3);

function build(): Map<string, PageInfo> {
  const m = new Map<string, PageInfo>(Object.entries(STATIC));
  for (const id of HUB_TOPICS) m.set(`/blog/topic/${id}`, { title: TOPICS[id].title, description: TOPICS[id].description, kind: "Guides" });
  for (const a of ALL_BLOG) m.set(`/blog/${a.slug}`, { title: a.title, description: a.description, kind: "Guide", updated: a.updated ?? a.published });
  for (const t of TEAM_PAGES) m.set(`/ai-team/${t.slug}`, { title: t.seoTitle, description: t.description, kind: "AI employee", updated: t.updated });
  for (const a of INDUSTRIES) m.set(`/websites-for/${a.slug}`, { title: a.title, description: a.description, kind: "For your business", updated: a.updated ?? a.published });
  for (const a of GLOSSARY) m.set(`/glossary/${a.slug}`, { title: a.title, description: a.description, kind: "Glossary", updated: a.updated ?? a.published });
  for (const a of ANNOUNCEMENTS) m.set(`/press/${a.slug}`, { title: a.title, description: a.description, kind: "News", updated: a.updated ?? a.published });
  for (const t of TOOL_PAGES) m.set(`/tools/${t.slug}`, { title: t.title, description: t.description, kind: "Free tool", updated: t.updated ?? t.published });
  for (const c of COMPARISONS) m.set(`/compare/${c.slug}`, { title: c.title, description: c.description, kind: "Compare", updated: c.checked });
  for (const g of SWITCH_GUIDES) m.set(`/alternatives/${g.slug}`, { title: g.title, description: g.description, kind: "Alternatives", updated: g.published });
  if (!LEARN_ON) m.delete("/learn");
  if (GLOSSARY.length) m.set("/glossary", { title: "Website glossary", description: "Website and marketing words explained in plain English.", kind: "Glossary" });
  return m;
}

export const PAGES = build();

/** Title, description and kind for a marketing path, or undefined if there's no such page. */
export function pageInfo(path: string): PageInfo | undefined {
  return PAGES.get(path.split("#")[0]);
}

function words(a: Article) {
  const text = [a.title, ...(a.summary ?? []), ...a.body.map((b) => Object.values(b).flat(2).join(" ")), ...(a.faq ?? []).flatMap((f) => [f.q, f.a])].join(" ");
  return text.split(/\s+/).filter(Boolean).length;
}

/** Rounded reading time at about 220 words a minute. */
export function readMinutes(a: Article) {
  return Math.max(2, Math.round(words(a) / 220));
}

export function wordCount(a: Article) {
  return words(a);
}
