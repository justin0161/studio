/** Shared by the domain name checker page and its server route. */

/** Endings we check, in the order they're shown. */
export const CHECK_TLDS = [".com", ".co.uk", ".uk", ".net", ".org", ".co", ".io", ".shop", ".store", ".online", ".site", ".app", ".biz", ".info"] as const;

export const TLD_NOTES: Record<string, string> = {
  ".com": "The best-known ending, worldwide",
  ".co.uk": "Instantly says \"UK business\"",
  ".uk": "Shorter UK ending",
  ".net": "A common alternative to .com",
  ".org": "Often used by charities and groups",
  ".co": "Short and modern",
  ".io": "Popular with tech businesses",
  ".shop": "Made for online shops",
  ".store": "Made for shops and products",
  ".online": "Easy to remember",
  ".site": "Short and general",
  ".app": "For apps; needs a secure (HTTPS) website",
  ".biz": "For businesses",
  ".info": "For information sites",
};

const LABEL = /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/;

/** "Bright Clean Ltd!" → "brightcleanltd". Returns "" when nothing usable is left. */
export function domainLabel(raw: string): string {
  return raw.toLowerCase().trim().replace(/^https?:\/\//, "").replace(/^www\./, "").split("/")[0]
    .replace(/&/g, "and").normalize("NFD").replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9.-]/g, "").replace(/^[-.]+|[-.]+$/g, "");
}

/** Splits what someone typed into a name and (if they typed one) an ending we check. */
export function parseDomainInput(raw: string): { label: string; tld: string | null } {
  const d = domainLabel(raw);
  const tld = [...CHECK_TLDS].sort((a, b) => b.length - a.length).find((t) => d.endsWith(t) && d.length > t.length) ?? null;
  const base = (tld ? d.slice(0, -tld.length) : d.split(".")[0]).replace(/\./g, "");
  return { label: LABEL.test(base) ? base : "", tld };
}

/** True for a full domain we're willing to look up: one label plus an ending from our list. */
export function checkableDomain(domain: string): boolean {
  const tld = CHECK_TLDS.find((t) => domain.endsWith(t));
  if (!tld) return false;
  const label = domain.slice(0, -tld.length);
  return LABEL.test(label) && !label.includes(".");
}

/** Other versions of a name to try when the one you want is taken. */
export function domainVariants(label: string, place = ""): string[] {
  const p = domainLabel(place).replace(/[.-]/g, "");
  const out = [`get${label}`, `${label}hq`, `try${label}`, `the${label}`, `${label}co`, `hello${label}`, `${label}online`];
  if (p) out.unshift(`${label}${p}`, `${p}${label}`);
  if (label.length > 8 && !label.includes("-")) {
    const mid = label.search(/(?<=[a-z]{3})(and|co|hq|shop|studio|clean|cafe|home|care|works)/);
    if (mid > 0) out.push(`${label.slice(0, mid)}-${label.slice(mid)}`);
  }
  return [...new Set(out)].filter((x) => LABEL.test(x) && x !== label && x.length <= 30).slice(0, 8);
}

export type DomainStatus = "available" | "taken" | "unknown";
