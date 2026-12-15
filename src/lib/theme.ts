// Light and dark mode for the dashboard.
//
// The choice is "light", "dark" or "system" (follow the device), kept in a cookie
// so it applies before the first paint with no flash. Only the dashboard, account
// pages and admin are themed, plus the marketing homepage, which opts in itself; public
// websites and previews always keep their own colours.

export type ThemePref = "light" | "dark" | "system";
export type Theme = "light" | "dark";

export const THEME_COOKIE = "caspa_theme";
export const THEMED_PATH = /^\/(app|admin|login|signup|forgot-password|reset-password|invite)(\/|$)/;
const BAR = { light: "#f4f4f5", dark: "#0a0a0e" } as const;

/** Runs in <head> before the page paints. */
export function themeBootScript() {
  return `(function(){try{if(!${THEMED_PATH}.test(location.pathname))return;var m=document.cookie.match(/(?:^|; )${THEME_COOKIE}=(light|dark|system)/),p=m?m[1]:"system",t=p==="system"?(matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light"):p;document.documentElement.setAttribute("data-theme",t);}catch(e){}})();`;
}

/** The same, for a single page that opts in (the homepage), placed at the top of its body. */
export function pageThemeBootScript() {
  return `(function(){try{var m=document.cookie.match(/(?:^|; )${THEME_COOKIE}=(light|dark|system)/),p=m?m[1]:"system",t=p==="system"?(matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light"):p;document.documentElement.setAttribute("data-theme",t);}catch(e){}})();`;
}

// ---------- browser state ----------

const listeners = new Set<() => void>();
let scopes = 0;

export function readPref(): ThemePref {
  if (typeof document === "undefined") return "system";
  const m = document.cookie.match(new RegExp(`(?:^|; )${THEME_COOKIE}=(light|dark|system)`));
  return (m?.[1] as ThemePref) ?? "system";
}

const systemDark = () => typeof window !== "undefined" && window.matchMedia("(prefers-color-scheme: dark)").matches;
export const resolveTheme = (p: ThemePref): Theme => (p === "system" ? (systemDark() ? "dark" : "light") : p);

function paint() {
  const html = document.documentElement;
  if (!scopes) { html.removeAttribute("data-theme"); return; }
  const t = resolveTheme(readPref());
  html.setAttribute("data-theme", t);
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", BAR[t]);
}

export function subscribeTheme(fn: () => void) {
  listeners.add(fn);
  return () => { listeners.delete(fn); };
}

/** Saves the choice and repaints. */
export function setThemePref(p: ThemePref) {
  document.cookie = `${THEME_COOKIE}=${p};path=/;max-age=31536000;samesite=lax`;
  paint();
  listeners.forEach((l) => l());
}

/** Called by ThemeScope: while at least one is mounted, the page is themed. */
export function enterThemeScope() {
  scopes++;
  paint();
  const mq = window.matchMedia("(prefers-color-scheme: dark)");
  const onChange = () => { if (readPref() === "system") { paint(); listeners.forEach((l) => l()); } };
  mq.addEventListener("change", onChange);
  return () => {
    mq.removeEventListener("change", onChange);
    scopes--;
    paint();
  };
}

/** The theme on screen now, for labels. */
export const currentTheme = (): Theme => (typeof document !== "undefined" && document.documentElement.getAttribute("data-theme") === "dark" ? "dark" : "light");
