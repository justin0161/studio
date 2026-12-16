import "server-only";
import { parse, type HTMLElement } from "node-html-parser";
import { SCAN_BLOCKS, type Block, type PageRead } from "@/lib/brain-scan";

// Turns a fetched web page into plain blocks of text, in reading order. The page is untrusted data:
// no script ever runs, nothing is kept but text, https picture addresses and same-site links.

const clean = (s: string | undefined | null) => (s ?? "").replace(/\s+/g, " ").trim();
const SKIP = "script,style,noscript,template,svg,iframe,form,nav,button,select";

function absolute(src: string | undefined, base: string): string {
  if (!src || src.startsWith("data:")) return "";
  try { const u = new URL(src, base); return u.protocol === "https:" ? u.toString() : ""; } catch { return ""; }
}

export function readPage(html: string, pageUrl: string): PageRead {
  const root = parse(html, { blockTextElements: { script: false, style: false, noscript: false, pre: true } });
  const meta = (sel: string) => clean(root.querySelector(sel)?.getAttribute("content"));
  const title = clean(root.querySelector("title")?.text) || meta('meta[property="og:title"]');
  const description = meta('meta[name="description"]') || meta('meta[property="og:description"]');
  const image = absolute(meta('meta[property="og:image"]'), pageUrl);

  // Links first (navigation included), then drop the parts that aren't content.
  const href = (h: string | undefined) => { try { const u = new URL(h ?? "", pageUrl); return /^https?:$/.test(u.protocol) ? u.toString() : ""; } catch { return ""; } };
  const links = root.querySelectorAll("a[href]").map((a) => ({ label: clean(a.text).slice(0, 60), url: href(a.getAttribute("href")) }))
    .filter((l) => l.url);
  const email = clean(root.querySelector('a[href^="mailto:"]')?.getAttribute("href")?.replace(/^mailto:/i, "").split("?")[0]).slice(0, 100);
  const tel = clean(root.querySelector('a[href^="tel:"]')?.getAttribute("href")?.replace(/^tel:/i, "")).slice(0, 40);
  const socials = Array.from(new Set(links.map((l) => l.url).filter((u) => /^https:\/\/(www\.)?(facebook|instagram|tiktok|linkedin|youtube|twitter|x)\.com\/[^/?#]+/i.test(u)).map((u) => u.split(/[?#]/)[0]))).slice(0, 6);
  const locked = !!root.querySelector('input[type="password"]');
  for (const el of root.querySelectorAll(SKIP)) el.remove();
  const body = (root.querySelector("body") ?? root) as HTMLElement;

  const blocks: Block[] = [];
  const seen = new Set<string>();
  let pics = 0;
  for (const el of body.querySelectorAll("h1,h2,h3,h4,p,li,dt,dd,img,address,td")) {
    if (blocks.length >= SCAN_BLOCKS) break;
    const tag = el.tagName.toLowerCase();
    if (tag === "img") {
      const src = absolute(el.getAttribute("src") ?? el.getAttribute("data-src") ?? undefined, pageUrl);
      if (!src || pics >= 4 || /\.svg(\?|$)|logo|icon|sprite|pixel|tracking|avatar|gravatar|badge/i.test(src)) continue;
      pics++;
      blocks.push({ t: "img", text: src });
      continue;
    }
    // A list item that holds other blocks is read through them instead.
    if ((tag === "li" || tag === "td") && el.querySelector("p,li,h2,h3,h4")) continue;
    const text = clean(el.text).slice(0, 600);
    if (text.length < 3 || seen.has(text)) continue;
    seen.add(text);
    const t: Block["t"] = tag === "h1" ? "h1" : tag === "h2" ? "h2" : tag === "h3" || tag === "h4" || tag === "dt" ? "h3" : tag === "li" || tag === "td" ? "li" : "p";
    blocks.push({ t, text });
  }

  const text = clean(body.structuredText);
  const phone = tel || clean(text.match(/(\+44\s?\d{3,4}|\(?0\d{3,4}\)?)[\s-]?\d{3}[\s-]?\d{3,4}/)?.[0]);
  const mail = email || clean(text.match(/[\w.+-]+@[\w-]+\.[\w.-]+\w/)?.[0]).slice(0, 100);
  const postcode = clean(text.match(/\b[A-Z]{1,2}\d[A-Z\d]?\s*\d[A-Z]{2}\b/)?.[0]);
  return { url: pageUrl, title: title.slice(0, 160), description: description.slice(0, 400), blocks, links: links.slice(0, 200), email: mail, phone, postcode, socials, image, locked };
}
