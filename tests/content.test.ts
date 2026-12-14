import { describe, expect, it } from "vitest";
import { ALL_BLOG, ANNOUNCEMENTS, DRAFTS, GLOSSARY, INDUSTRIES, LIVE, PAGES, TOOL_PAGES } from "@/lib/content/registry";
import { TOPICS, type Article } from "@/lib/content/types";
import { LEARN_ON } from "@/lib/features";

const OFF = new Set(LEARN_ON ? [] : ["/learn", "/press/free-website-courses"]);

type Entry = [string, Article];
const entries = (blog: Article[], ind: Article[], glo: Article[], ann: Article[], tools: Article[]): Entry[] => [
  ...blog.map((a) => [`/blog/${a.slug}`, a] as Entry),
  ...ind.map((a) => [`/websites-for/${a.slug}`, a] as Entry),
  ...glo.map((a) => [`/glossary/${a.slug}`, a] as Entry),
  ...ann.map((a) => [`/press/${a.slug}`, a] as Entry),
  ...tools.map((a) => [`/tools/${a.slug}`, a] as Entry),
];
// Live pages, and every page including drafts (drafts must be ready to publish too).
const LIVE_PAGES = entries(ALL_BLOG, INDUSTRIES, GLOSSARY, ANNOUNCEMENTS, TOOL_PAGES);
const EVERY = entries([...ALL_BLOG.filter((a) => !DRAFTS.guides.some((g) => g.slug === a.slug)), ...DRAFTS.guides], DRAFTS.industries, DRAFTS.glossary, DRAFTS.announcements, DRAFTS.tools);
const KNOWN = new Set([...PAGES.keys(), ...EVERY.map(([p]) => p), "/glossary", ...Object.keys(TOPICS).map((t) => `/blog/topic/${t}`)]);

const textOf = (a: Article) => [...(a.summary ?? []), ...a.body.map((b) => JSON.stringify(b)), ...(a.faq ?? []).flatMap((f) => [f.q, f.a])].join("\n");
const links = (a: Article) => [...textOf(a).matchAll(/\]\(([^)\s]+)\)/g)].map((m) => m[1]);

describe("long-form content", () => {
  it("publishes 20 new pages to start with", () => {
    expect(Object.values(LIVE).flat().length).toBe(32);
    expect(GUIDES_LIVE()).toBe(LIVE.guides.length);
    expect(INDUSTRIES.length + GLOSSARY.length + ANNOUNCEMENTS.length + TOOL_PAGES.length).toBe(LIVE.industries.length + LIVE.glossary.length + LIVE.announcements.length + LIVE.tools.length);
  });

  it("uses unique addresses and titles", () => {
    const paths = EVERY.map(([p]) => p);
    expect(new Set(paths).size).toBe(paths.length);
    const seo = EVERY.map(([, a]) => (a.seoTitle ?? a.title).toLowerCase());
    expect(seo.filter((t, i) => seo.indexOf(t) !== i)).toEqual([]);
  });

  it("has search descriptions of a sensible length", () => {
    expect(EVERY.filter(([, a]) => a.description.length < 50 || a.description.length > 165).map(([p]) => p)).toEqual([]);
  });

  it("has valid dates", () => {
    for (const [p, a] of EVERY) {
      expect(a.published, p).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      if (a.updated) expect(a.updated >= a.published, p).toBe(true);
    }
  });

  it("only links to pages that exist (live or draft)", () => {
    const broken: string[] = [];
    for (const [p, a] of EVERY) {
      for (const href of links(a)) {
        if (href.startsWith("/") && !KNOWN.has(href.split("#")[0])) broken.push(`${p} -> ${href}`);
        if (!href.startsWith("/") && !href.startsWith("app:/") && !href.startsWith("https://")) broken.push(`${p} -> ${href}`);
      }
      // Links to switched-off pages stay in the content; the page leaves them out until it's back.
      for (const r of a.related ?? []) if (!KNOWN.has(r) && !OFF.has(r)) broken.push(`${p} related -> ${r}`);
    }
    expect(broken).toEqual([]);
  });

  it("links every live page to at least two other live pages", () => {
    const n = (a: Article) => new Set([...(a.related ?? []), ...links(a)].filter((h) => h.startsWith("/") && PAGES.has(h.split("#")[0]))).size;
    expect(LIVE_PAGES.filter(([, a]) => n(a) < 2).map(([p]) => p)).toEqual([]);
  });

  it("puts every blog guide in a topic", () => {
    expect(ALL_BLOG.filter((a) => !a.topic || !(a.topic in TOPICS)).map((a) => a.slug)).toEqual([]);
  });

  it("gives every industry page a builder prompt", () => {
    expect(DRAFTS.industries.filter((a) => !a.prompt || a.prompt.length < 30).map((a) => a.slug)).toEqual([]);
  });

  it("doesn't promise things that aren't live", () => {
    const risky = /(?<!its )\b(own domain|custom domain)s?\b/i;
    const bad = EVERY.filter(([, a]) => textOf(a).split("\n").some((l) => /caspa studio/i.test(l) && risky.test(l) && !/coming soon|not yet|isn't|isn’t/i.test(l))).map(([p]) => p);
    expect(bad).toEqual([]);
  });
});

function GUIDES_LIVE() {
  return ALL_BLOG.filter((a) => LIVE.guides.includes(a.slug)).length;
}
