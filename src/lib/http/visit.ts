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
