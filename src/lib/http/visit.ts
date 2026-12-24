import "server-only";
import { createHash } from "node:crypto";
import { clientIp } from "./origin";

// Privacy-friendly analytics: no cookies; visitors are counted with a daily
// rotating hash of IP + user agent, so individuals can't be tracked across days.
export function device(ua: string) {
  if (/bot|crawl|spider|slurp|preview|lighthouse/i.test(ua)) return "bot";
  if (/ipad|tablet/i.test(ua)) return "tablet";
  if (/mobi|iphone|android/i.test(ua)) return "mobile";
  return ua ? "desktop" : "unknown";
}

export function visitorHash(req: Request, siteId: string) {
  const day = new Date().toISOString().slice(0, 10);
  const salt = process.env.ANALYTICS_SALT ?? "studio-analytics";
  return createHash("sha256").update(`${salt}|${day}|${siteId}|${clientIp(req)}|${req.headers.get("user-agent") ?? ""}`).digest("hex").slice(0, 32);
}

export function referrerHost(raw: unknown): string | null {
  try { return typeof raw === "string" && raw ? new URL(raw).hostname.slice(0, 200) : null; } catch { return null; }
}

/** Roughly where a visitor is, from the hosting platform's location headers (Vercel). Rounded to about 10 km. */
export function visitGeo(req: Request) {
  const h = req.headers;
  const country = (h.get("x-vercel-ip-country") ?? "").toUpperCase();
  let city = h.get("x-vercel-ip-city") ?? "";
  try { city = decodeURIComponent(city); } catch { /* keep as sent */ }
  const lat = Number(h.get("x-vercel-ip-latitude")), lng = Number(h.get("x-vercel-ip-longitude"));
  const ok = h.get("x-vercel-ip-latitude") != null && Number.isFinite(lat) && Number.isFinite(lng) && Math.abs(lat) <= 90 && Math.abs(lng) <= 180;
  return {
    p_country: /^[A-Z]{2}$/.test(country) ? country : null,
    p_city: city.trim().slice(0, 80) || null,
    p_lat: ok ? Math.round(lat * 10) / 10 : null,
    p_lng: ok ? Math.round(lng * 10) / 10 : null,
  };
}
