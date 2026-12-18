import { describe, expect, it } from "vitest";
import { existsSync } from "node:fs";
import { generateDemoSite } from "@/lib/site/demo-generator";
import { factsFromDoc } from "@/lib/employees/work";
import { adsPrompt } from "@/lib/employees/prompts";
import { CHAT_MEMBERS, OWNER, adTopic, detectIntent } from "@/lib/employees/chat";
import { employeeById, memberById } from "@/lib/employees/roster";
import { LIMITS, adsText, checkAds, cleanAdsInput, domainOf, draftAds, fit, monthly, splitBudget, townFrom } from "@/lib/employees/ads";

const doc = generateDemoSite({ prompt: "A friendly dog groomer in Leeds offering full grooms, puppy trims and nail clipping" });
const f = { ...factsFromDoc(doc, "https://www.happypaws.co.uk/"), address: "12 High Street, Leeds LS1 4AB" };
const both = cleanAdsInput({ goal: "bookings", promote: "", area: "", budget: 20, currency: "£", channels: ["meta", "google"] });

describe("Ace, the ads teammate", () => {
  it("is on the team, has a desk, a chat and his pictures", () => {
    expect(memberById("ace")?.jobs).toEqual(["ads", "seo", "competitors"]);
    expect(employeeById("ads")?.member).toBe("ace");
    expect(CHAT_MEMBERS).toContain("ace");
    expect(OWNER.ads).toBe("ace");
    for (const p of ["ace", "ace-blink", "ace-act"]) expect(existsSync(`public/employees/${p}.webp`)).toBe(true);
  });

  it("cleans what the owner typed", () => {
    expect(cleanAdsInput({})).toMatchObject({ goal: "enquiries", budget: 10, currency: "£", channels: ["meta", "google"] });
    expect(cleanAdsInput({ goal: "nope", budget: 99999, currency: "¥", channels: ["tiktok", "google", "google"] })).toMatchObject({ goal: "enquiries", budget: 1000, currency: "£", channels: ["google"] });
    expect(cleanAdsInput({ budget: -5 }).budget).toBe(1);
    expect(cleanAdsInput({ budget: 12.3 }).budget).toBe(12.5);
  });

  it("finds the town and the domain", () => {
    expect(townFrom("12 High Street, Leeds LS1 4AB")).toBe("Leeds");
    expect(townFrom("Unit 4, Mill Lane, Harrogate, HG1 2AB, United Kingdom")).toBe("Harrogate");
    expect(townFrom("")).toBe("");
    expect(domainOf("https://www.happypaws.co.uk/about?x=1")).toBe("happypaws.co.uk");
    expect(domainOf("")).toBe("");
  });

  it("fits text to a limit at a word boundary", () => {
    expect(fit(10, "far too long for this", "short")).toBe("short");
    const cut = fit(20, "this sentence is much longer than twenty");
    expect(cut.length).toBeLessThanOrEqual(20);
    expect(cut).toBe("this sentence is");
  });

  it("splits the budget towards search when people are already looking", () => {
    expect(splitBudget(20, ["meta", "google"], "bookings")).toEqual({ meta: 8, google: 12 });
    expect(splitBudget(20, ["meta", "google"], "visits")).toEqual({ meta: 12, google: 8 });
    expect(splitBudget(15, ["google"], "offer")).toEqual({ meta: 0, google: 15 });
    expect(splitBudget(15, ["meta"], "offer")).toEqual({ meta: 15, google: 0 });
    const s = splitBudget(7, ["meta", "google"], "enquiries");
    expect(s.meta + s.google).toBe(7);
    expect(monthly(10)).toBe(304);
  });

  it("drafts ads that keep to every platform limit", () => {
    const r = draftAds(f, both);
    expect(r.brand).toEqual({ name: f.name, domain: "happypaws.co.uk" });
    expect(r.meta?.ads).toHaveLength(3);
    for (const a of r.meta!.ads) {
      expect(a.primary.length).toBeLessThanOrEqual(LIMITS.metaPrimary);
      expect(a.headline.length).toBeLessThanOrEqual(LIMITS.metaHeadline);
      expect(a.description.length).toBeLessThanOrEqual(LIMITS.metaDescription);
      expect(a.cta).toBe("Book now");
    }
    expect(r.meta!.audience.area).toBe("Leeds");
    const g = r.google!;
    expect(g.headlines.length).toBeGreaterThanOrEqual(LIMITS.googleHeadlines.min);
    expect(g.headlines.length).toBeLessThanOrEqual(LIMITS.googleHeadlines.max);
    for (const h of g.headlines) expect(h.length).toBeLessThanOrEqual(LIMITS.googleHeadline);
    expect(new Set(g.headlines.map((h) => h.toLowerCase())).size).toBe(g.headlines.length);
    expect(g.descriptions.length).toBeGreaterThanOrEqual(LIMITS.googleDescriptions.min);
    for (const d of g.descriptions) expect(d.length).toBeLessThanOrEqual(LIMITS.googleDescription);
    for (const p of g.paths) expect(p.length).toBeLessThanOrEqual(LIMITS.googlePath);
    expect(g.keywords.some((k) => k.includes("leeds"))).toBe(true);
    expect(g.negatives).toContain("jobs");
    expect(r.budget).toEqual({ daily: 20, currency: "£", meta: 8, google: 12 });
    // Never promises anything it wasn't told
    expect(JSON.stringify(r)).not.toMatch(/\bfree\b|% off|guarantee/i);
  });

  it("only drafts the channels asked for, and still works with very little to go on", () => {
    const g = draftAds(f, cleanAdsInput({ channels: ["google"] }));
    expect(g.meta).toBeNull();
    expect(g.google).not.toBeNull();
    const bare = draftAds({ ...f, name: "A Really Very Long Business Name Limited", services: [], tagline: "", description: "", address: "", phone: "", url: "" }, cleanAdsInput({}));
    expect(bare.google!.headlines.length).toBeGreaterThanOrEqual(3);
    for (const h of bare.google!.headlines) expect(h.length).toBeLessThanOrEqual(LIMITS.googleHeadline);
    expect(bare.meta!.audience.area).toBe("[your town]");
  });

  it("uses the owner's offer", () => {
    const r = draftAds(f, cleanAdsInput({ goal: "offer", promote: "20% off puppy trims in March", channels: ["meta", "google"] }));
    expect(r.meta!.ads.some((a) => /20% off puppy trims/i.test(a.primary))).toBe(true);
    expect(r.meta!.ads[0].cta).toBe("Get offer");
  });

  it("checks the AI's answer: drops what's too long and keeps the owner's budget", () => {
    const raw = {
      meta: { ads: [{ angle: "Offer", primary: "Fresh grooms in Leeds.", headline: "Puppy trims in Leeds", description: "Book today", cta: "book NOW" }, { primary: "" }], audience: { area: "Leeds", radius: "5 miles around Leeds", ages: "25 to 55", interests: ["Dogs", "Pets"] }, image: "A fluffy puppy after a trim." },
      google: { headlines: ["Dog Groomer Leeds", "Puppy Trims!", "This headline is far too long for Google ads", "dog groomer leeds", "Book A Groom"], descriptions: ["Full grooms, puppy trims and nail clipping in Leeds.", "x".repeat(91), "Friendly, careful grooming for every breed."], paths: ["Puppy Trims", "leeds"], keywords: ["\"Dog Groomer Leeds\""], negatives: ["Jobs"] },
      tips: ["Use a real photo."],
      budget: { daily: 9999 },
    };
    const r = checkAds(raw, both, f)!;
    expect(r.meta!.ads).toHaveLength(1);
    expect(r.meta!.ads[0].cta).toBe("Book now");
    expect(r.google!.headlines).toEqual(["Dog Groomer Leeds", "Puppy Trims", "Book A Groom"]);
    expect(r.google!.descriptions).toHaveLength(2);
    expect(r.google!.paths).toEqual(["puppy-trims", "leeds"]);
    expect(r.google!.keywords).toEqual(["\"dog groomer leeds\""]);
    expect(r.budget.daily).toBe(20);
    expect(checkAds({ meta: { ads: [] } }, both, f)).toBeNull();
    expect(checkAds({ meta: raw.meta, google: { headlines: ["One"], descriptions: ["Two", "Three"] } }, both, f)).toBeNull();
  });

  it("writes a prompt with the limits and the owner's goal, and a plain-text copy", () => {
    const p = adsPrompt(f, both);
    expect(p.system).toContain(String(LIMITS.googleHeadline));
    expect(p.prompt).toContain("More bookings");
    const text = adsText(draftAds(f, both));
    expect(text).toContain("GOOGLE SEARCH AD");
    expect(text).toContain("£20 a day");
  });

  it("is who you get when you ask the chat for ads", () => {
    expect(detectIntent("Make Facebook and Google ads")).toEqual({ kind: "ads", channels: ["meta", "google"], promote: "" });
    expect(detectIntent("make a google ad for puppy trims")).toEqual({ kind: "ads", channels: ["google"], promote: "puppy trims" });
    expect(detectIntent("Can you do an Instagram advert?")).toMatchObject({ kind: "ads", channels: ["meta"] });
    expect(detectIntent("check my website in Google")?.kind).toBe("seo");
    expect(detectIntent("add a new lead")?.kind).not.toBe("ads");
    expect(adTopic("ads for my business")).toBe("");
  });
});
