import { describe, expect, it } from "vitest";
import { flag, summariseLive, type ViewRow } from "@/lib/analytics/live";

const now = Date.parse("2026-12-24T12:00:00Z");
const row = (hash: string, minsAgo: number, extra: Partial<ViewRow> = {}): ViewRow => ({
  visitor_hash: hash, path: "/", device: "desktop", country: "GB", city: "London", lat: 51.5, lng: -0.1,
  created_at: new Date(now - minsAgo * 60_000).toISOString(), ...extra,
});

describe("live visitors", () => {
  it("counts people seen in the last five minutes once, with their latest page", () => {
    const s = summariseLive([row("a", 1, { path: "/services" }), row("a", 3), row("b", 4), row("c", 30)], now);
    expect(s.online).toBe(2);
    expect(s.people.find((p) => p.id === "a")?.path).toBe("/services");
    expect(s.todayVisitors).toBe(3);
  });

  it("groups today's visitors by place and counts each person once", () => {
    const s = summariseLive([row("a", 1), row("a", 2), row("b", 50), row("c", 60, { city: "Leeds", lat: 53.8, lng: -1.5 })], now);
    const london = s.today.find((p) => p.city === "London");
    expect(london?.count).toBe(2);
    expect(s.today).toHaveLength(2);
  });

  it("leaves people without a location off the map but still counts them", () => {
    const s = summariseLive([row("a", 1, { lat: null, lng: null, city: null })], now);
    expect(s.online).toBe(1);
    expect(s.today).toHaveLength(0);
  });

  it("turns country codes into flags", () => {
    expect(flag("GB")).toBe("🇬🇧");
    expect(flag("gb")).toBe("");
    expect(flag(null)).toBe("");
  });
});
