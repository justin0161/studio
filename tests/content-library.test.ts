import { describe, expect, it } from "vitest";
import { bestFor, bytesText, cleanMediaTags, durationText, popularTags, shapeOf, shownMedia, usageOf, type SocialPhoto } from "@/lib/social/library";

const item = (o: Partial<SocialPhoto>): SocialPhoto => ({ id: o.url ?? "x", url: "u", note: "", path: "p", created_at: "2026-01-01T00:00:00Z", kind: "photo", ...o });

describe("content library", () => {
  it("cleans tags", () => {
    expect(cleanMediaTags(["#Cakes", "cakes", "  Sour  dough ", "x", "a/b!", 5])).toEqual(["cakes", "sour dough", "ab"]);
    expect(cleanMediaTags("nope")).toEqual([]);
    expect(cleanMediaTags(Array.from({ length: 20 }, (_, i) => `tag${i}`))).toHaveLength(12);
  });
  it("works out shapes and where they fit", () => {
    expect(shapeOf(1080, 1080)).toBe("square");
    expect(shapeOf(1080, 1350)).toBe("portrait");
    expect(shapeOf(1080, 1920)).toBe("tall");
    expect(shapeOf(1600, 1200)).toBe("landscape");
    expect(shapeOf(1920, 1080)).toBe("wide");
    expect(shapeOf(null, 10)).toBeNull();
    expect(bestFor({ kind: "video", width: 1080, height: 1920 })).toContain("TikTok");
    expect(bestFor({ kind: "photo", width: 1080, height: 1080 })).toContain("Instagram");
    expect(bestFor({ kind: "photo" })).toEqual(["Posts"]);
  });
  it("formats lengths and sizes", () => {
    expect(durationText(75)).toBe("1:15");
    expect(durationText(null)).toBe("");
    expect(bytesText(2_500_000)).toBe("2.5 MB");
    expect(bytesText(300)).toBe("1 KB");
  });
  it("filters, searches and sorts", () => {
    const items = [
      item({ url: "a", note: "Fresh bread", created_at: "2026-01-02T00:00:00Z", favourite: true }),
      item({ url: "b", kind: "video", tags: ["kitchen"], created_at: "2026-01-03T00:00:00Z" }),
      item({ url: "c", source: "design", created_at: "2026-01-01T00:00:00Z" }),
    ];
    expect(shownMedia(items, { filter: "all", q: "", sort: "newest" }).map((x) => x.url)).toEqual(["b", "a", "c"]);
    expect(shownMedia(items, { filter: "all", q: "", sort: "oldest" }).map((x) => x.url)).toEqual(["c", "a", "b"]);
    expect(shownMedia(items, { filter: "photos", q: "", sort: "newest" }).map((x) => x.url)).toEqual(["a"]);
    expect(shownMedia(items, { filter: "designs", q: "", sort: "newest" }).map((x) => x.url)).toEqual(["c"]);
    expect(shownMedia(items, { filter: "favourites", q: "", sort: "newest" }).map((x) => x.url)).toEqual(["a"]);
    expect(shownMedia(items, { filter: "all", q: "KITCHEN", sort: "newest" }).map((x) => x.url)).toEqual(["b"]);
    expect(shownMedia(items, { filter: "all", q: "fresh bread", sort: "newest" }).map((x) => x.url)).toEqual(["a"]);
  });
  it("suggests the most used tags", () => {
    expect(popularTags([item({ tags: ["b", "a"] }), item({ tags: ["b"] })])).toEqual(["b", "a"]);
  });
  it("counts which posts use each item", () => {
    const plans = [
      { media: "ziggy", pieces: [{ photo: 2 }, { photo: 0 }, { image: "img" }] },
      { media: "mine", pieces: [{ photo: 0 }, { video: "vid" }] },
      null, { pieces: "x" },
    ];
    const n = usageOf(plans, ["own0", "own1"], 2);
    expect(n.get("own0")).toBe(2);
    expect(n.get("img")).toBe(1);
    expect(n.get("vid")).toBe(1);
    expect(n.has("own1")).toBe(false);
  });
});
