import { describe, expect, it } from "vitest";
import { bookingDays, calendarForDot, cleanOverride, hoursWithToday, monthGrid, overrideMap, planFor, shiftMonth, shortDate, upcomingChanges, weekdayIndex } from "@/lib/calendar";
import { bookableDates, defaultBookings, freeSlots, zonedTime } from "@/lib/apps/bookings";
import { DEFAULT_RECEPTION } from "@/lib/employees/reception";

const weekly = DEFAULT_RECEPTION.hours; // Mon to Fri 09:00 to 17:30

describe("cleanOverride", () => {
  it("keeps a valid change", () => {
    expect(cleanOverride({ day: "2026-12-25", status: "closed", note: "  Christmas   Day " })).toEqual({ day: "2026-12-25", status: "closed", from: "09:00", to: "17:00", note: "Christmas Day" });
  });
  it("reads database column names", () => {
    expect(cleanOverride({ day: "2026-12-24", status: "open", from_time: "10:00", to_time: "13:00", note: "" })).toMatchObject({ from: "10:00", to: "13:00" });
  });
  it("rejects bad days and statuses", () => {
    expect(cleanOverride({ day: "2026-13-40", status: "closed" })).toBeNull();
    expect(cleanOverride({ day: "25/12/2026", status: "closed" })).toBeNull();
    expect(cleanOverride({ day: "2026-12-25", status: "holiday" })).toBeNull();
    expect(cleanOverride(null)).toBeNull();
  });
  it("fixes a closing time before the opening time and trims long notes", () => {
    const o = cleanOverride({ day: "2026-12-24", status: "open", from: "14:00", to: "10:00", note: "x".repeat(500) })!;
    expect(o.to).toBe("15:00");
    expect(o.note).toHaveLength(200);
  });
});

describe("planFor", () => {
  const overrides = overrideMap([
    { day: "2026-12-25", status: "closed", note: "Christmas Day" },
    { day: "2026-12-24", status: "open", from_time: "09:00", to_time: "13:00" },
    { day: "2026-12-23", status: "busy" },
    { day: "2026-12-27", status: "open", from: "10:00", to: "14:00" }, // a Sunday
  ]);
  it("uses the usual hours when nothing changed", () => {
    expect(planFor("2026-12-21", weekly, overrides)).toMatchObject({ kind: "usual", open: true, from: "09:00", to: "17:30" });
    expect(planFor("2026-12-26", weekly, overrides)).toMatchObject({ kind: "usual-closed", open: false });
  });
  it("applies each kind of change", () => {
    expect(planFor("2026-12-25", weekly, overrides)).toMatchObject({ kind: "closed", open: false, note: "Christmas Day" });
    expect(planFor("2026-12-24", weekly, overrides)).toMatchObject({ kind: "special", open: true, to: "13:00" });
    expect(planFor("2026-12-23", weekly, overrides)).toMatchObject({ kind: "busy", open: false });
    expect(planFor("2026-12-27", weekly, overrides)).toMatchObject({ kind: "special", open: true, from: "10:00" });
  });
  it("tells Dot about the changes, in date order", () => {
    const lines = upcomingChanges("2026-12-23", weekly, overrides);
    expect(lines).toEqual([
      "Fully booked today, Wed 23 Dec, no new appointments",
      "Special hours tomorrow, Thu 24 Dec: 09:00 to 13:00",
      "Closed Fri 25 Dec (Christmas Day)",
      "Special hours Sun 27 Dec: 10:00 to 14:00",
    ]);
    expect(calendarForDot("2026-12-23", weekly, overrides)).toContain("- Closed Fri 25 Dec (Christmas Day)");
    expect(calendarForDot("2027-03-01", weekly, overrides)).toBe("");
  });
  it("puts today's change into the weekly hours", () => {
    const h = hoursWithToday(weekly, "2026-12-25", overrides);
    expect(h[4]).toMatchObject({ open: false });
    expect(hoursWithToday(weekly, "2026-12-21", overrides)).toBe(weekly);
  });
});

describe("month grid", () => {
  it("starts on a Monday and covers the month", () => {
    const g = monthGrid("2026-12");
    expect(g).toHaveLength(42);
    expect(g[0]).toBe("2026-11-30");
    expect(weekdayIndex(g[0])).toBe(0);
    expect(g).toContain("2026-12-31");
  });
  it("moves between months and years", () => {
    expect(shiftMonth("2026-12", 1)).toBe("2027-01");
    expect(shiftMonth("2026-01", -1)).toBe("2025-12");
    expect(shortDate("2027-01-01")).toBe("Fri 1 Jan");
  });
});

describe("the website's booking form keeps to the calendar", () => {
  const s = { ...defaultBookings(), noticeHours: 0, daysAhead: 30 };
  const now = Date.parse("2026-12-20T08:00:00Z"); // a Sunday
  const days = bookingDays(overrideMap([
    { day: "2026-12-22", status: "closed" },
    { day: "2026-12-23", status: "busy" },
    { day: "2026-12-24", status: "open", from: "10:00", to: "12:00" },
    { day: "2026-12-27", status: "open", from: "10:00", to: "12:00" },
  ]));
  const withDays = { ...s, days };
  it("never offers closed or busy days, and adds special open days", () => {
    const dates = bookableDates(withDays, now);
    expect(dates).not.toContain("2026-12-22");
    expect(dates).not.toContain("2026-12-23");
    expect(dates).toContain("2026-12-24");
    expect(dates).toContain("2026-12-27");
    expect(bookableDates(s, now)).toContain("2026-12-22");
  });
  it("offers only times inside special hours", () => {
    const slots = freeSlots(withDays, "2026-12-24", 60, [], now).map((x) => x.time);
    expect(slots).toEqual(["10:00", "10:30", "11:00"]);
    expect(freeSlots(withDays, "2026-12-22", 60, [], now)).toEqual([]);
    expect(freeSlots(withDays, "2026-12-24", 60, [], now)[0].at).toBe(zonedTime("2026-12-24", "10:00", "Europe/London"));
  });
});
