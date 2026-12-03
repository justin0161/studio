import { describe, expect, it } from "vitest";
import { generateDemoSite } from "@/lib/site/demo-generator";
import { applyBrand } from "@/lib/site/brand";

describe("applyBrand", () => {
  const doc = generateDemoSite({ prompt: "A florist called Bloom in Bath with a shop and wedding flowers" });
  it("renames the business everywhere it's mentioned, without touching links or ids", () => {
    const old = doc.brand.name;
    const out = applyBrand(doc, { name: "Hazel & Co" });
    expect(out.brand.name).toBe("Hazel & Co");
    const json = JSON.stringify(out);
    expect(json).not.toMatch(new RegExp(`\\b${old}\\b`));
    expect(json).toContain("Hazel & Co");
    expect(out.pages.map((p) => p.slug)).toEqual(doc.pages.map((p) => p.slug));
    expect(out.pages.map((p) => p.id)).toEqual(doc.pages.map((p) => p.id));
  });
  it("only replaces whole words", () => {
    const d = { ...doc, brand: { ...doc.brand, name: "Bloom" } };
    d.pages = d.pages.map((p, i) => i ? p : { ...p, seo: { ...p.seo, description: "Blooming lovely flowers from Bloom." } });
    expect(applyBrand(d, { name: "Petal" }).pages[0].seo.description).toBe("Blooming lovely flowers from Petal.");
  });
  it("sets a logo and keeps the name when none is given", () => {
    const out = applyBrand(doc, { logoUrl: "https://example.supabase.co/storage/v1/object/public/site-assets/ws/brand/logo.png" });
    expect(out.brand.name).toBe(doc.brand.name);
    expect(out.brand.logoUrl).toContain("logo.png");
  });
});
