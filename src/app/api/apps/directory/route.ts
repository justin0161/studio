import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { readVisitorRequest, str, fail, busy } from "@/lib/http/public-api";
import { EMAIL_RE } from "@/lib/apps/collections";

// A business asks to be listed. It waits as "pending" until the owner approves it.
export async function POST(req: Request) {
  const r = await readVisitorRequest(req);
  if ("res" in r) return r.res;
  if ("bot" in r) return NextResponse.json({ ok: true });
  const { body: b, site } = r;
  if (!site.apps.directory?.submissions) return fail("This directory isn't taking new listings.", 404);
  const title = str(b.title, 120), email = str(b.email, 254);
  if (!title || !EMAIL_RE.test(email)) return fail("Please enter the name and a valid email.");
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("submit_listing", {
    p_site: site.id, p_title: title, p_category: str(b.category, 60), p_summary: str(b.summary, 300), p_website: str(b.website, 500),
    p_email: email, p_phone: str(b.phone, 50), p_address: str(b.address, 300),
  });
  if (error) return error.message.includes("RATE_LIMIT") ? busy("Lots of submissions right now. Please try again shortly.") : fail("Couldn't send your listing. Please try again.", 500);
  if (data === "closed") return fail("This directory isn't taking new listings.", 404);
  if (data !== "ok") return fail("Please enter the name and a valid email.");
  return NextResponse.json({ ok: true });
}
