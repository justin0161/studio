import { marketingHref, pressHref } from "@/lib/domains";
import { ANNOUNCEMENTS } from "@/lib/content/registry";
import { SWITCH_GUIDES } from "@/lib/switch-guides";

/**
 * Everything in the press room, newest first. Only real items go here. An item links to its own
 * page, which can live elsewhere on the site (a guide in /alternatives, for example).
 */
export type PressItem = {
  id: string;
  kind: "Announcement" | "Guide";
  title: string;
  summary: string;
  /** YYYY-MM-DD */
  published: string;
  href: string;
};

export const PRESS_ITEMS: PressItem[] = [
  ...ANNOUNCEMENTS.map((a) => ({ id: a.slug, kind: "Announcement" as const, title: a.title, summary: a.description, published: a.published, href: pressHref(a.slug) })),
  ...SWITCH_GUIDES.map((g) => ({
  id: g.slug,
  kind: "Guide" as const,
  title: g.closed ? `Work Office App publishes a guide for former ${g.service} users` : `Work Office App publishes a guide for ${g.service} users before the ${g.date} shutdown`,
  summary: g.description,
  published: g.published,
  href: marketingHref(`/alternatives/${g.slug}`),
  })),
].sort((a, b) => b.published.localeCompare(a.published));

export function pressDate(iso: string): string {
  const d = new Date(`${iso}T12:00:00Z`);
  return d.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
}
