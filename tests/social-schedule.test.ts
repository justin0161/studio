import { describe, expect, it } from "vitest";
import { dueTimes, isTimeZone, keepPosted, planDate, postText, retryAt, wantsAutoPost, zonedMoment } from "@/lib/social/schedule";
import type { SocialPiece, SocialPlan } from "@/lib/employees/social";

const A = "11111111-1111-4111-8111-111111111111", B = "22222222-2222-4222-8222-222222222222";
const piece = (o: Partial<SocialPiece>): SocialPiece => ({
  id: "p1", day: 0, format: "post", platforms: ["instagram"], idea: "", hook: "", caption: "Fresh bread", hashtags: ["bakery"], headline: "", sub: "", cta: "", slides: [], scenes: [], why: "", photo: 0, ...o,
});
const plan = (pieces: SocialPiece[]): SocialPlan => ({ v: 2, title: "t", summary: "", pieces, sources: [] });

describe("posting at the owner's local time", () => {
  it("checks time zones", () => {
    expect(isTimeZone("Europe/London")).toBe(true);
    expect(isTimeZone("America/Argentina/Buenos_Aires")).toBe(true);
    expect(isTimeZone("Mars/Base")).toBe(false);
    expect(isTimeZone("'; drop")).toBe(false);
    expect(isTimeZone(5)).toBe(false);
  });
  it("turns local times into exact moments, across clock changes", () => {
    expect(zonedMoment("2026-01-15", "18:30", "Europe/London").toISOString()).toBe("2026-01-15T18:30:00.000Z");
    expect(zonedMoment("2026-07-15", "18:30", "Europe/London").toISOString()).toBe("2026-07-15T17:30:00.000Z");
    expect(zonedMoment("2026-07-15", "09:00", "America/New_York").toISOString()).toBe("2026-07-15T13:00:00.000Z");
    expect(zonedMoment("2026-03-29", "12:00", "Europe/London").toISOString()).toBe("2026-03-29T11:00:00.000Z");
    expect(zonedMoment("2026-07-15", "09:00", "Asia/Tokyo").toISOString()).toBe("2026-07-15T00:00:00.000Z");
  });
  it("counts plan days in the owner's time zone", () => {
    // Made at 23:30 UTC on the 1st, which is already the 2nd in Tokyo.
    expect(planDate("2026-07-01T23:30:00Z", 0, "Asia/Tokyo")).toBe("2026-07-02");
    expect(planDate("2026-07-01T23:30:00Z", 0, "Europe/London")).toBe("2026-07-02");
    expect(planDate("2026-07-01T22:30:00Z", 3, "America/New_York")).toBe("2026-07-04");
  });
  it("only queues approved posts for accounts, not already posted everywhere", () => {
    expect(wantsAutoPost(piece({ status: "approved", accounts: [A] }))).toBe(true);
    expect(wantsAutoPost(piece({ accounts: [A] }))).toBe(false);
    expect(wantsAutoPost(piece({ status: "approved" }))).toBe(false);
    expect(wantsAutoPost(piece({ status: "approved", accounts: [A], published: [{ account: A, url: "https://x.com/1", at: "2026-01-01T00:00:00Z" }] }))).toBe(false);
    expect(wantsAutoPost(piece({ status: "approved", accounts: [A, B], published: [{ account: A, url: "https://x.com/1", at: "2026-01-01T00:00:00Z" }] }))).toBe(true);
    const due = dueTimes(plan([piece({ id: "a1", day: 2, time: "08:15", status: "approved", accounts: [A] }), piece({ id: "a2" })]), "2026-01-10T10:00:00Z", "Europe/London");
    expect(due).toEqual([{ piece_id: "a1", due_at: "2026-01-12T08:15:00.000Z" }]);
  });
  it("never forgets what Ziggy already posted", () => {
    const posted = piece({ status: "posted", postedAt: "2026-01-02T00:00:00Z", accounts: [A], published: [{ account: A, url: "https://x.com/1", at: "2026-01-02T00:00:00Z" }] });
    const stale = piece({ status: "approved", accounts: [A], caption: "Edited" });
    const out = keepPosted(plan([posted]), plan([stale]));
    expect(out.pieces[0].status).toBe("posted");
    expect(out.pieces[0].published).toHaveLength(1);
    expect(out.pieces[0].caption).toBe("Edited");
    expect(keepPosted(null, plan([stale])).pieces[0].status).toBe("approved");
  });
  it("picks the words for each platform and when to retry", () => {
    expect(postText(piece({}), "instagram")).toBe("Fresh bread\n\n#bakery");
    expect(postText(piece({ caption: "Fresh #bakery" }), "x")).toBe("Fresh #bakery");
    expect(postText(piece({ versions: { x: "Short one" } }), "x")).toBe("Short one");
    const now = new Date("2026-01-01T00:00:00Z");
    expect(retryAt(now, 1)).toBe("2026-01-01T00:10:00.000Z");
    expect(retryAt(now, 2)).toBe("2026-01-01T00:30:00.000Z");
  });
});
