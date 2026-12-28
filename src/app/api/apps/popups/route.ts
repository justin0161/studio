import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { sameOrigin } from "@/lib/http/origin";
import { appHref } from "@/lib/domains";
import { deliverLead } from "@/lib/mail/deliver-lead";
import { loadPublicSite } from "@/lib/apps/public";
import { checkLead } from "@/lib/apps/popups";

// Visitors answering a popup made with Poppy's Popups app. What they send lands in Enquiries,
// exactly like the contact form, marked with the popup it came from.
export async function POST(req: Request) {
  if (!sameOrigin(req)) return NextResponse.json({ error: "Bad origin" }, { status: 403 });
  let b: Record<string, unknown>;
  try { b = await req.json(); } catch { return NextResponse.json({ error: "Invalid request" }, { status: 400 }); }
  if (b.company_website) return NextResponse.json({ ok: true }); // honeypot: silently drop bots
  const str = (v: unknown, n: number) => (typeof v === "string" ? v.trim().slice(0, n) : "");
  const slug = str(b.slug, 48), path = str(b.path, 300), popupId = str(b.popup, 12);
  if (!/^[a-z0-9-]{3,48}$/.test(slug)) return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  const site = await loadPublicSite(slug);
  const popup = site?.popups?.popups.find((p) => p.id === popupId && p.on);
  if (!site || !popup) return NextResponse.json({ error: "This popup isn't open right now." }, { status: 404 });
  const lead = checkLead(popup, b);
  if (!lead.ok) return NextResponse.json({ error: lead.error }, { status: 400 });
  const message = lead.message || `Sent from the "${popup.name}" popup${popup.offer ? ` (code ${popup.offer})` : ""}.`;
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("submit_lead", {
    p_site: site.id, p_path: path, p_name: lead.name, p_email: lead.email, p_phone: lead.phone, p_message: message,
    p_data: { source: "popup", popup: popup.id, popupName: popup.name },
  });
  if (error) return NextResponse.json({ error: error.message.includes("RATE_LIMIT") ? "Too many messages right now. Please try again shortly." : "Couldn't send that." }, { status: 429 });
  if (!data) return NextResponse.json({ error: "This website isn't accepting messages." }, { status: 404 });
  const inbox = appHref("/app/leads");
  try { await deliverLead(site.id, { name: lead.name, email: lead.email, phone: lead.phone, message, path }, inbox.startsWith("http") ? inbox : new URL(inbox, req.url).toString()); } catch { /* Enquiries still has it */ }
  await supabase.rpc("track_event", { p_site: site.id, p_path: path, p_referrer_host: null, p_device: null, p_visitor_hash: null, p_event: "form_submit" });
  return NextResponse.json({ ok: true });
}
