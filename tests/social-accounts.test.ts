import { describe, expect, it } from "vitest";
import { cleanPosts, cleanStats, compact, engagementRate, growth, isHubTab, totals, type SocialAccount } from "@/lib/social/platforms";
import { tips, topPost } from "@/lib/social/insights";
import { checkCompose, checkTailor, offlineHashtags, offlineQuestion, offlineShorter, offlineTailor, offlineWrite, splitTags, tailorPrompt } from "@/lib/social/compose";
import { checkPlan, type SocialPiece } from "@/lib/employees/social";
import { calendarItems, type PlanRow } from "@/lib/employees/social-calendar";
import type { BusinessFacts } from "@/lib/employees/work";

const acct = (extra: Partial<SocialAccount> = {}): SocialAccount => ({
  id: "a", platform: "instagram", external_id: "1", name: "Bloom", handle: "bloom", avatar_url: "", url: "",
  stats: {}, posts: [], synced_at: null, status: "ok", error: "", ...extra,
});
const facts: BusinessFacts = {
  name: "Bloom Florist", tagline: "Fresh flowers every day", description: "A friendly florist.", services: ["wedding flowers", "bouquets"],
  email: "", phone: "0113 000 0000", address: "1 High Street, Leeds", hours: "", url: "https://bloom.example", pages: [],
};

describe("social account numbers", () => {
  it("keeps only real numbers", () => {
    expect(cleanStats({ followers: 120.4, likes: "88", views: -3, posts: "lots", reach: NaN })).toEqual({ followers: 120, likes: 88 });
    expect(cleanStats(null)).toEqual({});
  });

  it("keeps only safe posts", () => {
    const p = cleanPosts([{ id: "1", text: "Hi", image: "javascript:alert(1)", url: "https://x.com/p/1", likes: 4 }, { text: "no id" }, null]);
    expect(p).toHaveLength(1);
    expect(p[0]).toMatchObject({ id: "1", image: "", url: "https://x.com/p/1", likes: 4 });
    expect(cleanPosts("nope")).toEqual([]);
  });

  it("adds up only what platforms share", () => {
    const t = totals([
      acct({ stats: { followers: 100 }, posts: [{ id: "1", text: "", image: "", url: "", at: "", likes: 5, comments: 2 }] }),
      acct({ stats: { followers: 50, views: 900 }, posts: [] }),
      acct({ stats: {}, posts: [] }),
    ]);
    expect(t.followers).toBe(150);
    expect(t.likes).toBe(5);
    expect(t.views).toBe(900);
    expect(t.comments).toBe(2);
    expect(t.has).toEqual({ followers: true, likes: true, views: true });
    expect(totals([acct()]).has).toEqual({ followers: false, likes: false, views: false });
  });

  it("works out engagement only with followers and counted posts", () => {
    expect(engagementRate(acct({ stats: { followers: 200 }, posts: [{ id: "1", text: "", image: "", url: "", at: "", likes: 8, comments: 2 }] }))).toBe(5);
    expect(engagementRate(acct({ stats: {}, posts: [] }))).toBeNull();
  });

  it("shortens big numbers", () => {
    expect(compact(1204)).toBe("1,204");
    expect(compact(12_400)).toBe("12.4K");
    expect(compact(250_000)).toBe("250K");
    expect(compact(1_200_000)).toBe("1.2M");
    expect(compact(2_000_000)).toBe("2M");
  });

  it("charts follower growth across accounts", () => {
    const g = growth([
      { account_id: "a", day: "2026-12-01", followers: 100, likes: null, views: null },
      { account_id: "b", day: "2026-12-01", followers: 50, likes: null, views: null },
      { account_id: "a", day: "2026-12-02", followers: 110, likes: null, views: null },
      { account_id: "z", day: "2026-12-02", followers: 9999, likes: null, views: null },
    ], ["a", "b"]);
    expect(g).toEqual({ from: 150, to: 160, series: [{ day: "2026-12-01", value: 150 }, { day: "2026-12-02", value: 160 }] });
    expect(growth([{ account_id: "a", day: "2026-12-01", followers: 1, likes: null, views: null }], ["a"])).toBeNull();
  });

  it("knows its tabs", () => {
    expect(isHubTab("create")).toBe(true);
    expect(isHubTab("nope")).toBe(false);
  });
});

describe("what Ziggy notices", () => {
  it("says nothing without enough posts", () => {
    expect(tips([acct({ posts: [{ id: "1", text: "", image: "", url: "", at: "2026-12-01T10:00:00Z", likes: 3 }] })])).toEqual([]);
    expect(topPost([acct()])).toBeNull();
  });

  it("finds the best post and real patterns", () => {
    const at = (d: number, h: number) => new Date(Date.UTC(2026, 10, d, h)).toISOString();
    const posts = [
      { id: "1", text: "New bouquet?", image: "", url: "", at: at(2, 9), likes: 50, comments: 6, video: true },
      { id: "2", text: "Wedding day?", image: "", url: "", at: at(9, 9), likes: 60, comments: 8, video: true },
      { id: "3", text: "Open today", image: "", url: "", at: at(4, 18), likes: 5, comments: 0 },
      { id: "4", text: "Roses in", image: "", url: "", at: at(5, 18), likes: 4, comments: 0 },
    ];
    const a = acct({ posts });
    expect(topPost([a])?.post.id).toBe("2");
    const keys = tips([a]).map((t) => t.key);
    expect(keys).toContain("video");
    expect(keys).toContain("question");
    expect(keys.length).toBeLessThanOrEqual(4);
  });
});

describe("writing help without AI", () => {
  it("makes hashtags from the business, skipping ones already used", () => {
    const h = offlineHashtags(facts, "Lovely day #BloomFlorist");
    expect(h).not.toContain("BloomFlorist");
    expect(h).toContain("WeddingFlowers");
    expect(h).toContain("Leeds");
  });

  it("shortens long posts and keeps the call to action", () => {
    const long = "We have brand new spring bouquets this week. They are full of tulips and daffodils. Every one is made by hand in our shop. They last for days and smell wonderful.\n\nBook yours today!";
    const s = offlineShorter(long);
    expect(s.length).toBeLessThan(long.length);
    expect(s.endsWith("Book yours today!")).toBe(true);
    expect(offlineShorter("Short one.")).toBe("Short one.");
  });

  it("adds a question once", () => {
    expect(offlineQuestion("Book your table now")).toMatch(/\?$/);
    expect(offlineQuestion("Fancy it?")).toBe("Fancy it?");
    expect(offlineQuestion("New roses in\n\n#Bloom #Leeds")).toBe("New roses in\n\nWhat do you think?\n\n#Bloom #Leeds");
  });

  it("writes a simple post from the website", () => {
    const w = offlineWrite(facts, "spring bouquets");
    expect(w).toContain("Spring bouquets at Bloom Florist");
    expect(w).toContain("https://bloom.example");
  });

  it("checks what the AI sends back", () => {
    expect(checkCompose({ text: "  Hi  " }, "fun")).toEqual({ text: "Hi" });
    expect(checkCompose({ text: "" }, "fun")).toBeNull();
    expect(checkCompose({ hashtags: [] }, "hashtags")).toBeNull();
  });
});

describe("posts the owner plans", () => {
  const raw = (extra: Record<string, unknown>) => ({ title: "One", pieces: [{ day: 3, format: "post", caption: "Hello", headline: "Hi", ...extra }] });
  const uuid = "123e4567-e89b-42d3-a456-426614174000";

  it("keeps the owner's picture, time, accounts and pin when they save", () => {
    const img = "https://rfonpwclxkgoiolmzyqk.supabase.co/storage/v1/object/public/site-assets/ws/site/social/post-1.jpg";
    const p = checkPlan(raw({ image: img, time: "18:30", accounts: [uuid, "bad"], pinned: true, day: -20, published: [{ account: uuid, url: "https://x.com/p/1", at: "2026-12-18T10:00:00Z" }], status: "posted", postedAt: "2026-12-18T10:00:00Z" }), 0, true)!.pieces[0];
    expect(p).toMatchObject({ image: img, time: "18:30", accounts: [uuid], pinned: true, day: -20 });
    expect(p.published).toEqual([{ account: uuid, url: "https://x.com/p/1", at: "2026-12-18T10:00:00.000Z" }]);
  });

  it("drops those fields when Ziggy writes the plan", () => {
    const p = checkPlan(raw({ image: "https://evil.example/x.jpg", time: "25:00", pinned: true, day: -20 }), 0, false)!.pieces[0];
    expect(p.image).toBeUndefined();
    expect(p.time).toBeUndefined();
    expect(p.pinned).toBeUndefined();
    expect(p.day).toBe(0);
    const q = checkPlan(raw({ image: "https://evil.example/storage/v1/object/public/other/x.jpg", time: "25:00" }), 0, true)!.pieces[0];
    expect(q.image).toBeUndefined();
    expect(q.time).toBeUndefined();
  });

  it("keeps a post the owner dragged onto a newer week's days", () => {
    const piece = (id: string, day: number, extra: Partial<SocialPiece> = {}): SocialPiece => ({
      id, day, format: "post", platforms: ["instagram"], idea: "I", hook: "H", caption: id, hashtags: [], headline: id, sub: "", cta: "", slides: [], scenes: [], why: "", photo: 0, ...extra,
    });
    const old: PlanRow = { id: "old", base: new Date(2026, 11, 14, 9).toISOString(), live: false, plan: { v: 2, title: "Old", summary: "", sources: [], pieces: [piece("moved", 3, { pinned: true }), piece("plain", 3)] } };
    const fresh: PlanRow = { id: "new", base: new Date(2026, 11, 16, 9).toISOString(), live: false, plan: { v: 2, title: "New", summary: "", sources: [], pieces: [piece("n0", 0), piece("n1", 1)] } };
    const ids = calendarItems([old, fresh]).map((x) => x.piece.id);
    expect(ids).toContain("moved");
    expect(ids).not.toContain("plain");
  });
});

describe("one version for each platform", () => {
  const post = "New spring bouquets are in 💐 Tulips, daffodils and peonies, all wrapped by hand in our Leeds shop this morning. Every bunch lasts at least a week. See them all at https://bloom.example/spring and pick yours before Saturday!\n\nBook yours today.\n\n#BloomFlorist #Leeds #Flowers #Spring #Tulips #Peonies #SupportLocal";

  it("splits the hashtags off the end", () => {
    expect(splitTags(post).tags).toEqual(["BloomFlorist", "Leeds", "Flowers", "Spring", "Tulips", "Peonies", "SupportLocal"]);
    expect(splitTags(post).body.endsWith("Book yours today.")).toBe(true);
    expect(splitTags("No tags here").tags).toEqual([]);
  });

  it("fits X in 280 characters with at most 2 hashtags, leaving room for the link", () => {
    const x = offlineTailor(post, "x", "https://bloom.example");
    expect(x.length).toBeLessThanOrEqual(255);
    expect(x.match(/#\w+/g)).toEqual(["#BloomFlorist", "#Leeds"]);
    expect(x).not.toMatch(/\w…\w/);
  });

  it("says link in bio on Instagram and keeps its hashtags", () => {
    const ig = offlineTailor(post, "instagram");
    expect(ig).toContain("(link in bio)");
    expect(ig).not.toContain("https://");
    expect(ig.match(/#\w+/g)?.length).toBe(7);
  });

  it("drops emojis on LinkedIn and hashtags on Pinterest", () => {
    const li = offlineTailor(post, "linkedin");
    expect(li).not.toContain("💐");
    expect(li.match(/#\w+/g)?.length).toBe(3);
    const pin = offlineTailor(post, "pinterest");
    expect(pin).not.toContain("#");
    expect(pin.length).toBeLessThanOrEqual(500);
  });

  it("keeps Facebook to 3 hashtags and the link", () => {
    const fb = offlineTailor(post, "facebook");
    expect(fb).toContain("https://bloom.example/spring");
    expect(fb.match(/#\w+/g)?.length).toBe(3);
  });

  it("asks the AI for exactly the platforms needed and checks the answer", () => {
    const pr = tailorPrompt(facts, post, "", ["x", "linkedin"]);
    expect(pr.system).toContain('"x": string');
    expect(pr.system).not.toContain('"instagram": string');
    const v = checkTailor({ versions: { x: "a".repeat(400), linkedin: "  Hello  ", instagram: "not asked" } }, ["x", "linkedin"]);
    expect(v.linkedin).toBe("Hello");
    expect(v.x!.length).toBeLessThanOrEqual(280);
    expect(v).not.toHaveProperty("instagram");
    expect(checkTailor(null, ["x"])).toEqual({});
  });

  it("keeps the owner's platform versions when they save", () => {
    const p = checkPlan({ title: "One", pieces: [{ day: 0, caption: "Hello", headline: "Hi", versions: { x: " Short ", instagram: "Long one", myspace: "no", facebook: 3 } }] }, 0, true)!.pieces[0];
    expect(p.versions).toEqual({ x: "Short", instagram: "Long one" });
    expect(checkPlan({ title: "One", pieces: [{ day: 0, caption: "Hello", headline: "Hi", versions: { x: "Short" } }] }, 0, false)!.pieces[0].versions).toBeUndefined();
  });
});
