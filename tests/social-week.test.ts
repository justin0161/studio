import { describe, expect, it } from "vitest";
import { checkPlan, planDay, remixPrompt, weekStart, type SocialPiece } from "@/lib/employees/social";
import { calendarItems, monthGrid, needsNewWeek, nextUp, pieceDate, type PlanRow } from "@/lib/employees/social-calendar";
import { OWNER_VIDEO, mediaKit, type BrandKit } from "@/lib/employees/social";
import { generateDemoSite } from "@/lib/site/demo-generator";
import { factsFromDoc } from "@/lib/employees/work";

const piece = (id: string, day: number, extra: Partial<SocialPiece> = {}): SocialPiece => ({
  id, day, format: "post", platforms: ["instagram"], idea: "Idea", hook: "Hook", caption: "Caption", hashtags: [], headline: "Headline",
  sub: "", cta: "", slides: [], scenes: [], why: "", photo: 0, ...extra,
});

describe("Ziggy's week", () => {
  it("counts plan days from the day it was made", () => {
    const base = new Date(2026, 11, 14, 18, 30).toISOString();
    expect(planDay(base, new Date(2026, 11, 14, 9))).toBe(0);
    expect(planDay(base, new Date(2026, 11, 17, 23))).toBe(3);
    expect(planDay(base, new Date(2026, 11, 13))).toBe(-1);
  });

  it("finds Monday", () => {
    expect(weekStart(new Date(2026, 11, 17, 15)).getDate()).toBe(14);
    expect(weekStart(new Date(2026, 11, 20, 15)).getDate()).toBe(14);
    expect(weekStart(new Date(2026, 11, 14, 0, 1)).getDate()).toBe(14);
  });

  it("puts every plan on one calendar and picks what to post", () => {
    const base = new Date(2026, 11, 14, 10).toISOString();
    const row: PlanRow = { id: "w1", base, live: false, plan: { v: 2, title: "W", summary: "", sources: [], pieces: [piece("a", 0), piece("b", 2), piece("c", 4)] } };
    let items = calendarItems([row]);
    expect(items.map((x) => x.date)).toEqual(["2026-12-14", "2026-12-16", "2026-12-18"]);
    expect(nextUp(items, "2026-12-16")).toMatchObject({ item: { piece: { id: "b" } }, when: "today" });
    row.plan.pieces[1] = { ...row.plan.pieces[1], status: "posted" };
    items = calendarItems([row]);
    expect(nextUp(items, "2026-12-16")).toMatchObject({ item: { piece: { id: "c" } }, when: "next" });
    row.plan.pieces[2] = { ...row.plan.pieces[2], status: "posted" };
    expect(nextUp(calendarItems([row]), "2026-12-16")).toMatchObject({ item: { piece: { id: "a" } }, when: "late" });
  });

  it("lets a fresh week replace the old week's unposted posts, but keeps posted ones and single posts", () => {
    const old: PlanRow = { id: "old", base: new Date(2026, 11, 14, 9).toISOString(), live: false, plan: { v: 2, title: "Old", summary: "", sources: [], pieces: [piece("o0", 0, { status: "posted" }), piece("o2", 2, { headline: "Old two" }), piece("o3", 3, { headline: "Old three" })] } };
    const one: PlanRow = { id: "one", base: new Date(2026, 11, 15, 9).toISOString(), live: false, plan: { v: 2, title: "One", summary: "", sources: [], pieces: [piece("s", 3, { headline: "Single" })] } };
    const fresh: PlanRow = { id: "new", base: new Date(2026, 11, 16, 9).toISOString(), live: false, plan: { v: 2, title: "New", summary: "", sources: [], pieces: [piece("n0", 0, { headline: "New zero" }), piece("n1", 1, { headline: "New one" })] } };
    const ids = calendarItems([old, one, fresh]).map((x) => x.piece.id);
    expect(ids).toContain("o0");
    expect(ids).toContain("s");
    expect(ids).not.toContain("o2");
    expect(ids).not.toContain("o3");
    expect(ids).toContain("n0");
  });

  it("knows when a new week is needed", () => {
    const row: PlanRow = { id: "w", base: new Date(2026, 11, 10, 9).toISOString(), live: false, plan: { v: 2, title: "W", summary: "", sources: [], pieces: [piece("a", 0), piece("b", 6)] } };
    expect(needsNewWeek([], "2026-12-17")).toBe(true);
    expect(needsNewWeek([row], pieceDate(row.base, 6))).toBe(false);
    expect(needsNewWeek([row], "2026-12-17")).toBe(true);
  });

  it("lays out a month from Monday", () => {
    const g = monthGrid(2026, 11); // December 2026 starts on a Tuesday
    expect(g[0][0]).toBe("2026-11-30");
    expect(g.every((w) => w.length === 7)).toBe(true);
    expect(g.flat()).toContain("2026-12-31");
  });

  it("uses only the owner's photos when they choose their own", () => {
    const kit = { photos: ["https://a/site1.jpg", "https://a/site2.jpg", "https://a/mine.jpg"], notes: ["", "", "my shop"], owned: 1 } as unknown as BrandKit;
    expect(mediaKit(kit, "mine").photos).toEqual(["https://a/mine.jpg"]);
    expect(mediaKit(kit, "mine").notes).toEqual(["my shop"]);
    expect(mediaKit(kit, "ziggy")).toBe(kit);
  });

  it("only keeps the owner's own videos from Ziggy's storage", () => {
    expect(OWNER_VIDEO.test("https://abc.supabase.co/storage/v1/object/public/social-videos/ws/site/social/1234.mp4")).toBe(true);
    expect(OWNER_VIDEO.test("https://evil.example/video.mp4")).toBe(false);
    const plan = checkPlan({ title: "W", pieces: [{ ...piece("a", 0), format: "reel", video: "https://abc.supabase.co/storage/v1/object/public/social-videos/ws/site/social/1234.mp4" }, { ...piece("b", 1), video: "https://evil.example/x.mp4" }] }, 2, true)!;
    expect(plan.pieces[0].video).toContain("social-videos");
    expect(plan.pieces[1].video).toBeUndefined();
  });

  it("keeps the owner's design choice only when the owner saves", () => {
    const raw = { title: "Week", summary: "", pieces: [{ ...piece("a", 0), design: 2, status: "posted" }, { ...piece("b", 1), design: 7 }] };
    const saved = checkPlan(raw, 3, true)!;
    expect(saved.pieces[0].design).toBe(2);
    expect(saved.pieces[1].design).toBeUndefined();
    expect(checkPlan(raw, 3)!.pieces[0].design).toBeUndefined();
  });

  it("doesn't send the design choice to the AI", () => {
    const facts = factsFromDoc(generateDemoSite({ prompt: "A friendly florist in Leeds called Bloom" }), "https://example.com");
    const p = remixPrompt(facts, piece("a", 0, { design: 1 }), "", 2);
    expect(JSON.stringify(p)).not.toContain('"design"');
  });
});
