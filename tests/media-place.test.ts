import { describe, expect, it } from "vitest";
import { generateDemoSite } from "@/lib/site/demo-generator";
import { normalizeDoc, type SiteDoc } from "@/lib/site/schema";
import { mediaAsk, placeMedia } from "@/lib/site/media-place";
import { detectIntent } from "@/lib/employees/chat";

const URL1 = "https://abc.supabase.co/storage/v1/object/public/site-assets/w/s/social/one.jpg";
const site = (): SiteDoc => normalizeDoc(generateDemoSite({ prompt: "A bakery in Leeds called Proof and Crumb, with fresh bread and cakes" }));

describe("placing a photo from the Media suite", () => {
  it("puts it in the home page banner", () => {
    const r = placeMedia(site(), URL1, "banner")!;
    const hero = r.doc.pages[0].sections.find((s) => s.type === "hero")!;
    expect((hero.props as { image: string }).image).toBe(URL1);
    expect(r.change).toMatch(/banner/);
  });
  it("sets the logo", () => {
    expect(placeMedia(site(), URL1, "logo")!.doc.brand.logoUrl).toBe(URL1);
  });
  it("adds it first in the gallery, once, or makes a gallery before the contact section", () => {
    const doc = site();
    const r = placeMedia(doc, URL1, "gallery")!;
    const galleries = r.doc.pages.flatMap((p) => p.sections).filter((s) => s.type === "gallery");
    expect(galleries.length).toBeGreaterThan(0);
    expect((galleries[0].props as { images: { src: string }[] }).images[0].src).toBe(URL1);
    expect(placeMedia(r.doc, URL1, "gallery")!.change).toMatch(/already/);
    const none: SiteDoc = { ...doc, pages: doc.pages.map((p) => ({ ...p, sections: p.sections.filter((s) => s.type !== "gallery") })) };
    const made = placeMedia(none, URL1, "gallery")!;
    const home = made.doc.pages[0].sections.map((s) => s.type);
    const at = home.indexOf("gallery");
    expect(at).toBeGreaterThan(-1);
    if (home.includes("contact")) expect(at).toBeLessThan(home.indexOf("contact"));
  });
  it("never changes the original, and refuses addresses that aren't https", () => {
    const doc = site();
    const before = JSON.stringify(doc);
    placeMedia(doc, URL1, "banner");
    expect(JSON.stringify(doc)).toBe(before);
    expect(placeMedia(doc, "javascript:alert(1)", "banner")).toBeNull();
    expect(placeMedia(doc, "http://x.co/a.jpg", "logo")).toBeNull();
  });
});

describe("asking Maxxe to use a photo", () => {
  it("finds the photo and where it goes", () => {
    expect(mediaAsk(`Use this photo from my Media suite as my banner photo: ${URL1}`)).toEqual({ url: URL1, spot: "banner" });
    expect(mediaAsk(`Add ${URL1} to my gallery`)).toEqual({ url: URL1, spot: "gallery" });
    expect(mediaAsk(`Use ${URL1} as my logo.`)).toEqual({ url: URL1, spot: "logo" });
    expect(mediaAsk(`What do you think of ${URL1}?`)).toBeNull();
    expect(mediaAsk("Use my photo as the banner")).toBeNull();
  });
  it("is a website change, even when the address has other words in it", () => {
    expect(detectIntent(`Use this photo from my Media suite as my banner photo: ${URL1}`)).toMatchObject({ kind: "website", want: "edit" });
  });
});
