import { describe, expect, it } from "vitest";
import { TEMPLATES, buildTemplate } from "@/lib/site/templates";
import {
  DESC_MAX, DESC_MIN, TITLE_MAX, TITLE_MIN, auditSeo, buildJsonLd, jsonLdScript, normalizeSeo, optimiseSeo, parseAddress,
  resolvePageMeta, sitemapXml, validHours, verificationCode,
} from "@/lib/apps/seo";

describe("SEO optimiser", () => {
  it("writes a good title and description for every page of every template", { timeout: 120_000 }, () => {
    for (const tpl of TEMPLATES) {
      const doc = buildTemplate(tpl);
      const seo = optimiseSeo(doc);
      const titles = new Set<string>();
      for (const page of doc.pages) {
        const m = resolvePageMeta(doc, page, seo);
        expect(m.title.length, `${tpl.id} ${page.title}: ${m.title}`).toBeLessThanOrEqual(TITLE_MAX);
        expect(m.title.length, `${tpl.id} ${page.title}: ${m.title}`).toBeGreaterThan(5);
        expect(m.description.length, `${tpl.id} ${page.title}: ${m.description}`).toBeLessThanOrEqual(DESC_MAX);
        expect(m.description.length, `${tpl.id} ${page.title}: ${m.description}`).toBeGreaterThanOrEqual(DESC_MIN);
        titles.add(m.title.toLowerCase());
      }
      expect(titles.size, tpl.id).toBe(doc.pages.length);
    }
  });

  it("scores a published, optimised template highly", () => {
    const doc = buildTemplate(TEMPLATES[0]);
    const before = auditSeo(doc, null, { published: true, customDomain: false }).score;
    const after = auditSeo(doc, optimiseSeo(doc), { published: true, customDomain: false }).score;
    expect(after).toBeGreaterThan(before);
    expect(after).toBeGreaterThanOrEqual(75);
  });

  it("keeps search engine codes and hidden pages when optimising again", () => {
    const doc = buildTemplate(TEMPLATES.find((t) => buildTemplate(t).pages.length > 2)!);
    const first = optimiseSeo(doc);
    first.search.google = "abcDEF123_-xyz";
    first.pages[doc.pages[1].id].noindex = true;
    const again = optimiseSeo(doc, normalizeSeo(first));
    expect(again.search.google).toBe("abcDEF123_-xyz");
    expect(again.pages[doc.pages[1].id].noindex).toBe(true);
  });
});

describe("SEO settings", () => {
  it("whitelists and cleans what is stored", () => {
    const s = normalizeSeo({
      business: { type: "NotAType", email: "nope", phone: "0123<script>", sameAs: ["javascript:alert(1)", "https://instagram.com/x"], hours: "whenever" },
      pages: { "bad id!": { title: "x" }, p1: { title: "<b>Hi</b> there", description: "d", noindex: "yes" } },
      images: { "javascript:alert(1)": "x", "https://img.example/a.jpg": "A photo" },
      social: { twitter: "@caspa" },
    });
    expect(s.business.type).toBe("LocalBusiness");
    expect(s.business.email).toBe("");
    expect(s.business.phone).toBe("0123");
    expect(s.business.sameAs).toEqual(["https://instagram.com/x"]);
    expect(s.business.hours).toBe("");
    expect(Object.keys(s.pages)).toEqual(["p1"]);
    expect(s.pages.p1.title).toBe("Hi there");
    expect(s.pages.p1.noindex).toBe(false);
    expect(s.images).toEqual({ "https://img.example/a.jpg": "A photo" });
    expect(s.social.twitter).toBe("caspa");
  });

  it("pulls verification codes out of a pasted meta tag", () => {
    expect(verificationCode('<meta name="google-site-verification" content="AbC123_def-456" />')).toBe("AbC123_def-456");
    expect(verificationCode("short")).toBe("");
    expect(verificationCode('"><script>')).toBe("");
  });

  it("understands opening hours and UK addresses", () => {
    expect(validHours("Mo-Fr 09:00-17:30, Sa 10:00-16:00")).toBe(true);
    expect(validHours("9 till 5")).toBe(false);
    expect(parseAddress("12 High Street, Bath, BA1 1AA")).toEqual({ street: "12 High Street", city: "Bath", postcode: "BA1 1AA" });
  });
});

describe("What the public site prints", () => {
  it("hides noindex pages from the sitemap and escapes structured data", () => {
    const doc = buildTemplate(TEMPLATES.find((t) => buildTemplate(t).pages.length > 2)!);
    const seo = optimiseSeo(doc);
    seo.pages[doc.pages[1].id].noindex = true;
    const xml = sitemapXml(doc, seo, "https://example.com/s/x", "2026-12-03T00:00:00Z");
    expect(xml).not.toContain(`/${doc.pages[1].slug}<`);
    expect(xml).toContain("<loc>https://example.com/s/x</loc>");
    seo.business.name = "</script><script>alert(1)</script>";
    const json = jsonLdScript(buildJsonLd(doc, doc.pages[0], seo, "https://example.com/s/x"));
    expect(json).not.toContain("</script>");
    expect(JSON.parse(json)[0]["@type"]).toBeTruthy();
  });
});

describe("optimiser fills search results well", () => {
  it("gives every page a title of at least 30 characters when it knows where the business is", { timeout: 120_000 }, () => {
    for (const t of TEMPLATES) {
      const doc = buildTemplate(t);
      const seo = optimiseSeo(doc);
      const short = doc.pages.filter((p) => seo.business.city && seo.pages[p.id].title.length < TITLE_MIN);
      expect(short.map((p) => `${t.id}: ${seo.pages[p.id].title}`)).toEqual([]);
    }
  });
  it("never suggests a search phrase the home page fails", { timeout: 120_000 }, () => {
    for (const t of TEMPLATES) {
      const doc = buildTemplate(t);
      const seo = optimiseSeo(doc);
      const kwCheck = auditSeo(doc, seo, { published: true, customDomain: true }).checks.find((c) => c.id === "keyword");
      if (kwCheck) expect(kwCheck.status, t.id).toBe("pass");
    }
  });
});
