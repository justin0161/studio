// The "Add a section" library: ready-made designs grouped by what an owner wants to add.
// Each design is an existing section type with its own layout, style and effect already set,
// so picking one gives a finished, modern block that can still be changed afterwards.
import type { SectionStyle, SectionType } from "./schema";

export const DESIGN_GROUPS = [
  { id: "popular", label: "Popular" },
  { id: "intro", label: "Big intros" },
  { id: "photos", label: "Photos & galleries" },
  { id: "story", label: "About & story" },
  { id: "services", label: "Services" },
  { id: "trust", label: "Reviews & trust" },
  { id: "prices", label: "Prices" },
  { id: "wow", label: "3D & scroll effects" },
  { id: "contact", label: "Contact & action" },
] as const;
export type DesignGroup = (typeof DESIGN_GROUPS)[number]["id"];

export type SectionDesign = {
  id: string;
  type: SectionType;
  name: string;
  blurb: string;
  groups: DesignGroup[];
  props?: Record<string, unknown>;
  style?: Partial<SectionStyle>;
  /** Marked "New" in the library. */
  fresh?: boolean;
};

export const SECTION_DESIGNS: SectionDesign[] = [
  // Big intros
  { id: "hero-split", type: "hero", name: "Headline and photo", blurb: "Your headline beside a big photo", groups: ["intro", "popular"], props: { layout: "split" } },
  { id: "hero-full", type: "hero", name: "Full-screen photo", blurb: "Words over a photo that fills the screen", groups: ["intro", "popular"], props: { layout: "image-bg" } },
  { id: "hero-editorial", type: "hero", name: "Magazine cover", blurb: "Huge type with a wide photo underneath", groups: ["intro"], props: { layout: "editorial" } },
  { id: "hero-gradient", type: "hero", name: "Glowing gradient", blurb: "Moving colours behind a bold headline", groups: ["intro"], props: { layout: "gradient" } },
  { id: "hero-zoom", type: "hero", name: "Zoom-in photo", blurb: "The photo grows as visitors scroll", groups: ["intro", "wow"], props: { layout: "zoom" } },
  { id: "hero-centred", type: "hero", name: "Centred and simple", blurb: "Clean centred words on a soft glow", groups: ["intro"], props: { layout: "centered" }, style: { bg: "glow", effect: "blur" } },

  // Photo moments
  { id: "banner-overlay", type: "banner", name: "Photo banner", blurb: "A full-width photo with words on top", groups: ["photos", "popular"], props: { variant: "overlay" }, fresh: true },
  { id: "banner-cutout", type: "banner", name: "Photo-filled word", blurb: "One giant word filled with your photo", groups: ["photos", "wow"], props: { variant: "cutout", heading: "Hello" }, fresh: true },
  { id: "banner-framed", type: "banner", name: "Framed photo with card", blurb: "A rounded photo with a floating glass card", groups: ["photos", "story"], props: { variant: "framed" }, style: { effect: "zoom" }, fresh: true },
  { id: "slider", type: "slider", name: "Swipe-through photos", blurb: "Big photo cards visitors swipe or click through", groups: ["photos", "services", "popular"], fresh: true },
  { id: "panels", type: "panels", name: "Expanding photos", blurb: "Tall panels that open wide as you point at them", groups: ["photos", "services"], fresh: true },
  { id: "gallery-grid", type: "gallery", name: "Photo mosaic", blurb: "A grid of photos with one big one", groups: ["photos"], props: { variant: "grid" }, style: { effect: "rise" } },
  { id: "gallery-masonry", type: "gallery", name: "Masonry gallery", blurb: "Photos of different heights, Pinterest style", groups: ["photos"], props: { variant: "masonry" }, fresh: true },
  { id: "gallery-film", type: "gallery", name: "Moving filmstrip", blurb: "Two rows of photos gliding past", groups: ["photos", "wow"], props: { variant: "filmstrip", heading: "" }, fresh: true },
  { id: "compare", type: "compare", name: "Before & after", blurb: "Drag a handle to compare two photos", groups: ["photos", "trust", "popular"], fresh: true },

  // About & story
  { id: "textimage", type: "textImage", name: "Story with photo", blurb: "A few paragraphs beside a photo", groups: ["story", "popular"] },
  { id: "textimage-dark", type: "textImage", name: "Story on dark", blurb: "Your story on a dark background", groups: ["story"], style: { tone: "dark", effect: "slide" } },
  { id: "steps-timeline", type: "steps", name: "How it works, with photos", blurb: "Steps in a zig-zag with a photo for each", groups: ["story", "services"], fresh: true },
  { id: "steps-row", type: "steps", name: "Numbered steps", blurb: "Three or four simple steps in a row", groups: ["story", "services"], props: { variant: "row" }, style: { tone: "muted" }, fresh: true },
  { id: "team", type: "team", name: "Meet the team", blurb: "Photos and names of your people", groups: ["story"] },
  { id: "stats", type: "stats", name: "Big numbers", blurb: "Your key numbers in a row", groups: ["story", "trust"], style: { bg: "grid" } },
  { id: "marquee", type: "marquee", name: "Moving ticker", blurb: "Short phrases scrolling across", groups: ["story", "trust"] },

  // Services
  { id: "features-cards", type: "features", name: "Service cards", blurb: "Cards with an icon for each service", groups: ["services", "popular"] },
  { id: "features-bento", type: "features", name: "Bento grid", blurb: "One big tile and a mosaic of smaller ones", groups: ["services"], props: { variant: "bento" }, style: { bg: "mesh" } },
  { id: "features-list", type: "features", name: "Numbered list", blurb: "Clean editorial rows, numbered", groups: ["services"], props: { variant: "list" } },
  { id: "reveal", type: "reveal", name: "Hover list", blurb: "Big bold lines; pointing at one shows its photo", groups: ["services", "wow"], fresh: true },

  // Reviews & trust
  { id: "testimonials-cards", type: "testimonials", name: "Review cards", blurb: "What customers say, side by side", groups: ["trust", "popular"] },
  { id: "testimonials-spot", type: "testimonials", name: "One big review", blurb: "A single quote, large and confident", groups: ["trust"], props: { variant: "spotlight" }, style: { bg: "glow" } },
  { id: "faq", type: "faq", name: "Questions & answers", blurb: "Answers to what people always ask", groups: ["trust"] },

  // Prices
  { id: "pricing", type: "pricing", name: "Price packages", blurb: "Two to four packages to choose from", groups: ["prices"] },
  { id: "pricing-dark", type: "pricing", name: "Packages on dark", blurb: "Your packages on a dark, premium background", groups: ["prices"], style: { tone: "dark", bg: "grain" } },
  { id: "reveal-prices", type: "reveal", name: "Price list with photos", blurb: "Each item and its price; point to see a photo", groups: ["prices"], props: { eyebrow: "Prices", items: [
    { title: "First item", text: "One line about it.", tag: "£20" }, { title: "Second item", text: "One line about it.", tag: "£35" }, { title: "Third item", text: "One line about it.", tag: "£50" } ] }, fresh: true },

  // 3D & scroll effects
  { id: "story", type: "story", name: "Scroll story", blurb: "Full-screen scenes that play as you scroll", groups: ["wow"] },
  { id: "showcase", type: "showcase", name: "3D showcase", blurb: "Each item brings its own colour and turning photo", groups: ["wow"] },
  { id: "orbit", type: "orbit", name: "3D carousel", blurb: "A ring of photos that turns as you scroll", groups: ["wow", "photos"] },
  { id: "depth", type: "depth", name: "Fly-through", blurb: "Photos rush past, then your message lands", groups: ["wow"] },
  { id: "space-cube", type: "space", name: "Turning cube", blurb: "Your photos on the sides of a 3D cube", groups: ["wow"], props: { variant: "cube" } },
  { id: "space-helix", type: "space", name: "Photo spiral", blurb: "A spiral staircase of photos", groups: ["wow"], props: { variant: "helix" } },
  { id: "space-stack", type: "space", name: "Card deck", blurb: "Photos dealt one by one like cards", groups: ["wow"], props: { variant: "stack" } },
  { id: "space-wall", type: "space", name: "Tilted photo wall", blurb: "A wall of photos sliding past in 3D", groups: ["wow"], props: { variant: "wall" } },

  // Contact & action
  { id: "cta-brand", type: "cta", name: "Call to action", blurb: "A bold banner with one button", groups: ["contact", "popular"], style: { tone: "primary" } },
  { id: "cta-mesh", type: "cta", name: "Glowing call to action", blurb: "Your button on soft moving colours", groups: ["contact"], style: { tone: "default", bg: "mesh", effect: "zoom" }, fresh: true },
  { id: "contact", type: "contact", name: "Contact form", blurb: "An enquiry form with your details", groups: ["contact", "popular"] },
];

/** Designs in a group, or matching a search across names, descriptions and section kinds. */
export function findDesigns(group: DesignGroup, query: string): SectionDesign[] {
  const q = query.trim().toLowerCase();
  if (!q) return SECTION_DESIGNS.filter((d) => d.groups.includes(group));
  const words = q.split(/\s+/);
  return SECTION_DESIGNS.filter((d) => {
    const hay = `${d.name} ${d.blurb} ${d.type} ${d.groups.join(" ")}`.toLowerCase();
    return words.every((w) => hay.includes(w));
  });
}

const PHOTO_KEYS = new Set(["image", "src", "before", "after"]);

/** Every photo already used on the website, so new sections can be shown with the owner's own pictures. */
export function sitePhotos(doc: { pages: { sections: { props: unknown }[] }[] }): string[] {
  const out = new Set<string>();
  const walk = (v: unknown, key = "") => {
    if (typeof v === "string") { if (PHOTO_KEYS.has(key) && v.startsWith("https://")) out.add(v); }
    else if (Array.isArray(v)) v.forEach((x) => walk(x, key));
    else if (v && typeof v === "object") for (const [k, x] of Object.entries(v)) walk(x, k);
  };
  for (const page of doc.pages) for (const s of page.sections) walk(s.props);
  return [...out];
}

/**
 * Swaps the starter photos in a section's content for the website's own photos, in turn.
 * A before-and-after pair gets one photo for both, so it reads as a placeholder until the owner adds real ones.
 */
export function withPhotos<T>(props: T, photos: string[], offset = 0): T {
  if (!photos.length) return props;
  let i = offset;
  const next = () => photos[i++ % photos.length];
  const walk = (v: unknown): unknown => {
    if (Array.isArray(v)) return v.map(walk);
    if (!v || typeof v !== "object") return v;
    const o = { ...(v as Record<string, unknown>) };
    if ("before" in o && "after" in o) { const ph = next(); o.before = ph; o.after = ph; }
    for (const k of Object.keys(o)) {
      if (k === "before" || k === "after") continue;
      if ((k === "image" || k === "src") && typeof o[k] === "string") o[k] = next();
      else o[k] = walk(o[k]);
    }
    return o;
  };
  return walk(props) as T;
}
