import { SWITCH_GUIDES } from "@/lib/switch-guides";

/**
 * Everything in the press section, newest first. Only real articles go here: each one is a page
 * on the site. Add a new entry when there's genuine news to share.
 */
export type PressArticle = {
  slug: string;
  kind: "Guide" | "News";
  title: string;
  summary: string;
  /** YYYY-MM-DD */
  published: string;
};

export const PRESS_ARTICLES: PressArticle[] = SWITCH_GUIDES.map((g) => ({
  slug: g.pressSlug,
  kind: "Guide" as const,
  title: g.title,
  summary: g.description,
  published: g.published,
})).sort((a, b) => b.published.localeCompare(a.published));

export function pressDate(iso: string): string {
  const d = new Date(`${iso}T12:00:00Z`);
  return d.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
}
