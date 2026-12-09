/**
 * Caspa Studio can run on two web addresses from one deployment:
 *
 * - the marketing site (homepage, About, Enterprise), e.g. https://example.com
 * - the application (dashboard, editor, sign-in, published sites), e.g. https://app.example.com
 *
 * Set both NEXT_PUBLIC_MARKETING_URL and NEXT_PUBLIC_APP_URL in the hosting provider's
 * environment settings and point both domains at this deployment. Until both are set (and
 * different), everything runs on a single address exactly as before.
 *
 * These are public addresses, not secrets. NEXT_PUBLIC_ values are built into the page
 * code, so a change needs a fresh deployment.
 */

/** Pages that belong to the marketing site. Everything else belongs to the application. */
export const MARKETING_PATHS = ["/", "/about", "/enterprise", "/learn", "/switch", "/press", "/alternatives", "/compare", "/tools", "/blog", "/admin/command"] as const;

/** Where the press pages live inside the app. On the press address they're served from "/". */
export const PRESS_PATH = "/press";

export type Domains = { marketing: URL; app: URL };

/** Accepts "https://example.com" (or http://localhost:port for local testing); anything else is ignored. */
export function parseBaseUrl(raw: string | undefined | null): URL | null {
  const v = (raw ?? "").trim();
  if (!v) return null;
  try {
    const u = new URL(v);
    const local = u.hostname === "localhost" || u.hostname === "127.0.0.1" || u.hostname.endsWith(".localhost");
    if (u.protocol !== "https:" && !(u.protocol === "http:" && local)) return null;
    if (u.username || u.password || (u.pathname !== "/" && u.pathname !== "") || u.search || u.hash) return null;
    return new URL(u.origin);
  } catch {
    return null;
  }
}

/** Both addresses, or null when the site runs on one address. */
export function resolveDomains(marketing: string | undefined | null, app: string | undefined | null): Domains | null {
  const m = parseBaseUrl(marketing), a = parseBaseUrl(app);
  if (!m || !a || m.host === a.host) return null;
  return { marketing: m, app: a };
}

// Written out in full so Next.js can build the values into browser code.
export const DOMAINS = resolveDomains(process.env.NEXT_PUBLIC_MARKETING_URL, process.env.NEXT_PUBLIC_APP_URL);

/**
 * The press and news site, e.g. https://press.example.com (NEXT_PUBLIC_PRESS_URL). Optional:
 * without it (or with the same address as the marketing site or app) the press pages stay at
 * /press on the marketing site.
 */
export function resolvePress(raw: string | undefined | null, d: Domains | null): URL | null {
  const p = parseBaseUrl(raw);
  if (!p || !d || p.host === d.marketing.host || p.host === d.app.host) return null;
  return p;
}

export const PRESS = resolvePress(process.env.NEXT_PUBLIC_PRESS_URL, DOMAINS);

/** A link to a press page ("" for the newsroom, or an article's slug). */
export function pressHref(slug = "", press: URL | null = PRESS, d: Domains | null = DOMAINS): string {
  if (press) return press.origin + (slug ? `/${slug}` : "/");
  return marketingHref(PRESS_PATH + (slug ? `/${slug}` : ""), d);
}

export function domains(): Domains | null {
  return DOMAINS;
}

export function isMarketingPath(path: string): boolean {
  return MARKETING_PATHS.some((p) => (p === "/" ? path === "/" : path === p || path.startsWith(p + "/")));
}

/** A link into the application: absolute when the app has its own address, otherwise relative. */
export function appHref(path: string, d: Domains | null = DOMAINS): string {
  return d ? d.app.origin + path : path;
}

/** A link to the marketing site: absolute when it has its own address, otherwise relative. */
export function marketingHref(path: string, d: Domains | null = DOMAINS): string {
  return d ? d.marketing.origin + path : path;
}

export type HostDecision = { redirect: string; status: 307 | 308 } | { rewrite: string } | null;

const underPress = (path: string) => path === PRESS_PATH || path.startsWith(PRESS_PATH + "/");

/**
 * Where a request should go when the two addresses are split.
 * - Marketing address: marketing pages, files and APIs stay; app pages move to the app address.
 * - App address: "/" opens the dashboard; marketing pages move to the marketing address.
 * - Any other address (for example a preview deployment) is left alone.
 */
export function routeForHost(host: string, path: string, search: string, d: Domains | null = DOMAINS, press: URL | null = PRESS): HostDecision {
  if (!d) return null;
  const h = host.toLowerCase();
  if (press) {
    if (h === press.host) {
      // The press address shows the press pages from its root: "/" is the newsroom, "/x" an article.
      if (path.startsWith("/api/") || path.startsWith("/_next/")) return null;
      if (underPress(path)) return { redirect: press.origin + (path.slice(PRESS_PATH.length) || "/") + search, status: 308 };
      return { rewrite: PRESS_PATH + (path === "/" ? "" : path) + search };
    }
    if ((h === d.marketing.host || h === d.app.host) && underPress(path)) {
      return { redirect: press.origin + (path.slice(PRESS_PATH.length) || "/") + search, status: 308 };
    }
  }
  if (h === d.marketing.host) {
    if (isMarketingPath(path) || path.startsWith("/api/") || path.startsWith("/_next/")) return null;
    return { redirect: d.app.origin + path + search, status: 308 };
  }
  if (h === d.app.host) {
    if (path === "/") return { redirect: d.app.origin + "/app" + search, status: 307 };
    if (isMarketingPath(path)) return { redirect: d.marketing.origin + path + search, status: 308 };
  }
  return null;
}

/**
 * The address a request was made to, for building redirects. Only the configured addresses are
 * trusted from the Host header; anything else falls back to the URL the server saw.
 */
export function requestOrigin(host: string | null | undefined, fallback: string, d: Domains | null = DOMAINS): string {
  const h = (host ?? "").split(",")[0].trim().toLowerCase();
  if (d && h === d.app.host) return d.app.origin;
  if (d && h === d.marketing.host) return d.marketing.origin;
  if (PRESS && h === PRESS.host) return PRESS.origin;
  return fallback;
}
