"use client";

import { useEffect, useSyncExternalStore } from "react";
import { Monitor, Moon, Sun } from "lucide-react";
import { cn } from "@/lib/utils";
import { currentTheme, enterThemeScope, readPref, resolveTheme, setThemePref, subscribeTheme, type ThemePref } from "@/lib/theme";

/** Turns on light/dark mode for the page it's mounted in. Unmounting (leaving the dashboard) turns it off. */
export function ThemeScope() {
  useEffect(() => enterThemeScope(), []);
  return null;
}

const usePref = () => useSyncExternalStore(subscribeTheme, readPref, () => "system" as ThemePref);
const useTheme = () => useSyncExternalStore(subscribeTheme, currentTheme, () => "light" as const);

type DocWithTransition = Document & { startViewTransition?: (cb: () => void) => { ready: Promise<void> } };

/** Switches theme with the new colours sweeping out in a circle from (x, y). */
function switchTo(pref: ThemePref, x: number, y: number) {
  const doc = document as DocWithTransition;
  const before = currentTheme();
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (!doc.startViewTransition || reduce || resolveTheme(pref) === before) { setThemePref(pref); return; }
  const r = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
  doc.startViewTransition(() => setThemePref(pref)).ready.then(() => {
    document.documentElement.animate(
      { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${r}px at ${x}px ${y}px)`] },
      { duration: 520, easing: "cubic-bezier(.3,.7,.2,1)", pseudoElement: "::view-transition-new(root)" },
    );
  }).catch(() => {});
}

/** The round sun/moon button in the header. */
export function ThemeToggle({ className }: { className?: string }) {
  const theme = useTheme();
  const next = theme === "dark" ? "light" : "dark";
  return (
    <button type="button" onClick={(e) => { const b = e.currentTarget.getBoundingClientRect(); switchTo(next, b.left + b.width / 2, b.top + b.height / 2); }}
      aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"} title={theme === "dark" ? "Light mode" : "Dark mode"}
      className={cn("group relative flex size-9 items-center justify-center rounded-lg text-ink-2 transition hover:bg-soft hover:text-ink", className)}>
      <Sun aria-hidden className="theme-sun absolute size-[18px] transition group-hover:rotate-45" />
      <Moon aria-hidden className="theme-moon absolute size-[17px]" />
    </button>
  );
}

const CHOICES: { pref: ThemePref; label: string; icon: typeof Sun }[] = [
  { pref: "light", label: "Light", icon: Sun },
  { pref: "dark", label: "Dark", icon: Moon },
  { pref: "system", label: "Auto", icon: Monitor },
];

/** Light / Dark / Auto, for menus and settings. Auto follows the device. */
export function ThemeChoice({ className }: { className?: string }) {
  const pref = usePref();
  return (
    <div role="radiogroup" aria-label="Appearance" className={cn("grid grid-cols-3 gap-0.5 rounded-[10px] bg-soft p-0.5", className)}>
      {CHOICES.map((c) => {
        const on = pref === c.pref;
        return (
          <button key={c.pref} type="button" role="radio" aria-checked={on} title={c.pref === "system" ? "Match your device" : undefined}
            onClick={(e) => { const b = e.currentTarget.getBoundingClientRect(); switchTo(c.pref, b.left + b.width / 2, b.top + b.height / 2); }}
            className={cn("flex h-7 items-center justify-center gap-1.5 rounded-lg text-[12px] font-medium transition",
              on ? "bg-panel text-ink shadow-card" : "text-ink-3 hover:text-ink")}>
            <c.icon className="size-3.5" />{c.label}
          </button>
        );
      })}
    </div>
  );
}
