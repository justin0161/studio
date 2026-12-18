import { describe, expect, it } from "vitest";
import { localChecks, reviewAsk, reviewStats, townOf } from "@/lib/employees/marketing";
import type { BusinessFacts } from "@/lib/employees/work";

const facts = (o: Partial<BusinessFacts> = {}): BusinessFacts => ({
  name: "Bright Spark", tagline: "", description: "", services: [], email: "", phone: "", address: "", hours: "", url: "",
  pages: [{ id: "home", title: "Home", slug: "", seoTitle: "Electrician in Leeds | Bright Spark", seoDescription: "", summary: "" }], ...o,
});

describe("Ace's local checks", () => {
  it("finds the town from a UK address", () => {
    expect(townOf("12 High Street, Leeds, LS1 4AB")).toBe("Leeds");
    expect(townOf("12 High Street")).toBe("");
  });
  it("ticks what's in place and explains what isn't", () => {
    const c = localChecks(facts({ address: "4 Mill Lane, Leeds", phone: "0113 000 0000" }), { live: true, apps: ["seo"], reviews: 2 });
    const by = Object.fromEntries(c.map((x) => [x.id, x]));
    expect(by.live.ok && by.address.ok && by.phone.ok && by.town.ok && by.seo.ok).toBe(true);
    expect(by.hours.ok).toBe(false);
    expect(by["reviews-on"].fix).toBe("reviews-app");
    expect(by["reviews-5"].ok).toBe(false);
    expect(c.every((x) => x.todo && x.label && x.hint)).toBe(true);
  });
  it("asks for a town when the address has none", () => {
    const town = localChecks(facts({ address: "4 Mill Lane" }), { live: false, apps: [], reviews: 0 }).find((x) => x.id === "town")!;
    expect(town.ok).toBe(false);
    expect(town.hint).toContain("town");
  });
});

describe("review stats and the ask", () => {
  it("averages ratings, counts replies to write and recent reviews", () => {
    const now = new Date("2026-12-18T12:00:00Z");
    const s = reviewStats([
      { rating: 5, reply: null, created_at: "2026-12-10T00:00:00Z" },
      { rating: 4, reply: "Thanks!", created_at: "2026-10-01T00:00:00Z" },
    ], now);
    expect(s).toEqual({ count: 2, average: 4.5, unanswered: 1, recent: 1 });
    expect(reviewStats([]).average).toBeNull();
  });
  it("adds the link only when there is one", () => {
    expect(reviewAsk("Bright Spark", "https://x.example/#reviews")).toContain("https://x.example/#reviews");
    expect(reviewAsk("Bright Spark", "")).not.toContain("http");
  });
});
