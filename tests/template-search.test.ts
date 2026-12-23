import { describe, expect, it } from "vitest";
import { colourOf, searchTemplateLibrary, searchTemplates, suggestionIndex } from "@/lib/site/template-search";
import { suggest } from "@/lib/site/template-suggest";
import { pageCount } from "@/lib/site/templates";

const top = (q: string, n = 3) => searchTemplateLibrary({ q }).results.slice(0, n).map((t) => t.industry);

describe("template search", () => {
  it("understands plurals, other words for the same thing and filler words", () => {
    expect(top("bakeries", 2)).toEqual(["bakery", "bakery"]);
    expect(searchTemplateLibrary({ q: "my dog grooming website" }).results.slice(0, 3).every((t) => t.category === "pets")).toBe(true);
    expect(searchTemplates({ q: "hairdresser" }).length).toBeGreaterThanOrEqual(3);
    expect(top("cafe", 1)).toEqual(top("coffee shop", 1));
  });

  it("puts real matches before related words", () => {
    expect(top("restaurant", 4).every((i) => i === "restaurant")).toBe(true);
  });

  it("fixes typos and says so", () => {
    const r = searchTemplateLibrary({ q: "resturant" });
    expect(r.corrected).toBe("restaurant");
    expect(r.results[0].industry).toBe("restaurant");
    expect(searchTemplateLibrary({ q: "phtography" }).corrected).toBe("photography");
  });

  it("finds templates by colour", () => {
    const dark = searchTemplateLibrary({ colour: "dark" }).results;
    expect(dark.length).toBeGreaterThan(15);
    expect(dark.every((t) => colourOf(t).includes("dark"))).toBe(true);
    expect(searchTemplateLibrary({ q: "pink florist" }).results.every((t) => colourOf(t).includes("pink"))).toBe(true);
  });

  it("matches as you type and treats 'one page' as one idea", () => {
    expect(top("bak", 1)).toEqual(["bakery"]);
    expect(searchTemplateLibrary({ q: "one page wedding" }).results.every((t) => pageCount(t) === 1)).toBe(true);
  });

  it("shows the closest when nothing matches every word, and nothing for nonsense", () => {
    const r = searchTemplateLibrary({ q: "bakery spaceship" });
    expect(r.match).toBe("some");
    expect(r.results[0].industry).toBe("bakery");
    expect(searchTemplateLibrary({ q: "zzzz" })).toMatchObject({ match: "none", results: [] });
  });

  it("sorts", () => {
    const names = searchTemplateLibrary({ sort: "name" }).results.map((t) => t.name.toLowerCase());
    expect(names).toEqual([...names].sort((a, b) => a.localeCompare(b, "en", { sensitivity: "base" })));
    const most = searchTemplateLibrary({ sort: "most-pages" }).results.map(pageCount);
    expect(most[0]).toBeGreaterThanOrEqual(most[most.length - 1]);
  });

  it("suggests business types before template names", () => {
    const s = suggest(suggestionIndex(), "bak");
    expect(s[0]).toMatchObject({ kind: "business" });
    expect(s.some((x) => x.kind === "template")).toBe(true);
    expect(suggest(suggestionIndex(), "")).toEqual([]);
  });
});

describe("template filter labels", () => {
  it("has an on-screen label for every filter option", async () => {
    const L = await import("@/app/app/templates/labels");
    const { TEMPLATE_CATEGORIES, PAGE_FILTERS, MOTION_FILTERS, LOOK_FILTERS } = await import("@/lib/site/templates");
    const { COLOUR_FILTERS, SORTS } = await import("@/lib/site/template-search");
    const check = (labels: Record<string, { label: string }>, keys: readonly { key: string }[]) => { for (const k of keys) expect(labels[k.key], k.key).toBeDefined(); };
    check(L.CATEGORY_LABELS, TEMPLATE_CATEGORIES); check(L.PAGE_LABELS, PAGE_FILTERS); check(L.MOTION_LABELS, MOTION_FILTERS);
    check(L.LOOK_LABELS, LOOK_FILTERS); check(L.COLOUR_LABELS, COLOUR_FILTERS); check(L.SORT_LABELS, SORTS);
  });
});

describe("template suggestions", () => {
  it("forgive small typos", () => {
    const s = suggest(suggestionIndex(), "bakry");
    expect(s[0]).toMatchObject({ kind: "business", label: expect.stringMatching(/Bakery/) });
    expect(suggest(suggestionIndex(), "qqqqqq")).toEqual([]);
  });
});
