import { describe, expect, it } from "vitest";
import { appMode, modeOfPath, readMode } from "@/lib/modes";
import { APPS } from "@/lib/apps/catalog";

describe("website and marketing modes", () => {
  it("puts website pages in Website mode", () => {
    for (const p of ["/app/sites", "/app/create", "/app/templates/abc", "/app/hosting/x", "/app/connect", "/editor/123", "/preview/9"]) expect(modeOfPath(p)).toBe("web");
  });
  it("puts marketing pages in Marketing mode", () => {
    for (const p of ["/app/employees", "/app/employees/social", "/app/brain", "/app/workflows/new", "/app/leads"]) expect(modeOfPath(p)).toBe("marketing");
  });
  it("leaves shared pages in either mode", () => {
    for (const p of ["/app", "/app/analytics", "/app/apps", "/app/learn", "/app/settings", "/app/billing", "/app/rewards", "/app/sitesx"]) expect(modeOfPath(p)).toBeNull();
  });
  it("sorts apps by what they do", () => {
    expect(modeOfPath("/app/apps/reviews/abc")).toBe("marketing");
    expect(modeOfPath("/app/apps/directory")).toBe("web");
    expect(modeOfPath("/app/apps/nope")).toBeNull();
    for (const a of APPS) expect(["web", "marketing"]).toContain(appMode(a));
    expect(APPS.some((a) => appMode(a) === "web") && APPS.some((a) => appMode(a) === "marketing")).toBe(true);
  });
  it("reads the saved mode safely", () => {
    expect(readMode("marketing")).toBe("marketing");
    expect(readMode("bogus")).toBe("web");
    expect(readMode(undefined)).toBe("web");
  });
});
