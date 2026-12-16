import { describe, expect, it } from "vitest";
import { appMode } from "@/lib/modes";
import { APPS } from "@/lib/apps/catalog";

describe("app kinds", () => {
  it("sorts apps by what they do", () => {
    for (const a of APPS) expect(["web", "marketing"]).toContain(appMode(a));
    expect(APPS.some((a) => appMode(a) === "web") && APPS.some((a) => appMode(a) === "marketing")).toBe(true);
    expect(appMode({ category: "build" })).toBe("web");
  });
});
