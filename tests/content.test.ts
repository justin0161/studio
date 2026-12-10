import { describe, expect, it } from "vitest";
import { ALL_BLOG, ANNOUNCEMENTS, GLOSSARY, INDUSTRIES, PAGES, TOOL_PAGES } from "@/lib/content/registry";
import { TOPICS, type Article, type Block } from "@/lib/content/types";

const ALL: [string, Article][] = [
  ...ALL_BLOG.map((a) => [`/blog/${a.slug}`, a] as [string, Article]),
  ...INDUSTRIES.map((a) => [`/websites-for/${a.slug}`, a] as [string, Article]),
  ...GLOSSARY.map((a) => [`/glossary/${a.slug}`, a] as [string, Article]),
  ...ANNOUNCEMENTS.map((a) => [`/press/${a.slug}`, a] as [string, Article]),
  ...TOOL_PAGES.map((a) => [`/tools/${a.slug}`, a] as [string, Article]),
];

const blockText = (b: Block) => JSON.stringify(b);
const textOf = (a: Article) => [...(a.summary ?? []), ...a.body.map(blockText), ...(a.faq ?? []).flatMap((f) => [f.q, f.a])].join("\n");
const links = (a: Article) => [...textOf(a).matchAll(/\]\(([^)\s]+)\)/g)].map((m) => m[1]);

describe("long-form content", () => {
  it("has more than 100 pages", () => {
    expect(ALL.length).toBeGreaterThan(100);
  });

  it("uses unique addresses and titles", () => {
    const paths = ALL.map(([p]) => p);
    expect(new Set(paths).size).toBe(paths.length);
    const titles = ALL.map(([, a]) => a.title.toLowerCase());
    expect(titles.filter((t, i) => titles.indexOf(t) !== i)).toEqual([]);
    const seo = ALL.map(([, a]) => (a.seoTitle ?? a.title).toLowerCase());
    expect(seo.filter((t, i) => seo.indexOf(t) !== i)).toEqual([]);
  });

  it("has search descriptions of a sensible length", () => {
    const bad = ALL.filter(([, a]) => a.description.length < 50 || a.description.length > 165).map(([p, a]) => `${p} (${a.description.length})`);
    expect(bad).toEqual([]);
  });

  it("has valid dates", () => {
    for (const [p, a] of ALL) {
      expect(a.published, p).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      if (a.updated) expect(a.updated >= a.published, p).toBe(true);
    }
  });

  it("only links to pages that exist on this site", () => {
    const broken: string[] = [];
    for (const [p, a] of ALL) {
      for (const href of links(a)) {
        if (href.startsWith("/") && !PAGES.has(href.split("#")[0])) broken.push(`${p} -> ${href}`);
        if (!href.startsWith("/") && !href.startsWith("app:/") && !href.startsWith("https://")) broken.push(`${p} -> ${href}`);
      }
      for (const r of a.related ?? []) if (!PAGES.has(r)) broken.push(`${p} related -> ${r}`);
    }
    expect(broken).toEqual([]);
  });

  it("links every page to at least two others", () => {
    const thin = ALL.filter(([, a]) => (a.related ?? []).length + links(a).filter((h) => h.startsWith("/")).length < 2).map(([p]) => p);
    expect(thin).toEqual([]);
  });

  it("puts every blog guide in a topic", () => {
    expect(ALL_BLOG.filter((a) => !a.topic || !(a.topic in TOPICS)).map((a) => a.slug)).toEqual([]);
  });

  it("gives every industry page a builder prompt", () => {
    expect(INDUSTRIES.filter((a) => !a.prompt || a.prompt.length < 30).map((a) => a.slug)).toEqual([]);
  });

  it("doesn't promise things that aren't live", () => {
    const risky = /(?<!its )\b(own domain|custom domain)s?\b/i;
    const bad = ALL.filter(([, a]) => /caspa studio/i.test(textOf(a)) && textOf(a).split("\n").some((l) => /caspa studio/i.test(l) && risky.test(l) && !/coming soon|not yet|isn't|isn’t/i.test(l))).map(([p]) => p);
    expect(bad).toEqual([]);
  });
});
