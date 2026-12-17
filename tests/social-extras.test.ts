import { describe, expect, it } from "vitest";
import { generateDemoSite } from "@/lib/site/demo-generator";
import { factsFromDoc } from "@/lib/employees/work";
import {
  bestFormat, brandKit, checkPlan, cleanReviews, firstName, learnFrom, learningsText, photoText, planPrompt, remixPrompt, shortQuote, templatePlan, withOwnerPhotos,
  type SocialPiece, type SocialPlan,
} from "@/lib/employees/social";

const doc = generateDemoSite({ prompt: "A friendly florist in Leeds called Bloom" });
const url = "https://bloom.caspa.website";
const f = factsFromDoc(doc, url);
const base = brandKit(doc, url);
const today = new Date("2026-12-17T10:00:00Z");
const opts = { days: 7, topic: "", platforms: ["instagram" as const, "facebook" as const], today };
const owner = [{ url: "https://x.supabase.co/storage/v1/object/public/site-assets/a/b/social/1.jpg", note: "Fresh tulips this morning" }, { url: "https://x.supabase.co/storage/v1/object/public/site-assets/a/b/social/2.jpg", note: "" }];

describe("owner photos", () => {
  it("adds them after the website's photos, with notes", () => {
    const kit = withOwnerPhotos(base, owner);
    expect(kit.photos.slice(0, base.photos.length)).toEqual(base.photos);
    expect(kit.photos.length).toBe(base.photos.length + 2);
    expect(kit.owned).toBe(2);
    expect(kit.notes?.[base.photos.length]).toBe("Fresh tulips this morning");
    expect(photoText(kit)).toContain(`${base.photos.length}: Fresh tulips this morning`);
    expect(photoText(kit)).toContain(`${base.photos.length + 1}: (no description)`);
  });
  it("ignores unsafe addresses", () => {
    expect(withOwnerPhotos(base, [{ url: "javascript:alert(1)", note: "x" }]).owned).toBe(0);
  });
  it("makes a one-post plan around the chosen photo", () => {
    const kit = withOwnerPhotos(base, owner);
    const i = base.photos.length;
    const plan = templatePlan(f, kit, { ...opts, days: 1, photo: i });
    expect(plan.pieces).toHaveLength(1);
    expect(plan.pieces[0].photo).toBe(i);
    expect(plan.pieces[0].caption).toContain("Fresh tulips this morning");
    const p = planPrompt(f, kit, { ...opts, days: 1, photo: i });
    expect(p.prompt).toContain(`Make the post about photo ${i}`);
  });
});

describe("reviews", () => {
  const rows = [
    { name: "Sarah Jones", rating: 5, body: "Beautiful flowers for my mum's birthday. She loved them, thank you so much!" },
    { name: "tom", rating: 3, body: "It was fine, nothing special about the bouquet." },
    { name: "Ann", rating: 4, body: "Short" },
  ];
  it("keeps 4 and 5 star reviews with something to say, first name only", () => {
    const r = cleanReviews(rows);
    expect(r).toHaveLength(1);
    expect(r[0].name).toBe("Sarah");
    expect(JSON.stringify(r)).not.toContain("Jones");
    expect(firstName("  o'neil smith")).toBe("O'neil");
    expect(firstName("")).toBe("");
  });
  it("quotes the review exactly in a template post", () => {
    const [r] = cleanReviews(rows);
    const plan = templatePlan(f, base, { ...opts, days: 1, review: r });
    expect(plan.pieces[0].caption).toContain(`“${r.body}”`);
    expect(plan.pieces[0].sub).toContain("Sarah");
    const week = templatePlan(f, base, { ...opts, reviews: [r] });
    expect(week.pieces.some((p) => p.idea === "Customer love")).toBe(true);
    expect(week.pieces).toHaveLength(7);
  });
  it("shortens quotes on whole words without changing them", () => {
    expect(shortQuote("Lovely.")).toBe("Lovely.");
    const q = shortQuote("The most wonderful bouquet I have ever been given, and the delivery was right on time too.");
    expect(q.endsWith("…") || q.endsWith(".")).toBe(true);
    expect(q.length).toBeLessThanOrEqual(71);
  });
  it("gives the AI the reviews as quotable, untrusted text", () => {
    const p = planPrompt(f, base, { ...opts, reviews: cleanReviews(rows) });
    expect(p.prompt).toContain("<reviews>");
    expect(p.system).toContain("<reviews>");
  });
});

const piece = (id: string, format: SocialPiece["format"], results?: Partial<SocialPiece["results"]>, status: SocialPiece["status"] = "posted"): SocialPiece => ({
  id, day: 0, format, platforms: ["instagram"], idea: `Idea ${id}`, hook: `Hook ${id}`, caption: "A caption", hashtags: [], headline: "Headline", sub: "", cta: "",
  slides: format === "carousel" ? [{ title: "a", text: "" }, { title: "b", text: "" }, { title: "c", text: "" }] : [],
  scenes: format === "reel" ? [{ text: "a", seconds: 2 }, { text: "b", seconds: 2 }] : [], why: "", photo: 0, status,
  ...(results ? { results: { likes: 0, comments: 0, shares: 0, views: 0, ...results } } : {}),
});
const plan = (pieces: SocialPiece[]): SocialPlan => ({ v: 2, title: "Week", summary: "", pieces, sources: [] });

describe("approval and results", () => {
  it("keeps the owner's progress only when saving", () => {
    const raw = plan([piece("a1", "post", { likes: 12, comments: 3 }), piece("a2", "post", undefined, "approved")]);
    const saved = checkPlan(raw, 3, true)!;
    expect(saved.pieces[0].status).toBe("posted");
    expect(saved.pieces[0].results).toEqual({ likes: 12, comments: 3, shares: 0, views: 0 });
    expect(saved.pieces[1].status).toBe("approved");
    const fromAi = checkPlan(raw, 3)!;
    expect(fromAi.pieces[0].status).toBeUndefined();
    expect(fromAi.pieces[0].results).toBeUndefined();
  });
  it("cleans bad numbers", () => {
    const raw = plan([{ ...piece("b1", "post"), results: { likes: -5, comments: 2.6, shares: "x" as unknown as number, views: 1e12 } }]);
    expect(checkPlan(raw, 1, true)!.pieces[0].results).toEqual({ likes: 0, comments: 3, shares: 0, views: 1e9 });
  });
  it("doesn't send progress to the AI when rewriting", () => {
    const p = remixPrompt(f, piece("c1", "post", { likes: 5 }), "", 2);
    expect(p.prompt).not.toContain("likes");
    expect(p.prompt).not.toContain("posted");
  });
});

describe("learning from results", () => {
  it("says nothing until there are enough results", () => {
    const l = learnFrom([plan([piece("d1", "reel", { likes: 50 }), piece("d2", "post", { likes: 5 })])]);
    expect(l.measured).toBe(2);
    expect(learningsText(l)).toBe("");
    expect(bestFormat(l)).toBeNull();
  });
  it("finds the best format and posts, counting each piece once", () => {
    const p1 = plan([piece("e1", "reel", { likes: 40, comments: 5 }), piece("e2", "post", { likes: 6 }), piece("e3", "carousel", { likes: 10, shares: 4 }), piece("e4", "post", undefined, "approved")]);
    const l = learnFrom([p1, p1, null, { nope: true }]);
    expect(l.posted).toBe(3);
    expect(l.measured).toBe(3);
    expect(l.byFormat[0].format).toBe("reel");
    expect(l.best[0].idea).toBe("Idea e1");
    expect(bestFormat(l)).toBe("reel");
    expect(learningsText(l)).toContain("Reel");
    const p = planPrompt(f, base, { ...opts, learn: l });
    expect(p.prompt).toContain("<results>");
    // A single post with no focus follows what has worked
    expect(templatePlan(f, base, { ...opts, days: 1, learn: l }).pieces[0].format).toBe("reel");
  });
});
