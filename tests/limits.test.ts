import { describe, expect, it } from "vitest";
import { WEBSITE_LIMIT_ENABLED, websiteLimitReached } from "@/lib/limits";

describe("website limit switch", () => {
  it("is switched off, so any number of websites is allowed", () => {
    expect(WEBSITE_LIMIT_ENABLED).toBe(false);
    expect(websiteLimitReached(1, 1)).toBe(false);
    expect(websiteLimitReached(50, 1)).toBe(false);
  });
});
