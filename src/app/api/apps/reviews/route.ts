import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { sameOrigin } from "@/lib/http/origin";
import { loadPublicSite } from "@/lib/apps/public";

// Visitors leaving a review through the Reviews app.
export async function POST(req: Request) {
  if (!sameOrigin(req)) return NextResponse.json({ error: "Bad origin" }, { status: 403 });
  let b: Record<string, unknown>;
  try { b = await req.json(); } catch { return NextResponse.json({ error: "Invalid request" }, { status: 400 }); }
  if (b.company_website) return NextResponse.json({ ok: true, status: "pending" });
  const str = (v: unknown, n: number) => (typeof v === "string" ? v.trim().slice(0, n) : "");
  const slug = str(b.slug, 48), name = str(b.name, 120), email = str(b.email, 254), body = str(b.body, 2000);
  const rating = Number(b.rating);
  if (!/^[a-z0-9-]{3,48}$/.test(slug)) return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  if (!(rating >= 1 && rating <= 5 && Number.isInteger(rating))) return NextResponse.json({ error: "Please choose a star rating." }, { status: 400 });
  if (!name || !body) return NextResponse.json({ error: "Please add your name and a few words." }, { status: 400 });
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return NextResponse.json({ error: "That email doesn't look right." }, { status: 400 });
  const site = await loadPublicSite(slug);
  if (!site?.reviews) return NextResponse.json({ error: "Reviews aren't open right now." }, { status: 404 });
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("submit_review", { p_site: site.id, p_rating: rating, p_name: name, p_email: email, p_body: body });
  if (error) return NextResponse.json({ error: error.message.includes("RATE_LIMIT") ? "Lots of reviews right now. Please try again shortly." : "Couldn't send your review." }, { status: 429 });
  if (data !== "pending" && data !== "approved") return NextResponse.json({ error: "Reviews aren't open right now." }, { status: 400 });
  return NextResponse.json({ ok: true, status: data });
}
