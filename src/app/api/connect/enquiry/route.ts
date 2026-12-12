import { NextResponse } from "next/server";
import { cors, preflight, readConnected } from "@/lib/http/connected";

// A message sent with the "Message us" button on a connected website. It lands in Enquiries.
export const OPTIONS = preflight;

export async function POST(req: Request) {
  const r = await readConnected(req);
  if ("res" in r) return r.res;
  const h = cors(r.origin);
  const b = r.body;
  if (b.company_website) return NextResponse.json({ ok: true }, { headers: h }); // honeypot: silently drop bots
  const s = (v: unknown, n: number) => (typeof v === "string" ? v.trim().slice(0, n) : "");
  const name = s(b.name, 200), email = s(b.email, 254), phone = s(b.phone, 50), message = s(b.message, 5000);
  const path = s(b.path, 300).startsWith("/") ? s(b.path, 300) : "/";
  if (!name || !message || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
    return NextResponse.json({ error: "Please fill in your name, a valid email and a message." }, { status: 400, headers: h });
  const { data, error } = await r.supabase.rpc("submit_lead", { p_site: r.siteId, p_path: path, p_name: name, p_email: email, p_phone: phone, p_message: message, p_data: { via: "message-button" } });
  if (error) return NextResponse.json({ error: error.message.includes("RATE_LIMIT") ? "Too many messages right now. Please try again shortly." : "Your message couldn't be sent." }, { status: 429, headers: h });
  if (!data) return NextResponse.json({ error: "This website isn't accepting messages." }, { status: 404, headers: h });
  await r.supabase.rpc("track_event", { p_site: r.siteId, p_path: path, p_referrer_host: null, p_device: null, p_visitor_hash: null, p_event: "form_submit" });
  return NextResponse.json({ ok: true }, { headers: h });
}
