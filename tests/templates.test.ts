import { describe, expect, it } from "vitest";
import { HANDMADE_TEMPLATES, TEMPLATES, TEMPLATE_CATEGORIES, buildTemplate, pageCount, templateById, type Template } from "@/lib/site/templates";
import { DESIGN_STYLES } from "@/lib/site/templates-generated";
import { searchTemplateLibrary, searchTemplates, suggestionIndex } from "@/lib/site/template-search";
import { INDUSTRIES } from "@/lib/site/industries";
import { BUSINESS_DIRECTORY } from "@/lib/site/business-directory";
import { assessSite } from "@/lib/site/quality";

function expectGoodSite(t: Template) {
  const doc = buildTemplate(t);
  expect(doc.pages.length, t.id).toBe(pageCount(t));
  expect(doc.brand.name).toBe(t.name);
  if (t.copy) expect((doc.pages[0].sections.find((x) => x.type === "hero")!.props as { heading: string }).heading).toBe(t.copy[0]);
  const report = assessSite(doc);
  const fails = report.checks.filter((c) => c.status === "fail").map((c) => `${c.label}: ${c.detail}`);
  expect(fails, t.id).toEqual([]);
  // One-page sites link to sections that exist on the page.
  if (pageCount(t) === 1) {
    expect(doc.pages[0].sections.some((s) => s.type === "contact")).toBe(true);
    expect(JSON.stringify(doc)).not.toMatch(/"href":"\/(contact|services|about|portfolio|menu|pricing)"/);
  }
}

describe("template library", () => {
  it("has unique ids and names, valid business types and categories", () => {
    expect(new Set(TEMPLATES.map((t) => t.id)).size).toBe(TEMPLATES.length);
    expect(new Set(TEMPLATES.map((t) => t.name)).size).toBe(TEMPLATES.length);
    for (const t of TEMPLATES) {
      expect(INDUSTRIES.some((i) => i.key === t.industry), t.id).toBe(true);
      expect(TEMPLATE_CATEGORIES.some((c) => c.key === t.category), t.id).toBe(true);
    }
  });

  it("covers every category, with a real spread of page counts", () => {
    for (const c of TEMPLATE_CATEGORIES) expect(TEMPLATES.some((t) => t.category === c.key), c.key).toBe(true);
    const counts = new Set(TEMPLATES.map(pageCount));
    expect(counts.has(1)).toBe(true);
    expect([...counts].some((n) => n >= 6)).toBe(true);
  });

  it("never repeats a design: no two hand-made templates share colours, or the same type, fonts and layout", () => {
    const colours = HANDMADE_TEMPLATES.map((t) => `${t.palette.primary}|${t.palette.background}|${t.fonts.join("+")}`);
    expect(new Set(colours).size).toBe(HANDMADE_TEMPLATES.length);
    const layouts = HANDMADE_TEMPLATES.map((t) => `${t.industry}|${t.look}|${t.hero}|${t.pages.length}`);
    expect(new Set(layouts).size).toBe(HANDMADE_TEMPLATES.length);
  });

  it("never gives one business type the same layout or colours twice, across all of them", () => {
    expect(new Set(TEMPLATES.map((t) => `${t.industry}|${t.look}|${t.hero}|${t.pages.length}`)).size).toBe(TEMPLATES.length);
    expect(new Set(TEMPLATES.map((t) => `${t.industry}|${t.palette.primary}|${t.palette.background}|${t.fonts.join("+")}`)).size).toBe(TEMPLATES.length);
  });

  it.each(HANDMADE_TEMPLATES.map((t) => [t.id, t] as const))("%s builds a site that passes every check", (_id, t) => {
    expectGoodSite(t);
  });

  it("builds every generated template into a site that passes every check", () => {
    const generated = TEMPLATES.filter((t) => t.styleKey);
    const failed: string[] = [];
    for (const t of generated) {
      try { expectGoodSite(t); } catch (e) { failed.push(`${t.id}: ${(e as Error).message.split("\n")[0]}`); }
    }
    expect(failed).toEqual([]);
  }, 180_000);

  it("never opens two templates with the same headline", () => {
    const seen = new Map<string, string>();
    for (const tpl of TEMPLATES) {
      // Generated templates open with their own copy (checked in the build test above); hand-made ones are built.
      const heading = tpl.styleKey ? tpl.copy![0] : (buildTemplate(tpl).pages[0].sections.find((x) => x.type === "hero")!.props as { heading: string }).heading;
      expect(seen.get(heading), `${tpl.id} repeats ${seen.get(heading)}'s headline "${heading}"`).toBeUndefined();
      seen.set(heading, tpl.id);
    }
  });

  it("has thousands of themes, for every business type, in every design style", () => {
    expect(TEMPLATES.length).toBeGreaterThanOrEqual(3000);
    for (const i of INDUSTRIES) expect(TEMPLATES.filter((t) => t.industry === i.key).length, i.key).toBeGreaterThanOrEqual(10);
    for (const s of DESIGN_STYLES) expect(TEMPLATES.filter((t) => t.styleKey === s.key).length, s.key).toBeGreaterThanOrEqual(60);
    for (const t of TEMPLATES) expect(templateById(t.id)).toBe(t);
  });

  it("marks the best few in each category as top picks, and shows them first", () => {
    for (const c of TEMPLATE_CATEGORIES) {
      const picks = TEMPLATES.filter((t) => t.category === c.key && t.topPick);
      expect(picks.length, c.key).toBe(6);
      expect(new Set(picks.map((t) => t.industry)).size, c.key).toBeGreaterThanOrEqual(2);
    }
    const n = TEMPLATES.filter((t) => t.topPick).length;
    expect(TEMPLATES.slice(0, n).every((t) => t.topPick)).toBe(true);
    const top = searchTemplateLibrary({ top: "1" }).results;
    expect(top.length).toBe(n);
    expect(searchTemplateLibrary({ q: "top picks bakery" }).results.slice(0, 1).every((t) => t.topPick)).toBe(true);
    // Within a search, top picks come before other equally good matches.
    const bakeries = searchTemplates({ q: "bakery" });
    const firstPlain = bakeries.findIndex((t) => !t.topPick);
    expect(bakeries.slice(firstPlain).some((t) => t.topPick && t.industry === "bakery")).toBe(false);
  });

  it("only sends hand-made and top-pick template names to the browser", () => {
    const named = suggestionIndex().filter((s) => s.kind === "template");
    expect(named.length).toBeLessThan(600);
    expect(named.every((s) => { const t = templateById(s.id!)!; return t.topPick || !t.styleKey; })).toBe(true);
  });

  it("searches and filters", () => {
    const barbers = searchTemplates({ q: "barber" });
    expect(barbers.slice(0, 2).every((t) => t.industry === "barber")).toBe(true);
    expect(searchTemplates({ q: "wedding" }).length).toBeGreaterThan(3);
    expect(searchTemplates({ pages: "one" }).every((t) => pageCount(t) === 1)).toBe(true);
    expect(searchTemplates({ category: "food", look: "bold" }).every((t) => t.category === "food" && t.look === "bold")).toBe(true);
    expect(searchTemplates({ q: "zzzz" })).toEqual([]);
  });
});

describe("business directory", () => {
  const items = BUSINESS_DIRECTORY.flatMap((g) => g.items);

  it("lists every kind of business in 20 groups, each backed by real themes", () => {
    expect(BUSINESS_DIRECTORY.length).toBe(20);
    expect(items.length).toBe(375);
    expect(new Set(items.map(([label]) => label.toLowerCase())).size).toBe(items.length);
    for (const [label, key] of items) {
      expect(INDUSTRIES.some((i) => i.key === key), label).toBe(true);
      expect(TEMPLATES.filter((t) => t.industry === key).length, label).toBeGreaterThanOrEqual(10);
    }
  });

  it("finds each business by the name people use for it, its own themes first", () => {
    const misses: string[] = [];
    for (const [label, key] of items) {
      const singular = label.toLowerCase().replace(/ies$/, "y").replace(/(ch|sh|x)es$/, "$1").replace(/([^s])s$/, "$1");
      for (const q of [label, singular]) {
        const top = searchTemplates({ q }).slice(0, 6);
        if (top.length < 6 || !top.every((t) => t.industry === key)) misses.push(`${q} → ${top.map((t) => t.industry).join(",")}`);
      }
    }
    expect(misses).toEqual([]);
  }, 120_000);

  it("gives every new business type its own words, not a copy of another's", () => {
    const keys = new Set(items.map(([, k]) => k));
    const intros = INDUSTRIES.filter((i) => keys.has(i.key)).map((i) => i.intro);
    expect(new Set(intros).size).toBe(intros.length);
  });
});

describe("signature templates", () => {
  const sig = TEMPLATES.filter((t) => t.immersive);
  it("has a large scroll-driven 3D collection", () => {
    expect(sig.length).toBeGreaterThanOrEqual(30);
  });
  it.each(sig.map((t) => [t.id, t] as const))("%s keeps every photo chosen for its scenes, each used once", (_id, t) => {
    const im = t.immersive!;
    const chosen = [...(im.space?.items.map((x) => x[2]) ?? []), ...(im.story?.scenes.map((x) => x[3]) ?? []), ...(im.showcase?.items.map((x) => x[3]) ?? []), ...(im.orbit?.photos.map((x) => x[0]) ?? []), ...(im.depth?.photos ?? [])];
    expect(new Set(chosen).size).toBe(chosen.length);
    const json = JSON.stringify(buildTemplate(t).pages[0]);
    for (const id of chosen) expect(json, id).toContain(id);
  });
});
