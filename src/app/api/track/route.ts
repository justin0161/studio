import { NextResponse } from "next/server";
import { createHash } from "node:crypto";
import { createClient } from "@/lib/supabase/server";
import { clientIp } from "@/lib/http/origin";

// Privacy-friendly analytics: no cookies; visitors are counted with a daily
// rotating hash of IP + user agent, so individuals can't be tracked across days.
function device(ua: string) {
  if (/bot|crawl|spider|slurp|preview|lighthouse/i.test(ua)) return "bot";
  if (/ipad|tablet/i.test(ua)) return "tablet";
  if (/mobi|iphone|android/i.test(ua)) return "mobile";
  return ua ? "desktop" : "unknown";
}

export async function POST(req: Request) {
  let b: Record<string, unknown>;
  try { b = await req.json(); } catch { return new NextResponse(null, { status: 204 }); }
  const siteId = typeof b.siteId === "string" && /^[0-9a-f-]{36}$/i.test(b.siteId) ? b.siteId : null;
  if (!siteId) return new NextResponse(null, { status: 204 });
  const ua = req.headers.get("user-agent") ?? "";
  const dev = device(ua);
  if (dev === "bot") return new NextResponse(null, { status: 204 });
  let refHost: string | null = null;
  try { if (typeof b.referrer === "string" && b.referrer) refHost = new URL(b.referrer).hostname.slice(0, 200); } catch {}
  const host = req.headers.get("host") ?? "";
  if (refHost === host) refHost = null;
  const day = new Date().toISOString().slice(0, 10);
  const salt = process.env.ANALYTICS_SALT ?? "studio-analytics";
  const visitor = createHash("sha256").update(`${salt}|${day}|${siteId}|${clientIp(req)}|${ua}`).digest("hex").slice(0, 32);
  const event = b.event === "cta_click" ? "cta_click" : "pageview";
  const supabase = await createClient();
  await supabase.rpc("track_event", { p_site: siteId, p_path: String(b.path ?? "/").slice(0, 300), p_referrer_host: refHost, p_device: dev, p_visitor_hash: visitor, p_event: event });
  return new NextResponse(null, { status: 204 });
}
