// Turns raw visit records into a few plain-English numbers for the Analytics page.
// No server code here, so the page and the tests share it.

export type VisitRow = { path: string; referrer_host: string | null; device: string | null; visitor_hash: string | null; event: string; created_at: string };

export type SourceKind = "search" | "social" | "direct" | "website";
export type Source = { name: string; kind: SourceKind; visitors: number };
export type Period = {
  visitors: number;
  views: number;
  messages: number;
  clicks: number;
  /** Visitors each day, oldest first, as [YYYY-MM-DD, count]. */
  daily: [string, number][];
  sources: Source[];
  pages: { path: string; views: number }[];
  devices: { phone: number; computer: number; tablet: number };
};

const SEARCH: [RegExp, string][] = [
  [/(^|\.)google\./, "Google"], [/(^|\.)bing\.com$/, "Bing"], [/(^|\.)duckduckgo\.com$/, "DuckDuckGo"],
  [/(^|\.)yahoo\./, "Yahoo"], [/(^|\.)ecosia\.org$/, "Ecosia"], [/(^|\.)yandex\./, "Yandex"],
  [/(^|\.)baidu\.com$/, "Baidu"], [/(^|\.)search\.brave\.com$/, "Brave Search"], [/(^|\.)startpage\.com$/, "Startpage"],
];
const SOCIAL: [RegExp, string][] = [
  [/(^|\.)(facebook\.com|fb\.com|fb\.me)$/, "Facebook"], [/(^|\.)instagram\.com$/, "Instagram"],
  [/(^|\.)(t\.co|twitter\.com|x\.com)$/, "X (Twitter)"], [/(^|\.)linkedin\.com$|(^|\.)lnkd\.in$/, "LinkedIn"],
  [/(^|\.)tiktok\.com$/, "TikTok"], [/(^|\.)pinterest\./, "Pinterest"], [/(^|\.)youtube\.com$|(^|\.)youtu\.be$/, "YouTube"],
  [/(^|\.)reddit\.com$/, "Reddit"], [/(^|\.)threads\.net$/, "Threads"], [/(^|\.)whatsapp\.com$|^wa\.me$/, "WhatsApp"],
  [/(^|\.)nextdoor\./, "Nextdoor"],
];

/** "www.google.co.uk" -> Google (a search engine). Null host -> typed in or bookmarked. */
export function sourceOf(host: string | null): { name: string; kind: SourceKind } {
  const h = (host ?? "").toLowerCase().replace(/^www\./, "").trim();
  if (!h) return { name: "Typed in or bookmarked", kind: "direct" };
  for (const [re, name] of SEARCH) if (re.test(h)) return { name, kind: "search" };
  for (const [re, name] of SOCIAL) if (re.test(h)) return { name, kind: "social" };
  return { name: h, kind: "website" };
}

/** "/" -> "Home page", "/about-us" -> the page's own title when we know it, else "About us". */
export function pageName(path: string, titles: Record<string, string> = {}): string {
  const p = path.split(/[?#]/)[0].replace(/\/+$/, "") || "/";
  if (p === "/") return titles[""] || "Home page";
  const slug = p.split("/").filter(Boolean).pop() ?? "";
  if (titles[slug]) return titles[slug];
  const words = decodeURIComponent(slug).replace(/[-_]+/g, " ").trim();
  return words ? words.charAt(0).toUpperCase() + words.slice(1) : p;
}

const dayKey = (d: Date) => d.toISOString().slice(0, 10);

/** Sums up one period of visits. Bots never reach the database; unknown devices count as computers. */
export function summarise(rows: VisitRow[], from: Date, days: number, ownHosts: string[] = []): Period {
  const views = rows.filter((r) => r.event === "pageview");
  // Visitors are counted once a day (the privacy hash changes daily), so a day's visitors are its unique hashes.
  const perDay = new Map<string, Set<string>>();
  for (let i = 0; i < days; i++) perDay.set(dayKey(new Date(from.getTime() + i * 86_400_000)), new Set());
  for (const v of views) perDay.get(v.created_at.slice(0, 10))?.add(v.visitor_hash ?? `anon-${v.created_at}`);
  const daily = [...perDay].map(([d, s]) => [d, s.size] as [string, number]);
  const visitors = daily.reduce((n, [, c]) => n + c, 0);

  // Where each visitor came from: the first page they opened that day.
  const first = new Map<string, VisitRow>();
  for (const v of [...views].sort((a, b) => a.created_at.localeCompare(b.created_at))) {
    const k = `${v.created_at.slice(0, 10)}|${v.visitor_hash}`;
    if (!first.has(k)) first.set(k, v);
  }
  const own = new Set(ownHosts.map((h) => h.toLowerCase().replace(/^www\./, "")));
  const src = new Map<string, Source>();
  for (const v of first.values()) {
    const host = v.referrer_host && own.has(v.referrer_host.toLowerCase().replace(/^www\./, "")) ? null : v.referrer_host;
    const s = sourceOf(host);
    const cur = src.get(s.name) ?? { ...s, visitors: 0 };
    cur.visitors++;
    src.set(s.name, cur);
  }

  const pageCount = new Map<string, number>();
  for (const v of views) {
    const p = v.path.split(/[?#]/)[0].replace(/\/+$/, "") || "/";
    pageCount.set(p, (pageCount.get(p) ?? 0) + 1);
  }

  const devices = { phone: 0, computer: 0, tablet: 0 };
  for (const v of first.values()) {
    if (v.device === "mobile") devices.phone++;
    else if (v.device === "tablet") devices.tablet++;
    else devices.computer++;
  }

  return {
    visitors,
    views: views.length,
    messages: rows.filter((r) => r.event === "form_submit").length,
    clicks: rows.filter((r) => r.event === "cta_click").length,
    daily,
    sources: [...src.values()].sort((a, b) => b.visitors - a.visitors),
    pages: [...pageCount].map(([path, n]) => ({ path, views: n })).sort((a, b) => b.views - a.views),
    devices,
  };
}

/** Percentage change, or null when there's nothing to compare with. */
export function change(now: number, before: number): number | null {
  if (before === 0) return null;
  return Math.round(((now - before) / before) * 100);
}

/** Visitors who arrived from search engines (Google, Bing and the rest). */
export function searchVisitors(p: Period) {
  return p.sources.filter((s) => s.kind === "search").reduce((n, s) => n + s.visitors, 0);
}
