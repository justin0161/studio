// Connected websites: a business keeps the website it already has (built anywhere) and adds one
// line of code to it, so Work Office App can count its visits and collect its enquiries.
// Pure helpers shared by the server and the dashboard.

/** The home page address of a website, from whatever the owner typed ("example.com", "https://www.example.com/about"). */
export function normaliseSiteUrl(raw: string): string | null {
  const t = raw.trim();
  if (!t || /\s/.test(t)) return null;
  let u: URL;
  try { u = new URL(/^https?:\/\//i.test(t) ? t : `https://${t}`); } catch { return null; }
  if (u.protocol !== "https:" && u.protocol !== "http:") return null;
  if (!u.hostname.includes(".") || u.username || u.password) return null;
  return `${u.protocol}//${u.host.toLowerCase()}/`;
}

/** "www.example.com" and "example.com" are the same website. */
export const bareHost = (host: string) => host.toLowerCase().replace(/^www\./, "");

/** The host of a website address, without "www.", for showing and comparing. */
export function siteHost(url: string | null | undefined): string {
  if (!url) return "";
  try { return bareHost(new URL(url).hostname); } catch { return ""; }
}

/** True when a request's Origin header comes from the connected website (with or without "www."). */
export function fromConnectedSite(origin: string | null, siteUrl: string | null): boolean {
  if (!origin || !siteUrl) return false;
  try {
    const o = new URL(origin), s = new URL(siteUrl);
    return bareHost(o.hostname) === bareHost(s.hostname);
  } catch { return false; }
}

export type SnippetOptions = { button: boolean; label?: string };

/** The one line the owner pastes into their website. */
export function installSnippet(appOrigin: string, siteId: string, o: SnippetOptions): string {
  const label = (o.label ?? "").replace(/["<>&]/g, "").trim().slice(0, 40);
  const extra = o.button ? ` data-button="on"${label ? ` data-label="${label}"` : ""}` : "";
  return `<script async src="${appOrigin.replace(/\/+$/, "")}/connect.js" data-site="${siteId}"${extra}></script>`;
}

/** True when a page's HTML carries this website's install code. */
export function hasSnippet(html: string, siteId: string): boolean {
  if (!/^[0-9a-f-]{36}$/i.test(siteId)) return false;
  return new RegExp(`data-site\\s*=\\s*["']?${siteId}["'\\s>]`, "i").test(html) && /\/connect\.js/i.test(html);
}
