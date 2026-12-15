import { describe, expect, it } from "vitest";
import { existsSync } from "node:fs";
import { generateDemoSite } from "@/lib/site/demo-generator";
import { draftEmail, factsFromDoc } from "@/lib/employees/work";
import { emailPrompt } from "@/lib/employees/prompts";
import { CHAT_MEMBERS, OWNER, detectIntent } from "@/lib/employees/chat";
import { DESK_ALIASES, EMAIL_GOALS, employeeById, isEmailGoal, memberById } from "@/lib/employees/roster";
import { EMAIL_LIMITS, checkEmailFor, draftSeries, emailChecks, emailHtml, emailText, isSeries, seriesDays, stepsOf } from "@/lib/employees/email";

const doc = generateDemoSite({ prompt: "A friendly dog groomer in Leeds offering full grooms, puppy trims and nail clipping" });
const f = { ...factsFromDoc(doc, "https://www.happypaws.co.uk/"), phone: "0113 496 0000" };
const ok = (c: ReturnType<typeof emailChecks>, id: string) => c.find((x) => x.id === id)?.ok;

describe("Penny, the email teammate", () => {
  it("is on the team, owns the email desk and has her pictures", () => {
    expect(memberById("penny")?.jobs).toEqual(["email"]);
    expect(memberById("ziggy")?.jobs).toEqual(["social"]);
    expect(employeeById("email")?.member).toBe("penny");
    expect(DESK_ALIASES.penny).toBe("email");
    expect(CHAT_MEMBERS).toContain("penny");
    expect(OWNER.email).toBe("penny");
    for (const p of ["penny", "penny-blink", "penny-act"]) expect(existsSync(`public/employees/${p}.webp`)).toBe(true);
  });

  it("knows one-off emails from series", () => {
    expect(isSeries("newsletter")).toBe(false);
    expect(seriesDays("welcome")).toEqual([0, 2, 6]);
    for (const g of EMAIL_GOALS) expect(isEmailGoal(g.value)).toBe(true);
    expect(isEmailGoal("spam")).toBe(false);
  });

  it("drafts a full series without AI, in order, with the business's details", () => {
    for (const goal of ["welcome", "thanks", "winback"] as const) {
      const r = draftEmail(f, goal, "", "friendly");
      expect(r.goal).toBe(goal);
      expect(r.series).toHaveLength(3);
      expect(r.series!.map((s) => s.day)).toEqual(seriesDays(goal));
      expect(r.subjects).toEqual(r.series![0].subjects);
      for (const s of r.series!) {
        expect(s.subjects.length).toBeGreaterThanOrEqual(3);
        expect(s.body).toContain(f.name);
      }
    }
    expect(draftSeries(f, "thanks", "", "friendly").series![1].body).toMatch(/review/i);
  });

  it("still drafts one-off emails, tagged with their goal", () => {
    const r = draftEmail(f, "offer", "20% off puppy trims", "friendly");
    expect(r.goal).toBe("offer");
    expect(r.series).toBeUndefined();
    expect(stepsOf(r)).toHaveLength(1);
  });

  it("checks the AI's answer for one email and for a series", () => {
    const one = { subjects: ["Hello", "Hi"], preview: "News inside", body: "Hi there,\n\nNews." };
    expect(checkEmailFor(one, "newsletter")).toMatchObject({ subjects: ["Hello", "Hi"], goal: "newsletter" });
    expect(checkEmailFor({ subjects: [] }, "newsletter")).toBeNull();
    expect(checkEmailFor({ emails: [one, one] }, "welcome")).toBeNull();
    const s = checkEmailFor({ emails: [one, one, one, one] }, "winback");
    expect(s?.series?.map((x) => x.day)).toEqual([0, 5, 12]);
  });

  it("asks for the right shape", () => {
    expect(emailPrompt(f, "welcome", "", "friendly").system).toContain("exactly 3 emails");
    expect(emailPrompt(f, "offer", "", "friendly").system).not.toContain("{\"emails\"");
  });

  it("runs a spam check", () => {
    const good = emailChecks("Your puppy's first trim", "Gentle grooming for little ones", "Hi there,\n\nBook your puppy's first trim.\n\nBook now: https://www.happypaws.co.uk/");
    expect(good.every((c) => c.ok)).toBe(true);
    const bad = emailChecks("ACT NOW!!! You have won a FREE groom, click here today please", "ACT NOW!!! You have won a FREE groom, click here today please", "Hello [name], CLICK HERE.");
    for (const id of ["subject", "preview", "spam", "caps", "bangs", "gaps"]) expect(ok(bad, id)).toBe(false);
    expect(ok(emailChecks("Hi", "A longer preview line here", "word ".repeat(EMAIL_LIMITS.words + 1)), "length")).toBe(false);
  });

  it("exports safe HTML and plain text", () => {
    const html = emailHtml({ subject: "<b>Hi</b>", preview: "Peek", body: "Hello <script>x</script>\n\nBook now: https://example.com/book" }, { name: "Happy Paws", color: "javascript:alert(1)" });
    expect(html).not.toContain("<script>");
    expect(html).toContain("&lt;script&gt;");
    expect(html).toContain('href="https://example.com/book"');
    expect(html).toContain("#65a30d");
    const r = draftEmail(f, "welcome", "", "friendly");
    expect(emailText(r)).toContain("Email 3 of 3, day 6");
  });

  it("understands email requests in chat", () => {
    expect(detectIntent("Set up a welcome email series")).toMatchObject({ kind: "email", goal: "welcome" });
    expect(detectIntent("Win back old customers")).toMatchObject({ kind: "email", goal: "winback" });
    expect(detectIntent("an after-visit email series")).toMatchObject({ kind: "email", goal: "thanks" });
    expect(detectIntent("Write a newsletter email")).toMatchObject({ kind: "email", goal: "newsletter" });
  });
});
