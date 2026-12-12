import { describe, expect, it } from "vitest";
import { change, pageName, searchVisitors, sourceOf, summarise, type VisitRow } from "@/lib/analytics";

const row = (o: Partial<VisitRow>): VisitRow => ({ path: "/", referrer_host: null, device: "desktop", visitor_hash: "a", event: "pageview", created_at: "2026-12-10T10:00:00.000Z", ...o });

describe("analytics", () => {
  it("names where visitors came from in plain words", () => {
    expect(sourceOf("www.google.co.uk")).toEqual({ name: "Google", kind: "search" });
    expect(sourceOf("bing.com").kind).toBe("search");
    expect(sourceOf("l.instagram.com")).toEqual({ name: "Instagram", kind: "social" });
    expect(sourceOf("t.co").name).toBe("X (Twitter)");
    expect(sourceOf(null)).toEqual({ name: "Typed in or bookmarked", kind: "direct" });
    expect(sourceOf("www.localnews.co.uk")).toEqual({ name: "localnews.co.uk", kind: "website" });
    // Not fooled by look-alikes.
    expect(sourceOf("notgoogle.com").kind).toBe("website");
  });

  it("names pages in plain words", () => {
    expect(pageName("/")).toBe("Home page");
    expect(pageName("/about-us/")).toBe("About us");
    expect(pageName("/menu?x=1", { menu: "Our menu" })).toBe("Our menu");
  });

  it("counts visitors once a day, and pages, messages and clicks separately", () => {
    const from = new Date("2026-12-09T00:00:00.000Z");
    const rows = [
      row({ visitor_hash: "a", created_at: "2026-12-09T09:00:00.000Z", referrer_host: "www.google.com", device: "mobile" }),
      row({ visitor_hash: "a", created_at: "2026-12-09T09:01:00.000Z", path: "/menu", referrer_host: "bean.caspa.website", device: "mobile" }),
      row({ visitor_hash: "b", created_at: "2026-12-10T12:00:00.000Z", path: "/menu", referrer_host: "l.facebook.com" }),
      row({ visitor_hash: "a2", created_at: "2026-12-10T13:00:00.000Z", path: "/menu", referrer_host: "bean.caspa.website", device: "tablet" }),
      row({ event: "form_submit", visitor_hash: null, created_at: "2026-12-10T13:05:00.000Z" }),
      row({ event: "cta_click", created_at: "2026-12-10T13:06:00.000Z" }),
    ];
    const p = summarise(rows, from, 3, ["bean.caspa.website"]);
    expect(p.visitors).toBe(3);
    expect(p.views).toBe(4);
    expect(p.messages).toBe(1);
    expect(p.clicks).toBe(1);
    expect(p.daily).toEqual([["2026-12-09", 1], ["2026-12-10", 2], ["2026-12-11", 0]]);
    expect(p.pages[0]).toEqual({ path: "/menu", views: 3 });
    // Moving between your own pages isn't a source; the first page of the day decides.
    expect(Object.fromEntries(p.sources.map((s) => [s.name, s.visitors]))).toEqual({ Google: 1, Facebook: 1, "Typed in or bookmarked": 1 });
    expect(searchVisitors(p)).toBe(1);
    expect(p.devices).toEqual({ phone: 1, computer: 1, tablet: 1 });
  });

  it("only compares when there was something before", () => {
    expect(change(120, 100)).toBe(20);
    expect(change(80, 100)).toBe(-20);
    expect(change(5, 0)).toBeNull();
  });
});
