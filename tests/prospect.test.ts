import { describe, expect, it } from "vitest";
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { readPage } from "@/lib/import/read-page";
import { buildReport, facebookKey, helpersFor, htmlFacts, normaliseFacebook, quickWins } from "@/lib/admin/prospect";
import { makeProspectPdf, pdfSafe } from "@/lib/admin/prospect-pdf";

const WEAK = `<!doctype html><html><head><title>Home</title></head><body>
<h1>Bloom Florist</h1><h1>Welcome</h1>
<p>Beautiful flowers for every occasion, made with love in Leeds by our small team.</p>
<p>We make wedding flowers, birthday bouquets and sympathy flowers.</p>
<img src="/a.jpg"><img src="/b.jpg" alt="A bouquet of red roses">
<a href="https://www.facebook.com/someoneelse">Facebook</a>
<footer>© 2019 Bloom Florist</footer></body></html>`;

const STRONG = `<!doctype html><html lang="en"><head><title>Bloom Florist | Fresh flowers in Leeds</title>
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="description" content="Fresh, hand-tied flowers delivered across Leeds. Weddings, birthdays and sympathy flowers. Order online or call 0113 496 0000.">
<script type="application/ld+json">{"@context":"https://schema.org","@type":"Florist","name":"Bloom"}</script></head><body>
<h1>Fresh flowers in Leeds</h1><p>Bouquets from £25 and wedding flowers from £400. Book a consultation online.</p>
<p>Opening hours: Monday to Saturday 9am - 5pm.</p><p>What our customers say: ★★★★★ Lovely flowers!</p>
<p>Call <a href="tel:01134960000">0113 496 0000</a> or <a href="mailto:hello@bloom.example">email us</a>.</p>
<form><input type="email" name="email"><button>Subscribe to our newsletter</button></form>
<img src="/a.jpg" alt="Wedding bouquet"><a href="https://www.facebook.com/bloomleeds">Facebook</a><a href="https://instagram.com/bloomleeds">Instagram</a>
<footer>© 2026 Bloom</footer></body></html>`;

const today = new Date("2026-12-17T10:00:00Z");
const report = (html: string, facebook = "", ms = 900) => buildReport({ pages: [readPage(html, "https://bloom.example/")], html, facebook, ms, today });

describe("facebook addresses", () => {
  it("cleans and compares them", () => {
    expect(normaliseFacebook("facebook.com/bloomleeds/")).toBe("https://www.facebook.com/bloomleeds");
    expect(normaliseFacebook("https://m.facebook.com/bloomleeds?ref=x")).toBe("https://www.facebook.com/bloomleeds");
    expect(normaliseFacebook("https://example.com/bloom")).toBeNull();
    expect(normaliseFacebook("facebook.com")).toBeNull();
    expect(facebookKey("https://www.facebook.com/BloomLeeds")).toBe(facebookKey("https://facebook.com/bloomleeds/"));
  });
});

describe("the report", () => {
  it("finds the gaps on a weak website", () => {
    const r = report(WEAK, "facebook.com/bloomleeds", 2500);
    const bad = r.checks.filter((c) => !c.ok).map((c) => c.id);
    for (const id of ["title", "description", "heading", "mobile", "local", "speed", "phone", "contact", "booking", "prices", "hours", "reviews", "facebook", "instagram", "newsletter", "fresh"]) expect(bad, id).toContain(id);
    expect(r.facebookLinked).toBe(false);
    expect(r.checks.find((c) => c.id === "facebook")!.found).toContain("different Facebook page");
    expect(r.score).toBeLessThan(25);
    expect(quickWins(r).map((c) => c.id)).toEqual(["phone", "contact", "booking"]);
    expect(r.name).toBe("Bloom Florist");
  });
  it("gives a strong website a high score", () => {
    const r = report(STRONG, "https://www.facebook.com/bloomleeds");
    expect(r.checks.filter((c) => !c.ok).map((c) => c.id)).toEqual([]);
    expect(r.score).toBe(100);
    expect(r.facebookLinked).toBe(true);
    expect(r.name).toBe("Bloom Florist");
  });
  it("reads the raw page", () => {
    const f = htmlFacts(STRONG);
    expect(f).toMatchObject({ viewport: true, h1: 1, images: 1, withAlt: 1, localBusiness: true, copyright: 2026, newsletter: true, form: true });
  });
  it("puts the teammates the gaps call for first", () => {
    const h = helpersFor(report(WEAK).checks);
    expect(h[0].id).toBe("pip");
    expect(h.find((x) => x.id === "dot")!.points[0]).toContain("missed callers");
    expect(h).toHaveLength(9);
    expect(h.every((x) => x.points.length >= 1 && x.points.length <= 3)).toBe(true);
  });
});

describe("the PDF", () => {
  it("keeps only text the font can draw", () => {
    expect(pdfSafe("Café “Bloom” 🌸 £25 – 中文")).toBe('Café "Bloom" £25 –');
  });
  it("makes a branded A4 report", async () => {
    const r = report(WEAK, "facebook.com/bloomleeds", 2500);
    const av = "/tmp/claude-0/-home-user-studio/59d747e9-4e97-5759-a98d-c6c9e242b919/scratchpad/av";
    const avatars = existsSync(av) ? Object.fromEntries(["caspa", "pip", "dot", "millie", "ziggy", "dex", "penny"].map((m) => [m, new Uint8Array(readFileSync(`${av}/${m}.png`))])) : {};
    const team = Object.fromEntries(["pip", "dot", "millie", "ziggy", "dex", "penny", "ace", "scout", "bruno"].map((id) => [id, { name: id[0].toUpperCase() + id.slice(1), title: "Teammate", color: "#db2777" }]));
    const bytes = await makeProspectPdf(r, {
      regular: readFileSync("public/fonts/logo/inter-500.woff"), bold: readFileSync("public/fonts/logo/inter-800.woff"), avatars,
    }, { signupUrl: "https://app.example.com/signup", teamPlan: "Business", team, preparedBy: "The Ghozio team" });
    expect(new TextDecoder().decode(bytes.slice(0, 5))).toBe("%PDF-");
    expect(bytes.length).toBeGreaterThan(10_000);
    if (process.env.PROSPECT_PDF_OUT) writeFileSync(process.env.PROSPECT_PDF_OUT, bytes);
  });
});
