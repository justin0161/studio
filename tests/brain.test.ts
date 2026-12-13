import { describe, expect, it } from "vitest";
import { brainAnswer, brainText, coverage, guessKind, rememberText, splitFile, titleFrom, type BrainEntry } from "@/lib/brain";
import { briefText, type BusinessFacts } from "@/lib/employees/work";

const note = (id: string, kind: BrainEntry["kind"], title: string, body: string, updated = "2026-12-01T00:00:00Z"): BrainEntry => ({ id, kind, title, body, site_id: null, updated_at: updated });

const notes = [
  note("1", "products", "Prices", "Ladies cut and finish £45.\n\nGents cut £25. Kids under 12 £15."),
  note("2", "policies", "Cancellations", "Please give 24 hours notice to cancel. Late cancellations pay half the price."),
  note("3", "voice", "How we sound", "Friendly and chatty. Always sign off as Sam."),
  note("4", "about", "Our story", "Family salon in Leeds since 2009.", "2026-12-05T00:00:00Z"),
];

describe("business brain", () => {
  it("always puts tone first, then the notes that match the job", () => {
    const { used, text } = brainText(notes, "How much is a gents cut?");
    expect(used[0]).toBe("3");
    expect(used[1]).toBe("1");
    expect(text).toContain("## Prices (Products & prices)");
  });

  it("keeps to the budget and cuts long notes short", () => {
    const big = [note("a", "other", "Long", "word ".repeat(5000)), note("b", "other", "Short", "Hello there")];
    const { text, used } = brainText(big, "", 1000);
    expect(text.length).toBeLessThanOrEqual(1000);
    expect(used).toContain("a");
    expect(text).toContain("…");
  });

  it("finds the paragraph that answers a question", () => {
    expect(brainAnswer(notes, "Can I cancel my appointment?")?.entry.id).toBe("2");
    expect(brainAnswer(notes, "How much for kids?")?.snippet).toContain("Kids under 12");
    expect(brainAnswer(notes, "Do you sell bicycles?")).toBeNull();
  });

  it("understands 'remember that' but not jobs", () => {
    expect(rememberText("Remember that we're closed on Mondays")).toBe("We're closed on Mondays");
    expect(rememberText("please note: parking is free after 6pm")).toBe("Parking is free after 6pm");
    expect(rememberText("Add this to my business brain: we do gift cards")).toBe("We do gift cards");
    expect(rememberText("Don't forget to reply to my review")).toBeNull();
    expect(rememberText("Reply to my latest review")).toBeNull();
  });

  it("guesses a topic and a title", () => {
    expect(guessKind("A blow dry is £30")).toBe("products");
    expect(guessKind("No refunds after 14 days")).toBe("policies");
    expect(guessKind("Always sign off with love from Sam")).toBe("voice");
    expect(titleFrom("We're closed on Mondays.")).toBe("We're closed on Mondays");
    expect(titleFrom("a ".repeat(60)).length).toBeLessThanOrEqual(61);
  });

  it("splits big files on paragraph breaks", () => {
    const text = Array.from({ length: 30 }, (_, i) => `Paragraph ${i} ${"x".repeat(90)}`).join("\n\n");
    const parts = splitFile(text, 1000);
    expect(parts.length).toBeGreaterThan(2);
    expect(parts.every((p) => p.length <= 1000)).toBe(true);
    expect(parts.join("\n\n").replace(/\s+/g, "")).toBe(text.replace(/\s+/g, ""));
    expect(splitFile("   ")).toEqual([]);
  });

  it("shows which topics are covered", () => {
    const c = coverage(notes);
    expect(c.find((x) => x.kind === "products")?.count).toBe(1);
    expect(c.find((x) => x.kind === "faq")?.count).toBe(0);
    expect(c.some((x) => x.kind === "other")).toBe(false);
  });

  it("goes into the brief the team reads", () => {
    const f: BusinessFacts = { name: "Sam's", tagline: "", description: "", services: [], email: "", phone: "", address: "", hours: "", url: "", pages: [], brain: "## Prices\nGents £25" };
    expect(briefText(f)).toContain("<business_brain>\n## Prices\nGents £25\n</business_brain>");
    expect(briefText({ ...f, brain: "" })).not.toContain("business_brain");
  });
});
