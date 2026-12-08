import { describe, expect, it } from "vitest";
import { PLAN_FEATURES, planFeatures, planPrice, usd } from "@/lib/pricing";

describe("pricing", () => {
  it("shows prices in US dollars", () => {
    expect(usd(9900)).toBe("$99");
    expect(usd(29900)).toBe("$299");
    expect(usd(0)).toBe("$0");
    expect(planPrice({ id: "enterprise", price_pennies: 0, custom_pricing: true })).toBe("Custom");
  });

  it("lists the agreed features for each plan", () => {
    expect(PLAN_FEATURES.free.map((f) => f.text)).toEqual(["1 website", "AI website builder", "Website editor", "Caspa branding"]);
    expect(PLAN_FEATURES.pro.map((f) => f.text)).toEqual(["5 websites", "Custom domains", "Website hosting", "Remove Caspa branding"]);
    expect(PLAN_FEATURES.agency.map((f) => f.text)).toEqual(["30 websites", "Custom domains", "Website hosting", "White-label branding", "Client management"]);
    expect(PLAN_FEATURES.enterprise.map((f) => f.text)).toEqual(["Custom website limits", "Unlimited team members", "Dedicated support", "Custom solutions"]);
  });

  it("flags features that aren't built yet", () => {
    const soon = Object.values(PLAN_FEATURES).flat().filter((f) => f.soon).map((f) => f.text);
    expect(new Set(soon)).toEqual(new Set(["Custom domains", "White-label branding", "Client management", "Unlimited team members"]));
  });

  it("falls back to the database list for unknown plans", () => {
    expect(planFeatures({ id: "other", price_pennies: 100, features: ["A", "B"] })).toEqual([{ text: "A" }, { text: "B" }]);
  });
});
