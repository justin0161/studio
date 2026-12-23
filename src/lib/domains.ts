/**
 * Maxxe can run on two web addresses from one deployment:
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
export const MARKETING_PATHS = ["/", "/about", "/enterprise", "/learn", "/switch", "/press", "/alternatives", "/compare", "/tools", "/blog", "/websites-for", "/glossary", "/free-website-address", "/privacy", "/ai-team", "/admin/command"] as const;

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

/**
 * Customer websites, each on its own address: NEXT_PUBLIC_SITES_DOMAIN=caspa.website gives
 * every published website https://<its-name>.caspa.website. The domain and its wildcard
 * (*.caspa.website) must both point at this deployment. Without it, websites stay at /s/<name>.
 * Customer websites deliberately live on a separate domain from the app, so they never share
 * its cookies and a bad page can't harm the app's reputation.
 */
export type SitesDomain = { host: string; protocol: "https:" | "http:" };

export function resolveSitesDomain(raw: string | undefined | null, d: Domains | null = null): SitesDomain | null {
  let v = (raw ?? "").trim().toLowerCase().replace(/\/+$/, "");
  if (!v) return null;
  let protocol: SitesDomain["protocol"] = "https:";
  const m = v.match(/^(https?):\/\//);
  if (m) { protocol = `${m[1]}:` as SitesDomain["protocol"]; v = v.slice(m[0].length); }
  const [name, port] = v.split(":");
  if (!/^([a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,}$/.test(name) && !/^[a-z0-9-]+\.localhost$/.test(name)) return null;
  if (port !== undefined && !/^\d{2,5}$/.test(port)) return null;
  const local = name.endsWith(".localhost");
  if (protocol === "http:" && !local) return null;
  if (local && !m) protocol = "http:";
  if (d && (d.marketing.hostname === name || d.app.hostname === name)) return null;
  return { host: port ? `${name}:${port}` : name, protocol };
}

export const SITES = resolveSitesDomain(process.env.NEXT_PUBLIC_SITES_DOMAIN, DOMAINS);

/** Names that can't be used as a website's address (they would look official or clash with services). */
export const RESERVED_SITE_NAMES: ReadonlySet<string> = new Set([
  "www", "app", "api", "admin", "administrator", "mail", "email", "webmail", "smtp", "imap", "pop", "ftp", "mx", "ns1", "ns2",
  "press", "blog", "help", "support", "docs", "status", "dashboard", "login", "signin", "signup", "register", "auth", "account",
  "accounts", "billing", "pay", "payments", "checkout", "cdn", "static", "assets", "media", "img", "images", "files",
  "dev", "staging", "test", "demo", "preview", "sandbox", "caspa", "caspastudio", "caspa-studio", "studio", "official", "maxxe", "maxxe-studio",
  "security", "abuse", "postmaster", "hostmaster", "webmaster", "root", "team", "news", "legal", "privacy", "terms",
]);

const SITE_NAME_RE = /^[a-z0-9](?:[a-z0-9-]{1,46}[a-z0-9])$/;

/** True when this can be a website's address: the right shape and not reserved. */
export function isAllowedSiteName(name: string): boolean {
  return SITE_NAME_RE.test(name) && !name.startsWith("xn--") && !RESERVED_SITE_NAMES.has(name);
}

/**
 * For a request to "<name>.caspa.website": the website name ("" for a name that isn't a valid,
 * allowed website address). null when the request isn't for a customer website address.
 */
export function siteNameFromHost(host: string, sites: SitesDomain | null = SITES): string | null {
  if (!sites) return null;
  const h = host.split(",")[0].trim().toLowerCase();
  const suffix = "." + sites.host;
  if (!h.endsWith(suffix)) return null;
  const label = h.slice(0, -suffix.length);
  if (label === "www") return null;
  return isAllowedSiteName(label) ? label : "";
}

/** The public link to a website: https://name.caspa.website/page, or /s/name/page when sites have no domain yet. */
export function siteHref(name: string, path = "", sites: SitesDomain | null = SITES): string {
  const p = path && !path.startsWith("/") ? "/" + path : path;
  return sites ? `${sites.protocol}//${name}.${sites.host}${p === "/" ? "" : p}` : `/s/${name}${p === "/" ? "" : p}`;
}

/** An absolute link to a website, using `origin` (the app's address) while websites still live at /s/name. */
export function siteUrl(name: string, origin: string, path = "", sites: SitesDomain | null = SITES): string {
  const href = siteHref(name, path, sites);
  return sites ? href : origin + href;
}

/** How a website's address is shown to people: "name.caspa.website" or "/s/name". */
export function siteAddress(name: string, sites: SitesDomain | null = SITES): string {
  return sites ? `${name}.${sites.host}` : `/s/${name}`;
}

/** The customer-website domain for mock browser frames and examples. */
export const SITES_LABEL = SITES?.host ?? "caspa.website";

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
/**
 * Old addresses that should forward to the new ones, from OLD_HOSTS (comma-separated host names,
 * e.g. "caspastudio.com,app.caspastudio.com"). An old "app." address goes to the app; any other
 * goes to the marketing site. The old domains must stay pointed at this deployment for this to work.
 */
export function parseOldHosts(raw: string | undefined | null): string[] {
  return (raw ?? "").split(",").map((h) => h.trim().toLowerCase()).filter((h) => /^([a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,}$/.test(h));
}
const OLD_HOSTS = parseOldHosts(process.env.OLD_HOSTS);

export function routeForHost(host: string, path: string, search: string, d: Domains | null = DOMAINS, press: URL | null = PRESS, sites: SitesDomain | null = SITES, old: string[] = OLD_HOSTS): HostDecision {
  const h = host.split(",")[0].trim().toLowerCase();
  if (d && old.includes(h) && h !== d.marketing.host && h !== d.app.host) {
    const toApp = h.startsWith("app.") || (!isMarketingPath(path) && !path.startsWith("/api/") && !path.startsWith("/_next/"));
    return { redirect: (toApp ? d.app.origin : d.marketing.origin) + path + search, status: 308 };
  }
  // www.<marketing address> goes to the bare address.
  if (d && h === "www." + d.marketing.host) return { redirect: d.marketing.origin + path + search, status: 308 };
  if (sites) {
    // A customer website: every page is that website's page ("-" is never a website, so unknown names get "not found").
    const name = siteNameFromHost(h, sites);
    if (name !== null) {
      if (path.startsWith("/api/") || path.startsWith("/_next/")) return null;
      return { rewrite: `/s/${name || "-"}${path === "/" ? "" : path}${search}` };
    }
    // The bare domain has no website of its own.
    if (h === sites.host || h === "www." + sites.host) return d ? { redirect: d.marketing.origin + "/", status: 308 } : null;
    // Old /s/<name> links move to the website's own address.
    const old = path.match(/^\/s\/([a-z0-9-]+)(\/.*)?$/);
    if (old && isAllowedSiteName(old[1])) return { redirect: siteHref(old[1], old[2] ?? "", sites) + search, status: 308 };
  }
  if (!d) return null;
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
  if (SITES && siteNameFromHost(h)) return `${SITES.protocol}//${h}`;
  if (d && h === d.app.host) return d.app.origin;
  if (d && h === d.marketing.host) return d.marketing.origin;
  if (PRESS && h === PRESS.host) return PRESS.origin;
  return fallback;
}
