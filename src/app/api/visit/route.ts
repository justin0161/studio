import { NextResponse } from "next/server";
import { createHash } from "node:crypto";
import { createClient } from "@/lib/supabase/server";
import { clientIp, sameOrigin } from "@/lib/http/origin";
import { isMarketingPath } from "@/lib/domains";

// Visits to Work Office App's own pages, for the admin page. Cookie-free: a visitor is a daily
// rotating hash of IP + browser, so nobody can be followed from one day to the next.
function device(ua: string) {
  if (/bot|crawl|spider|slurp|preview|lighthouse|headless/i.test(ua)) return "bot";
  if (/ipad|tablet/i.test(ua)) return "tablet";
  if (/mobi|iphone|android/i.test(ua)) return "mobile";
  return ua ? "desktop" : "unknown";
}

export async function POST(req: Request) {
  if (!sameOrigin(req)) return new NextResponse(null, { status: 204 });
  let b: Record<string, unknown>;
  try { b = JSON.parse(await req.text()); } catch { return new NextResponse(null, { status: 204 }); }
  const path = typeof b.path === "string" ? b.path.slice(0, 300) : "";
  if (!path.startsWith("/") || !isMarketingPath(path) || path.startsWith("/admin")) return new NextResponse(null, { status: 204 });
  const ua = req.headers.get("user-agent") ?? "";
  const dev = device(ua);
  if (dev === "bot") return new NextResponse(null, { status: 204 });
  let refHost: string | null = null;
  try { if (typeof b.referrer === "string" && b.referrer) refHost = new URL(b.referrer).hostname.slice(0, 200); } catch {}
  const host = (req.headers.get("x-forwarded-host") ?? req.headers.get("host") ?? "").split(":")[0];
  if (refHost === host) refHost = null;
  // Vercel adds the visitor's country; elsewhere it's simply left out.
  const country = (req.headers.get("x-vercel-ip-country") ?? "").toUpperCase();
  const day = new Date().toISOString().slice(0, 10);
  const salt = process.env.ANALYTICS_SALT ?? "studio-analytics";
  const visitor = createHash("sha256").update(`${salt}|${day}|caspa|${clientIp(req)}|${ua}`).digest("hex").slice(0, 32);
  const supabase = await createClient();
  await supabase.rpc("track_site_visit", { p_path: path, p_referrer_host: refHost, p_device: dev, p_country: /^[A-Z]{2}$/.test(country) ? country : null, p_visitor_hash: visitor });
  return new NextResponse(null, { status: 204 });
}
