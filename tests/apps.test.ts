import { describe, expect, it } from "vitest";
import { addDays, bookableDates, dateIn, dayOf, freeSlots, normalizeBookings, zonedTime } from "@/lib/apps/bookings";
import { normalizeAutomations, normalizeRule, RECIPES, webhookAllowed, webhookService } from "@/lib/apps/automations";
import { cleanTag, isStage, toCsv } from "@/lib/apps/contacts";
import { normalizeReviews, normalizeSummary } from "@/lib/apps/reviews";
import { normalizeSignups } from "@/lib/apps/signups";

describe("bookings: time zones", () => {
  it("turns a wall-clock time into the right moment, either side of the clocks changing", () => {
    expect(new Date(zonedTime("2026-12-07", "09:00", "Europe/London")).toISOString()).toBe("2026-12-07T09:00:00.000Z");
    expect(new Date(zonedTime("2026-07-06", "09:00", "Europe/London")).toISOString()).toBe("2026-07-06T08:00:00.000Z");
    expect(new Date(zonedTime("2026-07-06", "09:00", "America/New_York")).toISOString()).toBe("2026-07-06T13:00:00.000Z");
    expect(new Date(zonedTime("2026-01-05", "09:00", "Australia/Sydney")).toISOString()).toBe("2026-01-04T22:00:00.000Z");
    // the day the UK clocks go forward (29 March 2026)
    expect(new Date(zonedTime("2026-03-29", "10:00", "Europe/London")).toISOString()).toBe("2026-03-29T09:00:00.000Z");
  });

  it("knows the local date and weekday", () => {
    expect(dateIn(Date.parse("2026-12-04T23:30:00Z"), "Europe/London")).toBe("2026-12-04");
    expect(dateIn(Date.parse("2026-12-04T23:30:00Z"), "Asia/Tokyo")).toBe("2026-12-05");
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
    expect(dayOf("2026-12-04")).toBe("fri");
  });
});

describe("bookings: free slots", () => {
  const s = normalizeBookings({
    services: [{ name: "Cut", minutes: 60, price: "" }],
    hours: { mon: { open: true, from: "09:00", to: "12:00" }, sun: { open: false, from: "09:00", to: "17:00" } },
    interval: 30, noticeHours: 2, daysAhead: 14, timezone: "Europe/London",
  });
  const now = Date.parse("2026-12-06T12:00:00Z"); // Sunday

  it("offers every interval that fits inside opening hours", () => {
    expect(freeSlots(s, "2026-12-07", 60, [], now).map((x) => x.time)).toEqual(["09:00", "09:30", "10:00", "10:30", "11:00"]);
  });

  it("skips times that overlap an existing booking", () => {
    const busy = [{ start: Date.parse("2026-12-07T10:00:00Z"), end: Date.parse("2026-12-07T11:00:00Z") }];
    expect(freeSlots(s, "2026-12-07", 60, busy, now).map((x) => x.time)).toEqual(["09:00", "11:00"]);
  });

  it("respects the notice period, closed days and bad dates", () => {
    const soon = Date.parse("2026-12-07T08:00:00Z");
    expect(freeSlots(s, "2026-12-07", 60, [], soon).map((x) => x.time)).toEqual(["10:00", "10:30", "11:00"]);
    expect(freeSlots(s, "2026-12-06", 60, [], now)).toEqual([]);
    expect(freeSlots(s, "next week", 60, [], now)).toEqual([]);
    expect(bookableDates(s, now)).not.toContain("2026-12-06");
  });

  it("cleans up settings it doesn't trust", () => {
    const n = normalizeBookings({ interval: -5, timezone: "Mars/Olympus", services: "nope", daysAhead: 9999 });
    expect(n.interval).toBeGreaterThan(0);
    expect(n.timezone).not.toBe("Mars/Olympus");
    expect(Array.isArray(n.services)).toBe(true);
    expect(n.daysAhead).toBeLessThanOrEqual(365);
  });
});

describe("automations", () => {
  it("only allows webhooks for known automation services over HTTPS", () => {
    expect(webhookAllowed("https://hooks.slack.com/services/T000/B000/XXXX")).toBe(true);
    expect(webhookAllowed("https://discord.com/api/webhooks/1/abc")).toBe(true);
    expect(webhookAllowed("https://hooks.zapier.com/hooks/catch/1/abc/")).toBe(true);
    expect(webhookAllowed("https://hook.eu1.make.com/abc")).toBe(true);
    expect(webhookAllowed("http://hooks.slack.com/services/T000/B000/XXXX")).toBe(false);
    expect(webhookAllowed("https://hooks.slack.com.evil.example/services/x")).toBe(false);
    expect(webhookAllowed("https://evil.example/?u=https://hooks.slack.com/services/x")).toBe(false);
    expect(webhookAllowed("https://169.254.169.254/latest/meta-data")).toBe(false);
    expect(webhookAllowed("https://localhost/hooks")).toBe(false);
    expect(webhookAllowed("https://hooks.zapier.com/hooks/" + "a".repeat(600))).toBe(false);
    expect(webhookService("https://hooks.slack.com/services/x")).toBe("Slack");
  });

  it("drops rules and actions that don't make sense", () => {
    expect(normalizeRule({ trigger: "explode", actions: [] })).toBeNull();
    const r = normalizeRule({ name: "x", trigger: "review", actions: [{ type: "confirm_booking", value: "" }, { type: "approve_review", value: "" }, { type: "webhook", value: "https://evil.example" }] });
    expect(r?.actions.map((a) => a.type)).toEqual(["approve_review"]);
    expect(normalizeAutomations({ rules: "nope" }).rules).toEqual([]);
  });

  it("every recipe is a valid rule", () => {
    for (const rc of RECIPES) {
      const r = normalizeRule({ ...rc.rule, id: "abc", enabled: true });
      expect(r, rc.id).not.toBeNull();
      expect(r!.trigger).toBe(rc.rule.trigger);
    }
  });
});

describe("contacts, reviews and signups", () => {
  it("exports CSV that spreadsheets can't run as formulas", () => {
    expect(toCsv([["Name", "Note"], ['Ann "A"', "=HYPERLINK(\"x\")"], [null, "+44 1225"]]))
      .toBe('"Name","Note"\r\n"Ann ""A""","\'=HYPERLINK(""x"")"\r\n"","\'+44 1225"');
  });

  it("tidies tags and checks stages", () => {
    expect(cleanTag("  big   spender ")).toBe("big spender");
    expect(cleanTag("x".repeat(80))).toHaveLength(40);
    expect(isStage("vip")).toBe(true);
    expect(isStage("admin")).toBe(false);
  });

  it("normalises review and signup settings", () => {
    expect(normalizeReviews({ autoApprove: "everything", position: "top" })).toMatchObject({ autoApprove: "none", position: "left" });
    expect(normalizeSummary(null)).toEqual({ count: 0, average: null, items: [] });
    const s = normalizeSignups({ style: "fullscreen", delay: -3 });
    expect(s.style).toBe("popup");
    expect(s.delay).toBeGreaterThanOrEqual(0);
  });
});
