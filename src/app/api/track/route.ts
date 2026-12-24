import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { device, referrerHost, visitGeo, visitorHash } from "@/lib/http/visit";

// Visits to websites built and published in Maxxe.
export async function POST(req: Request) {
  let b: Record<string, unknown>;
  try { b = await req.json(); } catch { return new NextResponse(null, { status: 204 }); }
  const siteId = typeof b.siteId === "string" && /^[0-9a-f-]{36}$/i.test(b.siteId) ? b.siteId : null;
  if (!siteId) return new NextResponse(null, { status: 204 });
  const dev = device(req.headers.get("user-agent") ?? "");
  if (dev === "bot") return new NextResponse(null, { status: 204 });
  let refHost = referrerHost(b.referrer);
  if (refHost === (req.headers.get("host") ?? "")) refHost = null;
  const event = b.event === "cta_click" ? "cta_click" : "pageview";
  const supabase = await createClient();
  await supabase.rpc("track_event_geo", { p_site: siteId, p_path: String(b.path ?? "/").slice(0, 300), p_referrer_host: refHost, p_device: dev, p_visitor_hash: visitorHash(req, siteId), p_event: event, ...visitGeo(req) });
  return new NextResponse(null, { status: 204 });
}
