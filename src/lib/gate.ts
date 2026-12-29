// A simple password lock for the whole site, turned on by the SITE_PASSWORD
// environment variable (server-only, never sent to the browser). Visitors enter
// it once; a cookie holding a hash of it then lets them in for 30 days.
import { DOMAINS, PRESS, type Domains } from "@/lib/domains";

export const GATE_COOKIE = "caspa_gate";
export const GATE_MAX_AGE = 60 * 60 * 24 * 30;

export function gatePassword(): string | null {
  const p = process.env.SITE_PASSWORD?.trim();
  return p ? p : null;
}

/** The cookie value for a password: a SHA-256 hash, so the password itself is never stored. */
export async function gateToken(password: string): Promise<string> {
  const bytes = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(`caspa-site-gate:${password}`));
  return Array.from(new Uint8Array(bytes), (b) => b.toString(16).padStart(2, "0")).join("");
}

/** Paths that must stay open so the lock screen itself can load. */
export function gateOpenPath(path: string): boolean {
  // The install code on connected websites (built elsewhere) must keep working while the gate is on:
  // it only counts visits and passes on enquiries, and shows nothing private.
  // The scheduler that posts Ziggy's posts proves itself with its own secret instead, and
  // Twilio's calls to Dot's phone line with its signature.
  return path.startsWith("/api/phone/") || path === "/gate" || path.startsWith("/gate/") || path === "/favicon.ico" || path === "/robots.txt" || path === "/connect.js" || path.startsWith("/api/connect/") || path === "/api/social/cron";
}

/** Only same-site paths are allowed as the page to return to after unlocking. */
export function safeNext(next: string | null | undefined): string {
  const n = (next ?? "").trim();
  if (!n.startsWith("/") || n.startsWith("//") || n.startsWith("/\\") || n.startsWith("/gate")) return "/";
  return n.slice(0, 2000);
}

/**
 * When the app is a subdomain of the homepage's domain (app.example.com and example.com),
 * the cookie is shared by both so the password is only asked once. Otherwise it stays on
 * the address it was entered on.
 */
export function gateCookieDomain(host: string | null | undefined, d: Domains | null = DOMAINS, press: URL | null = PRESS): string | undefined {
  if (!d) return undefined;
  const h = (host ?? "").split(",")[0].trim().toLowerCase().replace(/:\d+$/, "");
  const parent = d.marketing.hostname;
  if (d.app.hostname.endsWith(`.${parent}`) && (h === parent || h === d.app.hostname)) return parent;
  if (press && press.hostname.endsWith(`.${parent}`) && h === press.hostname) return parent;
  return undefined;
}
