import { NextResponse } from "next/server";
import { cors, preflight, readConnected } from "@/lib/http/connected";
import { bareHost } from "@/lib/connect";
import { device, referrerHost, visitGeo, visitorHash } from "@/lib/http/visit";

// A page view on a connected website (one built elsewhere), sent by /connect.js.
export const OPTIONS = preflight;

export async function POST(req: Request) {
  const r = await readConnected(req);
  if ("res" in r) return r.res;
  const dev = device(req.headers.get("user-agent") ?? "");
  if (dev === "bot") return new NextResponse(null, { status: 204, headers: cors(r.origin) });
  let ref = referrerHost(r.body.referrer);
  // Moving between the website's own pages isn't a new way in.
  if (ref && bareHost(ref) === bareHost(new URL(r.origin).hostname)) ref = null;
  const path = typeof r.body.path === "string" && r.body.path.startsWith("/") ? r.body.path.slice(0, 300) : "/";
  await r.supabase.rpc("track_event_geo", { p_site: r.siteId, p_path: path, p_referrer_host: ref, p_device: dev, p_visitor_hash: visitorHash(req, r.siteId), p_event: "pageview", ...visitGeo(req) });
  return new NextResponse(null, { status: 204, headers: cors(r.origin) });
}
