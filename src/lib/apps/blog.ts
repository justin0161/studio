// Shared helpers for blog posts, used by the public pages, the RSS feed and the editor.
import { t, type Item } from "./collections";
import { richExcerpt } from "./rich";

/** The post's date: the one the owner set, or the day it was made. */
export const postDate = (i: Item) => t(i, "date") || i.created_at.slice(0, 10);
/** The summary shown in lists and search results: the owner's own, or the start of the post. */
export const postSummary = (i: Item, max = 160) => t(i, "summary") || richExcerpt(i.data.body, max);
/** Newest first, featured posts on top. */
export function sortPosts(items: Item[]) {
  return items.filter((i) => i.kind === "post").sort((a, b) => Number(b.featured) - Number(a.featured) || postDate(b).localeCompare(postDate(a)) || b.created_at.localeCompare(a.created_at));
}
