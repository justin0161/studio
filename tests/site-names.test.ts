import { describe, expect, it } from "vitest";
import { cleanSiteName, siteNameIdeas, siteNameProblem } from "@/lib/site-names";
import { readFileSync } from "node:fs";

describe("site address names", () => {
  it("turns typed text into a web address", () => {
    expect(cleanSiteName("My Business 123!")).toBe("my-business-123");
    expect(cleanSiteName("  Café   Délice ")).toBe("cafe-delice-");
    expect(cleanSiteName("a__b..c")).toBe("a-b-c");
    expect(cleanSiteName("--hello")).toBe("hello");
    expect(cleanSiteName("x".repeat(60))).toHaveLength(48);
  });

  it("explains what's wrong with a name", () => {
    expect(siteNameProblem("ab")?.status).toBe("invalid");
    expect(siteNameProblem("shop-")?.message).toMatch(/hyphen/);
    expect(siteNameProblem("admin")?.status).toBe("reserved");
    expect(siteNameProblem("xn--abc")?.status).toBe("reserved");
    expect(siteNameProblem("mybusiness123")).toBeNull();
  });

  it("only suggests well-formed, unreserved alternatives", () => {
    const ideas = siteNameIdeas("mybusiness123");
    expect(ideas.length).toBeGreaterThan(3);
    for (const n of ideas) expect(siteNameProblem(n)).toBeNull();
    expect(ideas).not.toContain("mybusiness123");
    for (const n of siteNameIdeas("x".repeat(48))) expect(n.length).toBeLessThanOrEqual(48);
    expect(siteNameIdeas("admin").every((n) => siteNameProblem(n) === null)).toBe(true);
  });

  it("only lets signed-in users check names, and never reveals more than available/taken/yours", () => {
    const sql = readFileSync("supabase/migrations/20261209000009_site_name_status.sql", "utf8");
    expect(sql).toMatch(/revoke all on function public\.site_name_status\(text\[\], uuid\) from public, anon/);
    expect(sql).toMatch(/auth\.uid\(\) is not null/);
    expect(sql).toMatch(/p_names\[1:12\]/);
  });
});
