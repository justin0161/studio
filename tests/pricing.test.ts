import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { FEATURED_PLAN, PLAN_FEATURES, planFeatures, planPrice, usd, yearlyNote } from "@/lib/pricing";
import { APPS, appIncluded, appLevel, appPlanName, appPrice } from "@/lib/apps/catalog";

describe("pricing", () => {
  it("shows prices in US dollars", () => {
    expect(usd(1900)).toBe("$19");
    expect(usd(14900)).toBe("$149");
    expect(usd(0)).toBe("$0");
    expect(planPrice({ id: "enterprise", price_pennies: 0, custom_pricing: true })).toBe("Custom");
  });

  it("shows the monthly cost of yearly billing", () => {
    expect(yearlyNote({ id: "starter", price_pennies: 1900, price_yearly_pennies: 18000 })).toBe("or $15/mo billed yearly");
    expect(yearlyNote({ id: "business", price_pennies: 3900, price_yearly_pennies: 38400 })).toBe("or $32/mo billed yearly");
    expect(yearlyNote({ id: "free", price_pennies: 0, price_yearly_pennies: null })).toBeNull();
    expect(yearlyNote({ id: "enterprise", price_pennies: 0, custom_pricing: true, price_yearly_pennies: 100 })).toBeNull();
  });

  it("has features for every plan, and highlights a real one", () => {
    for (const id of ["free", "starter", "business", "agency", "enterprise", "pro"]) expect(PLAN_FEATURES[id]?.length).toBeGreaterThan(2);
    expect(PLAN_FEATURES[FEATURED_PLAN]).toBeDefined();
  });

  it("only flags features as ready when they are built", () => {
    const soon = new Set(Object.values(PLAN_FEATURES).flat().filter((f) => f.soon).map((f) => f.text));
    // Custom domains, teams, white-label and per-site add-ons aren't built yet.
    for (const t of soon) expect(t).toMatch(/domain|team|White-label|handover|Extra websites/i);
    for (const f of Object.values(PLAN_FEATURES).flat()) if (/domain|team member|White-label/i.test(f.text) && !/Caspa Studio address/.test(f.text)) expect(f.soon, f.text).toBe(true);
  });

  it("falls back to the database list for unknown plans", () => {
    expect(planFeatures({ id: "other", price_pennies: 100, features: ["A", "B"] })).toEqual([{ text: "A" }, { text: "B" }]);
  });
});

describe("apps by plan", () => {
  it("matches the database's app levels", () => {
    const sql = readFileSync("supabase/migrations/20261209000001_pricing_v3.sql", "utf8");
    const level0 = sql.match(/when p_app in \(([^)]+)\) then 0/)![1];
    const level1 = sql.match(/when p_app in \(([^)]+)\) then 1/)![1];
    for (const app of APPS) {
      const want = level0.includes(`'${app.id}'`) ? 0 : level1.includes(`'${app.id}'`) ? 1 : 2;
      expect(appLevel(app.id), app.id).toBe(want);
    }
  });

  it("includes apps from the right plan up", () => {
    expect(appIncluded({ app_level: 0 }, "qr")).toBe(true);
    expect(appIncluded({ app_level: 0 }, "seo")).toBe(false);
    expect(appIncluded({ app_level: 1 }, "seo")).toBe(true);
    expect(appIncluded({ app_level: 1 }, "store")).toBe(false);
    expect(appIncluded({ app_level: 2 }, "store")).toBe(true);
    expect(appPlanName("bookings")).toBe("Business");
    expect(appPrice("contacts")).toBe("Free");
  });
});
