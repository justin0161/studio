// Putting a photo from the Media suite onto the website: the banner, the about photo, the gallery or the logo.
// Pure functions, shared by the Media suite, Maxxe's chat and the tests.

import { safeImage, type Section, type SiteDoc } from "./schema";
import { createSection } from "./sections";

export type MediaSpot = "banner" | "about" | "gallery" | "logo";

export const MEDIA_SPOTS: { id: MediaSpot; label: string; hint: string }[] = [
  { id: "banner", label: "Banner photo", hint: "The big photo at the top of your home page" },
  { id: "about", label: "About photo", hint: "Beside the words about your business" },
  { id: "gallery", label: "Add to gallery", hint: "Show it in your photo gallery" },
  { id: "logo", label: "Logo", hint: "Your logo in the top bar" },
];

const HERO_WITH_PHOTO = new Set(["split", "centered", "editorial", "zoom"]);

/** The website with the photo in its place, and a sentence saying what changed; null when there's nowhere to put it. */
export function placeMedia(doc: SiteDoc, rawUrl: string, spot: MediaSpot, caption = ""): { doc: SiteDoc; change: string } | null {
  const url = safeImage(rawUrl);
  if (!url) return null;
  const next: SiteDoc = structuredClone(doc);
  if (spot === "logo") {
    next.brand = { ...next.brand, logoUrl: url };
    return { doc: next, change: "Put your logo in the top bar" };
  }
  const home = next.pages[0];
  if (!home) return null;
  if (spot === "banner") {
    const hero = home.sections.find((s): s is Section<"hero"> => s.type === "hero");
    if (!hero) return null;
    hero.props = { ...hero.props, image: url, layout: HERO_WITH_PHOTO.has(hero.props.layout) ? hero.props.layout : "split" };
    return { doc: next, change: "Put your photo in the banner at the top of your home page" };
  }
  if (spot === "about") {
    for (const p of next.pages) {
      const s = p.sections.find((x): x is Section<"textImage"> => x.type === "textImage");
      if (s) { s.props = { ...s.props, image: url }; return { doc: next, change: `Put your photo beside "${s.props.heading || "your story"}"${p === home ? "" : ` on your ${p.title} page`}` }; }
    }
    return null;
  }
  // Gallery: first in the first gallery on the website, or a new gallery on the home page.
  for (const p of next.pages) {
    const g = p.sections.find((x): x is Section<"gallery"> => x.type === "gallery");
    if (g) {
      if (g.props.images.some((i) => i.src === url)) return { doc: next, change: "That photo is already in your gallery" };
      g.props = { ...g.props, images: [{ src: url, caption: caption.slice(0, 120) }, ...g.props.images].slice(0, 24) };
      return { doc: next, change: `Added your photo to the gallery${p === home ? "" : ` on your ${p.title} page`}` };
    }
  }
  const g = createSection("gallery", { heading: "Gallery", subheading: "", images: [{ src: url, caption: caption.slice(0, 120) }] }) as Section<"gallery">;
  // Before the contact section (or the last call to action) when there is one, so the page still ends the same way.
  const end = home.sections.findIndex((s) => s.type === "contact" || s.type === "cta");
  home.sections.splice(end > 0 ? end : home.sections.length, 0, g);
  return { doc: next, change: "Made a gallery on your home page with your photo in it" };
}

/** "Use https://…/photo.jpg as my banner": the photo's address and where it goes, when the message says both. */
export function mediaAsk(text: string): { url: string; spot: MediaSpot } | null {
  const m = text.match(/https:\/\/\S+?\.(?:jpe?g|png|webp|gif|avif)(?=[\s)"'.,!?]|$)/i);
  if (!m) return null;
  const t = text.toLowerCase();
  const spot: MediaSpot | null = /\blogo\b/.test(t) ? "logo"
    : /\bgaller(y|ies)\b/.test(t) ? "gallery"
    : /\b(banner|hero|header|top of|main photo|cover)\b/.test(t) ? "banner"
    : /\babout\b|\bstory\b/.test(t) ? "about"
    : null;
  return spot ? { url: m[0], spot } : null;
}
