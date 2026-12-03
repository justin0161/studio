import { normalizeDoc, type SiteDoc } from "./schema";

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/**
 * Puts the customer's own business name (and logo) on a generated site.
 * Every mention of the old name, in headings, copy, SEO and the footer, is
 * swapped as a whole word, so "About Bloom" becomes "About Hazel & Co".
 */
export function applyBrand(doc: SiteDoc, brand: { name?: string; logoUrl?: string }): SiteDoc {
  const name = brand.name?.replace(/\s+/g, " ").trim().slice(0, 80) ?? "";
  const old = doc.brand.name.trim();
  let out: SiteDoc = doc;
  if (name && old && name !== old) {
    const re = new RegExp(`(?<![\\p{L}\\p{N}])${escape(old)}(?![\\p{L}\\p{N}])`, "gu");
    const walk = (v: unknown): unknown =>
      typeof v === "string" ? v.replace(re, () => name)
        : Array.isArray(v) ? v.map(walk)
        : v && typeof v === "object" ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, k === "id" || k === "href" || k === "slug" || k === "image" || k === "src" ? x : walk(x)]))
        : v;
    out = walk(doc) as SiteDoc;
  }
  out = { ...out, brand: { ...out.brand, name: name || out.brand.name, logoUrl: brand.logoUrl ?? out.brand.logoUrl } };
  return normalizeDoc(out);
}
