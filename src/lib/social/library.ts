// Ziggy's content library: every photo, video and saved design the owner can use in posts.
// Pure functions shared by the page, the server actions and the tests.

/** One item in the library. `source` is "design" for a picture Ziggy designed and the owner kept. */
export type SocialPhoto = {
  id: string; url: string; note: string; path: string; created_at: string; kind: "photo" | "video";
  favourite?: boolean; tags?: string[]; width?: number | null; height?: number | null;
  duration?: number | null; bytes?: number | null; source?: "upload" | "design" | "ai";
};
export const MEDIA_COLS = "id,url,note,path,created_at,kind,favourite,tags,width,height,duration,bytes,source";

export type LibraryFilter = "all" | "photos" | "videos" | "designs" | "favourites";
export type LibrarySort = "newest" | "oldest";

/** Short, tidy tags: letters, numbers, spaces and dashes, lower case, no repeats. */
export function cleanMediaTags(v: unknown, max = 12): string[] {
  const list = Array.isArray(v) ? v : [];
  const out: string[] = [];
  for (const t of list) {
    const tag = String(t ?? "").toLowerCase().replace(/^#+/, "").replace(/[^\p{L}\p{N} -]/gu, "").replace(/\s+/g, " ").trim().slice(0, 30);
    if (tag.length > 1 && !out.includes(tag)) out.push(tag);
    if (out.length >= max) break;
  }
  return out;
}

export type Shape = "square" | "portrait" | "tall" | "landscape" | "wide";
/** The shape of a picture or video, from its size. */
export function shapeOf(w?: number | null, h?: number | null): Shape | null {
  if (!w || !h) return null;
  const r = w / h;
  if (r >= 1.6) return "wide";
  if (r > 1.1) return "landscape";
  if (r >= 0.9) return "square";
  if (r >= 0.7) return "portrait";
  return "tall";
}
export const SHAPE_LABEL: Record<Shape, string> = { square: "Square", portrait: "Portrait", tall: "Tall", landscape: "Landscape", wide: "Wide" };

/** Where an item looks its best, by its shape and whether it's a video. */
export function bestFor(item: Pick<SocialPhoto, "kind" | "width" | "height">): string[] {
  const s = shapeOf(item.width, item.height);
  const video = item.kind === "video";
  if (!s) return video ? ["Reels", "TikTok"] : ["Posts"];
  if (video) return s === "tall" || s === "portrait" ? ["Reels", "TikTok", "YouTube Shorts", "Stories"] : s === "square" ? ["Instagram", "Facebook", "LinkedIn"] : ["YouTube", "Facebook", "LinkedIn", "X"];
  if (s === "tall") return ["Stories", "Pinterest", "TikTok"];
  if (s === "portrait") return ["Instagram", "Facebook", "Pinterest"];
  if (s === "square") return ["Instagram", "Facebook", "LinkedIn"];
  return ["Facebook", "LinkedIn", "X"];
}

export const durationText = (s?: number | null) => (s == null ? "" : `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, "0")}`);
export const bytesText = (b?: number | null) => (b == null ? "" : b >= 1_000_000 ? `${(b / 1_000_000).toFixed(1)} MB` : `${Math.max(1, Math.round(b / 1000))} KB`);

/** Which filter an item belongs to. */
export function inFilter(item: SocialPhoto, f: LibraryFilter): boolean {
  if (f === "photos") return item.kind === "photo" && item.source !== "design";
  if (f === "videos") return item.kind === "video";
  if (f === "designs") return item.source === "design";
  if (f === "favourites") return !!item.favourite;
  return true;
}

/** The items to show: filtered, searched by description and tags, and sorted. */
export function shownMedia(items: SocialPhoto[], o: { filter: LibraryFilter; q: string; sort: LibrarySort }): SocialPhoto[] {
  const words = o.q.toLowerCase().split(/\s+/).filter(Boolean);
  return items
    .filter((x) => inFilter(x, o.filter))
    .filter((x) => { const hay = `${x.note} ${(x.tags ?? []).join(" ")} ${x.kind} ${x.source === "design" ? "design" : ""}`.toLowerCase(); return words.every((w) => hay.includes(w)); })
    .sort((a, b) => (o.sort === "oldest" ? a.created_at.localeCompare(b.created_at) : b.created_at.localeCompare(a.created_at)));
}

/** Tags already used across the library, most used first, for quick picking. */
export function popularTags(items: SocialPhoto[], max = 12): string[] {
  const n = new Map<string, number>();
  for (const x of items) for (const t of x.tags ?? []) n.set(t, (n.get(t) ?? 0) + 1);
  return [...n].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, max).map(([t]) => t);
}

/** How many saved posts use each item, by its address. Counts pictures and videos posts point to directly. */
export function usageOf(plans: unknown[], ownerUrls: string[], siteCount: number): Map<string, number> {
  const n = new Map<string, number>();
  const add = (u: string | undefined) => { if (u) n.set(u, (n.get(u) ?? 0) + 1); };
  for (const p of plans) {
    const plan = p as { media?: string; pieces?: { image?: string; video?: string; photo?: number }[] } | null;
    if (!plan || !Array.isArray(plan.pieces)) continue;
    for (const piece of plan.pieces) {
      if (piece.image || piece.video) { add(piece.image); add(piece.video); continue; }
      // Ziggy's designs point at a photo by its number: the owner's photos come after the website's (or first, with "my own").
      const i = typeof piece.photo === "number" ? piece.photo - (plan.media === "mine" ? 0 : siteCount) : -1;
      if (i >= 0 && i < ownerUrls.length) add(ownerUrls[i]);
    }
  }
  return n;
}
