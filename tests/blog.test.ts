import { describe, expect, it } from "vitest";
import { cleanRich, richExcerpt, richFromText, richHeadings, richText, richToMarkdown, readingMinutes, safeHref } from "@/lib/apps/rich";
import { cleanItem, missing, normalizeBlog, defaultBlog, KINDS } from "@/lib/apps/collections";
import { appLinks, matchAppRoute, APP_PATHS, type PublicApps } from "@/lib/apps/site-pages";
import { sortPosts, postSummary } from "@/lib/apps/blog";
import { appById } from "@/lib/apps/catalog";

const p = (text: string, marks?: unknown[]) => ({ type: "paragraph", content: [{ type: "text", text, ...(marks ? { marks } : {}) }] });

describe("rich text cleaning", () => {
  it("keeps the allowed blocks and marks", () => {
    const doc = cleanRich({ type: "doc", content: [
      { type: "heading", attrs: { level: 2 }, content: [{ type: "text", text: "Hello" }] },
      p("Bold", [{ type: "bold" }, { type: "link", attrs: { href: "https://example.com" } }]),
      { type: "bulletList", content: [{ type: "listItem", content: [p("One")] }] },
      { type: "image", attrs: { src: "https://images.unsplash.com/photo-1", alt: "A cake" } },
      { type: "horizontalRule" },
    ] });
    expect(doc?.content.map((n) => n.type)).toEqual(["heading", "paragraph", "bulletList", "image", "horizontalRule"]);
    expect(doc?.content[1].content?.[0].marks).toEqual([{ type: "bold" }, { type: "link", attrs: { href: "https://example.com" } }]);
  });

  it("removes dangerous links, images and unknown nodes", () => {
    const doc = cleanRich({ type: "doc", content: [
      p("x", [{ type: "link", attrs: { href: "javascript:alert(1)" } }, { type: "script" }]),
      { type: "image", attrs: { src: "http://insecure.example/a.png" } },
      { type: "image", attrs: { src: "javascript:alert(1)" } },
      { type: "html", text: "<script>alert(1)</script>" },
      { type: "codeBlock", content: [{ type: "text", text: "kept as text" }] },
      { type: "heading", attrs: { level: 1, onclick: "x" }, content: [{ type: "text", text: "Big" }] },
    ] })!;
    expect(doc.content[0].content?.[0].marks).toBeUndefined();
    expect(JSON.stringify(doc)).not.toMatch(/javascript|script|insecure|onclick/);
    expect(doc.content.some((n) => n.type === "paragraph" && n.content?.[0].text === "kept as text")).toBe(true);
    expect(doc.content.find((n) => n.type === "heading")?.attrs).toEqual({ level: 2 });
  });

  it("fixes misplaced nodes and returns null for an empty post", () => {
    expect(cleanRich({ type: "doc", content: [{ type: "paragraph" }] })).toBeNull();
    expect(cleanRich("<p>hi</p>")).toBeNull();
    const doc = cleanRich({ type: "doc", content: [{ type: "text", text: "loose" }, { type: "listItem", content: [p("orphan")] }] })!;
    expect(doc.content.map((n) => n.type)).toEqual(["paragraph", "paragraph"]);
  });

  it("caps very large posts", () => {
    const huge = { type: "doc", content: Array.from({ length: 20000 }, () => p("word ".repeat(10))) };
    const doc = cleanRich(huge)!;
    expect(doc.content.length).toBeLessThan(6000);
    expect(richText(doc).length).toBeLessThanOrEqual(130_000);
  });

  it("checks links", () => {
    expect(safeHref("example.com/page")).toBe("https://example.com/page");
    expect(safeHref("/contact")).toBe("/contact");
    expect(safeHref("mailto:hi@example.com")).toBe("mailto:hi@example.com");
    expect(safeHref("//evil.com")).toBe("");
    expect(safeHref("data:text/html,x")).toBe("");
    expect(safeHref("JavaScript:alert(1)")).toBe("");
  });
});

describe("rich text helpers", () => {
  const md = "Intro with **bold** and [a link](https://example.com).\n\n## First part\n\n- one\n- two\n\n1. a\n2. b\n\n> quoted\n\n## First part\n\n### Detail";
  it("turns simple Markdown into a post and back", () => {
    const doc = richFromText(md);
    expect(doc.content.map((n) => n.type)).toEqual(["paragraph", "heading", "bulletList", "orderedList", "blockquote", "heading", "heading"]);
    const back = richToMarkdown(doc);
    expect(back).toContain("**bold**");
    expect(back).toContain("[a link](https://example.com)");
    expect(back).toContain("- two");
    expect(back).toContain("2. b");
  });
  it("makes unique heading ids, excerpts and reading time", () => {
    const doc = richFromText(md);
    expect(richHeadings(doc).map((h) => h.id)).toEqual(["first-part", "first-part-2", "detail"]);
    expect(richExcerpt(richFromText("One sentence here. Another one that is longer and keeps going for a while."), 30)).toBe("One sentence here.");
    expect(readingMinutes(richFromText("word ".repeat(1150)))).toBe(5);
  });
});

describe("blog posts", () => {
  it("cleans a post and knows what's missing", () => {
    const { data } = cleanItem("post", { title: " My post ", body: { type: "doc", content: [p("Hi")] }, tags: ["a", "a", "b"], seoTitle: "x".repeat(200) });
    expect(data.title).toBe("My post");
    expect(data.tags).toEqual(["a", "b"]);
    expect(String(data.seoTitle).length).toBe(70);
    expect(missing("post", data)).toEqual([]);
    expect(missing("post", cleanItem("post", { title: "No body" }).data)).toEqual(["Post"]);
    expect(KINDS.post.path).toBe("blog");
  });
  it("sorts featured then newest, and summarises", () => {
    const mk = (id: string, date: string, featured = false) => ({ id, kind: "post" as const, slug: id, status: "published" as const, featured, sort: 0, data: { title: id, date, body: richFromText(`Body of ${id}.`) }, stock: null, capacity: null, taken: 0, votes: 0, created_at: `${date}T00:00:00Z`, updated_at: "" });
    expect(sortPosts([mk("a", "2026-01-01"), mk("b", "2026-03-01"), mk("c", "2025-01-01", true)]).map((i) => i.id)).toEqual(["c", "b", "a"]);
    expect(postSummary(mk("a", "2026-01-01"))).toBe("Body of a.");
  });
  it("routes /blog and adds a menu link", () => {
    const apps = { store: null, directory: null, properties: null, saas: null, events: null, jobs: null, blog: normalizeBlog({}) } satisfies PublicApps;
    expect(matchAppRoute(apps, ["blog"])).toEqual({ app: "blog", view: "list" });
    expect(matchAppRoute(apps, ["blog", "my-post"])).toEqual({ app: "blog", view: "item", slug: "my-post" });
    expect(matchAppRoute(apps, ["blog", "Bad Slug"])).toBeNull();
    expect(matchAppRoute({ ...apps, blog: null }, ["blog"])).toBeNull();
    expect(appLinks(apps)).toEqual([{ id: "app:blog", slug: "blog", title: "Blog", nav: true }]);
    expect(appLinks({ ...apps, blog: { ...apps.blog, nav: false } })[0].nav).toBe(false);
    expect(appLinks(apps, ["blog"])).toEqual([]);
    expect(APP_PATHS.blog).toEqual(["blog"]);
  });
  it("has settings defaults and a catalog listing", () => {
    expect(defaultBlog("Bramble").intro).toContain("Bramble");
    expect(normalizeBlog({ navLabel: "x".repeat(50), showAuthor: false })).toMatchObject({ navLabel: "x".repeat(24), showAuthor: false, title: "Blog", nav: true });
    // The blog is switched off for now: it is not in the app store.
    expect(appById("blog")).toBeUndefined();
  });
});
