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
  bricolage: { label: "Bricolage Grotesque", family: "Bricolage Grotesque", google: "Bricolage+Grotesque:wght@400;500;600;700", stack: "'Bricolage Grotesque', system-ui, sans-serif" },
  "plus-jakarta": { label: "Plus Jakarta Sans", family: "Plus Jakarta Sans", google: "Plus+Jakarta+Sans:wght@400;500;600;700", stack: "'Plus Jakarta Sans', system-ui, sans-serif" },
  syne: { label: "Syne", family: "Syne", google: "Syne:wght@400;500;600;700", stack: "'Syne', system-ui, sans-serif" },
  "libre-baskerville": { label: "Libre Baskerville", family: "Libre Baskerville", google: "Libre+Baskerville:wght@400;700", stack: "'Libre Baskerville', Georgia, serif" },
  geist: { label: "Geist", family: "Geist", google: "Geist:wght@400;500;600;700", stack: "'Geist', system-ui, sans-serif" },
  "inter-tight": { label: "Inter Tight", family: "Inter Tight", google: "Inter+Tight:wght@400;500;600;700", stack: "'Inter Tight', system-ui, sans-serif" },
  figtree: { label: "Figtree", family: "Figtree", google: "Figtree:wght@400;500;600;700", stack: "'Figtree', system-ui, sans-serif" },
  "instrument-sans": { label: "Instrument Sans", family: "Instrument Sans", google: "Instrument+Sans:wght@400;500;600;700", stack: "'Instrument Sans', system-ui, sans-serif" },
  sora: { label: "Sora", family: "Sora", google: "Sora:wght@400;500;600;700", stack: "'Sora', system-ui, sans-serif" },
  unbounded: { label: "Unbounded", family: "Unbounded", google: "Unbounded:wght@400;500;600;700", stack: "'Unbounded', system-ui, sans-serif" },
  newsreader: { label: "Newsreader", family: "Newsreader", google: "Newsreader:wght@400;500;600;700", stack: "'Newsreader', Georgia, serif" },
  "bodoni-moda": { label: "Bodoni Moda", family: "Bodoni Moda", google: "Bodoni+Moda:wght@400;500;600;700", stack: "'Bodoni Moda', Georgia, serif" },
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
  // Whichever of near-black or white reads better on this colour.
  const l = luminance(bg);
  return (l + 0.05) / (luminance("#111111") + 0.05) > 1.05 / (l + 0.05) ? "#111111" : "#ffffff";
}

export function mix(a: string, b: string, t: number): string {
  const ca = hexToRgb(a), cb = hexToRgb(b);
  return "#" + ca.map((c, i) => Math.round(c + (cb[i] - c) * t).toString(16).padStart(2, "0")).join("");
}

/** WCAG contrast ratio between two colours (1–21). */
export function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

/** Nudges a colour lighter or darker until it reads clearly on a background. */
export function readableOn(color: string, bg: string, min = 4.5): string {
  if (contrast(color, bg) >= min) return color;
  const toward = luminance(bg) < 0.2 ? "#ffffff" : "#000000";
  for (let t = 0.1; t <= 1; t += 0.1) {
    const c = mix(color, toward, t);
    if (contrast(c, bg) >= min) return c;
  }
  return toward;
}

/** Secondary text colour: a softened body colour that still reads on both section backgrounds. */
export function mutedColor(theme: Pick<Theme, "text" | "background" | "surface">): string {
  let c = mix(theme.text, theme.background, 0.38);
  for (let t = 0.32; contrast(c, theme.background) < 4.6 || contrast(c, theme.surface) < 4.5; t -= 0.04) {
    if (t <= 0) return theme.text;
    c = mix(theme.text, theme.background, t);
  }
  return c;
}

export const RADIUS: Record<Theme["radius"], string> = { none: "0px", sm: "6px", md: "12px", lg: "22px" };

/** CSS custom properties for a site wrapper. */
export function themeVars(theme: Theme): Record<string, string> {
  const isDark = luminance(theme.background) < 0.2;
  const dark = isDark ? mix(theme.background, "#000000", 0.35) : mix(theme.text, "#000000", 0.15);
  return {
    "--s-primary": theme.primary,
    "--s-on-primary": contrastText(theme.primary),
    // Brand colour used as text (eyebrows, stat figures), adjusted per background so it always reads.
    "--s-accent": readableOn(theme.primary, theme.background, 4.5),
    "--s-accent-surface": readableOn(theme.primary, theme.surface, 4.5),
    "--s-accent-dark": readableOn(theme.primary, dark, 4.5),
    "--s-bg": theme.background,
    "--s-surface": theme.surface,
    "--s-text": theme.text,
    "--s-muted": mutedColor(theme),
    "--s-border": mix(theme.text, theme.background, 0.86),
    "--s-dark": dark,
    "--s-on-dark": isDark ? theme.text : "#ffffff",
    "--s-on-dark-muted": isDark ? mix(theme.text, dark, 0.3) : "rgba(255,255,255,.72)",
    "--s-radius": RADIUS[theme.radius],
    "--s-heading": FONTS[theme.headingFont].stack,
    "--s-body": FONTS[theme.bodyFont].stack,
  };
}
