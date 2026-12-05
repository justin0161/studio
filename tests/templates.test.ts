import { describe, expect, it } from "vitest";
import { TEMPLATES, TEMPLATE_CATEGORIES, buildTemplate, pageCount } from "@/lib/site/templates";
import { searchTemplates } from "@/lib/site/template-search";
import { INDUSTRIES } from "@/lib/site/industries";
import { assessSite } from "@/lib/site/quality";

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

  it("never repeats a design: no two templates share colours, or the same type, fonts and layout", () => {
    const colours = TEMPLATES.map((t) => `${t.palette.primary}|${t.palette.background}|${t.fonts.join("+")}`);
    expect(new Set(colours).size).toBe(TEMPLATES.length);
    const layouts = TEMPLATES.map((t) => `${t.industry}|${t.look}|${t.hero}|${t.pages.length}`);
    expect(new Set(layouts).size).toBe(TEMPLATES.length);
  });

  it.each(TEMPLATES.map((t) => [t.id, t] as const))("%s builds a site that passes every check", (_id, t) => {
    const doc = buildTemplate(t);
    expect(doc.pages.length).toBe(pageCount(t));
    expect(doc.brand.name).toBe(t.name);
    const report = assessSite(doc);
    const fails = report.checks.filter((c) => c.status === "fail").map((c) => `${c.label}: ${c.detail}`);
    expect(fails).toEqual([]);
    // One-page sites link to sections that exist on the page.
    if (pageCount(t) === 1) {
      expect(doc.pages[0].sections.some((s) => s.type === "contact")).toBe(true);
      expect(JSON.stringify(doc)).not.toMatch(/"href":"\/(contact|services|about|portfolio|menu|pricing)"/);
    }
  });

  it("never opens two templates with the same headline", () => {
    const seen = new Map<string, string>();
    for (const tpl of TEMPLATES) {
      const hero = buildTemplate(tpl).pages[0].sections.find((x) => x.type === "hero")!;
      const heading = (hero.props as { heading: string }).heading;
      expect(seen.get(heading), `${tpl.id} repeats ${seen.get(heading)}'s headline "${heading}"`).toBeUndefined();
      seen.set(heading, tpl.id);
    }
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

describe("signature templates", () => {
  const sig = TEMPLATES.filter((t) => t.immersive);
  it("has a large scroll-driven 3D collection", () => {
    expect(sig.length).toBeGreaterThanOrEqual(30);
  });
  it.each(sig.map((t) => [t.id, t] as const))("%s keeps every photo chosen for its scenes, each used once", (_id, t) => {
    const im = t.immersive!;
    const chosen = [...(im.story?.scenes.map((x) => x[3]) ?? []), ...(im.showcase?.items.map((x) => x[3]) ?? []), ...(im.orbit?.photos.map((x) => x[0]) ?? []), ...(im.depth?.photos ?? [])];
    expect(new Set(chosen).size).toBe(chosen.length);
    const json = JSON.stringify(buildTemplate(t).pages[0]);
    for (const id of chosen) expect(json, id).toContain(id);
  });
});
