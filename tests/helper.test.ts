import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { ARTICLES, HELP_PATHS, pageHelp, searchGuide } from "@/lib/help/guide";

/** True when a /app path has a page in the app router. */
function pageExists(href: string) {
  const parts = href.replace(/[?#].*$/, "").replace(/^\/app\/?/, "").split("/").filter(Boolean);
  const base = "src/app/app";
  if (!parts.length) return existsSync(`${base}/page.tsx`);
  if (parts[0] === "apps" && parts[1]) return existsSync(`${base}/apps/[appId]/page.tsx`);
  if (parts[0] === "employees" && parts[1] && !parts[2]) return existsSync(`${base}/employees/[id]/page.tsx`);
  return existsSync(`${base}/${parts.join("/")}/page.tsx`) || existsSync(`${base}/(settings)/${parts.join("/")}/page.tsx`);
}

describe("Work Office App's guide", () => {
  it.each([
    ["how do I connect my own domain name?", "domain"],
    ["put my site live", "publish"],
    ["can customers book an appointment", "bookings"],
    ["I want more people to find me on google", "seo"],
    ["how do I undo a mistake", "undo"],
    ["invite my colleague", "team"],
    ["change the font and colours", "style"],
    ["send new enquiries to slack", "automations"],
    ["how much does it cost to upgrade", "plans"],
    ["newsletter popup", "signups"],
  ])("answers %j with the %s topic", (q, id) => {
    expect(searchGuide(q)[0]?.id).toBe(id);
  });

  it("admits when it doesn't know", () => {
    expect(searchGuide("can you bake me a cake")).toEqual([]);
    expect(searchGuide("")).toEqual([]);
  });

  it("only links to pages that exist", () => {
    const hrefs = [...ARTICLES.flatMap((a) => a.links.map((l) => l.href)), ...HELP_PATHS];
    for (const p of ["/app", "/app/create", "/app/apps", "/app/apps/bookings", "/app/hosting/x", "/app/edit/x"]) {
      for (const t of pageHelp(p).tips) if (t.href) hrefs.push(t.href);
    }
    for (const h of new Set(hrefs)) expect(pageExists(h), h).toBe(true);
  });

  it("has something to say on every part of the app", () => {
    for (const p of ["/app", "/app/create", "/app/templates", "/app/apps", "/app/apps/reviews/abc", "/app/hosting", "/app/domains", "/app/leads", "/app/analytics", "/app/team", "/app/billing", "/app/settings", "/app/edit/abc"]) {
      const h = pageHelp(p);
      expect(h.nudge.length, p).toBeGreaterThan(10);
      expect(h.where.length, p).toBeGreaterThan(3);
    }
  });
});
