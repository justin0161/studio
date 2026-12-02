import "server-only";
import { parse } from "node-html-parser";
import type { ImportedFacts } from "@/lib/site/demo-generator";

// Extracts business facts from imported HTML. The page is treated purely as
// untrusted data: scripts are never executed and only plain text is kept.

export type SiteAnalysis = {
  facts: ImportedFacts;
  issues: { severity: "high" | "medium" | "low"; text: string }[];
  textSample: string;
};

const clean = (s: string | undefined | null) => (s ?? "").replace(/\s+/g, " ").trim();

export function analyseHtml(html: string, pageUrl: string): SiteAnalysis {
  const root = parse(html, { blockTextElements: { script: false, style: false, noscript: false, pre: true } });
  const meta = (sel: string) => clean(root.querySelector(sel)?.getAttribute("content"));
  const title = clean(root.querySelector("title")?.text);
  const ogName = meta('meta[property="og:site_name"]');
  const description = meta('meta[name="description"]') || meta('meta[property="og:description"]');

  const headings = root.querySelectorAll("h1, h2, h3").map((h) => clean(h.text)).filter((t) => t.length > 2 && t.length < 90);
  const paragraphs = root.querySelectorAll("p").map((p) => clean(p.text)).filter((t) => t.length > 50 && t.length < 800);
  const navLabels = root.querySelectorAll("nav a, header a").map((a) => clean(a.text)).filter((t) => t.length > 1 && t.length < 30);

  const text = clean(root.querySelector("body")?.text ?? "");
  const email = root.querySelector('a[href^="mailto:"]')?.getAttribute("href")?.replace(/^mailto:/i, "").split("?")[0]
    ?? text.match(/[\w.+-]+@[\w-]+\.[\w.-]+/)?.[0];
  const phone = clean(root.querySelector('a[href^="tel:"]')?.getAttribute("href")?.replace(/^tel:/i, ""))
    || text.match(/(\+44\s?\d{3,4}|\(?0\d{3,4}\)?)[\s-]?\d{3}[\s-]?\d{3,4}/)?.[0];
  const postcode = text.match(/\b[A-Z]{1,2}\d[A-Z\d]?\s*\d[A-Z]{2}\b/)?.[0];

  const imgs = [meta('meta[property="og:image"]'), ...root.querySelectorAll("img").map((i) => i.getAttribute("src") ?? i.getAttribute("data-src") ?? "")]
    .map((src) => { try { return new URL(src, pageUrl).toString(); } catch { return ""; } })
    .filter((u) => u.startsWith("https://") && !/\.svg(\?|$)|logo|icon|sprite|pixel|tracking|avatar|gravatar/i.test(u));

  const name = clean(ogName || title.split(/[|\-–—:]/)[0]).slice(0, 60);

  const issues: SiteAnalysis["issues"] = [];
  if (!pageUrl.startsWith("https://")) issues.push({ severity: "high", text: "The site isn't served over HTTPS, so browsers mark it as not secure." });
  if (!root.querySelector('meta[name="viewport"]')) issues.push({ severity: "high", text: "No mobile viewport tag: the site probably isn't mobile friendly." });
  if (!description) issues.push({ severity: "medium", text: "Missing meta description, which hurts how the site appears in Google." });
  if (root.querySelectorAll("h1").length === 0) issues.push({ severity: "medium", text: "No main (H1) heading, so visitors and search engines can't tell what the page is about." });
  if (root.querySelectorAll("h1").length > 1) issues.push({ severity: "low", text: "Several H1 headings compete for attention." });
  if (!email && !phone && !root.querySelector("form")) issues.push({ severity: "high", text: "No obvious way to contact the business (no form, email or phone number found)." });
  const imgsNoAlt = root.querySelectorAll("img").filter((i) => !i.getAttribute("alt")).length;
  if (imgsNoAlt > 3) issues.push({ severity: "low", text: `${imgsNoAlt} images have no alt text, which affects accessibility and SEO.` });
  if (html.length > 1_500_000) issues.push({ severity: "medium", text: "The page is very heavy, which slows loading on mobile." });
  if (/<table[^>]*width=|<font|<center>|<marquee/i.test(html)) issues.push({ severity: "medium", text: "Uses outdated HTML layout techniques, a sign the design is several years old." });
  if (root.querySelectorAll("a").filter((a) => /book|quote|contact|call|enquire|get started/i.test(a.text)).length === 0)
    issues.push({ severity: "medium", text: "No clear call-to-action buttons guiding visitors to get in touch." });

  return {
    facts: {
      name: name || undefined,
      description: description || paragraphs[0],
      headings: headings.slice(0, 20),
      paragraphs: paragraphs.slice(0, 12),
      email: email?.slice(0, 100),
      phone: phone?.slice(0, 40),
      address: postcode,
      images: Array.from(new Set(imgs)).slice(0, 12),
      navLabels: Array.from(new Set(navLabels)).slice(0, 15),
    },
    issues,
    textSample: text.slice(0, 6000),
  };
}
