import { readFileSync } from "node:fs";
import { describe as group, expect, it } from "vitest";
import { parse, type Font } from "opentype.js";
import { generateNames, domainFor } from "@/lib/tools/names";
import { checkableDomain, domainLabel, domainVariants, parseDomainInput } from "@/lib/tools/domains";
import { generateSlogans } from "@/lib/tools/slogans";
import { describe } from "@/lib/tools/describe";
import { buildPlan, EMPTY_PLAN, planNumbers } from "@/lib/tools/plan";
import { filterIdeas, IDEAS } from "@/lib/tools/ideas";
import { DEFAULT_LOGO, LOGO_FONTS, renderLogo, renderMark, type FontSet } from "@/lib/tools/logo";
import { DEFAULT_CARD, renderCard, renderSheet } from "@/lib/tools/card";
import { LOGO_ICONS } from "@/lib/tools/logo-icons";
import { keywords, stem } from "@/lib/tools/rand";
import { TOOL_PAGES } from "@/lib/content/registry";

const fonts: FontSet = (() => {
  const map = new Map<string, Font>();
  for (const f of LOGO_FONTS) {
    const b = readFileSync(`public/fonts/logo/${f.file}`);
    map.set(f.id, parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.length) as ArrayBuffer));
  }
  return (id) => map.get(id);
})();

group("name generator", () => {
  it("makes plenty of unique, sensible names", () => {
    const names = generateNames({ about: "dog grooming", place: "Leeds", seed: 3 });
    expect(names.length).toBe(48);
    expect(new Set(names.map((n) => n.name.toLowerCase())).size).toBe(names.length);
    for (const n of names) {
      expect(n.name.length).toBeLessThanOrEqual(28);
      expect(n.name).not.toMatch(/undefined|\{|\}/);
      expect(n.domain).toMatch(/^[a-z0-9]+\.com$/);
    }
    expect(names.some((n) => n.style === "local" && n.name.includes("Leeds"))).toBe(true);
  });
  it("is repeatable for a seed and changes with a new one", () => {
    const a = generateNames({ about: "bakery", seed: 1 }).map((n) => n.name);
    expect(generateNames({ about: "bakery", seed: 1 }).map((n) => n.name)).toEqual(a);
    expect(generateNames({ about: "bakery", seed: 2 }).map((n) => n.name)).not.toEqual(a);
  });
  it("respects chosen styles and short website names", () => {
    expect(generateNames({ about: "yoga", styles: ["premium"], seed: 1 }).every((n) => n.style === "premium")).toBe(true);
    expect(generateNames({ about: "travel blog", kind: "website", seed: 1 }).every((n) => n.name.replace(/[^a-z]/gi, "").length <= 16)).toBe(true);
  });
  it("copes with empty or odd input", () => {
    expect(generateNames({ about: "", seed: 1 }).length).toBeGreaterThan(10);
    expect(generateNames({ about: "!!! ??? 123", seed: 1 }).length).toBeGreaterThan(10);
    expect(domainFor("Hazel & Oak Café")).toBe("hazelandoakcafe.com");
    expect(keywords("The best dog grooming in Leeds")).toEqual(["dog", "grooming", "leeds"]);
    expect(stem("grooming")).toBe("groom");
    expect(stem("bakery")).toBe("bake");
  });
});

group("domain checker helpers", () => {
  it("reads what people type", () => {
    expect(parseDomainInput("Bright Clean")).toEqual({ label: "brightclean", tld: null });
    expect(parseDomainInput("https://www.brightclean.co.uk/about")).toEqual({ label: "brightclean", tld: ".co.uk" });
    expect(parseDomainInput("bright-clean.com")).toEqual({ label: "bright-clean", tld: ".com" });
    expect(parseDomainInput("--").label).toBe("");
    expect(domainLabel("Café Rouge")).toBe("caferouge");
  });
  it("only allows simple domains in our list to be looked up", () => {
    expect(checkableDomain("brightclean.co.uk")).toBe(true);
    expect(checkableDomain("brightclean.com")).toBe(true);
    expect(checkableDomain("a.b.com")).toBe(false);
    expect(checkableDomain("brightclean.xyz")).toBe(false);
    expect(checkableDomain("-bad.com")).toBe(false);
    expect(checkableDomain("localhost")).toBe(false);
  });
  it("suggests valid alternatives", () => {
    const v = domainVariants("brightclean", "Leeds");
    expect(v.length).toBeGreaterThan(4);
    expect(v).toContain("brightcleanleeds");
    expect(v.every((x) => /^[a-z0-9-]+$/.test(x) && x !== "brightclean")).toBe(true);
  });
});

group("slogans and descriptions", () => {
  it("fills every template", () => {
    const s = generateSlogans({ name: "Bright Clean", about: "home cleaning", place: "Leeds", seed: 1 });
    expect(s.length).toBeGreaterThan(40);
    expect(s.every((x) => !/[{}]/.test(x.text) && x.text.length <= 70)).toBe(true);
    expect(s.some((x) => x.text.includes("Leeds"))).toBe(true);
    expect(generateSlogans({ name: "", about: "cakes", seed: 1 }).every((x) => !x.text.includes("{name}") && x.tone !== "local")).toBe(true);
  });
  it("writes descriptions that fit and only use the facts given", () => {
    const d = describe({ name: "Bright Clean", what: "home cleaning company", place: "Leeds", services: "weekly cleans, deep cleans", audience: "busy families", different: "the same cleaner every visit", years: "", tone: "friendly", seed: 2 });
    const by = Object.fromEntries(d.map((x) => [x.id, x.text]));
    expect(by.meta.length).toBeLessThanOrEqual(160);
    expect(by.bio.length).toBeLessThanOrEqual(150);
    expect(by.google.length).toBeLessThanOrEqual(750);
    expect(by.about).toContain("Bright Clean");
    expect(by.about).toContain("Leeds");
    expect(d.map((x) => x.text).join(" ")).not.toMatch(/years|award|\{|undefined/i);
  });
});

group("business plan", () => {
  it("works out the sums", () => {
    const p = { ...EMPTY_PLAN, name: "Bright Clean", offer: "home cleaning", startup: [{ item: "Kit", amount: "500" }, { item: "Van", amount: "1,500" }], monthly: [{ item: "Fuel", amount: "200" }, { item: "Insurance", amount: "50" }], price: "50", unitCost: "5", sales: "20" };
    const n = planNumbers(p);
    expect(n.startup).toBe(2000);
    expect(n.monthly).toBe(250);
    expect(n.margin).toBe(45);
    expect(n.breakEven).toBe(6);
    expect(n.profit).toBe(650);
    expect(n.payback).toBe(4);
    const text = JSON.stringify(buildPlan(p));
    expect(text).toContain("about 6 sales a month");
    expect(text).toContain("£650");
  });
  it("leaves out sections with no answers", () => {
    expect(buildPlan(EMPTY_PLAN).map((s) => s.title)).toEqual(["Marketing"]);
    expect(planNumbers({ ...EMPTY_PLAN, price: "10", unitCost: "12" }).breakEven).toBeNull();
  });
});

group("business ideas", () => {
  it("has well-formed ideas and filters", () => {
    expect(IDEAS.length).toBeGreaterThanOrEqual(50);
    expect(new Set(IDEAS.map((i) => i.id)).size).toBe(IDEAS.length);
    expect(IDEAS.every((i) => i.steps.length === 3 && i.what && i.site)).toBe(true);
    expect(filterIdeas({ budget: "low" }).every((i) => i.budget === "low")).toBe(true);
    expect(filterIdeas({ interests: ["food"], where: "home" }).every((i) => i.interest === "food" && i.where.includes("home"))).toBe(true);
    expect(IDEAS.map((i) => `${i.what} ${i.steps.join(" ")} ${i.note ?? ""}`).join(" ")).not.toMatch(/[£$€]\s?\d|\d+%/);
  });
});

group("logo and card drawing", () => {
  it("draws every layout with text as outlines", () => {
    for (const layout of ["side", "stack", "wordmark", "monogram", "emblem"] as const) {
      const r = renderLogo({ ...DEFAULT_LOGO, layout, name: "Hazel & <Oak>" }, fonts);
      expect(r.width).toBeGreaterThan(100);
      expect(r.svg).toMatch(/^<svg xmlns/);
      expect(r.svg).not.toContain("<text");
      expect(r.svg).not.toContain("<Oak>");
      expect(r.svg).toContain("&lt;Oak&gt;");
    }
    expect(renderMark(DEFAULT_LOGO, fonts)).toContain('width="512"');
  });
  it("ignores colours that aren't plain hex", () => {
    const r = renderLogo({ ...DEFAULT_LOGO, accent: 'red" onload="x', bg: "url(x)" }, fonts);
    expect(r.svg).not.toContain("onload");
    expect(r.svg).not.toContain("url(");
  });
  it("draws cards, bleed and a print sheet", () => {
    for (const template of ["classic", "split", "minimal", "bold", "stripe", "dark"] as const) {
      const f = renderCard({ ...DEFAULT_CARD, template }, fonts, "front");
      expect(f.width).toBe(850);
      expect(f.svg).not.toContain("<text");
    }
    expect(renderCard(DEFAULT_CARD, fonts, "back", true).width).toBe(910);
    expect(renderCard({ ...DEFAULT_CARD, size: "us" }, fonts, "front").width).toBe(889);
    const sheet = renderSheet(renderCard(DEFAULT_CARD, fonts, "front"), "uk");
    expect(sheet.width).toBe(2100);
    expect((sheet.svg.match(/<svg x=/g) ?? []).length).toBe(10);
  });
  it("has the icons cards need", () => {
    for (const id of ["phone", "mail", "globe", "map-pin", "coffee"]) expect(LOGO_ICONS[id]).toBeTruthy();
  });
});

group("tool pages", () => {
  it("publishes all ten business tools with FAQs", () => {
    const slugs = ["business-name-generator", "logo-maker", "business-ideas-generator", "domain-name-checker", "ai-business-name-generator", "business-plan-generator", "slogan-generator", "business-card-maker", "website-name-generator", "business-description-generator"];
    for (const s of slugs) {
      const t = TOOL_PAGES.find((x) => x.slug === s);
      expect(t, s).toBeTruthy();
      expect(t!.faq!.length, s).toBeGreaterThanOrEqual(5);
      expect(t!.description.length, s).toBeGreaterThanOrEqual(120);
    }
  });
});
