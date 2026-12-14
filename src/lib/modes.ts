// Website mode and Marketing mode: the dashboard shows the tools for one job at a time, so it stays uncluttered.
// Every page belongs to one mode, or to both (Home, Analytics, Learn, settings). Opening a page from the other
// mode (from a link, search or a notification) switches to that mode, so the menu always matches the page.
import { appById, type AppDef } from "@/lib/apps/catalog";

export type Mode = "web" | "marketing";
export const MODES: Mode[] = ["web", "marketing"];
export const MODE_COOKIE = "mode";
export const isMode = (v: unknown): v is Mode => v === "web" || v === "marketing";
/** The mode saved in the cookie; Website until one is chosen. */
export const readMode = (v: unknown): Mode => (isMode(v) ? v : "web");

export const MODE_INFO: Record<Mode, { label: string; about: string }> = {
  web: { label: "My website", about: "Build and run your website: pages, design, apps, domains and hosting." },
  marketing: { label: "My manager", about: "Ghozio helps you win and keep customers: your AI team, social media, enquiries and workflows." },
};

/** Website types (shop, directory, events…) are part of building the website; the rest help you market it. */
export const appMode = (app: Pick<AppDef, "category">): Mode => (app.category === "build" ? "web" : "marketing");

const WEB = /^\/(app\/(sites|create|templates|hosting|domains|connect)|editor|preview)(\/|$)/;
const MARKETING = /^\/app\/(employees|brain|workflows|leads)(\/|$)/;

/** The mode a page belongs to, or null for pages in both modes. */
export function modeOfPath(path: string): Mode | null {
  if (MARKETING.test(path)) return "marketing";
  if (WEB.test(path)) return "web";
  const app = path.match(/^\/app\/apps\/([^/?#]+)/);
  if (app) {
    const a = appById(app[1]);
    if (a) return appMode(a);
  }
  return null;
}

/** Beginner shows the basics so nobody is overwhelmed; Advanced shows every tool. Remembered in a cookie. */
export type Level = "beginner" | "advanced";
export const LEVELS: Level[] = ["beginner", "advanced"];
export const LEVEL_COOKIE = "level";
/** The saved choice; Beginner until someone picks Advanced. */
export const readLevel = (v: unknown): Level => (v === "advanced" ? "advanced" : "beginner");
export const LEVEL_INFO: Record<Level, { label: string; about: string }> = {
  beginner: { label: "Beginner", about: "Just the basics, so there's less to take in." },
  advanced: { label: "Advanced", about: "Every tool and setting." },
};
