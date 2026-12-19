// When Ziggy posts by himself: turning "day 3 of this plan at 18:30" into an exact moment in the
// owner's own time zone. Pure, so the server, the browser and the tests agree.
import type { SocialPiece, SocialPlan } from "@/lib/employees/social";

/** A real IANA time zone name, like "Europe/London". */
export function isTimeZone(tz: unknown): tz is string {
  if (typeof tz !== "string" || !/^[A-Za-z_]+(\/[A-Za-z0-9_+-]+){0,2}$/.test(tz) || tz.length > 60) return false;
  try { new Intl.DateTimeFormat("en", { timeZone: tz }); return true; } catch { return false; }
}

/** The calendar date (YYYY-MM-DD) of a moment, in a time zone. */
export function dateIn(at: Date, tz: string): string {
  const p = Object.fromEntries(new Intl.DateTimeFormat("en-CA", { timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(at).map((x) => [x.type, x.value]));
  return `${p.year}-${p.month}-${p.day}`;
}

/** How far a time zone is ahead of UTC at a moment, in minutes. */
function offsetMin(at: Date, tz: string): number {
  const p = Object.fromEntries(new Intl.DateTimeFormat("en-US", { timeZone: tz, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit" }).formatToParts(at).map((x) => [x.type, x.value]));
  const asUtc = Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour % 24, +p.minute, +p.second);
  return Math.round((asUtc - at.getTime()) / 60_000);
}

/** The exact moment a local date and time ("2026-03-29", "18:30") happens in a time zone. */
export function zonedMoment(date: string, time: string, tz: string): Date {
  const [y, m, d] = date.split("-").map(Number);
  const [hh, mm] = time.split(":").map(Number);
  const guess = Date.UTC(y, m - 1, d, hh, mm);
  // Two passes settle the offset, even on the days the clocks change.
  let at = guess - offsetMin(new Date(guess), tz) * 60_000;
  at = guess - offsetMin(new Date(at), tz) * 60_000;
  return new Date(at);
}

/** The local date `day` days after the plan was made. */
export function planDate(base: string, day: number, tz: string): string {
  const start = dateIn(new Date(base), tz);
  const [y, m, d] = start.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d + day)).toISOString().slice(0, 10);
}

export const DEFAULT_TIME = "18:00";

/** Whether Ziggy should post this piece by himself: approved, for connected accounts, and not posted everywhere yet. */
export function wantsAutoPost(p: SocialPiece): boolean {
  if (p.status !== "approved" || !p.accounts?.length) return false;
  const done = new Set((p.published ?? []).map((x) => x.account));
  return p.accounts.some((a) => !done.has(a));
}

/** The posts in a plan that Ziggy should post by himself, and when. */
export function dueTimes(plan: SocialPlan, base: string, tz: string): { piece_id: string; due_at: string }[] {
  return plan.pieces.filter(wantsAutoPost).map((p) => ({ piece_id: p.id, due_at: zonedMoment(planDate(base, p.day, tz), p.time ?? DEFAULT_TIME, tz).toISOString() }));
}

/**
 * Keep what Ziggy already posted when the owner saves from an older copy of the plan,
 * so a post never goes out twice.
 */
export function keepPosted(saved: SocialPlan | null, next: SocialPlan): SocialPlan {
  if (!saved) return next;
  const old = new Map(saved.pieces.map((p) => [p.id, p]));
  return {
    ...next,
    pieces: next.pieces.map((p) => {
      const o = old.get(p.id);
      if (!o?.published?.length) return p;
      const seen = new Set((p.published ?? []).map((x) => `${x.account}|${x.url}`));
      const published = [...(p.published ?? []), ...o.published.filter((x) => !seen.has(`${x.account}|${x.url}`))];
      return { ...p, published, ...(o.status === "posted" ? { status: "posted" as const, postedAt: o.postedAt ?? p.postedAt } : {}) };
    }),
  };
}

/** The words that go out on one platform: its own version, else the caption with its hashtags. */
export function postText(p: SocialPiece, platform: string): string {
  const own = p.versions?.[platform];
  if (own?.trim()) return own.trim();
  const tags = p.hashtags.filter((t) => !p.caption.includes(`#${t}`)).map((t) => `#${t}`).join(" ");
  return [p.caption.trim(), tags].filter(Boolean).join("\n\n");
}

/** When to try again after a post didn't go out: 10 minutes, then 30. */
export function retryAt(now: Date, tries: number): string {
  return new Date(now.getTime() + (tries <= 1 ? 10 : 30) * 60_000).toISOString();
}

/** The browser's own time zone, so Ziggy posts at the owner's local time. */
export function localZone(): string {
  try { return Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC"; } catch { return "UTC"; }
}
