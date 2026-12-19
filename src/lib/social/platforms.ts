// The social media platforms Ziggy can connect to. Shared by the server and the browser:
// nothing secret here, only names, colours and what each platform lets an app do.

export type AccountPlatform = "instagram" | "facebook" | "tiktok" | "linkedin" | "youtube" | "x" | "pinterest";
/** One sign-in can bring several accounts: Meta signs in to Facebook Pages and their Instagram accounts together. */
export type Provider = "meta" | "tiktok" | "linkedin" | "google" | "x" | "pinterest";

export type PlatformInfo = {
  id: AccountPlatform;
  label: string;
  provider: Provider;
  /** Brand colour, for the small badges and charts. */
  color: string;
  /** What the follower count is called there. */
  followers: string;
  /** Whether Ziggy can post for the owner (the platform's API allows it for this kind of account). */
  canPost: boolean;
  /** Whether a post there needs a picture or a video. */
  needsMedia: boolean;
  /** The longest caption the platform accepts. */
  max: number;
};

export const PLATFORMS: PlatformInfo[] = [
  { id: "instagram", label: "Instagram", provider: "meta", color: "#e1306c", followers: "Followers", canPost: true, needsMedia: true, max: 2200 },
  { id: "facebook", label: "Facebook", provider: "meta", color: "#1877f2", followers: "Followers", canPost: true, needsMedia: false, max: 63206 },
  { id: "tiktok", label: "TikTok", provider: "tiktok", color: "#111111", followers: "Followers", canPost: false, needsMedia: true, max: 2200 },
  { id: "linkedin", label: "LinkedIn", provider: "linkedin", color: "#0a66c2", followers: "Connections", canPost: true, needsMedia: false, max: 3000 },
  { id: "youtube", label: "YouTube", provider: "google", color: "#ff0000", followers: "Subscribers", canPost: false, needsMedia: true, max: 5000 },
  { id: "x", label: "X", provider: "x", color: "#000000", followers: "Followers", canPost: true, needsMedia: false, max: 280 },
  { id: "pinterest", label: "Pinterest", provider: "pinterest", color: "#e60023", followers: "Followers", canPost: true, needsMedia: true, max: 500 },
];

export const PROVIDERS: { id: Provider; label: string; platforms: AccountPlatform[] }[] = [
  { id: "meta", label: "Instagram & Facebook", platforms: ["instagram", "facebook"] },
  { id: "tiktok", label: "TikTok", platforms: ["tiktok"] },
  { id: "linkedin", label: "LinkedIn", platforms: ["linkedin"] },
  { id: "google", label: "YouTube", platforms: ["youtube"] },
  { id: "x", label: "X (Twitter)", platforms: ["x"] },
  { id: "pinterest", label: "Pinterest", platforms: ["pinterest"] },
];

/** The parts of Ziggy's page. */
export type HubTab = "accounts" | "create" | "plan" | "library";
export const isHubTab = (v: unknown): v is HubTab => v === "accounts" || v === "create" || v === "plan" || v === "library";

export const platformInfo = (id: string): PlatformInfo | undefined => PLATFORMS.find((p) => p.id === id);
export const isAccountPlatform = (v: unknown): v is AccountPlatform => PLATFORMS.some((p) => p.id === v);
export const isProvider = (v: unknown): v is Provider => PROVIDERS.some((p) => p.id === v);

/** The numbers a platform shares. Missing means the platform doesn't share it. */
export type AccountStats = { followers?: number; following?: number; posts?: number; likes?: number; views?: number; reach?: number };
/** A recent post, as the platform reported it. */
export type AccountPost = {
  id: string; text: string; image: string; url: string; at: string;
  likes?: number; comments?: number; shares?: number; views?: number;
  video?: boolean;
};
/** A connected account, as the browser sees it (never the sign-in tokens). */
export type SocialAccount = {
  id: string; platform: AccountPlatform; external_id: string;
  name: string; handle: string; avatar_url: string; url: string;
  stats: AccountStats; posts: AccountPost[];
  synced_at: string | null; status: "ok" | "expired" | "error"; error: string;
};
export const ACCOUNT_COLS = "id,platform,external_id,name,handle,avatar_url,url,stats,posts,synced_at,status,error";
/** A day of numbers, for the growth chart. */
export type StatDay = { account_id: string; day: string; followers: number | null; likes: number | null; views: number | null };

const n = (v: unknown) => (typeof v === "number" && Number.isFinite(v) && v >= 0 ? Math.round(v) : typeof v === "string" && /^\d{1,15}$/.test(v) ? Number(v) : undefined);
const s = (v: unknown, max = 2000) => (typeof v === "string" ? v.slice(0, max) : "");
const https = (v: unknown) => { const u = s(v); return /^https:\/\/[^\s"'<>]+$/i.test(u) ? u : ""; };

/** Only numbers we can trust, in the shape the app uses. */
export function cleanStats(v: unknown): AccountStats {
  const o = (v && typeof v === "object" ? v : {}) as Record<string, unknown>;
  const out: AccountStats = {};
  for (const k of ["followers", "following", "posts", "likes", "views", "reach"] as const) { const x = n(o[k]); if (x !== undefined) out[k] = x; }
  return out;
}
export function cleanPosts(v: unknown, max = 12): AccountPost[] {
  if (!Array.isArray(v)) return [];
  return v.slice(0, max).flatMap((p) => {
    if (!p || typeof p !== "object") return [];
    const o = p as Record<string, unknown>;
    const id = s(o.id, 200);
    if (!id) return [];
    return [{
      id, text: s(o.text, 3000), image: https(o.image), url: https(o.url), at: s(o.at, 40),
      likes: n(o.likes), comments: n(o.comments), shares: n(o.shares), views: n(o.views), video: o.video === true,
    }];
  });
}

/** Everything added up across accounts. A number only counts where the platform shares it. */
export function totals(accounts: Pick<SocialAccount, "stats" | "posts">[]) {
  const t = { followers: 0, likes: 0, views: 0, comments: 0, posts: 0, has: { followers: false, likes: false, views: false } };
  for (const a of accounts) {
    if (a.stats.followers != null) { t.followers += a.stats.followers; t.has.followers = true; }
    const recentLikes = a.posts.reduce((x, p) => x + (p.likes ?? 0), 0);
    const likes = a.stats.likes ?? recentLikes;
    if (a.stats.likes != null || a.posts.some((p) => p.likes != null)) { t.likes += likes; t.has.likes = true; }
    const views = a.stats.views ?? a.posts.reduce((x, p) => x + (p.views ?? 0), 0);
    if (a.stats.views != null || a.posts.some((p) => p.views != null)) { t.views += views; t.has.views = true; }
    t.comments += a.posts.reduce((x, p) => x + (p.comments ?? 0), 0);
    t.posts += a.stats.posts ?? a.posts.length;
  }
  return t;
}

/** Likes + comments + shares per post, as a share of followers: the usual "engagement rate". */
export function engagementRate(a: Pick<SocialAccount, "stats" | "posts">): number | null {
  const f = a.stats.followers;
  const counted = a.posts.filter((p) => p.likes != null || p.comments != null);
  if (!f || !counted.length) return null;
  const per = counted.reduce((x, p) => x + (p.likes ?? 0) + (p.comments ?? 0) + (p.shares ?? 0), 0) / counted.length;
  return Math.round((per / f) * 1000) / 10;
}

/** Short numbers like Instagram shows them: 1,204 / 12.4K / 1.2M. */
export function compact(v: number): string {
  if (v < 10_000) return v.toLocaleString("en-GB");
  if (v < 1_000_000) return `${(v / 1000).toFixed(v < 100_000 ? 1 : 0).replace(/\.0$/, "")}K`;
  return `${(v / 1_000_000).toFixed(1).replace(/\.0$/, "")}M`;
}

/** Growth over the days we have: the first and last known follower counts. */
export function growth(days: StatDay[], accountIds: string[]): { from: number; to: number; series: { day: string; value: number }[] } | null {
  const byDay = new Map<string, number>();
  const last = new Map<string, number>();
  const sorted = [...days].filter((d) => accountIds.includes(d.account_id)).sort((a, b) => a.day.localeCompare(b.day));
  for (const d of sorted) {
    if (d.followers != null) last.set(d.account_id, d.followers);
    byDay.set(d.day, [...last.values()].reduce((x, y) => x + y, 0));
  }
  const series = [...byDay].map(([day, value]) => ({ day, value }));
  if (series.length < 2) return null;
  return { from: series[0].value, to: series.at(-1)!.value, series };
}
