import { describe, expect, it } from "vitest";
import { STUDIO_GROUPS, STUDIO_TOOLS, studioTool, toolHref } from "@/lib/studio/tools";
import { STUDIO_PROMPTS } from "@/lib/studio/prompts";
import { CHAT_MEMBERS } from "@/lib/employees/chat";

describe("AI Studio tools", () => {
  it("has unique ids, a known group and a real teammate for every tool", () => {
    const ids = STUDIO_TOOLS.map((t) => t.id);
    expect(new Set(ids).size).toBe(ids.length);
    const members = new Set<string>(CHAT_MEMBERS);
    for (const t of STUDIO_TOOLS) {
      expect(STUDIO_GROUPS.some((g) => g.id === t.group)).toBe(true);
      expect(members.has(t.member)).toBe(true);
      expect(t.color).toMatch(/^#[0-9a-f]{6}$/);
    }
  });

  it("gives every writing tool an AI prompt that forbids made-up facts", () => {
    for (const t of STUDIO_TOOLS.filter((x) => x.kind === "write")) {
      expect(STUDIO_PROMPTS[t.id], t.id).toBeTruthy();
      expect(STUDIO_PROMPTS[t.id]).toContain("Never invent");
    }
  });

  it("links outside tools to their page and the rest into the Studio", () => {
    expect(toolHref(studioTool("email")!)).toBe("/app/employees/email");
    expect(toolHref(studioTool("quote")!)).toBe("/app/studio/quote");
    expect(studioTool("nope")).toBeUndefined();
  });

  it("makes pictures and videos through the media maker", () => {
    expect(studioTool("images")).toMatchObject({ kind: "media", media: "image" });
    expect(studioTool("video")).toMatchObject({ kind: "media", media: "video" });
  });
});

import { failedMessage, imageInput, isReplicateFile, outputUrl, replicateReady } from "@/lib/ai/replicate";
import { cleanPortraits, PORTRAIT_LOOKS, portraitPrompt } from "@/lib/employees/portraits";
import { CASPA, TEAM } from "@/lib/employees/roster";

describe("pictures and videos (Replicate)", () => {
  it("only fetches finished files from Replicate's own file host", () => {
    expect(isReplicateFile("https://replicate.delivery/xezq/abc/out.webp")).toBe(true);
    expect(isReplicateFile("https://pbxt.replicate.delivery/abc/out.mp4")).toBe(true);
    for (const bad of ["http://replicate.delivery/a.webp", "https://replicate.delivery.evil.com/a", "https://evilreplicate.delivery/a", "https://user:pw@replicate.delivery/a", "https://replicate.delivery:8443/a", "https://169.254.169.254/latest", "not a url"])
      expect(isReplicateFile(bad)).toBe(false);
  });
  it("reads the first output and keeps the model's error text private", () => {
    expect(outputUrl({ id: "x", status: "succeeded", output: ["https://replicate.delivery/a.webp"], error: null })).toBe("https://replicate.delivery/a.webp");
    expect(outputUrl({ id: "x", status: "succeeded", output: "https://replicate.delivery/b.webp", error: null })).toBe("https://replicate.delivery/b.webp");
    expect(outputUrl({ id: "x", status: "succeeded", output: { a: 1 }, error: null })).toBeNull();
    expect(failedMessage({ id: "x", status: "failed", output: null, error: "CUDA out of memory at layer 12" })).not.toMatch(/CUDA/);
  });
  it("asks for the chosen shape", () => {
    expect(imageInput("a cake", "tall")).toMatchObject({ prompt: "a cake", aspect_ratio: "9:16" });
  });
  it("is off without a key", () => {
    const before = process.env.REPLICATE_API_TOKEN;
    delete process.env.REPLICATE_API_TOKEN;
    expect(replicateReady()).toBe(false);
    if (before !== undefined) process.env.REPLICATE_API_TOKEN = before;
  });
});

describe("team portraits", () => {
  it("has a starting look for every teammate", () => {
    for (const m of [CASPA, ...TEAM]) expect(PORTRAIT_LOOKS[m.id].length).toBeGreaterThan(20);
    expect(portraitPrompt("a person", "#fff")).toMatch(/headshot/);
  });
  it("keeps only safe https photo links for known teammates", () => {
    expect(cleanPortraits({ pip: "https://x.supabase.co/a.webp", ziggy: "javascript:alert(1)", nobody: "https://x/a.webp", dot: 'https://x/"onerror' })).toEqual({ pip: "https://x.supabase.co/a.webp" });
    expect(cleanPortraits(null)).toEqual({});
  });
});
