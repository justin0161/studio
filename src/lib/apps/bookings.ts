// Bookings: services, opening hours and the arithmetic that turns them into bookable times.
// Shared by the owner's settings screen, the public booking widget and the server that checks
// every booking, so all three always agree on which times are free.
import type { SiteDoc } from "@/lib/site/schema";

export const DAYS = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"] as const;
export type Day = (typeof DAYS)[number];
export const DAY_LABEL: Record<Day, string> = { mon: "Monday", tue: "Tuesday", wed: "Wednesday", thu: "Thursday", fri: "Friday", sat: "Saturday", sun: "Sunday" };

export type Service = { name: string; minutes: number; price: string };
export type Hours = { open: boolean; from: string; to: string };
export type BookingSettings = {
  services: Service[];
  hours: Record<Day, Hours>;
  /** Minutes between possible start times. */
  interval: number;
  noticeHours: number;
  daysAhead: number;
  autoConfirm: boolean;
  timezone: string;
  button: string;
  intro: string;
  position: "left" | "right";
  /** Dates the owner changed in the calendar (closed, busy or special hours). Loaded with the site, never stored here. */
  days?: Record<string, Hours>;
};

/** The hours for one date: a calendar change if there is one, else the usual weekday hours. */
export const hoursOn = (s: BookingSettings, date: string): Hours => s.days?.[date] ?? s.hours[dayOf(date)];

const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;
const clampInt = (v: unknown, lo: number, hi: number, d: number) => {
  const n = typeof v === "number" ? v : typeof v === "string" ? parseInt(v, 10) : NaN;
  return Number.isFinite(n) ? Math.min(hi, Math.max(lo, Math.round(n))) : d;
};
const text = (v: unknown, max: number, d = "") => (typeof v === "string" ? v.trim().slice(0, max) : d);

export function validTimezone(tz: unknown): string {
  if (typeof tz !== "string" || !tz || tz.length > 64) return "Europe/London";
  try { new Intl.DateTimeFormat("en-GB", { timeZone: tz }); return tz; } catch { return "Europe/London"; }
}

export const toMinutes = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5));
export const fromMinutes = (m: number) => `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;

export function defaultBookings(doc?: SiteDoc): BookingSettings {
  // Start from the services the website already describes, so the widget makes sense straight away.
  const features = doc?.pages.flatMap((p) => p.sections).find((s) => s.type === "features")?.props as { items?: { title: string }[] } | undefined;
  const names = (features?.items ?? []).map((i) => i.title.trim()).filter((t) => t && t.length <= 60).slice(0, 4);
  const weekday: Hours = { open: true, from: "09:00", to: "17:00" };
  return {
    services: (names.length ? names : ["Appointment"]).map((name) => ({ name, minutes: 60, price: "" })),
    hours: { mon: weekday, tue: weekday, wed: weekday, thu: weekday, fri: weekday, sat: { open: true, from: "10:00", to: "14:00" }, sun: { open: false, from: "10:00", to: "14:00" } },
    interval: 30,
    noticeHours: 2,
    daysAhead: 30,
    autoConfirm: false,
    timezone: "Europe/London",
    button: "Book now",
    intro: "Pick a time that suits you. We'll confirm by email or phone.",
    position: "right",
  };
}

export function normalizeBookings(raw: unknown): BookingSettings {
  const d = defaultBookings();
  const o = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const seen = new Set<string>();
  const services = (Array.isArray(o.services) ? o.services : []).flatMap((s): Service[] => {
    const x = (s && typeof s === "object" ? s : {}) as Record<string, unknown>;
    const name = text(x.name, 80);
    if (!name || seen.has(name.toLowerCase())) return [];
    seen.add(name.toLowerCase());
    return [{ name, minutes: clampInt(x.minutes, 5, 600, 60), price: text(x.price, 24) }];
  }).slice(0, 12);
  const hoursIn = (o.hours && typeof o.hours === "object" ? o.hours : {}) as Record<string, unknown>;
  const hours = Object.fromEntries(DAYS.map((day) => {
    const h = (hoursIn[day] && typeof hoursIn[day] === "object" ? hoursIn[day] : {}) as Record<string, unknown>;
    const from = typeof h.from === "string" && TIME.test(h.from) ? h.from : d.hours[day].from;
    let to = typeof h.to === "string" && TIME.test(h.to) ? h.to : d.hours[day].to;
    if (toMinutes(to) <= toMinutes(from)) to = fromMinutes(Math.min(23 * 60 + 59, toMinutes(from) + 60));
    return [day, { open: typeof h.open === "boolean" ? h.open : d.hours[day].open, from, to }];
  })) as Record<Day, Hours>;
  return {
    services: services.length ? services : d.services,
    hours,
    interval: [10, 15, 20, 30, 45, 60, 90, 120].includes(Number(o.interval)) ? Number(o.interval) : d.interval,
    noticeHours: clampInt(o.noticeHours, 0, 168, d.noticeHours),
    daysAhead: clampInt(o.daysAhead, 1, 60, d.daysAhead),
    autoConfirm: typeof o.autoConfirm === "boolean" ? o.autoConfirm : d.autoConfirm,
    timezone: validTimezone(o.timezone),
    button: text(o.button, 30) || d.button,
    intro: text(o.intro, 200, d.intro),
    position: o.position === "left" ? "left" : "right",
  };
}

// ------------------------------------------------------------------ time zones

/** How far a time zone is ahead of UTC at a given moment, in milliseconds. */
function tzOffset(at: number, tz: string): number {
  const parts = Object.fromEntries(new Intl.DateTimeFormat("en-US", {
    timeZone: tz, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit",
  }).formatToParts(new Date(at)).map((p) => [p.type, p.value]));
  const asUtc = Date.UTC(+parts.year, +parts.month - 1, +parts.day, +parts.hour, +parts.minute, +parts.second);
  return asUtc - Math.floor(at / 1000) * 1000;
}

/** The moment a wall-clock time happens in a time zone, e.g. 09:00 on 2026-12-07 in London. */
export function zonedTime(date: string, time: string, tz: string): number {
  const [y, m, d] = date.split("-").map(Number);
  const guess = Date.UTC(y, m - 1, d, Number(time.slice(0, 2)), Number(time.slice(3, 5)));
  const first = guess - tzOffset(guess, tz);
  return guess - tzOffset(first, tz);
}

/** Today's date (YYYY-MM-DD) in a time zone. */
export function dateIn(at: number, tz: string): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date(at));
}

export function addDays(date: string, n: number): string {
  const [y, m, d] = date.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10);
}

export const dayOf = (date: string): Day => {
  const [y, m, d] = date.split("-").map(Number);
  return DAYS[(new Date(Date.UTC(y, m - 1, d)).getUTCDay() + 6) % 7];
};

export const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

/** The dates visitors can choose: today onwards, only days the business is open. */
export function bookableDates(s: BookingSettings, now: number): string[] {
  const today = dateIn(now, s.timezone);
  const out: string[] = [];
  for (let i = 0; i <= s.daysAhead; i++) {
    const d = addDays(today, i);
    if (hoursOn(s, d).open) out.push(d);
  }
  return out;
}

export type Busy = { start: number; end: number };

/** Free start times on a date for a service, as "HH:MM" plus the exact moment. */
export function freeSlots(s: BookingSettings, date: string, minutes: number, busy: Busy[], now: number): { time: string; at: number }[] {
  if (!DATE_RE.test(date)) return [];
  const h = hoursOn(s, date);
  if (!h.open) return [];
  const earliest = now + s.noticeHours * 3600_000;
  const latest = now + (s.daysAhead + 1) * 86_400_000;
  const out: { time: string; at: number }[] = [];
  for (let t = toMinutes(h.from); t + minutes <= toMinutes(h.to); t += s.interval) {
    const time = fromMinutes(t);
    const at = zonedTime(date, time, s.timezone);
    const end = at + minutes * 60_000;
    if (at < earliest || at > latest) continue;
    if (busy.some((b) => b.start < end && b.end > at)) continue;
    out.push({ time, at });
  }
  return out;
}

export const BOOKING_STATUS = {
  pending: { label: "Waiting for you", tone: "bg-warn-soft text-warn" },
  confirmed: { label: "Confirmed", tone: "bg-good-soft text-good" },
  completed: { label: "Done", tone: "bg-soft text-ink-2" },
  cancelled: { label: "Cancelled", tone: "bg-bad-soft text-bad" },
} as const;
export type BookingStatus = keyof typeof BOOKING_STATUS;
