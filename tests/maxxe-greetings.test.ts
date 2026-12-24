import { describe, expect, it } from "vitest";
import { GREETINGS, greetingFor } from "@/lib/maxxe/greetings";

describe("Maxxe's daily greeting", () => {
  it("is the same all day and different the next day", () => {
    expect(greetingFor(new Date("2026-12-24T01:00:00Z"))).toBe(greetingFor(new Date("2026-12-24T23:00:00Z")));
    expect(greetingFor(new Date("2026-12-24T12:00:00Z"))).not.toBe(greetingFor(new Date("2026-12-25T12:00:00Z")));
  });
  it("has no repeats and stays short", () => {
    expect(new Set(GREETINGS).size).toBe(GREETINGS.length);
    for (const g of GREETINGS) expect(g.length).toBeLessThanOrEqual(70);
  });
});
