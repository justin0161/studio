import { describe, expect, it } from "vitest";
import { FEEDBACK_KINDS, REFERRAL_RE, fmtPoints } from "@/lib/points";
import { ARTICLES, pageHelp, searchGuide } from "@/lib/help/guide";
import { POINTS_ON } from "@/lib/features";

describe("Work Office Points", () => {
  it("accepts only well-formed referral codes", () => {
    expect(REFERRAL_RE.test("abcdefgh")).toBe(true);
    expect(REFERRAL_RE.test("ab")).toBe(false);
    expect(REFERRAL_RE.test("ABCDEFGH")).toBe(false);
    expect(REFERRAL_RE.test("abc'; drop")).toBe(false);
  });

  it("formats point totals", () => {
    expect(fmtPoints(1200)).toBe("1,200");
  });

  it("has the feedback kinds the database allows", () => {
    expect(Object.keys(FEEDBACK_KINDS).sort()).toEqual(["idea", "love", "other", "problem"]);
  });

  it("Morgan explains points only while they're switched on", () => {
    if (POINTS_ON) expect(searchGuide("how do caspa points work")[0]?.id).toBe("points");
    else expect(ARTICLES.some((x) => x.id === "points")).toBe(false);
    expect(pageHelp("/app/rewards")).toBeTruthy();
  });
});
