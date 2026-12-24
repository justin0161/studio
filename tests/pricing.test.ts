import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { FEATURED_PLAN, PLAN_FEATURES, planFeatures, freeMonths, planPrice, gbp, yearlyNote } from "@/lib/pricing";
import { APPS, appIncluded, appLevel, appPlanName, appPrice } from "@/lib/apps/catalog";

describe("pricing", () => {
  it("shows prices in pounds", () => {
    expect(gbp(1200)).toBe("£12");
    expect(gbp(2900)).toBe("£29");
    expect(gbp(0)).toBe("£0");
    expect(planPrice({ id: "enterprise", price_pennies: 0, custom_pricing: true })).toBe("Custom");
  });

  it("shows the yearly price and the months saved", () => {
    expect(yearlyNote({ id: "starter", price_pennies: 2900, price_yearly_pennies: 29000 })).toBe("or £290 a year (2 months free)");
    expect(yearlyNote({ id: "business", price_pennies: 9900, price_yearly_pennies: 99000 })).toBe("or £990 a year (2 months free)");
    expect(yearlyNote({ id: "x", price_pennies: 1000, price_yearly_pennies: 11000 })).toBe("or £110 a year (1 month free)");
    expect(yearlyNote({ id: "x", price_pennies: 1000, price_yearly_pennies: 12000 })).toBe("or £120 a year");
    expect(freeMonths({ id: "business", price_pennies: 9900, price_yearly_pennies: 99000 })).toBe(2);
    expect(yearlyNote({ id: "free", price_pennies: 0, price_yearly_pennies: null })).toBeNull();
    expect(yearlyNote({ id: "enterprise", price_pennies: 0, custom_pricing: true, price_yearly_pennies: 100 })).toBeNull();
  });

  it("has features for every plan, and highlights a real one", () => {
    for (const id of ["free", "starter", "business", "agency", "enterprise", "pro"]) expect(PLAN_FEATURES[id]?.length).toBeGreaterThan(2);
    expect(PLAN_FEATURES[FEATURED_PLAN]).toBeDefined();
  });

  it("sells three simple plans in pounds", () => {
    const sql = readFileSync("supabase/migrations/20261224000002_pricing_gbp.sql", "utf8");
    expect(sql).toMatch(/price_pennies = 1200, price_yearly_pennies = 12000, currency = 'gbp'[\s\S]*where id = 'starter'/);
    expect(sql).toMatch(/price_pennies = 2900, price_yearly_pennies = 29000, currency = 'gbp'[\s\S]*where id = 'business'/);
    expect(sql).toMatch(/set active = false[\s\S]*'agency', 'enterprise'/);
  });

  it("only flags features as ready when they are built", () => {
    const soon = new Set(Object.values(PLAN_FEATURES).flat().filter((f) => f.soon).map((f) => f.text));
    // Custom domains, teams, white-label and per-site add-ons aren't built yet.
    for (const t of soon) expect(t).toMatch(/domain|team|White-label|handover|Extra websites/i);
    for (const f of Object.values(PLAN_FEATURES).flat()) if (/domain|team member|White-label/i.test(f.text) && !/Maxxe address/.test(f.text)) expect(f.soon, f.text).toBe(true);
  });

  it("falls back to the database list for unknown plans", () => {
    expect(planFeatures({ id: "other", price_pennies: 100, features: ["A", "B"] })).toEqual([{ text: "A" }, { text: "B" }]);
  });
});

describe("apps by plan", () => {
  it("matches the database's app levels", () => {
    // For now every app is free on every plan; the parked Online Store can't be installed.
    const sql = readFileSync("supabase/migrations/20261211000001_all_apps_free.sql", "utf8");
    expect(sql).toMatch(/when p_app = 'store' then 99 else 0/);
    for (const app of APPS) expect(appLevel(app.id), app.id).toBe(0);
    expect(appLevel("store")).toBe(99);
  });

  it("includes every app on the free plan, and never the parked store", () => {
    for (const app of APPS) expect(appIncluded({ app_level: 0 }, app.id), app.id).toBe(true);
    expect(appIncluded({ app_level: 2 }, "store")).toBe(false);
    expect(APPS.some((a) => a.id === "store")).toBe(false);
    expect(appPlanName("bookings")).toBe("Free");
    expect(appPrice("contacts")).toBe("Free");
  });
});
