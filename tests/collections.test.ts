import { describe, expect, it } from "vitest";
import {
  cleanItem, formatMoney, jobOpen, missing, money, monthlyRepayment, normalizeItems, normalizeSaas, normalizeStore, planHref,
  propertyPrice, sortEvents, toLocalInput, toUtc, webUrl, type Item,
} from "@/lib/apps/collections";

const item = (kind: Item["kind"], data: Record<string, unknown>): Item =>
  normalizeItems([{ id: "x", kind, slug: "x", status: "published", data, created_at: "", updated_at: "" }])[0];

describe("cleaning what owners type", () => {
  it("reads prices the way people write them", () => {
    expect(money("£1,250.50")).toBe(1250.5);
    expect(money("12")).toBe(12);
    expect(money(9.999)).toBe(10);
    expect(money("-5")).toBeNull();
    expect(money("free")).toBeNull();
    expect(money("")).toBeNull();
  });

  it("only keeps real web addresses", () => {
    expect(webUrl("example.com/menu")).toBe("https://example.com/menu");
    expect(webUrl("javascript:alert(1)")).toBe("");
    expect(webUrl("not a link")).toBe("");
  });

  it("cleans a product: stock goes to its own column, a sale price must be higher, options need a name", () => {
    const r = cleanItem("product", { title: "  Mug ", price: "12.50", compareAt: "10", stock: "7", choices: ["Blue", "Blue", "Red", ""], choicesLabel: "Colour", images: ["https://x.com/a.jpg", "javascript:x", "http://x.com/b.jpg"], junk: "x" });
    expect(r.data).toEqual({ title: "Mug", price: 12.5, choices: ["Blue", "Red"], choicesLabel: "Colour", images: ["https://x.com/a.jpg"] });
    expect(r.stock).toBe(7);
    expect(cleanItem("product", { title: "Mug", price: 10, compareAt: 15 }).data.compareAt).toBe(15);
    expect(cleanItem("product", { title: "Mug", price: 10 }).stock).toBeNull();
    expect(cleanItem("product", { title: "Mug", choicesLabel: "Size" }).data.choicesLabel).toBeUndefined();
  });

  it("keeps the right price label for sales and lets", () => {
    expect(cleanItem("property", { title: "Flat", listing: "rent", price: 1200, period: "pw", qualifier: "guide" }).data).toMatchObject({ listing: "rent", period: "pw" });
    expect(cleanItem("property", { title: "Flat", listing: "rent", qualifier: "guide" }).data.qualifier).toBeUndefined();
    expect(cleanItem("property", { title: "House", listing: "sale", period: "pw", qualifier: "offers_over" }).data).toMatchObject({ qualifier: "offers_over" });
    expect(cleanItem("property", { title: "House", listing: "sale", period: "pw" }).data.period).toBeUndefined();
  });

  it("only allows directory categories the owner has set up", () => {
    expect(cleanItem("listing", { title: "Café", category: "Food" }, { categories: ["Food", "Shops"] }).data.category).toBe("Food");
    expect(cleanItem("listing", { title: "Café", category: "Spam" }, { categories: ["Food"] }).data.category).toBeUndefined();
  });

  it("says what's missing before something can go live", () => {
    expect(missing("product", cleanItem("product", { title: "Mug" }).data)).toEqual(["Price"]);
    expect(missing("property", cleanItem("property", { title: "House", listing: "sale", price: 1, location: "Leeds" }).data)).toEqual([]);
  });
});

describe("event times", () => {
  it("stores local times in UTC, including summer time, and reads them back", () => {
    expect(toUtc("2026-07-01T19:00", "Europe/London")).toBe("2026-07-01T18:00:00.000Z");
    expect(toUtc("2026-12-01T19:00", "Europe/London")).toBe("2026-12-01T19:00:00.000Z");
    expect(toUtc("2026-12-01T19:00", "America/New_York")).toBe("2026-12-02T00:00:00.000Z");
    expect(toLocalInput("2026-07-01T18:00:00.000Z", "Europe/London")).toBe("2026-07-01T19:00");
    expect(toUtc("tomorrow")).toBe("");
  });

  it("drops an end time that isn't after the start", () => {
    const r = cleanItem("event", { title: "Talk", starts: "2026-07-01T19:00", ends: "2026-07-01T18:00" }, { timezone: "Europe/London" });
    expect(r.data.ends).toBeUndefined();
    expect(r.data.rsvp).toBe(true);
  });

  it("puts upcoming events first, soonest first, and past ones after", () => {
    const now = Date.parse("2026-06-01T12:00:00Z");
    const a = item("event", { title: "Later", starts: "2026-06-20T10:00:00.000Z" });
    const b = item("event", { title: "Soon", starts: "2026-06-02T10:00:00.000Z" });
    const c = item("event", { title: "Done", starts: "2026-05-01T10:00:00.000Z" });
    const { upcoming, past } = sortEvents([a, b, c], now);
    expect(upcoming.map((x) => x.data.title)).toEqual(["Soon", "Later"]);
    expect(past.map((x) => x.data.title)).toEqual(["Done"]);
  });

  it("closes jobs after their closing day", () => {
    expect(jobOpen(item("job", { closes: "2026-06-01" }), "2026-06-01")).toBe(true);
    expect(jobOpen(item("job", { closes: "2026-06-01" }), "2026-06-02")).toBe(false);
    expect(jobOpen(item("job", {}), "2030-01-01")).toBe(true);
  });
});

describe("store and SaaS settings", () => {
  it("always leaves customers a way to pay, and drops duplicate delivery options", () => {
    const s = normalizeStore({ currency: "XXX", payments: [{ id: "invoice", on: false }], shipping: [{ name: "Post", price: "3.5" }, { name: "post", price: 1 }, { name: "" }] });
    expect(s.currency).toBe("GBP");
    expect(s.payments.filter((p) => p.on)).toHaveLength(1);
    expect(s.shipping).toEqual([{ name: "Post", price: 3.5, note: "", address: true }]);
  });

  it("highlights one plan at most and keeps plan links safe", () => {
    const s = normalizeSaas({ plans: [{ name: "A", highlight: true }, { name: "B", highlight: true, href: "javascript:alert(1)" }, { name: "" }] });
    expect(s.plans.map((p) => p.highlight)).toEqual([true, false]);
    expect(s.plans[1].href).toBe("#waitlist");
    expect(planHref("/contact")).toBe("/contact");
    expect(planHref("app.example.com/signup")).toBe("https://app.example.com/signup");
  });
});

describe("property maths and labels", () => {
  it("works out a repayment mortgage", () => {
    expect(monthlyRepayment(200000, 0, 5, 25)).toBeCloseTo(1169.18, 1);
    expect(monthlyRepayment(120000, 0, 0, 10)).toBe(1000);
    expect(monthlyRepayment(250000, 10, 4.5, 25)).toBeCloseTo(1250.62, 1);
  });

  it("labels sale and rent prices", () => {
    expect(propertyPrice(item("property", { listing: "sale", price: 350000, qualifier: "offers_over" }), "GBP")).toEqual({ main: "£350,000", label: "Offers over" });
    expect(propertyPrice(item("property", { listing: "rent", price: 1250, period: "pcm" }), "GBP")).toEqual({ main: "£1,250", label: "per month" });
    expect(formatMoney(12.5, "EUR")).toBe("€12.50");
  });
});
