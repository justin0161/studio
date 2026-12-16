import { describe, expect, it } from "vitest";
import { SPACE_HOME, isSpace, spaceOf } from "@/lib/spaces";

describe("Website and Marketing sides", () => {
  it("puts every website page on the Website side", () => {
    for (const p of ["/app/website", "/app/leads", "/app/analytics", "/app/templates/abc", "/app/apps/seo/1", "/app/hosting/1", "/app/create", "/app/connect/1"]) expect(spaceOf(p)).toBe("website");
  });
  it("puts Ghozio, the team, the brain and workflows on the Marketing side", () => {
    for (const p of ["/app", "/app/employees", "/app/employees/social", "/app/brain", "/app/workflows/new"]) expect(spaceOf(p)).toBe("marketing");
  });
  it("keeps notes and settings on both sides", () => {
    for (const p of ["/app/notes", "/app/settings", "/app/billing"]) expect(spaceOf(p)).toBeNull();
  });
  it("doesn't mistake similar names", () => {
    expect(spaceOf("/app/websites-old")).toBeNull();
    expect(spaceOf("/app/appsx")).toBeNull();
  });
  it("has a home for each side", () => {
    expect(spaceOf(SPACE_HOME.website)).toBe("website");
    expect(spaceOf(SPACE_HOME.marketing)).toBe("marketing");
    expect(isSpace("website")).toBe(true);
    expect(isSpace("shop")).toBe(false);
  });
});
