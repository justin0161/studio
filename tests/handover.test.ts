import { describe, expect, it } from "vitest";
import { HANDOVER_TOKEN_RE, maskEmail, safeAssetPath } from "@/lib/handover";

describe("handover links", () => {
  it("accepts only 48-character hex secrets", () => {
    expect(HANDOVER_TOKEN_RE.test("a".repeat(48))).toBe(true);
    expect(HANDOVER_TOKEN_RE.test("a".repeat(47))).toBe(false);
    expect(HANDOVER_TOKEN_RE.test("g".repeat(48))).toBe(false);
    expect(HANDOVER_TOKEN_RE.test("../" + "a".repeat(45))).toBe(false);
  });
});

describe("safeAssetPath", () => {
  it("keeps normal file paths and decodes them", () => {
    expect(safeAssetPath("site-1/photo.jpg")).toBe("site-1/photo.jpg");
    expect(safeAssetPath("brand/my%20logo.png")).toBe("brand/my logo.png");
  });
  it("refuses anything that could leave the folder", () => {
    for (const bad of ["../x.jpg", "a/../../b.jpg", "%2e%2e/x.jpg", "/abs.jpg", "a//b.jpg", "a\\b.jpg", "a/./b", "", "%E0%A4%A", "x".repeat(301), "a/b?.jpg"])
      expect(safeAssetPath(bad)).toBeNull();
  });
});

describe("maskEmail", () => {
  it("hides most of the name part", () => {
    expect(maskEmail("jo@example.com")).toBe("j•@example.com");
    expect(maskEmail("alexandra@shop.co.uk")).toBe("a••••••@shop.co.uk");
    expect(maskEmail("nope")).toBe("nope");
  });
});
