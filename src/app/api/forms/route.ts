import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { sameOrigin } from "@/lib/http/origin";
import { appHref } from "@/lib/domains";
import { deliverLead } from "@/lib/mail/deliver-lead";

// Receives contact-form enquiries from published websites.
export async function POST(req: Request) {
  if (!sameOrigin(req)) return NextResponse.json({ error: "Bad origin" }, { status: 403 });
  let b: Record<string, unknown>;
  try { b = await req.json(); } catch { return NextResponse.json({ error: "Invalid request" }, { status: 400 }); }
  if (b.company_website) return NextResponse.json({ ok: true }); // honeypot: silently drop bots
  const s = (v: unknown, n: number) => (typeof v === "string" ? v.trim().slice(0, n) : "");
  const siteId = s(b.siteId, 40), name = s(b.name, 200), email = s(b.email, 254), phone = s(b.phone, 50), message = s(b.message, 5000), path = s(b.path, 300);
  if (!/^[0-9a-f-]{36}$/i.test(siteId)) return NextResponse.json({ error: "Invalid form" }, { status: 400 });
  if (!name || !message || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return NextResponse.json({ error: "Please fill in your name, a valid email and a message." }, { status: 400 });
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("submit_lead", { p_site: siteId, p_path: path, p_name: name, p_email: email, p_phone: phone, p_message: message, p_data: {} });
  if (error) return NextResponse.json({ error: error.message.includes("RATE_LIMIT") ? "Too many messages right now. Please try again shortly." : "Could not send your message." }, { status: 429 });
  if (!data) return NextResponse.json({ error: "This website isn't accepting messages." }, { status: 404 });
  // Email the owner too, if they chose that. A failed email never loses the message: it's saved above.
  const inbox = appHref("/app/leads");
  try { await deliverLead(siteId, { name, email, phone, message, path }, inbox.startsWith("http") ? inbox : new URL(inbox, req.url).toString()); } catch { /* the inbox still has it */ }
  await supabase.rpc("track_event", { p_site: siteId, p_path: path, p_referrer_host: null, p_device: null, p_visitor_hash: null, p_event: "form_submit" });
  return NextResponse.json({ ok: true });
}
