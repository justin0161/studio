import { describe, expect, it } from "vitest";
import { HANDMADE_TEMPLATES, TEMPLATES, TEMPLATE_CATEGORIES, buildTemplate, pageCount, templateById, type Template } from "@/lib/site/templates";
import { BUTTONS, CARDS, FOOTERS, HEADERS, HEADINGS } from "@/lib/site/schema";
import { searchTemplateLibrary, searchTemplates, suggestionIndex } from "@/lib/site/template-search";
import { INDUSTRIES } from "@/lib/site/industries";
import { BUSINESS_DIRECTORY } from "@/lib/site/business-directory";
import { assessSite } from "@/lib/site/quality";
import { CATEGORY } from "@/lib/site/templates-modern";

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

  it("never opens two templates with the same headline", () => {
    const seen = new Map<string, string>();
    for (const tpl of TEMPLATES) {
      // Generated templates open with their own copy (checked in the build test above); hand-made ones are built.
      const heading = tpl.styleKey ? tpl.copy![0] : (buildTemplate(tpl).pages[0].sections.find((x) => x.type === "hero")!.props as { heading: string }).heading;
      expect(seen.get(heading), `${tpl.id} repeats ${seen.get(heading)}'s headline "${heading}"`).toBeUndefined();
      seen.set(heading, tpl.id);
    }
  });

  it("is a curated collection: no two themes are put together alike", () => {
    expect(TEMPLATES.length).toBeGreaterThanOrEqual(90);
    expect(TEMPLATES.length).toBeLessThanOrEqual(150);
    for (const t of TEMPLATES) expect(t.kit && t.features && t.proof, t.id).toBeTruthy();
    const vec = (t: Template) => [t.kit!.mood, t.kit!.header, t.kit!.footer, t.kit!.buttons, t.kit!.cards, t.kit!.headings, t.features, t.proof, t.hero, t.fonts[0], t.look];
    const v = TEMPLATES.map(vec);
    const close: string[] = [];
    for (let i = 0; i < v.length; i++) for (let j = i + 1; j < v.length; j++) {
      const d = v[i].reduce((n, x, k) => n + (x !== v[j][k] ? 1 : 0), 0);
      if (d < 3) close.push(`${TEMPLATES[i].id} ~ ${TEMPLATES[j].id}`);
    }
    expect(close).toEqual([]);
    // Every top bar, footer, button, card and heading style is used by several themes.
    for (const [key, all] of [["header", HEADERS], ["footer", FOOTERS], ["buttons", BUTTONS], ["cards", CARDS], ["headings", HEADINGS]] as const)
      for (const x of all) expect(TEMPLATES.filter((t) => (t.kit as Record<string, string>)[key] === x).length, `${key} ${x}`).toBeGreaterThanOrEqual(3);
    for (const c of TEMPLATE_CATEGORIES) expect(TEMPLATES.filter((t) => t.category === c.key).length, c.key).toBeGreaterThanOrEqual(1);
    // A modern mix: clean, bold and dark themes in roughly equal measure, and none left in the old look.
    for (const m of ["clean", "bold", "dark"]) expect(TEMPLATES.filter((t) => t.kit!.mood === m).length, m).toBeGreaterThanOrEqual(25);
    expect(TEMPLATES.filter((t) => t.kit!.mood === "classic")).toEqual([]);
    expect(TEMPLATES.filter((t) => t.hero === "image-bg").map((t) => t.id)).toEqual([]);
    // What a visitor sees first (top bar, banner and mood) is shared by two themes at most, and then in different typefaces.
    const SERIF = new Set(["playfair", "fraunces", "lora", "cormorant", "libre-baskerville", "newsreader", "bodoni-moda"]);
    const first = new Map<string, Template[]>();
    for (const t of TEMPLATES) { const k = `${t.kit!.header}|${t.hero}|${t.kit!.mood}`; first.set(k, [...(first.get(k) ?? []), t]); }
    for (const [k, ts] of first) {
      expect(ts.length, k).toBeLessThanOrEqual(2);
      if (ts.length === 2) expect(SERIF.has(ts[0].fonts[0]), `${k}: ${ts.map((t) => t.id).join(" & ")}`).not.toBe(SERIF.has(ts[1].fonts[0]));
    }
    for (const t of TEMPLATES) expect(templateById(t.id)).toBe(t);
  });

  it("opens every theme with its own banner photo", () => {
    const seen = new Map<string, string>();
    for (const t of TEMPLATES) {
      const img = ((buildTemplate(t).pages[0].sections.find((x) => x.type === "hero")!.props as { image: string }).image ?? "").split("?")[0];
      expect(seen.get(img), `${t.id} opens with ${seen.get(img)}'s photo`).toBeUndefined();
      seen.set(img, t.id);
    }
  });

  it("builds each theme with its own kit", () => {
    for (const t of TEMPLATES.slice(0, 12)) expect(buildTemplate(t).theme.kit, t.id).toEqual(t.kit);
  });

  it("marks the best few in each category as top picks, and shows them first", () => {
    for (const c of TEMPLATE_CATEGORIES) {
      const all = TEMPLATES.filter((t) => t.category === c.key);
      const picks = all.filter((t) => t.topPick);
      expect(picks.length, c.key).toBe(Math.min(6, all.length));
      expect(new Set(picks.map((t) => t.industry)).size, c.key).toBe(Math.min(picks.length, new Set(all.map((t) => t.industry)).size));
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

  it("lists every kind of business in 20 groups, each with themes to choose from", () => {
    expect(BUSINESS_DIRECTORY.length).toBe(20);
    expect(items.length).toBe(375);
    expect(new Set(items.map(([label]) => label.toLowerCase())).size).toBe(items.length);
    for (const [label, key] of items) {
      expect(INDUSTRIES.some((i) => i.key === key), label).toBe(true);
      expect(searchTemplates({ q: label }).length, label).toBeGreaterThanOrEqual(3);
    }
  });

  it("finds each business by the name people use for it, its own themes first", () => {
    const misses: string[] = [];
    for (const [label, key] of items) {
      const singular = label.toLowerCase().replace(/ies$/, "y").replace(/(ch|sh|x)es$/, "$1").replace(/([^s])s$/, "$1");
      for (const q of [label, singular]) {
        // Its own themes first, if it has any; then themes for businesses like it.
        const top = searchTemplates({ q }).slice(0, 3);
        const own = TEMPLATES.filter((t) => t.industry === key).length;
        const ok = top.length === 3 && top.slice(0, Math.min(own, 3)).every((t) => t.industry === key) && (own > 0 || top[0].category === CATEGORY[key] || !TEMPLATES.some((t) => t.category === CATEGORY[key]));
        if (!ok) misses.push(`${q} → ${top.map((t) => t.industry).join(",")}`);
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
