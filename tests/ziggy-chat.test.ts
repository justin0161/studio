import { describe, expect, it } from "vitest";
import { applyZig, parseDay, parseZig } from "@/lib/employees/ziggy-chat";
import type { SocialPiece } from "@/lib/employees/social";

const today = "2026-12-17"; // a Thursday
const piece: SocialPiece = {
  id: "a", day: 0, format: "post", platforms: ["instagram"], idea: "x", hook: "Fresh today ✨", caption: "One. Two. Three. Four.",
  hashtags: ["a", "b", "c", "d", "e", "f", "g"], headline: "Fresh bread every single morning in Leeds town", sub: "", cta: "Visit us",
  slides: [], scenes: [], why: "", photo: 0,
};

describe("parseDay", () => {
  it("reads the ways people say a day", () => {
    expect(parseDay("tomorrow", today)).toBe("2026-12-18");
    expect(parseDay("move it to friday", today)).toBe("2026-12-18");
    expect(parseDay("next monday", today)).toBe("2026-12-28");
    expect(parseDay("thursday", today)).toBe("2026-12-24");
    expect(parseDay("in 3 days", today)).toBe("2026-12-20");
    expect(parseDay("25th dec", today)).toBe("2026-12-25");
    expect(parseDay("jan 2", today)).toBe("2027-01-02");
    expect(parseDay("1 december", today)).toBe("2027-12-01");
    expect(parseDay("2027-01-05", today)).toBe("2027-01-05");
    expect(parseDay("make it shorter", today)).toBeNull();
  });
});

describe("parseZig", () => {
  const post = (s: string) => parseZig(s, { today, post: true });
  it("understands changes to a post", () => {
    expect(post('Change the headline to "Hot cross buns are back"')).toEqual({ k: "words", field: "headline", value: "Hot cross buns are back" });
    expect(post("button: Book now")).toEqual({ k: "words", field: "cta", value: "Book now" });
    expect(post("move it to tomorrow")).toEqual({ k: "move", date: "2026-12-18" });
    expect(post("another design")).toEqual({ k: "design" });
    expect(post("use the bold design")).toEqual({ k: "design", to: 2 });
    expect(post("try a different photo")).toEqual({ k: "photo" });
    expect(post("make it shorter")).toEqual({ k: "shorter" });
    expect(post("no emojis please")).toEqual({ k: "emoji", on: false });
    expect(post("add #leeds and #bakery")).toEqual({ k: "hashtags", op: "add", tags: ["leeds", "bakery"] });
    expect(post("looks good")).toEqual({ k: "approve" });
    expect(post("undo")).toEqual({ k: "undo" });
    expect(post("delete this post")).toEqual({ k: "remove" });
    expect(post("make the caption funnier")).toEqual({ k: "rewrite", ask: "make the caption funnier" });
  });
  it("understands the studio", () => {
    const s = (x: string) => parseZig(x, { today, post: false });
    expect(s("plan my week")).toEqual({ k: "week" });
    expect(s("make a post about our Christmas opening hours")).toEqual({ k: "post", topic: "our Christmas opening hours" });
    expect(s("what's next?")).toEqual({ k: "next" });
    expect(s("show the calendar")).toEqual({ k: "calendar" });
    expect(s("hello there").k).toBe("unknown");
  });
});

describe("applyZig", () => {
  it("makes simple changes", () => {
    expect(applyZig(piece, { k: "shorter" }, { photos: 3 }).piece).toMatchObject({ caption: "One. Two.", headline: "Fresh bread every single morning in Leeds" });
    expect(applyZig(piece, { k: "emoji", on: false }, { photos: 3 }).piece?.hook).toBe("Fresh today");
    expect(applyZig(piece, { k: "emoji", on: true }, { photos: 3 }).piece).toBeNull();
    expect(applyZig(piece, { k: "hashtags", op: "fewer" }, { photos: 3 }).piece?.hashtags).toHaveLength(5);
    expect(applyZig(piece, { k: "design" }, { photos: 3 }).piece?.design).toBe(1);
    expect(applyZig(piece, { k: "photo" }, { photos: 3 }).piece?.photo).toBe(1);
    expect(applyZig(piece, { k: "photo" }, { photos: 1 }).piece).toBeNull();
    expect(applyZig(piece, { k: "approve" }, { photos: 1 }).piece?.status).toBe("approved");
    expect(applyZig(piece, { k: "words", field: "headline", value: "Hi" }, { photos: 1 }).piece?.headline).toBe("Hi");
  });
});
