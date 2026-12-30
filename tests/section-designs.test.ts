import { describe, expect, it } from "vitest";
import { normalizeSection, SECTION_TYPES } from "@/lib/site/schema";
import { createSection, SECTION_LIBRARY } from "@/lib/site/sections";
import { DESIGN_GROUPS, findDesigns, SECTION_DESIGNS, sitePhotos, withPhotos } from "@/lib/site/section-designs";
import { sectionFromDesign } from "@/app/app/edit/[id]/SectionPicker";

describe("section library", () => {
  it("has editor settings for every section type", () => {
    for (const t of SECTION_TYPES) expect(SECTION_LIBRARY[t], t).toBeTruthy();
  });

  it("every design makes a section that survives saving unchanged", () => {
    const ids = new Set<string>();
    for (const d of SECTION_DESIGNS) {
      expect(ids.has(d.id), d.id).toBe(false); ids.add(d.id);
      expect(d.groups.length, d.id).toBeGreaterThan(0);
      const s = sectionFromDesign(d);
      const back = normalizeSection(JSON.parse(JSON.stringify(s)));
      expect(back, d.id).toEqual(s);
    }
  });

  it("every group has designs, and search finds them", () => {
    for (const g of DESIGN_GROUPS) expect(findDesigns(g.id, "").length, g.id).toBeGreaterThan(0);
    expect(findDesigns("popular", "before after").map((d) => d.id)).toContain("compare");
    expect(findDesigns("popular", "prices").length).toBeGreaterThan(0);
    expect(findDesigns("popular", "zzzz nothing")).toEqual([]);
  });

  it("design presets keep their layout and effects", () => {
    const film = sectionFromDesign(SECTION_DESIGNS.find((d) => d.id === "gallery-film")!);
    expect((film.props as { variant: string }).variant).toBe("filmstrip");
    const cta = sectionFromDesign(SECTION_DESIGNS.find((d) => d.id === "cta-mesh")!);
    expect(cta.style).toMatchObject({ bg: "mesh", effect: "zoom" });
  });
});

describe("new section content is cleaned", () => {
  it("drops unsafe photos and links and unknown layouts", () => {
    const s = normalizeSection({ id: "x", type: "banner", props: { heading: "Hi", image: "javascript:alert(1)", variant: "weird", cta: { label: "Go", href: "javascript:x" } }, style: { effect: "explode", bg: "lava" } })!;
    const p = s.props as { image: string; variant: string; cta: { href: string } };
    expect(p.image).toBe("");
    expect(p.variant).toBe("overlay");
    expect(p.cta.href).toBe("#");
    expect(s.style.effect).toBe("none");
    expect(s.style.bg).toBe("none");
  });

  it("keeps only complete before-and-after pairs, at most four", () => {
    const pair = { before: "https://e.com/a.jpg", after: "https://e.com/b.jpg", caption: "" };
    const many = normalizeSection({ id: "x", type: "compare", props: { items: [pair, pair, pair, pair, pair, pair] } })!;
    expect((many.props as { items: unknown[] }).items).toHaveLength(4);
    const mixed = normalizeSection({ id: "x", type: "compare", props: { items: [pair, { before: "https://e.com/a.jpg" }, pair] } })!;
    expect((mixed.props as { items: unknown[] }).items).toEqual([pair, pair]);
  });

  it("old sections without effects still load", () => {
    const s = normalizeSection({ id: "x", type: "features", props: {}, style: { tone: "dark" } })!;
    expect(s.style).toMatchObject({ tone: "dark", effect: "none", bg: "none" });
  });
});

describe("designs shown with the website's own photos", () => {
  const doc = { pages: [{ sections: [createSection("hero", { image: "https://e.com/1.jpg" }), createSection("gallery", { images: [{ src: "https://e.com/2.jpg", caption: "" }] })] }] };
  it("collects the photos used on the site", () => {
    expect(sitePhotos(doc)).toEqual(expect.arrayContaining(["https://e.com/1.jpg", "https://e.com/2.jpg"]));
  });
  it("swaps starter photos for them, one photo per before-and-after pair", () => {
    const photos = ["https://e.com/1.jpg", "https://e.com/2.jpg"];
    const c = withPhotos(createSection("compare").props as { items: { before: string; after: string }[] }, photos);
    expect(photos).toContain(c.items[0].before);
    expect(c.items[0].before).toBe(c.items[0].after);
    const sl = withPhotos(createSection("slider").props as { items: { image: string }[] }, photos);
    expect(sl.items.every((i) => photos.includes(i.image))).toBe(true);
  });
  it("leaves content alone when the site has no photos", () => {
    const props = createSection("slider").props;
    expect(withPhotos(props, [])).toBe(props);
  });
});
