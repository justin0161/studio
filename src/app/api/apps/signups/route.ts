import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { sameOrigin } from "@/lib/http/origin";
import { loadPublicSite } from "@/lib/apps/public";

// Visitors joining a website's email list through the Email Signups app.
export async function POST(req: Request) {
  if (!sameOrigin(req)) return NextResponse.json({ error: "Bad origin" }, { status: 403 });
  let b: Record<string, unknown>;
  try { b = await req.json(); } catch { return NextResponse.json({ error: "Invalid request" }, { status: 400 }); }
  if (b.company_website) return NextResponse.json({ ok: true });
  const str = (v: unknown, n: number) => (typeof v === "string" ? v.trim().slice(0, n) : "");
  const slug = str(b.slug, 48), email = str(b.email, 254), name = str(b.name, 200), path = str(b.path, 300);
  if (!/^[a-z0-9-]{3,48}$/.test(slug)) return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return NextResponse.json({ error: "Please enter a valid email." }, { status: 400 });
  const site = await loadPublicSite(slug);
  if (!site?.signups) return NextResponse.json({ error: "Signups aren't open right now." }, { status: 404 });
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("subscribe", { p_site: site.id, p_email: email, p_name: name, p_path: path });
  if (error) return NextResponse.json({ error: error.message.includes("RATE_LIMIT") ? "Please try again in a few minutes." : "Couldn't sign you up." }, { status: 429 });
  if (data !== "ok" && data !== "already") return NextResponse.json({ error: "Signups aren't open right now." }, { status: 400 });
  return NextResponse.json({ ok: true, already: data === "already" });
}
