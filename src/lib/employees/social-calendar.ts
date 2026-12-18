// Ziggy's social calendar: every post from every plan, on the day it's meant to go out.
// Pure functions, so the studio and the tests agree on what shows on which day.
import type { SocialPiece, SocialPlan } from "./social";

/** One saved plan (a week, or a single post). `id` is null for the preview shown before upgrading. */
export type PlanRow = { id: string | null; base: string; live: boolean; plan: SocialPlan };
/** A post on the calendar. */
export type CalItem = { row: PlanRow; piece: SocialPiece; index: number; date: string };

/** A local calendar date as YYYY-MM-DD. */
export function dateKey(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}
/** The date `day` days after the plan was made (local time, safe across clock changes). */
export function pieceDate(base: string, day: number): string {
  const b = new Date(base);
  return dateKey(new Date(b.getFullYear(), b.getMonth(), b.getDate() + day));
}
export function parseKey(key: string): Date {
  const [y, m, d] = key.split("-").map(Number);
  return new Date(y, m - 1, d);
}
export function addDays(key: string, n: number): string {
  const d = parseKey(key);
  return dateKey(new Date(d.getFullYear(), d.getMonth(), d.getDate() + n));
}
/** Whole days from a to b. */
export function daysBetween(a: string, b: string): number {
  return Math.round((parseKey(b).getTime() - parseKey(a).getTime()) / 86_400_000);
}

const isWeek = (r: PlanRow) => r.plan.pieces.length > 1;

/**
 * Every post, newest plan first. A newer week replaces the older weeks' unposted posts on the days it covers,
 * so "Plan a fresh week" never leaves two posts fighting for the same day. Posted ones always stay.
 */
export function calendarItems(rows: PlanRow[]): CalItem[] {
  const sorted = [...rows].sort((a, b) => new Date(b.base).getTime() - new Date(a.base).getTime());
  const covered: { from: string; to: string; i: number }[] = [];
  const seen = new Set<string>();
  const out: CalItem[] = [];
  sorted.forEach((row, i) => {
    row.plan.pieces.forEach((piece, index) => {
      const date = pieceDate(row.base, piece.day);
      const posted = piece.status === "posted";
      if (!posted && !piece.pinned && isWeek(row) && covered.some((c) => c.i < i && date >= c.from && date <= c.to)) return;
      // The same post saved twice (an older studio added single posts to the week as well).
      const sig = `${date}|${piece.headline}|${piece.caption.slice(0, 80)}`;
      if (seen.has(sig)) return;
      seen.add(sig);
      out.push({ row, piece, index, date });
    });
    if (isWeek(row)) {
      const days = row.plan.pieces.map((p) => p.day);
      covered.push({ from: pieceDate(row.base, Math.min(...days)), to: pieceDate(row.base, Math.max(6, ...days)), i });
    }
  });
  return out.sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : a.index - b.index));
}

/** What to post now: today's, else the next one waiting, else the latest one that was missed this past week. */
export function nextUp(items: CalItem[], today: string): { item: CalItem; when: "today" | "next" | "late" } | null {
  const waiting = items.filter((x) => x.piece.status !== "posted");
  const t = waiting.find((x) => x.date === today);
  if (t) return { item: t, when: "today" };
  const next = waiting.find((x) => x.date > today);
  if (next) return { item: next, when: "next" };
  const late = waiting.filter((x) => x.date < today && x.date >= addDays(today, -7)).pop();
  return late ? { item: late, when: "late" } : null;
}

/** The weeks (Monday first) that show a month, as rows of 7 date keys. */
export function monthGrid(year: number, month: number): string[][] {
  const first = new Date(year, month, 1);
  const start = new Date(year, month, 1 - ((first.getDay() + 6) % 7));
  const weeks: string[][] = [];
  for (let w = 0; w < 6; w++) {
    const row = Array.from({ length: 7 }, (_, d) => dateKey(new Date(start.getFullYear(), start.getMonth(), start.getDate() + w * 7 + d)));
    if (w >= 4 && parseKey(row[0]).getMonth() !== month) break;
    weeks.push(row);
  }
  return weeks;
}

/** True when the newest week has run out (or there isn't one), so Ziggy should plan the next. */
export function needsNewWeek(rows: PlanRow[], today: string): boolean {
  const weeks = rows.filter((r) => r.id && isWeek(r)).sort((a, b) => new Date(b.base).getTime() - new Date(a.base).getTime());
  if (!weeks[0]) return true;
  const last = pieceDate(weeks[0].base, Math.max(6, ...weeks[0].plan.pieces.map((p) => p.day)));
  return today > last;
}
