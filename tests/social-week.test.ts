import { describe, expect, it } from "vitest";
import { checkPlan, planDay, remixPrompt, weekStart, type SocialPiece } from "@/lib/employees/social";
import { pickToday } from "@/components/employees/social/WeekView";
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

  it("picks today's post, then the next one, then one still waiting", () => {
    const base = new Date(2026, 11, 14, 10).toISOString();
    const now = new Date(2026, 11, 16, 12); // day 2
    const list = [piece("a", 0), piece("b", 2), piece("c", 4)];
    expect(pickToday(list, base, now)).toMatchObject({ piece: { id: "b" }, when: "today" });
    list[1] = { ...list[1], status: "posted" };
    expect(pickToday(list, base, now)).toMatchObject({ piece: { id: "c" }, when: "next" });
    list[2] = { ...list[2], status: "posted" };
    expect(pickToday(list, base, now)).toMatchObject({ piece: { id: "a" }, when: "late" });
    list[0] = { ...list[0], status: "posted" };
    expect(pickToday(list, base, now)).toBeNull();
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
