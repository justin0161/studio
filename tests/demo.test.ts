import { describe, expect, it } from "vitest";
import { generateDemoSite } from "@/lib/site/demo-generator";
import { applyDemoEdit } from "@/lib/site/demo-editor";
import { normalizeDoc } from "@/lib/site/schema";

describe("demo generator", () => {
  it("creates a multi-page site matching the brief", () => {
    const doc = generateDemoSite({ prompt: "A friendly dog grooming salon called Happy Paws in Leeds with a booking page. Use green colours." });
    expect(doc.brand.name).toContain("Happy Paws");
    expect(doc.pages.length).toBeGreaterThanOrEqual(3);
    expect(doc.pages[0].slug).toBe("");
    expect(doc.pages.some((p) => p.sections.some((s) => s.type === "contact"))).toBe(true);
    // Output is already a valid, normalised document.
    expect(normalizeDoc(doc)).toEqual(doc);
  });
  it("handles very different businesses", () => {
    for (const prompt of ["Law firm in Manchester", "Italian restaurant", "SaaS analytics startup", "Wedding photographer", "x"]) {
      const doc = generateDemoSite({ prompt });
      expect(doc.pages.length).toBeGreaterThan(0);
      expect(doc.pages.every((p) => p.sections.length > 0)).toBe(true);
    }
  });
});

describe("demo editor", () => {
  const base = generateDemoSite({ prompt: "Plumber in Bristol called FlowFix" });
  it("changes colour", () => {
    const { doc, changes } = applyDemoEdit(base, "make the main colour red", base.pages[0].id);
    expect(doc.theme.primary).not.toBe(base.theme.primary);
    expect(changes.length).toBeGreaterThan(0);
  });
  it("puts the owner's exact words in the headline, introduction or button", () => {
    const h = applyDemoEdit(base, "Change the headline to Fresh bread every morning", base.pages[0].id);
    expect((h.doc.pages[0].sections.find((x) => x.type === "hero")!.props as { heading: string }).heading).toBe("Fresh bread every morning");
    expect(h.changes[0]).toContain("Fresh bread every morning");
    const i = applyDemoEdit(base, 'change the intro to "Baked in Bristol since 1987"', base.pages[0].id);
    expect((i.doc.pages[0].sections.find((x) => x.type === "hero")!.props as { subheading: string }).subheading).toBe("Baked in Bristol since 1987");
    const b = applyDemoEdit(base, "make the button say Book now", base.pages[0].id);
    expect((b.doc.pages[0].sections.find((x) => x.type === "hero")!.props as { primaryCta: { label: string } }).primaryCta.label).toBe("Book now");
  });
  it("adds a section", () => {
    const before = base.pages[0].sections.length;
    const { doc } = applyDemoEdit(base, "add an faq section", base.pages[0].id);
    expect(doc.pages[0].sections.length).toBe(before + 1);
  });
  it("reports when it cannot understand", () => {
    const { changes } = applyDemoEdit(base, "qwertyuiop", base.pages[0].id);
    expect(Array.isArray(changes)).toBe(true);
  });
  it("does not mutate the original", () => {
    const copy = structuredClone(base);
    applyDemoEdit(base, "make it dark", base.pages[0].id);
    expect(base).toEqual(copy);
  });
  it("applies a change to just the selected section", () => {
    const page = base.pages[0];
    const target = page.sections[1];
    const { doc, changes } = applyDemoEdit(base, "Give it a dark background", page.id, target.id);
    const after = doc.pages[0].sections;
    expect(after.find((s) => s.id === target.id)?.style.tone).toBe("dark");
    expect(after.filter((s) => s.id !== target.id).map((s) => s.style.tone)).toEqual(page.sections.filter((s) => s.id !== target.id).map((s) => s.style.tone));
    expect(doc.theme).toEqual(base.theme);
    expect(changes).toHaveLength(1);
  });
  it("moves and removes the selected section", () => {
    const page = base.pages[0];
    const target = page.sections[2];
    const moved = applyDemoEdit(base, "Move it up", page.id, target.id).doc.pages[0].sections;
    expect(moved[1].id).toBe(target.id);
    const removed = applyDemoEdit(base, "delete this section", page.id, target.id).doc.pages[0].sections;
    expect(removed.some((s) => s.id === target.id)).toBe(false);
    expect(removed).toHaveLength(page.sections.length - 1);
  });
  it("falls back to page-wide edits for requests about the whole site", () => {
    const page = base.pages[0];
    const { doc } = applyDemoEdit(base, "make the main colour red", page.id, page.sections[0].id);
    expect(doc.theme.primary).not.toBe(base.theme.primary);
  });
});

describe("business name detection", () => {
  it.each([
    ["A premium landscaping company called Evergreen & Stone in London", "Evergreen & Stone"],
    ["A wedding planner called Ever After Events in York", "Ever After Events"],
    ["An Italian restaurant called Nonna in Bristol", "Nonna"],
    ["A dog grooming salon called Happy Paws in Leeds", "Happy Paws"],
  ])("%s", (prompt, name) => {
    expect(generateDemoSite({ prompt }).brand.name).toBe(name);
  });
});

describe("industry detection", () => {
  it.each([
    ["A modern estate agency called Northside Homes in Manchester", "property"],
    ["Happy Paws dog grooming salon in Leeds", "pets"],
    ["A bakery in Brighton that sells sourdough and celebration cakes", "bakery"],
    ["Independent coffee shop with brunch in Bath", "cafe"],
    ["A barbershop in Glasgow doing skin fades", "barber"],
    ["Hair salon specialising in balayage", "hair"],
    ["Family dentist offering Invisalign in Leeds", "dental"],
    ["Emergency plumber and boiler engineer in Cardiff", "plumber"],
    ["Chartered accountants for small businesses", "accountant"],
    ["Wedding photographer based in the Cotswolds", "weddingphoto"],
    ["A florist offering same-day bouquets", "florist"],
    ["An elegant florist in Bath with same-day flower delivery", "florist"],
    ["A wedding planner called Ever After Events in York", "weddingplanner"],
    ["Reformer Pilates studio in Clapham", "pilates"],
    ["A day spa with massage and facials", "dayspa"],
    ["A SaaS analytics startup", "tech"],
    ["An Italian restaurant in Bristol", "italian"],
    ["We're a family pub with a beer garden", "pub"],
    ["Tree surgeon covering North Yorkshire", "treesurgeon"],
    ["I run a mobile dog grooming van", "mobilegroom"],
    ["CNC machining for aerospace parts", "cnc"],
  ])("%s", async (prompt, key) => {
    const { detectIndustry } = await import("@/lib/site/industries");
    expect(detectIndustry(prompt).key).toBe(key);
  });
});
