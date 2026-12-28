import { describe, expect, it } from "vitest";
import { makePost, topicOf, itemsIn, wantsSocialDesign, asksSizes } from "@/lib/social/maker";
import { sizeFor, SOCIAL_SIZES, ratioLabel } from "@/lib/social/sizes";

const facts = { name: "Sharp Cuts", tagline: "Proper barbers in Bristol", services: ["Skin fades", "Beard trims", "Hot towel shaves"], phone: "0117 000 0000", hours: "", url: "" };

describe("social sizes", () => {
  it("has unique ids and sensible sizes", () => {
    expect(new Set(SOCIAL_SIZES.map((s) => s.id)).size).toBe(SOCIAL_SIZES.length);
    for (const s of SOCIAL_SIZES) { expect(s.w).toBeGreaterThan(100); expect(s.h).toBeGreaterThan(100); }
  });
  it("picks the size a request asks for", () => {
    expect(sizeFor("an instagram story").id).toBe("ig-story");
    expect(sizeFor("Instagram carousel about tips").id).toBe("ig-carousel");
    expect(sizeFor("facebook cover photo").id).toBe("fb-cover");
    expect(sizeFor("youtube thumbnail").id).toBe("yt-thumb");
    expect(sizeFor("linkedin banner").id).toBe("li-company-cover");
    expect(sizeFor("tiktok").id).toBe("tt-video");
    expect(sizeFor("a pinterest pin").id).toBe("pin-standard");
    expect(sizeFor("a post for our sale").id).toBe("ig-portrait");
  });
  it("labels ratios", () => {
    expect(ratioLabel(1080, 1350)).toBe("4:5");
    expect(ratioLabel(1080, 1920)).toBe("9:16");
  });
});

describe("post maker", () => {
  it("reads the topic out of a request", () => {
    expect(topicOf("Make me an Instagram post for 20% off beard trims this weekend")).toBe("20% off beard trims this weekend");
  });
  it("finds listed items", () => {
    expect(itemsIn("carousel with tips: brush daily, oil weekly, trim monthly")).toEqual(["Brush daily", "Oil weekly", "Trim monthly"]);
  });
  it("makes an offer post with the owner's own numbers", () => {
    const p = makePost("Instagram post for 20% off beard trims this weekend", facts);
    expect(p.size).toBe("ig-portrait");
    expect(p.intent).toBe("offer");
    expect(p.frames).toHaveLength(1);
    expect(p.frames[0].headline).toBe("20% off beard trims");
    expect(p.frames[0].eyebrow).toBe("This weekend");
    expect(p.caption).toContain("20% off");
  });
  it("makes a carousel with a cover, the points and an end slide", () => {
    const p = makePost("instagram carousel with tips for healthy beards: brush daily, oil weekly, trim monthly", facts);
    expect(p.frames.map((f) => f.role)).toEqual(["cover", "point", "point", "point", "end"]);
    expect(p.frames[1].headline).toBe("Brush daily");
    expect(p.blanks).toBe(0);
  });
  it("leaves tips it wasn't told for the owner to write, never inventing them", () => {
    const p = makePost("Carousel: 3 tips for my customers", facts);
    expect(p.frames.filter((f) => f.role === "point")).toHaveLength(3);
    expect(p.blanks).toBe(3);
  });
  it("never invents a review", () => {
    const p = makePost("instagram post about our reviews", facts);
    expect(p.frames[0].headline).toBe("What our customers say");
    expect(p.frames[0].headline).not.toContain("“");
  });
  it("uses the business name on covers and profile photos", () => {
    expect(makePost("facebook cover photo", facts).frames[0].headline).toBe("Sharp Cuts");
    const prof = makePost("instagram profile picture", facts);
    expect(prof.frames[0].headline).toBe("Sharp Cuts");
    expect(prof.caption).toBe("");
  });
  it("knows when it's being asked for a design or for sizes", () => {
    expect(wantsSocialDesign("Instagram post for a weekend offer")).toBe(true);
    expect(wantsSocialDesign("Add an announcement bar")).toBe(false);
    expect(asksSizes("What sizes do I need?")).toBe(true);
  });
});
