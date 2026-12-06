import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { readVisitorRequest, str, fail, busy, UUID } from "@/lib/http/public-api";
import { EMAIL_RE } from "@/lib/apps/collections";

// RSVP to an event. Places are counted in the database, so an event can't be overbooked.
export async function POST(req: Request) {
  const r = await readVisitorRequest(req);
  if ("res" in r) return r.res;
  if ("bot" in r) return NextResponse.json({ ok: true, guests: 1, link: null });
  const { body: b, site } = r;
  if (!site.apps.events) return fail("Events aren't available right now.", 404);
  const item = str(b.item, 36), name = str(b.name, 200), email = str(b.email, 254), guests = Math.round(Number(b.guests) || 1);
  if (!UUID.test(item)) return fail("Invalid request");
  if (!name || !EMAIL_RE.test(email)) return fail("Please enter your name and a valid email.");
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("rsvp_event", { p_site: site.id, p_item: item, p_name: name, p_email: email, p_guests: Math.min(10, Math.max(1, guests)) });
  if (error) return error.message.includes("RATE_LIMIT") ? busy("Lots of replies right now. Please try again shortly.") : fail("Couldn't save your place. Please try again.", 500);
  const d = (data ?? {}) as Record<string, unknown>;
  if (d.error) {
    const left = typeof d.left === "number" ? d.left : 0;
    const msg: Record<string, string> = {
      closed: "This event isn't taking RSVPs online.",
      details: "Please enter your name and a valid email.",
      gone: "This event is no longer listed.",
      past: "This event has already started.",
      full: left > 0 ? `Only ${left} ${left === 1 ? "place" : "places"} left. Please lower the number of guests.` : "Sorry, this event is now full.",
    };
    return fail(msg[String(d.error)] ?? "Couldn't save your place.", 409, { left });
  }
  return NextResponse.json(d);
}
