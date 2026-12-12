// Which app page a web address on a published website shows (/shop, /properties/<slug>, ...),
// and the links those pages add to the website's menu and footer.
import type { BlogSettings, DirectorySettings, EventSettings, JobSettings, PropertySettings, SaasSettings, StoreSettings } from "./collections";

export type PublicApps = {
  store: StoreSettings | null;
  directory: DirectorySettings | null;
  properties: PropertySettings | null;
  saas: SaasSettings | null;
  events: EventSettings | null;
  jobs: JobSettings | null;
  blog: BlogSettings | null;
};

export type AppRoute =
  | { app: "store"; view: "list" } | { app: "store"; view: "item"; slug: string }
  | { app: "directory"; view: "list" } | { app: "directory"; view: "add" } | { app: "directory"; view: "item"; slug: string }
  | { app: "properties"; view: "list" } | { app: "properties"; view: "item"; slug: string }
  | { app: "saas"; view: "pricing" } | { app: "saas"; view: "waitlist" } | { app: "saas"; view: "roadmap" }
  | { app: "saas"; view: "changelog" } | { app: "saas"; view: "update"; slug: string }
  | { app: "events"; view: "list" } | { app: "events"; view: "item"; slug: string }
  | { app: "jobs"; view: "list" } | { app: "jobs"; view: "item"; slug: string }
  | { app: "blog"; view: "list" } | { app: "blog"; view: "item"; slug: string };

const SLUG = /^[a-z0-9]+(-[a-z0-9]+)*$/;

/** The app page for a path, or null when it's an ordinary page (or the app is switched off). */
export function matchAppRoute(apps: PublicApps, path: string[]): AppRoute | null {
  const [a, b, ...rest] = path;
  if (!a || rest.length) return null;
  const item = (slug: string | undefined) => (slug && SLUG.test(slug) && slug.length <= 80 ? slug : null);
  if (a === "shop" && apps.store) return !b ? { app: "store", view: "list" } : item(b) ? { app: "store", view: "item", slug: b } : null;
  if (a === "directory" && apps.directory) {
    if (!b) return { app: "directory", view: "list" };
    if (b === "add") return apps.directory.submissions ? { app: "directory", view: "add" } : null;
    return item(b) ? { app: "directory", view: "item", slug: b } : null;
  }
  if (a === "properties" && apps.properties) return !b ? { app: "properties", view: "list" } : item(b) ? { app: "properties", view: "item", slug: b } : null;
  if (apps.saas) {
    if (a === "pricing" && !b && apps.saas.plans.length) return { app: "saas", view: "pricing" };
    if (a === "early-access" && !b && apps.saas.waitlist.on) return { app: "saas", view: "waitlist" };
    if (a === "roadmap" && !b && apps.saas.roadmap.on) return { app: "saas", view: "roadmap" };
    if (a === "changelog" && apps.saas.changelog.on) return !b ? { app: "saas", view: "changelog" } : item(b) ? { app: "saas", view: "update", slug: b } : null;
  }
  if (a === "events" && apps.events) return !b ? { app: "events", view: "list" } : item(b) ? { app: "events", view: "item", slug: b } : null;
  if (a === "careers" && apps.jobs) return !b ? { app: "jobs", view: "list" } : item(b) ? { app: "jobs", view: "item", slug: b } : null;
  if (a === "blog" && apps.blog) return !b ? { app: "blog", view: "list" } : item(b) ? { app: "blog", view: "item", slug: b } : null;
  return null;
}

export type AppLink = { id: string; slug: string; title: string; /** In the top menu as well as the footer. */ nav: boolean };

/** Links the switched-on apps add to the website. Pages the owner already made with the same address win. */
export function appLinks(apps: PublicApps, taken: string[] = []): AppLink[] {
  const out: AppLink[] = [];
  const add = (slug: string, title: string, nav: boolean) => { if (!taken.includes(slug)) out.push({ id: `app:${slug}`, slug, title, nav }); };
  if (apps.store) add("shop", apps.store.navLabel, true);
  if (apps.directory) add("directory", apps.directory.navLabel, true);
  if (apps.properties) add("properties", apps.properties.navLabel, true);
  if (apps.events) add("events", apps.events.navLabel, true);
  if (apps.jobs) add("careers", apps.jobs.navLabel, true);
  if (apps.blog) add("blog", apps.blog.navLabel, apps.blog.nav);
  if (apps.saas) {
    const s = apps.saas;
    if (s.plans.length) add("pricing", s.navLabel, true);
    if (s.waitlist.on) add("early-access", "Early access", !s.plans.length);
    if (s.roadmap.on) add("roadmap", "Roadmap", false);
    if (s.changelog.on) add("changelog", "Changelog", false);
  }
  return out;
}

/** The first part of a path that an installed app would use, so owners can be warned about clashes. */
export const APP_PATHS: Record<string, string[]> = {
  store: ["shop"], directory: ["directory"], properties: ["properties"], saas: ["pricing", "early-access", "roadmap", "changelog"], events: ["events"], jobs: ["careers"], blog: ["blog"],
};
