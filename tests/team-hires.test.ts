import { describe, expect, it } from "vitest";
import { HIREABLE, firedFrom, isHireable } from "@/lib/employees/hires";
import { TEAM } from "@/lib/employees/roster";

describe("team hires", () => {
  it("lets every teammate be hired or fired, but never Work Office App or Maxxe", () => {
    expect(HIREABLE).toEqual(TEAM.map((m) => m.id).filter((id) => id !== "maxxe"));
    expect(isHireable("maxxe")).toBe(false);
    expect(isHireable("pip")).toBe(true);
    expect(isHireable("caspa")).toBe(false);
    expect(isHireable("nobody")).toBe(false);
    expect(isHireable(42)).toBe(false);
  });

  it("lists only the fired teammates it knows", () => {
    expect(firedFrom([{ member: "pip", hired: false }, { member: "dex", hired: true }, { member: "caspa", hired: false }, { member: "x", hired: false }])).toEqual(["pip"]);
    expect(firedFrom(null)).toEqual([]);
  });
});
