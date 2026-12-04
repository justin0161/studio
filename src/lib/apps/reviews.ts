// Reviews: what visitors see and how new reviews are published.
const text = (v: unknown, max: number, d = "") => (typeof v === "string" ? v.trim().slice(0, max) : d);

export type ReviewSettings = {
  /** Show the floating "★ 4.9 · 12 reviews" badge on every page. */
  badge: boolean;
  position: "left" | "right";
  title: string;
  ask: string;
  /** Publish new reviews straight away: never, 4 and 5 stars only, or always. */
  autoApprove: "none" | "4" | "all";
};

export const defaultReviews = (): ReviewSettings => ({ badge: true, position: "left", title: "What our customers say", ask: "Write a review", autoApprove: "none" });

export function normalizeReviews(raw: unknown): ReviewSettings {
  const d = defaultReviews();
  const o = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  return {
    badge: typeof o.badge === "boolean" ? o.badge : d.badge,
    position: o.position === "right" ? "right" : "left",
    title: text(o.title, 80) || d.title,
    ask: text(o.ask, 40) || d.ask,
    autoApprove: o.autoApprove === "4" || o.autoApprove === "all" ? o.autoApprove : "none",
  };
}

export type PublicReview = { name: string; rating: number; body: string; reply: string | null; date: string };
export type ReviewSummary = { count: number; average: number | null; items: PublicReview[] };

export function normalizeSummary(raw: unknown): ReviewSummary {
  const o = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const items = (Array.isArray(o.items) ? o.items : []).flatMap((x): PublicReview[] => {
    const r = (x && typeof x === "object" ? x : {}) as Record<string, unknown>;
    const rating = Number(r.rating);
    if (!(rating >= 1 && rating <= 5)) return [];
    return [{ name: text(r.name, 120), rating, body: text(r.body, 2000), reply: typeof r.reply === "string" && r.reply ? r.reply.slice(0, 2000) : null, date: text(r.date, 40) }];
  });
  const average = Number(o.average);
  return { count: Math.max(0, Number(o.count) || 0), average: Number.isFinite(average) && average > 0 ? average : null, items };
}

export const REVIEW_STATUS = {
  pending: { label: "Waiting for approval", tone: "bg-warn-soft text-warn" },
  approved: { label: "Published", tone: "bg-good-soft text-good" },
  hidden: { label: "Hidden", tone: "bg-soft text-ink-3" },
} as const;
export type ReviewStatus = keyof typeof REVIEW_STATUS;
