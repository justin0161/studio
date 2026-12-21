// Shared by the server and the website switcher in the browser (no server code here).

/** The cookie that remembers which website the dashboard is showing. Not a secret: it's checked on every request. */
export const SITE_COOKIE = "caspa_site";

/**
 * Where to land after switching website. Pages about one website by id (an app's dashboard,
 * a workflow, the server page) go back to their section, because the new website has its own;
 * every other page stays put and simply shows the new website.
 */
export function pathAfterSwitch(path: string): string {
  const p = path.split("?")[0].replace(/\/+$/, "") || "/app";
  const parts = p.split("/").filter(Boolean); // ["app", section, ...]
  const section = parts[1];
  if (section === "apps" && parts.length > 3) return `/app/apps/${parts[2]}`;
  if (section === "workflows" && parts.length > 2 && parts[2] !== "new") return "/app/workflows";
  if (section === "hosting" && parts.length > 2) return "/app/hosting";
  if (section === "create" || section === "sites") return "/app";
  // Editing one website and switching to another: open the new one's overview.
  if (section === "edit") return "/app/website";
  if (!p.startsWith("/app")) return "/app";
  return p;
}
