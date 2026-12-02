import type { FontKey, Theme } from "./schema";

export const FONTS: Record<FontKey, { label: string; family: string; google: string; stack: string }> = {
  inter: { label: "Inter", family: "Inter", google: "Inter:wght@400;500;600;700", stack: "'Inter', system-ui, sans-serif" },
  "dm-sans": { label: "DM Sans", family: "DM Sans", google: "DM+Sans:wght@400;500;600;700", stack: "'DM Sans', system-ui, sans-serif" },
  manrope: { label: "Manrope", family: "Manrope", google: "Manrope:wght@400;500;600;700;800", stack: "'Manrope', system-ui, sans-serif" },
  outfit: { label: "Outfit", family: "Outfit", google: "Outfit:wght@400;500;600;700", stack: "'Outfit', system-ui, sans-serif" },
  "space-grotesk": { label: "Space Grotesk", family: "Space Grotesk", google: "Space+Grotesk:wght@400;500;600;700", stack: "'Space Grotesk', system-ui, sans-serif" },
  playfair: { label: "Playfair Display", family: "Playfair Display", google: "Playfair+Display:wght@400;500;600;700", stack: "'Playfair Display', Georgia, serif" },
  fraunces: { label: "Fraunces", family: "Fraunces", google: "Fraunces:wght@400;500;600;700", stack: "'Fraunces', Georgia, serif" },
  lora: { label: "Lora", family: "Lora", google: "Lora:wght@400;500;600;700", stack: "'Lora', Georgia, serif" },
  cormorant: { label: "Cormorant Garamond", family: "Cormorant Garamond", google: "Cormorant+Garamond:wght@400;500;600;700", stack: "'Cormorant Garamond', Georgia, serif" },
};

export function fontHref(theme: Theme): string {
  const keys = Array.from(new Set([theme.headingFont, theme.bodyFont]));
  return `https://fonts.googleapis.com/css2?${keys.map((k) => "family=" + FONTS[k].google).join("&")}&display=swap`;
}

function hexToRgb(hex: string): [number, number, number] {
  const h = hex.replace("#", "");
  return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
}

export function luminance(hex: string): number {
  const [r, g, b] = hexToRgb(hex).map((c) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function contrastText(bg: string): string {
  return luminance(bg) > 0.42 ? "#111111" : "#ffffff";
}

export function mix(a: string, b: string, t: number): string {
  const ca = hexToRgb(a), cb = hexToRgb(b);
  return "#" + ca.map((c, i) => Math.round(c + (cb[i] - c) * t).toString(16).padStart(2, "0")).join("");
}

export const RADIUS: Record<Theme["radius"], string> = { none: "0px", sm: "6px", md: "12px", lg: "22px" };

/** CSS custom properties for a site wrapper. */
export function themeVars(theme: Theme): Record<string, string> {
  const isDark = luminance(theme.background) < 0.2;
  const dark = isDark ? mix(theme.background, "#000000", 0.35) : mix(theme.text, "#000000", 0.15);
  return {
    "--s-primary": theme.primary,
    "--s-on-primary": contrastText(theme.primary),
    "--s-bg": theme.background,
    "--s-surface": theme.surface,
    "--s-text": theme.text,
    "--s-muted": mix(theme.text, theme.background, 0.38),
    "--s-border": mix(theme.text, theme.background, 0.86),
    "--s-dark": dark,
    "--s-on-dark": isDark ? theme.text : "#ffffff",
    "--s-on-dark-muted": isDark ? mix(theme.text, dark, 0.3) : "rgba(255,255,255,.72)",
    "--s-radius": RADIUS[theme.radius],
    "--s-heading": FONTS[theme.headingFont].stack,
    "--s-body": FONTS[theme.bodyFont].stack,
  };
}
