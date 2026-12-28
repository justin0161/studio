import { describe, expect, it } from "vitest";
import { businessKind, growthPlan, type GrowthState } from "@/lib/growth/plan";
import { appById } from "@/lib/apps/catalog";
import { staffForApp } from "@/lib/employees/staff";

const base: GrowthState = { live: false, connected: false, apps: new Set(), counts: { visitors: 0, enquiries: 0, bookings: 0, reviews: 0, quotes: 0, subscribers: 0 } };

describe("growth plan", () => {
  it("reads the type of business", () => {
    expect(businessKind("Flow Right Plumbing")).toBe("trade");
    expect(businessKind("Velvet Hair salon in Leeds")).toBe("appointments");
    expect(businessKind("The Corner Café")).toBe("food");
    expect(businessKind("Wild Rose Florist")).toBe("retail");
    expect(businessKind("Acme Consulting")).toBe("general");
  });
  it("starts with going online and picks steps for the business", () => {
    const p = growthPlan("trade", base);
    expect(p.map((s) => s.id)).toEqual(["online", "seo", "quotes", "reviews", "whatsapp", "signups"]);
    expect(p.every((s) => !s.done)).toBe(true);
    expect(growthPlan("appointments", base)[2].id).toBe("bookings");
  });
  it("ticks off real things and shows results", () => {
    const p = growthPlan("trade", { ...base, live: true, apps: new Set(["quotes"]), counts: { ...base.counts, quotes: 3, enquiries: 1 } });
    expect(p[0]).toMatchObject({ done: true, result: "1 enquiry" });
    expect(p.find((s) => s.id === "quotes")).toMatchObject({ done: true, result: "3 quotes made" });
  });
  it("only uses real apps, run by the employee who runs them", () => {
    for (const k of ["trade", "appointments", "food", "retail", "general"] as const)
      for (const s of growthPlan(k, base).filter((x) => x.app)) {
        expect(appById(s.app!), s.app!).toBeTruthy();
        expect(staffForApp(s.app!)?.id, s.app!).toBe(s.who);
      }
  });
});
