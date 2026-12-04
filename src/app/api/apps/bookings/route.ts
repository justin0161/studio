import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { sameOrigin } from "@/lib/http/origin";
import { loadPublicSite } from "@/lib/apps/public";
import { DATE_RE, dateIn, freeSlots, type Busy } from "@/lib/apps/bookings";

// The public side of the Bookings app: free times for a day, and making a booking.
const SLUG = /^[a-z0-9-]{3,48}$/;

async function busyOn(siteId: string, date: string): Promise<Busy[]> {
  const supabase = await createClient();
  // A generous window around the day covers every time zone.
  const from = new Date(`${date}T00:00:00Z`).getTime() - 36 * 3600_000;
  const to = from + 96 * 3600_000;
  const { data } = await supabase.rpc("get_booking_busy", { p_site: siteId, p_from: new Date(from).toISOString(), p_to: new Date(to).toISOString() });
  return ((data ?? []) as { starts_at: string; ends_at: string }[]).map((b) => ({ start: Date.parse(b.starts_at), end: Date.parse(b.ends_at) }));
}

export async function GET(req: Request) {
  const u = new URL(req.url);
  const slug = u.searchParams.get("slug") ?? "", date = u.searchParams.get("date") ?? "", service = u.searchParams.get("service") ?? "";
  if (!SLUG.test(slug) || !DATE_RE.test(date)) return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  const site = await loadPublicSite(slug);
  const s = site?.bookings;
  if (!site || !s) return NextResponse.json({ error: "Bookings aren't available" }, { status: 404 });
  const svc = s.services.find((x) => x.name === service);
  if (!svc) return NextResponse.json({ error: "Unknown service" }, { status: 400 });
  const slots = freeSlots(s, date, svc.minutes, await busyOn(site.id, date), Date.now());
  return NextResponse.json({ slots }, { headers: { "Cache-Control": "no-store" } });
}

export async function POST(req: Request) {
  if (!sameOrigin(req)) return NextResponse.json({ error: "Bad origin" }, { status: 403 });
  let b: Record<string, unknown>;
  try { b = await req.json(); } catch { return NextResponse.json({ error: "Invalid request" }, { status: 400 }); }
  if (b.company_website) return NextResponse.json({ ok: true, status: "pending" }); // honeypot
  const str = (v: unknown, n: number) => (typeof v === "string" ? v.trim().slice(0, n) : "");
  const slug = str(b.slug, 48), service = str(b.service, 80), name = str(b.name, 200), email = str(b.email, 254), phone = str(b.phone, 50), note = str(b.note, 2000);
  const at = Number(b.at);
  if (!SLUG.test(slug) || !Number.isFinite(at)) return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  if (!name || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return NextResponse.json({ error: "Please enter your name and a valid email." }, { status: 400 });
  const site = await loadPublicSite(slug);
  const s = site?.bookings;
  if (!site || !s) return NextResponse.json({ error: "Bookings aren't available right now." }, { status: 404 });
  const svc = s.services.find((x) => x.name === service);
  if (!svc) return NextResponse.json({ error: "Please choose a service." }, { status: 400 });
  // Only times the widget could have offered: inside opening hours, on the grid, free and in range.
  const date = dateIn(at, s.timezone);
  const ok = freeSlots(s, date, svc.minutes, await busyOn(site.id, date), Date.now()).some((x) => x.at === at);
  if (!ok) return NextResponse.json({ error: "Sorry, that time has just gone. Please pick another.", taken: true }, { status: 409 });
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("submit_booking", { p_site: site.id, p_service: svc.name, p_starts: new Date(at).toISOString(), p_name: name, p_email: email, p_phone: phone, p_note: note });
  if (error) return NextResponse.json({ error: error.message.includes("RATE_LIMIT") ? "Lots of bookings right now. Please try again in a few minutes." : "Couldn't make the booking. Please try again." }, { status: 429 });
  if (data === "taken") return NextResponse.json({ error: "Sorry, that time has just gone. Please pick another.", taken: true }, { status: 409 });
  if (data !== "pending" && data !== "confirmed") return NextResponse.json({ error: "Bookings aren't available right now." }, { status: 400 });
  return NextResponse.json({ ok: true, status: data });
}
