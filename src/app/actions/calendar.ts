"use server";
// The calendar: change any day (special hours, closed, busy) and keep appointments.
// Row Level Security limits every change to the user's own workspace and to editors and above.
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { canEdit, getContext } from "@/lib/data";
import { getWorkspaceSites } from "@/lib/current-site";
import { BOOKING_STATUS, DATE_RE, normalizeBookings, zonedTime, type BookingStatus } from "@/lib/apps/bookings";
import { cleanOverride, type DayOverride, type DayStatus } from "@/lib/calendar";
import type { ActionResult } from "./sites";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;
const MAX_DAYS = 62;

async function editorFor(siteId: string) {
  const ctx = await getContext();
  if (!canEdit(ctx.role)) return { error: "You have view-only access." } as const;
  const sites = await getWorkspaceSites();
  if (typeof siteId !== "string" || !sites.some((s) => s.id === siteId)) return { error: "Choose a website first." } as const;
  return { ctx, supabase: await createClient() } as const;
}

const done = () => {
  revalidatePath("/app/calendar");
  revalidatePath("/app/apps/bookings", "layout");
  revalidatePath("/app/employees/reception");
};

const cleanDays = (days: unknown) => [...new Set((Array.isArray(days) ? days : []).filter((d): d is string => typeof d === "string" && DATE_RE.test(d)))].slice(0, MAX_DAYS);

/** Give one or more days special hours, or mark them closed or busy. */
export async function saveDays(siteId: string, days: string[], change: { status: DayStatus; from?: string; to?: string; note?: string }): Promise<ActionResult<{ saved: DayOverride[] }>> {
  const e = await editorFor(siteId);
  if ("error" in e) return { ok: false, error: e.error! };
  const list = cleanDays(days);
  if (!list.length) return { ok: false, error: "Choose a day first." };
  const saved = list.map((day) => cleanOverride({ ...change, day })).filter((o): o is DayOverride => !!o);
  if (saved.length !== list.length) return { ok: false, error: "That change isn't valid." };
  const now = new Date().toISOString();
  const { error } = await e.supabase.from("calendar_days").upsert(
    saved.map((o) => ({ site_id: siteId, workspace_id: e.ctx.workspace.id, day: o.day, status: o.status, from_time: o.from, to_time: o.to, note: o.note, updated_at: now })),
    { onConflict: "site_id,day" },
  );
  if (error) return { ok: false, error: "Couldn't save that. Please try again." };
  done();
  return { ok: true, saved };
}

/** Put days back to the usual weekly hours. */
export async function resetDays(siteId: string, days: string[]): Promise<ActionResult> {
  const e = await editorFor(siteId);
  if ("error" in e) return { ok: false, error: e.error! };
  const list = cleanDays(days);
  if (!list.length) return { ok: false, error: "Choose a day first." };
  const { error } = await e.supabase.from("calendar_days").delete().eq("site_id", siteId).eq("workspace_id", e.ctx.workspace.id).in("day", list);
  if (error) return { ok: false, error: "Couldn't change that. Please try again." };
  done();
  return { ok: true };
}

export type AppointmentInput = { date: string; time: string; minutes: number; service: string; name: string; phone?: string; email?: string; note?: string };
export type CalendarAppointment = { id: string; service: string; minutes: number; startsAt: string; endsAt: string; name: string; email: string; phone: string; note: string; status: BookingStatus };

async function timezoneFor(supabase: Awaited<ReturnType<typeof createClient>>, siteId: string) {
  const { data } = await supabase.from("site_apps").select("settings").eq("site_id", siteId).eq("app_id", "bookings").maybeSingle();
  return normalizeBookings(data?.settings).timezone;
}

function cleanAppointment(a: AppointmentInput) {
  const str = (v: unknown, n: number) => (typeof v === "string" ? v.replace(/\u0000/g, "").trim().slice(0, n) : "");
  const name = str(a?.name, 200), service = str(a?.service, 80) || "Appointment", email = str(a?.email, 254).toLowerCase(), phone = str(a?.phone, 50), note = str(a?.note, 2000);
  const minutes = Math.round(Number(a?.minutes));
  if (!DATE_RE.test(String(a?.date)) || !TIME.test(String(a?.time))) return { error: "Choose a day and a time." } as const;
  if (!name) return { error: "Add the customer's name." } as const;
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { error: "That email doesn't look right." } as const;
  if (!Number.isFinite(minutes) || minutes < 5 || minutes > 600) return { error: "Choose how long it takes." } as const;
  return { name, service, email, phone, note, minutes, date: a.date, time: a.time } as const;
}

/** An appointment the owner adds themselves, like a phone booking. It's confirmed straight away. */
export async function addAppointment(siteId: string, input: AppointmentInput): Promise<ActionResult<{ appointment: CalendarAppointment }>> {
  const e = await editorFor(siteId);
  if ("error" in e) return { ok: false, error: e.error! };
  const a = cleanAppointment(input);
  if ("error" in a) return { ok: false, error: a.error! };
  const start = zonedTime(a.date, a.time, await timezoneFor(e.supabase, siteId));
  const startsAt = new Date(start).toISOString(), endsAt = new Date(start + a.minutes * 60_000).toISOString();
  const { data, error } = await e.supabase.from("bookings").insert({
    site_id: siteId, workspace_id: e.ctx.workspace.id, service: a.service, minutes: a.minutes, starts_at: startsAt, ends_at: endsAt,
    name: a.name, email: a.email, phone: a.phone || null, note: a.note || null, status: "confirmed",
  }).select("id").single();
  if (error || !data) return { ok: false, error: "Couldn't add the appointment. Please try again." };
  done();
  return { ok: true, appointment: { id: data.id, service: a.service, minutes: a.minutes, startsAt, endsAt, name: a.name, email: a.email, phone: a.phone, note: a.note, status: "confirmed" } };
}

/** Move an appointment to another day or time, or change how long it takes. */
export async function moveAppointment(siteId: string, id: string, date: string, time: string, minutes: number): Promise<ActionResult<{ startsAt: string; endsAt: string }>> {
  const e = await editorFor(siteId);
  if ("error" in e) return { ok: false, error: e.error! };
  const m = Math.round(Number(minutes));
  if (!UUID.test(id) || !DATE_RE.test(date) || !TIME.test(time) || !(m >= 5 && m <= 600)) return { ok: false, error: "Choose a day and a time." };
  const start = zonedTime(date, time, await timezoneFor(e.supabase, siteId));
  const startsAt = new Date(start).toISOString(), endsAt = new Date(start + m * 60_000).toISOString();
  const { data, error } = await e.supabase.from("bookings").update({ starts_at: startsAt, ends_at: endsAt, minutes: m })
    .eq("id", id).eq("site_id", siteId).eq("workspace_id", e.ctx.workspace.id).select("id");
  if (error || !data?.length) return { ok: false, error: "Couldn't move the appointment." };
  done();
  return { ok: true, startsAt, endsAt };
}

export async function setAppointmentStatus(siteId: string, id: string, status: BookingStatus): Promise<ActionResult> {
  const e = await editorFor(siteId);
  if ("error" in e) return { ok: false, error: e.error! };
  if (!UUID.test(id) || !(status in BOOKING_STATUS)) return { ok: false, error: "Not found." };
  const { data, error } = await e.supabase.from("bookings").update({ status }).eq("id", id).eq("site_id", siteId).eq("workspace_id", e.ctx.workspace.id).select("id");
  if (error || !data?.length) return { ok: false, error: "Couldn't save that change." };
  done();
  return { ok: true };
}

export async function deleteAppointment(siteId: string, id: string): Promise<ActionResult> {
  const e = await editorFor(siteId);
  if ("error" in e) return { ok: false, error: e.error! };
  if (!UUID.test(id)) return { ok: false, error: "Not found." };
  const { data, error } = await e.supabase.from("bookings").delete().eq("id", id).eq("site_id", siteId).eq("workspace_id", e.ctx.workspace.id).select("id");
  if (error || !data?.length) return { ok: false, error: "Couldn't delete that." };
  done();
  return { ok: true };
}
