import { describe, expect, it } from "vitest";
import { normalizeDoc } from "@/lib/site/schema";
import { answerLocally, cleanHistory, contactFrom, knowledge, knowledgeText, normalizeChat, suggestedQuestions, WANTS_CHAT } from "@/lib/apps/site-chat";
import { normalizePopups } from "@/lib/apps/popups";

const style = { tone: "default", padding: "md", align: "left" };
const doc = normalizeDoc({
  version: 1,
  brand: { name: "Sharp Cuts", tagline: "Traditional barbers in Bristol", logoUrl: "" },
  footer: { text: "", email: "hello@sharpcuts.example", phone: "0117 000 0000", address: "" },
  pages: [
    { id: "home", slug: "", title: "Home", seo: { title: "", description: "" }, sections: [
      { id: "h", type: "hero", style, props: { eyebrow: "Bristol", heading: "Sharp cuts. Proper shaves.", subheading: "Skin fades, scissor cuts and hot towel shaves.", primaryCta: { label: "Book", href: "/contact" }, secondaryCta: { label: "Prices", href: "/prices" }, image: "", layout: "split" } },
      { id: "t", type: "testimonials", style, props: { heading: "Word on the street", variant: "cards", items: [{ quote: "Best fade in town, unbeatable price", name: "Sam", role: "" }] } },
    ] },
    { id: "prices", slug: "prices", title: "Prices", seo: { title: "", description: "" }, sections: [
      { id: "p", type: "pricing", style, props: { heading: "Our prices", subheading: "", plans: [
        { name: "Skin fade", price: "£22", period: "", description: "Clipper fade finished with a cut-throat razor.", features: [], cta: { label: "Book", href: "/contact" }, highlighted: true },
        { name: "Hot towel shave", price: "£25", period: "", description: "A proper wet shave with hot towels.", features: [], cta: { label: "Book", href: "/contact" }, highlighted: false },
      ] } },
      { id: "f", type: "faq", style, props: { heading: "Questions", items: [{ q: "Do I need to book?", a: "Walk-ins are welcome, but booking guarantees your slot." }] } },
    ] },
    { id: "contact", slug: "contact", title: "Contact", seo: { title: "", description: "" }, sections: [
      { id: "c", type: "contact", style, props: { heading: "Visit us", text: "", email: "", phone: "", address: "12 Park Street, Bristol BS1 5HX", hours: "Tue to Sat, 9am to 6pm", formTitle: "", submitLabel: "", showPhoneField: false } },
    ] },
  ],
});

const chat = normalizeChat({ on: true, facts: [{ q: "Do you have parking?", a: "Yes, free parking behind the shop." }], about: "We take card and cash.\n\nWe're closed on bank holidays." });
const chunks = knowledge(doc, chat);
const contact = contactFrom(doc);
const ask = (q: string) => answerLocally(q, chunks, contact, chat);

describe("website chat", () => {
  it("reads contact details from the footer and contact section", () => {
    expect(contact).toMatchObject({ phone: "0117 000 0000", email: "hello@sharpcuts.example", address: "12 Park Street, Bristol BS1 5HX", hours: "Tue to Sat, 9am to 6pm" });
  });
  it("answers opening hours, address and phone straight away", () => {
    expect(ask("When are you open on Saturday?").answer).toContain("Tue to Sat");
    expect(ask("where are you based?").answer).toContain("12 Park Street");
    expect(ask("what's your phone number").answer).toContain("0117 000 0000");
  });
  it("finds prices on the website and links to the page", () => {
    const r = ask("How much is a skin fade?");
    expect(r.known).toBe(true);
    expect(r.answer).toContain("£22");
    expect(r.links[0]?.href).toBe("/prices");
  });
  it("gives the real price list when the exact item isn't named", () => {
    const r = ask("how much for a kids cut?");
    expect(r.known).toBe(true);
    expect(r.answer).toBe("Our prices: Skin fade £22, Hot towel shave £25.");
    expect(r.links[0]?.href).toBe("/prices");
  });
  it("uses FAQ answers and the owner's own notes", () => {
    expect(ask("Do I need to book an appointment?").answer).toContain("Walk-ins");
    expect(ask("is there parking?").answer).toContain("free parking");
    expect(ask("can I pay by card?").answer).toContain("card and cash");
  });
  it("says it doesn't know instead of guessing", () => {
    const r = ask("Do you do eyebrow threading for weddings?");
    expect(r.known).toBe(false);
    expect(r.answer).toBe(chat.unknown);
  });
  it("never repeats sample reviews", () => {
    expect(knowledgeText(chunks)).not.toContain("Best fade in town");
  });
  it("handles hello and thanks", () => {
    expect(ask("hi").known).toBe(true);
    expect(ask("thanks!").answer).toMatch(/welcome/);
  });
  it("suggests questions the website can answer", () => {
    const q = suggestedQuestions(doc, chat);
    expect(q).toContain("How much does it cost?");
    expect(q.length).toBeLessThanOrEqual(3);
    expect(suggestedQuestions(doc, { ...chat, suggestions: ["Own one", ""] })).toEqual(["Own one"]);
  });
  it("cleans settings and history", () => {
    const c = normalizeChat({ on: "yes", facts: Array.from({ length: 60 }, () => ({ q: "a", a: "b" })), side: "middle" });
    expect(c.on).toBe(false);
    expect(c.facts).toHaveLength(40);
    expect(c.side).toBe("right");
    expect(cleanHistory([{ role: "system", text: "x".repeat(900) }])[0]).toMatchObject({ role: "user" });
    expect(cleanHistory([{ role: "system", text: "x".repeat(900) }])[0].text).toHaveLength(700);
  });
  it("lives inside the Popups settings, off by default", () => {
    expect(normalizePopups({}).chat.on).toBe(false);
    expect(normalizePopups({ chat: { on: true } }).chat.on).toBe(true);
  });
});

describe("WANTS_CHAT", () => {
  it("hears every way of asking Poppy for the website chat", () => {
    for (const t of ["add a chat to my website", "how does the chat work?", "i want a chatbot", "can you put a live chat on my site", "turn on the website chat", "something to answer customers questions"])
      expect(WANTS_CHAT.test(t), t).toBe(true);
  });
  it("leaves other popup requests alone", () => {
    for (const t of ["make me a popup", "can i chat with you about offers", "a discount popup for new visitors"])
      expect(WANTS_CHAT.test(t), t).toBe(false);
  });
});
