import { describe, expect, it } from "vitest";
import { searchGuide } from "@/lib/help/guide";

// The questions the app suggests to new users must have an answer even when the AI isn't switched on.
const SUGGESTED = [
  "How does Work Office App work?",
  "What does each AI teammate do?",
  "How do I get more customers?",
  "What should I post this week?",
  "How do I reply to an enquiry?",
  "How do I put my website online?",
  "How do I teach Morgan about my business?",
  "How do I show up on Google?",
  "How do I collect customer reviews?",
  "How do I plan my social media posts?",
  "How do I automate the follow-up?",
  "How do I connect my website?",
];

describe("suggested questions", () => {
  it.each(SUGGESTED)("the guide answers %s", (q) => {
    expect(searchGuide(q, 1).length).toBe(1);
  });
});
