import { RESERVED_SITE_NAMES, isAllowedSiteName } from "@/lib/domains";

export type SiteNameStatus = "invalid" | "reserved" | "taken" | "available" | "yours";

/** Turns whatever someone types ("My Business 123!") into the shape of a web address ("my-business-123"). */
export function cleanSiteName(input: string): string {
  return input
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[\s_.]+/g, "-")
    .replace(/[^a-z0-9-]/g, "")
    .replace(/-{2,}/g, "-")
    .replace(/^-+/, "")
    .slice(0, 48);
}

/** Why a name can't be used, in plain words, or null when its shape is fine. */
export function siteNameProblem(name: string): { status: "invalid" | "reserved"; message: string } | null {
  if (name.length < 3) return { status: "invalid", message: "Use at least 3 letters or numbers." };
  if (name.length > 48) return { status: "invalid", message: "Use 48 characters or fewer." };
  if (name.endsWith("-")) return { status: "invalid", message: "It can't end with a hyphen." };
  if (!/^[a-z0-9-]+$/.test(name)) return { status: "invalid", message: "Use only letters, numbers and hyphens." };
  if (name.startsWith("xn--") || RESERVED_SITE_NAMES.has(name)) return { status: "reserved", message: "That address is reserved. Please choose another." };
  if (!isAllowedSiteName(name)) return { status: "invalid", message: "Use only letters, numbers and hyphens." };
  return null;
}

/** Other addresses close to the one wanted, to offer when it's taken or reserved. Only well-formed, unreserved names. */
export function siteNameIdeas(name: string): string[] {
  const base = name.replace(/-+$/, "").replace(/^xn--/, "").slice(0, 40).replace(/-+$/, "");
  if (base.length < 2) return [];
  const ideas = [`${base}-online`, `${base}-hq`, `${base}-co`, `the-${base}`, `get-${base}`, `${base}-site`, `${base}-web`, `${base}2`];
  return [...new Set(ideas)].filter((n) => n !== name && n.length <= 48 && isAllowedSiteName(n));
}
