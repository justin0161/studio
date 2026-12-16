import { describe, expect, it } from "vitest";
import { findFaqs, findings, hasPrice, isHours, normaliseScanUrl, pickPages, scanNotes } from "@/lib/brain-scan";
import { readPage } from "@/lib/import/read-page";

const HOME = `<!doctype html><html><head><title>Happy Paws | Dog Grooming in Leeds</title>
<meta name="description" content="Friendly dog grooming in Leeds."><meta property="og:image" content="https://example.com/dog.jpg"></head>
<body><nav><a href="/">Home</a><a href="/about-us">About</a><a href="/prices">Prices</a><a href="/faq">FAQ</a><a href="/contact">Contact</a><a href="https://other.com/x">Partner</a></nav>
<main><h1>Happy Paws</h1><p>We are a family run dog grooming salon in Leeds, caring for dogs of every size since 2012.</p>
<img src="/img/salon.jpg" alt=""><img src="/logo.svg">
<h2>Our services</h2><ul><li>Full groom £45</li><li>Puppy trim £25</li></ul>
<script>alert('x')</script></main>
<footer><p>Mon - Fri 9am - 5pm</p><p>Saturday 9:00 - 13:00</p><a href="tel:0113 496 0000">Call us</a><a href="mailto:hello@happypaws.example">Email</a>
<p>12 High Street, Leeds LS1 4AB</p><a href="https://www.instagram.com/happypaws?ref=x">Instagram</a></footer></body></html>`;

const FAQ = `<html><head><title>FAQ - Happy Paws</title></head><body><h2>How long does a groom take?</h2><p>Most grooms take about two hours.</p><h3>Do you groom cats?</h3><p>No, only dogs.</p></body></html>`;

describe("reading a page", () => {
  const home = readPage(HOME, "https://happypaws.example/");
  it("keeps text in reading order and drops scripts and navigation", () => {
    expect(home.blocks[0]).toEqual({ t: "h1", text: "Happy Paws" });
    expect(home.blocks.some((b) => b.text.includes("alert"))).toBe(false);
    expect(home.blocks.some((b) => b.text === "Prices")).toBe(false);
  });
  it("keeps https pictures, not logos", () => {
    expect(home.blocks.filter((b) => b.t === "img").map((b) => b.text)).toEqual(["https://happypaws.example/img/salon.jpg"]);
    expect(home.image).toBe("https://example.com/dog.jpg");
  });
  it("finds contact details and social links", () => {
    expect(home.phone).toBe("0113 496 0000");
    expect(home.email).toBe("hello@happypaws.example");
    expect(home.postcode).toBe("LS1 4AB");
    expect(home.socials).toEqual(["https://www.instagram.com/happypaws"]);
  });
});

describe("picking pages", () => {
  const home = readPage(HOME, "https://happypaws.example/");
  it("reads about, prices, questions and contact on the same website", () => {
    const picked = pickPages(home.url, home.links);
    expect(picked).toEqual(["https://happypaws.example/about-us", "https://happypaws.example/prices", "https://happypaws.example/faq", "https://happypaws.example/contact"]);
  });
  it("never leaves the website", () => {
    expect(pickPages("https://a.example/", [{ label: "About", url: "https://evil.example/about" }])).toEqual([]);
  });
});

describe("spotting things", () => {
  it("prices, hours and questions", () => {
    expect(hasPrice("Full groom £45")).toBe(true);
    expect(hasPrice("Since 2012")).toBe(false);
    expect(isHours("Mon - Fri 9am - 5pm")).toBe(true);
    expect(isHours("Monday we launched")).toBe(false);
    expect(isHours("Saturday 9:00 - 13:00")).toBe(true);
    expect(isHours("Monster truck 9:00")).toBe(false);
    const faq = findFaqs(readPage(FAQ, "https://happypaws.example/faq").blocks);
    expect(faq.map((f) => f.q)).toEqual(["How long does a groom take?", "Do you groom cats?"]);
    expect(faq[1].a).toBe("No, only dogs.");
  });
  it("lists findings in reading order, each pointing at its block", () => {
    const pages = [readPage(HOME, "https://happypaws.example/"), readPage(FAQ, "https://happypaws.example/faq")];
    const f = findings(pages);
    const kinds = new Set(f.map((x) => x.kind));
    for (const k of ["name", "about", "price", "hours", "phone", "email", "address", "faq", "social"]) expect(kinds.has(k as never)).toBe(true);
    expect(f.find((x) => x.kind === "name")?.text).toBe("Happy Paws");
    for (const x of f) expect(pages[x.page].blocks[x.block]).toBeDefined();
  });
});

describe("notes for the brain", () => {
  it("writes a summary, the questions and one note per page", () => {
    const notes = scanNotes([readPage(HOME, "https://happypaws.example/"), readPage(FAQ, "https://happypaws.example/faq")]);
    expect(notes[0].title).toBe("Happy Paws: what's on the website");
    expect(notes[0].body).toContain("Full groom £45");
    expect(notes[0].body).toContain("Mon - Fri 9am - 5pm");
    expect(notes[0].body).toContain("Phone: 0113 496 0000");
    expect(notes[1].title).toBe("Questions answered on the website");
    expect(notes[1].body).toContain("Q: Do you groom cats?\nA: No, only dogs.");
    expect(notes.some((n) => n.title === "Page: Happy Paws")).toBe(true);
    for (const n of notes) expect(n.body.length).toBeLessThanOrEqual(6000);
  });
  it("accepts the address people type", () => {
    expect(normaliseScanUrl("www.happypaws.co.uk")).toBe("https://www.happypaws.co.uk/");
    expect(normaliseScanUrl("http://x.example/about#top")).toBe("http://x.example/about");
    expect(normaliseScanUrl("not a site")).toBeNull();
    expect(normaliseScanUrl("javascript:alert(1)")).toBeNull();
  });
});
