// The calendar: the usual weekly hours (Dot's work hours) plus any day the owner has changed.
// A day can have special hours, be closed, or be busy (open, but no new appointments).
// Pure functions shared by the calendar page, Dot's prompt and the website's booking form.
import { DATE_RE, addDays, type Hours } from "@/lib/apps/bookings";
import type { DayHours } from "@/lib/employees/reception";

export const DAY_STATUSES = ["open", "closed", "busy"] as const;
export type DayStatus = (typeof DAY_STATUSES)[number];
export type DayOverride = { day: string; status: DayStatus; from: string; to: string; note: string };
export type PlanKind = "usual" | "usual-closed" | "special" | "closed" | "busy";
export type DayPlan = { date: string; kind: PlanKind; open: boolean; from: string; to: string; note: string };

export const NOTE_MAX = 200;
const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;
const toMin = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5));

/** Anything from a form or the database becomes a valid day change, or null. */
export function cleanOverride(raw: unknown): DayOverride | null {
  const o = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const day = String(o.day ?? "");
  if (!DATE_RE.test(day) || Number.isNaN(Date.parse(`${day}T00:00:00Z`))) return null;
  const status = DAY_STATUSES.includes(o.status as DayStatus) ? (o.status as DayStatus) : null;
  if (!status) return null;
  const from = TIME.test(String(o.from ?? o.from_time)) ? String(o.from ?? o.from_time) : "09:00";
  let to = TIME.test(String(o.to ?? o.to_time)) ? String(o.to ?? o.to_time) : "17:00";
  if (toMin(to) <= toMin(from)) to = from === "23:59" ? "23:59" : `${String(Math.min(23, Number(from.slice(0, 2)) + 1)).padStart(2, "0")}:${from.slice(3)}`;
  const note = typeof o.note === "string" ? o.note.replace(/\u0000/g, "").replace(/\s+/g, " ").trim().slice(0, NOTE_MAX) : "";
  return { day, status, from, to, note };
}

export const overrideMap = (rows: unknown[] | null | undefined): Record<string, DayOverride> =>
  Object.fromEntries((rows ?? []).map(cleanOverride).filter((o): o is DayOverride => !!o).map((o) => [o.day, o]));

/** Monday = 0. */
export const weekdayIndex = (date: string) => (new Date(`${date}T00:00:00Z`).getUTCDay() + 6) % 7;

/** What a date looks like once any change the owner made is applied. */
export function planFor(date: string, weekly: DayHours[], overrides: Record<string, DayOverride>): DayPlan {
  const o = overrides[date];
  if (o) {
    if (o.status === "open") return { date, kind: "special", open: true, from: o.from, to: o.to, note: o.note };
    return { date, kind: o.status, open: false, from: o.from, to: o.to, note: o.note };
  }
  const w = weekly[weekdayIndex(date)] ?? { open: false, from: "09:00", to: "17:00" };
  return { date, kind: w.open ? "usual" : "usual-closed", open: w.open, from: w.from, to: w.to, note: "" };
}

/** "2026-12" for a date. */
export const monthOf = (date: string) => date.slice(0, 7);
export const MONTH_RE = /^\d{4}-(0[1-9]|1[0-2])$/;

export function shiftMonth(month: string, n: number): string {
  const [y, m] = month.split("-").map(Number);
  const d = new Date(Date.UTC(y, m - 1 + n, 1));
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
}

/** Six full weeks, Monday first, covering the month. */
export function monthGrid(month: string): string[] {
  const first = `${month}-01`;
  const start = addDays(first, -weekdayIndex(first));
  return Array.from({ length: 42 }, (_, i) => addDays(start, i));
}

const WD = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
/** "Fri 25 Dec", in English for prompts. */
export const shortDate = (date: string) => `${WD[weekdayIndex(date)]} ${Number(date.slice(8, 10))} ${MON[Number(date.slice(5, 7)) - 1]}`;

/** Every day the owner changed in the next few weeks, in plain words for Dot. */
export function upcomingChanges(today: string, weekly: DayHours[], overrides: Record<string, DayOverride>, days = 28): string[] {
  const out: string[] = [];
  for (let i = 0; i < days; i++) {
    const d = addDays(today, i);
    const p = planFor(d, weekly, overrides);
    const note = p.note ? ` (${p.note})` : "";
    const when = i === 0 ? `today, ${shortDate(d)}` : i === 1 ? `tomorrow, ${shortDate(d)}` : shortDate(d);
    if (p.kind === "closed") out.push(`Closed ${when}${note}`);
    else if (p.kind === "busy") out.push(`Fully booked ${when}, no new appointments${note}`);
    else if (p.kind === "special") out.push(`Special hours ${when}: ${p.from} to ${p.to}${note}`);
  }
  return out;
}

/** The lines added to Dot's instructions. Empty when nothing is different. */
export function calendarForDot(today: string, weekly: DayHours[], overrides: Record<string, DayOverride>): string {
  const lines = upcomingChanges(today, weekly, overrides);
  return lines.length ? `Changes to the usual hours (from the owner's calendar):\n${lines.map((l) => `- ${l}`).join("\n")}` : "";
}

/** For the website's booking form: closed and busy days offer no times, special hours replace the usual ones. */
export function bookingDays(overrides: Record<string, DayOverride>): Record<string, Hours> {
  return Object.fromEntries(Object.values(overrides).map((o) => [o.day, { open: o.status === "open", from: o.from, to: o.to }]));
}

/** Dot's weekly hours with one date's change applied, so "open right now" is right on special days. */
export function hoursWithToday(weekly: DayHours[], today: string, overrides: Record<string, DayOverride>): DayHours[] {
  const p = planFor(today, weekly, overrides);
  if (!overrides[today]) return weekly;
  return weekly.map((d, i) => (i === weekdayIndex(today) ? { open: p.open, from: p.from, to: p.to } : d));
}
