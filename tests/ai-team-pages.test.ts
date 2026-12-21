import { describe, expect, it } from "vitest";
import { TEAM_HUB, TEAM_ORDER, TEAM_PAGES, teamPath } from "@/lib/content/ai-team";
import { PAGES } from "@/lib/content/registry";
import { isMarketingPath } from "@/lib/domains";

describe("AI team landing pages", () => {
  it("gives every teammate exactly one page", () => {
    expect(TEAM_PAGES.map((p) => p.id).sort()).toEqual(TEAM_ORDER.map((m) => m.id).sort());
    expect(new Set(TEAM_PAGES.map((p) => p.slug)).size).toBe(TEAM_PAGES.length);
  });

  it("has search-ready titles, descriptions and answers", () => {
    for (const p of [...TEAM_PAGES, { ...TEAM_HUB, seoTitle: TEAM_HUB.title, faq: [1, 2, 3, 4, 5], steps: [1, 2, 3], related: [] }]) {
      expect(p.description.length, p.description).toBeGreaterThanOrEqual(140);
      expect(p.description.length, p.description).toBeLessThanOrEqual(160);
      expect(p.seoTitle.length + " | Work Office App".length, p.seoTitle).toBeLessThanOrEqual(70);
      expect(p.faq.length).toBeGreaterThanOrEqual(5);
      expect(p.steps.length).toBe(3);
    }
  });

  it("links only to real teammates, never to themselves", () => {
    for (const p of TEAM_PAGES) {
      expect(p.related).not.toContain(p.id);
      for (const r of p.related) expect(TEAM_ORDER.some((m) => m.id === r)).toBe(true);
    }
  });

  it("lists every page in the sitemap registry and on the marketing site", () => {
    expect(PAGES.has("/ai-team")).toBe(true);
    for (const m of TEAM_ORDER) {
      expect(PAGES.has(teamPath(m.id))).toBe(true);
      expect(isMarketingPath(teamPath(m.id))).toBe(true);
    }
  });
});
