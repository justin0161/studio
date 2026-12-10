import { TOPICS, type Article, type TopicId } from "./types";
import { GUIDES } from "./guides";
import { INDUSTRIES } from "./industries";
import { GLOSSARY } from "./glossary";
import { ANNOUNCEMENTS } from "./announcements";
import { TOOL_PAGES } from "./tools";
import { BLOG_POSTS } from "@/lib/blog";
import { COMPARISONS } from "@/lib/compare";
import { SWITCH_GUIDES } from "@/lib/switch-guides";

export { GUIDES, INDUSTRIES, GLOSSARY, ANNOUNCEMENTS, TOOL_PAGES };

export type PageInfo = { title: string; description: string; kind: string; updated?: string };

const STATIC: Record<string, PageInfo> = {
  "/": { title: "Caspa Studio: your business, built smarter", description: "Create your website with AI, then manage everything your business needs: online sales, bookings, customers, reviews and automation.", kind: "Home" },
  "/blog": { title: "Guides for small business websites", description: "Plain-English guides to building, growing and getting found.", kind: "Blog" },
  "/websites-for": { title: "Websites for every kind of business", description: "What a website needs for your type of business, and how to build it.", kind: "Industries" },
  "/glossary": { title: "Website glossary", description: "Website and marketing words explained in plain English.", kind: "Glossary" },
  "/compare": { title: "Compare Caspa Studio", description: "Caspa Studio side by side with other website builders.", kind: "Compare" },
  "/alternatives": { title: "Alternatives to closing website builders", description: "Moving from a builder that's shutting down.", kind: "Alternatives" },
  "/tools": { title: "Free tools for small businesses", description: "Useful, free and no sign-up needed.", kind: "Free tools" },
  "/tools/qr-code-generator": { title: "Free QR code generator", description: "QR codes for your website, Wi-Fi, email, phone or texts.", kind: "Free tool" },
  "/learn": { title: "Free website courses", description: "Learn to build and grow your website, step by step.", kind: "Courses" },
  "/about": { title: "About Caspa Studio", description: "Who we are and what we're building.", kind: "About" },
  "/enterprise": { title: "Caspa Studio for larger teams", description: "Custom plans for bigger organisations.", kind: "Enterprise" },
  "/press": { title: "Press and news", description: "News from Caspa Studio.", kind: "Press" },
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

function build(): Map<string, PageInfo> {
  const m = new Map<string, PageInfo>(Object.entries(STATIC));
  for (const id of Object.keys(TOPICS) as TopicId[]) m.set(`/blog/topic/${id}`, { title: TOPICS[id].title, description: TOPICS[id].description, kind: "Guides" });
  for (const a of ALL_BLOG) m.set(`/blog/${a.slug}`, { title: a.title, description: a.description, kind: "Guide", updated: a.updated ?? a.published });
  for (const a of INDUSTRIES) m.set(`/websites-for/${a.slug}`, { title: a.title, description: a.description, kind: "For your business", updated: a.updated ?? a.published });
  for (const a of GLOSSARY) m.set(`/glossary/${a.slug}`, { title: a.title, description: a.description, kind: "Glossary", updated: a.updated ?? a.published });
  for (const a of ANNOUNCEMENTS) m.set(`/press/${a.slug}`, { title: a.title, description: a.description, kind: "News", updated: a.updated ?? a.published });
  for (const t of TOOL_PAGES) m.set(`/tools/${t.slug}`, { title: t.title, description: t.description, kind: "Free tool" });
  for (const c of COMPARISONS) m.set(`/compare/${c.slug}`, { title: c.title, description: c.description, kind: "Compare", updated: c.checked });
  for (const g of SWITCH_GUIDES) m.set(`/alternatives/${g.slug}`, { title: g.title, description: g.description, kind: "Alternatives", updated: g.published });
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
