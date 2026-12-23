// The three modern moods every theme is built in: clean and minimal, bold and expressive, dark and
// premium. A mood decides the banner style, fonts and (for dark) the colours; the renderer's CSS
// does the rest (glass top bar, pill labels, modern cards, glow and grain).

import type { FontKey, Kit } from "./schema";
import { contrast, luminance, mix } from "./theme";

type Hero = "split" | "centered" | "image-bg" | "editorial" | "gradient" | "zoom";
export type Mood = Kit["mood"];

/** Full-bleed photos under a dark film are the most dated banner of all, so each mood swaps them for its own. */
export function modernHero(hero: Hero, mood: Mood): Hero {
  if (mood === "clean") return hero === "image-bg" ? "split" : hero === "zoom" ? "editorial" : hero === "gradient" ? "centered" : hero;
  if (mood === "bold") return hero === "image-bg" ? "centered" : hero;
  if (mood === "dark") return hero === "image-bg" ? "gradient" : hero === "editorial" ? "zoom" : hero;
  return hero;
}

/** Typefaces that now read as old-fashioned, and the current ones that replace them. */
const DATED: Partial<Record<FontKey, FontKey>> = { playfair: "fraunces", "libre-baskerville": "newsreader", lora: "newsreader", "dm-sans": "figtree", "space-grotesk": "inter-tight" };
export const modernFonts = ([h, b]: [FontKey, FontKey]): [FontKey, FontKey] => [DATED[h] ?? h, DATED[b] ?? b];

/** A near-black background tinted with the brand colour, light text, and a brand colour bright enough to glow on it. */
export function darkPalette(p: { primary: string; background: string; text: string }) {
  if (luminance(p.background) < 0.2) return p;
  const background = mix(p.primary, "#07070a", 0.93);
  let primary = p.primary;
  for (let i = 0; i < 6 && contrast(primary, background) < 4.5; i++) primary = mix(primary, "#ffffff", 0.22);
  return { primary, background, text: "#f1f1f4" };
}
