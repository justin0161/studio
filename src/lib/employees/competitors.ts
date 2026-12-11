import "server-only";
import { parse } from "node-html-parser";
import { safeFetchHtml } from "@/lib/import/safe-fetch";
import { readSignals } from "./work";

// Scout reads competitors' public home pages. Everything goes through safeFetchHtml (public
// addresses only, size and redirect limits), scripts are never run and only plain text is kept.

export type CompetitorPage = {
  url: string;
  name: string;
  title: string;
  description: string;
  headings: string[];
  text: string;
  signals: CompetitorSignals;
};
export type CompetitorSignals = { prices: string[]; booking: boolean; reviews: boolean; offers: boolean; hours: boolean; phone: boolean; email: boolean };

const clean = (s: string | undefined | null) => (s ?? "").replace(/\s+/g, " ").trim();

export function readCompetitorHtml(html: string, url: string): CompetitorPage {
  const root = parse(html, { blockTextElements: { script: false, style: false, noscript: false, pre: true } });
  const meta = (sel: string) => clean(root.querySelector(sel)?.getAttribute("content"));
  const title = clean(root.querySelector("title")?.text).slice(0, 120);
  const description = (meta('meta[name="description"]') || meta('meta[property="og:description"]')).slice(0, 300);
  const headings = [...new Set(root.querySelectorAll("h1, h2, h3").map((h) => clean(h.text)).filter((t) => t.length > 2 && t.length < 90))].slice(0, 15);
  const text = clean(root.querySelector("body")?.text ?? "");
  const host = new URL(url).hostname.replace(/^www\./, "");
  const name = clean(meta('meta[property="og:site_name"]') || title.split(/[|\-–—:]/)[0]).slice(0, 60) || host;
  return { url, name, title, description, headings, text: text.slice(0, 2500), signals: readSignals(text, html) };
}

/** Reads up to 3 competitor websites. Ones that can't be read come back as errors, not exceptions. */
export async function readCompetitors(urls: string[]): Promise<{ pages: CompetitorPage[]; failed: string[] }> {
  const list = [...new Set(urls.map((u) => u.trim()).filter(Boolean))].slice(0, 3);
  const results = await Promise.all(list.map(async (raw) => {
    try {
      const page = await safeFetchHtml(/^https?:\/\//i.test(raw) ? raw : `https://${raw}`, { maxBytes: 1_500_000 });
      return page.status < 400 ? readCompetitorHtml(page.html, page.url) : raw;
    } catch { return raw; }
  }));
  return {
    pages: results.filter((r): r is CompetitorPage => typeof r !== "string"),
    failed: results.filter((r): r is string => typeof r === "string"),
  };
}
