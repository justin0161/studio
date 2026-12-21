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

  it("never offers image or video making as working until a service is connected", () => {
    expect(studioTool("images")!.kind).toBe("soon");
    expect(studioTool("video")!.kind).toBe("soon");
  });
});
