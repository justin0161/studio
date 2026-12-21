import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { THEMED_PATH, themeBootScript } from "@/lib/theme";

/** Runs the boot script against a fake page and returns the theme it set. */
function boot(pathname: string, cookie: string, deviceDark = false): string | null {
  let theme: string | null = null;
  const document = { cookie, documentElement: { setAttribute: (_: string, v: string) => { theme = v; } } };
  const fn = new Function("location", "document", "matchMedia", themeBootScript());
  fn({ pathname }, document, () => ({ matches: deviceDark }));
  return theme;
}

describe("dark mode", () => {
  it("themes the dashboard, account pages and admin only", () => {
    for (const p of ["/app", "/app/templates", "/app/edit/x", "/admin", "/login", "/signup", "/invite/abc"]) expect(THEMED_PATH.test(p), p).toBe(true);
    for (const p of ["/", "/s/willow-bakery", "/preview/x", "/application"]) expect(THEMED_PATH.test(p), p).toBe(false);
  });

  it("applies the saved choice before the first paint", () => {
    expect(boot("/app", "caspa_theme=dark")).toBe("dark");
    expect(boot("/app", "x=1; caspa_theme=light", true)).toBe("light");
    expect(boot("/app", "", true)).toBe("dark");
    expect(boot("/app", "caspa_theme=system", false)).toBe("light");
    expect(boot("/s/willow-bakery", "caspa_theme=dark")).toBeNull();
    expect(boot("/app", "caspa_theme=<script>")).toBe("light");
  });

  it("defines every colour token for dark mode", () => {
    const css = readFileSync(path.resolve(__dirname, "../src/app/globals.css"), "utf8");
    const block = (sel: string) => css.slice(css.indexOf(sel)).split("}")[0];
    const names = (s: string) => new Set([...s.matchAll(/--([\w-]+):/g)].map((m) => m[1]));
    const light = names(block(":root, .theme-light {")), dark = names(block(':root[data-theme="dark"] {'));
    for (const n of light) expect(dark.has(n), n).toBe(true);
  });
});
