// The generated theme collection: every business type in every modern design style.
//
// Each style is a complete, hand-tuned design system (type pairing, banner layout,
// colour treatment, corner style, motion and page plan). Combined with a business
// type's hand-written content, it makes a full website with its own name, colours,
// location and opening line. No two share a layout and business type, and the tests
// build a sample of them through the full site check.

import { INDUSTRIES, type Industry, type Look } from "./industries";
import type { FontKey, Theme } from "./schema";
import { CATEGORY } from "./templates-modern";
import { BUSINESS_TYPES } from "./business-directory";
import type { Template, TemplateCategory } from "./templates";

type Mode = "light" | "warm" | "pastel" | "earth" | "vivid" | "mono" | "dark" | "midnight" | "ink";
type Plan = "one" | "duo" | "core" | "story" | "work" | "full" | "complete";

export type DesignStyle = {
  key: string;
  /** Shown on the card, e.g. "Aurora gradient glow". */
  label: string;
  look: Look;
  hero: Template["hero"];
  motion: Theme["motion"];
  radius: Theme["radius"];
  fonts: [FontKey, FontKey];
  mode: Mode;
  plan: Plan;
  home?: Template["home"];
  tags: string[];
  /** First words of the brand names this style gives businesses. */
  stems: string[];
  /** The style's best work: eligible to be a top pick in its category. */
  flagship?: boolean;
  /** Categories this look doesn't suit (a noir nursery, a neon clinic). */
  notFor?: TemplateCategory[];
};

export const DESIGN_STYLES: DesignStyle[] = [
  { key: "aurora", label: "Aurora gradient glow", look: "bold", hero: "gradient", motion: "cinematic", radius: "lg", fonts: ["unbounded", "geist"], mode: "midnight", plan: "core", tags: ["gradient", "glow", "dark", "futuristic"], stems: ["Aurora", "Nova", "Halo", "Lumen", "Polar", "Zenith", "Orbit", "Prism"], flagship: true },
  { key: "noir", label: "Cinematic noir", look: "editorial", hero: "image-bg", motion: "cinematic", radius: "none", fonts: ["bodoni-moda", "inter-tight"], mode: "dark", plan: "full", tags: ["dark", "luxury", "full screen photo", "cinematic"], stems: ["Noir", "Onyx", "Obsidian", "Velvet", "Ember", "Shadow", "Raven", "Midnight"], flagship: true, notFor: ["education", "community"] },
  { key: "swiss", label: "Swiss grid minimal", look: "bold", hero: "centered", motion: "lively", radius: "none", fonts: ["inter-tight", "inter-tight"], mode: "mono", plan: "story", tags: ["minimal", "grid", "typographic", "clean"], stems: ["Grid", "Form", "Axis", "Plain", "Line", "Index", "Frame", "Modul"] },
  { key: "bento", label: "Bento grid modern", look: "bold", hero: "split", motion: "lively", radius: "lg", fonts: ["geist", "geist"], mode: "light", plan: "complete", tags: ["bento", "cards", "modern", "app-like"], stems: ["Bento", "Tile", "Block", "Cube", "Mosaic", "Panel", "Kit", "Stack"] },
  { key: "magazine", label: "Magazine editorial", look: "editorial", hero: "editorial", motion: "lively", radius: "none", fonts: ["newsreader", "figtree"], mode: "warm", plan: "full", tags: ["magazine", "serif", "editorial", "story-led"], stems: ["Folio", "Chapter", "Journal", "Column", "Margin", "Edition", "Press", "Quill"], flagship: true },
  { key: "pastel", label: "Soft pastel calm", look: "soft", hero: "split", motion: "lively", radius: "lg", fonts: ["figtree", "figtree"], mode: "pastel", plan: "core", tags: ["pastel", "friendly", "calm", "rounded"], stems: ["Petal", "Cloud", "Blush", "Meadow", "Dew", "Mellow", "Honey", "Breeze"], notFor: ["motoring", "industry"] },
  { key: "brutal", label: "Neo-brutalist bold", look: "bold", hero: "gradient", motion: "lively", radius: "none", fonts: ["unbounded", "inter"], mode: "vivid", plan: "one", tags: ["brutalist", "loud", "bold", "one page"], stems: ["Loud", "Block", "Punch", "Hype", "Volt", "Riot", "Bang", "Kick"], notFor: ["health"] },
  { key: "luxe", label: "Quiet luxury", look: "editorial", hero: "zoom", motion: "cinematic", radius: "none", fonts: ["cormorant", "instrument-sans"], mode: "warm", plan: "story", tags: ["luxury", "elegant", "premium", "serif"], stems: ["Maison", "Atelier", "Sable", "Ivory", "Linen", "Cashmere", "Gilt", "Opaline"], flagship: true, notFor: ["education", "community"] },
  { key: "organic", label: "Organic earthy", look: "soft", hero: "image-bg", motion: "lively", radius: "lg", fonts: ["fraunces", "figtree"], mode: "earth", plan: "core", tags: ["natural", "earthy", "organic", "warm"], stems: ["Fern", "Clay", "Root", "Moss", "Willow", "Acorn", "Bramble", "Hazel"] },
  { key: "glass", label: "Frosted glass tech", look: "bold", hero: "zoom", motion: "cinematic", radius: "lg", fonts: ["sora", "inter"], mode: "midnight", plan: "story", tags: ["glass", "tech", "dark", "futuristic"], stems: ["Glass", "Quartz", "Vapor", "Signal", "Pulse", "Neon", "Flux", "Vector"], flagship: true },
  { key: "sunset", label: "Sunset warm gradient", look: "soft", hero: "gradient", motion: "lively", radius: "lg", fonts: ["bricolage", "figtree"], mode: "warm", plan: "duo", tags: ["gradient", "warm", "friendly", "colourful"], stems: ["Sunset", "Golden", "Amber", "Saffron", "Marigold", "Glow", "Coral", "Sunny"] },
  { key: "monochrome", label: "Monochrome studio", look: "editorial", hero: "centered", motion: "cinematic", radius: "none", fonts: ["geist", "inter-tight"], mode: "mono", plan: "one", tags: ["monochrome", "black and white", "minimal", "one page"], stems: ["Mono", "Ink", "Graphite", "Slate", "Carbon", "Chalk", "Silver", "Pewter"] },
  { key: "kinetic", label: "Kinetic type", look: "bold", hero: "centered", motion: "cinematic", radius: "md", fonts: ["syne", "geist"], mode: "ink", plan: "full", tags: ["big type", "animated", "dark", "statement"], stems: ["Kinetic", "Motion", "Shift", "Tempo", "Rush", "Spark", "Dash", "Swerve"], flagship: true, notFor: ["health", "community"] },
  { key: "coastal", label: "Fresh coastal", look: "soft", hero: "image-bg", motion: "lively", radius: "md", fonts: ["newsreader", "inter"], mode: "light", plan: "story", tags: ["fresh", "airy", "coastal", "light"], stems: ["Harbour", "Tide", "Shore", "Driftwood", "Saltmarsh", "Cove", "Pebble", "Seaglass"] },
  { key: "heritage", label: "Modern heritage", look: "editorial", hero: "split", motion: "lively", radius: "sm", fonts: ["libre-baskerville", "figtree"], mode: "warm", plan: "complete", tags: ["classic", "heritage", "trusted", "serif"], stems: ["Heritage", "Oakley", "Ashford", "Kingsley", "Thornbury", "Hartley", "Whitmore", "Calder"] },
  { key: "neon", label: "Neon night", look: "bold", hero: "image-bg", motion: "cinematic", radius: "md", fonts: ["unbounded", "geist"], mode: "ink", plan: "duo", tags: ["neon", "night", "dark", "vibrant"], stems: ["Neon", "Electric", "Laser", "Static", "Afterglow", "Strobe", "Blackout", "Wavelength"], notFor: ["education", "health", "community"] },
  { key: "paper", label: "Paper and ink", look: "editorial", hero: "centered", motion: "lively", radius: "sm", fonts: ["newsreader", "inter-tight"], mode: "warm", plan: "core", tags: ["paper", "minimal", "serif", "literary"], stems: ["Paper", "Parchment", "Letter", "Ledger", "Inkwell", "Script", "Notebook", "Sketch"] },
  { key: "playful", label: "Playful colour pop", look: "soft", hero: "centered", motion: "lively", radius: "lg", fonts: ["bricolage", "figtree"], mode: "vivid", plan: "story", tags: ["playful", "colourful", "fun", "rounded"], stems: ["Pop", "Jelly", "Bubble", "Sprinkle", "Confetti", "Doodle", "Zing", "Hoopla"], notFor: ["professional"] },
  { key: "split", label: "Split screen modern", look: "bold", hero: "split", motion: "cinematic", radius: "md", fonts: ["sora", "figtree"], mode: "light", plan: "core", tags: ["split screen", "modern", "clean", "photo-led"], stems: ["Split", "Dual", "Twin", "Parallel", "Mirror", "Pair", "Fold", "Hinge"] },
  { key: "gallery", label: "Gallery minimal", look: "editorial", hero: "image-bg", motion: "lively", radius: "none", fonts: ["instrument-sans", "instrument-sans"], mode: "mono", plan: "work", tags: ["gallery", "portfolio", "minimal", "photo-led"], stems: ["Gallery", "Studio", "Exhibit", "Canvas", "Plate", "Archive", "Showroom", "Salon"] },
  { key: "forest", label: "Deep forest dark", look: "editorial", hero: "zoom", motion: "lively", radius: "sm", fonts: ["fraunces", "geist"], mode: "dark", plan: "core", tags: ["dark", "moody", "nature", "serif"], stems: ["Forest", "Pine", "Cedar", "Juniper", "Spruce", "Birch", "Alder", "Larch"] },
  { key: "product", label: "Clean product", look: "bold", hero: "gradient", motion: "lively", radius: "md", fonts: ["plus-jakarta", "plus-jakarta"], mode: "light", plan: "complete", tags: ["clean", "product", "startup", "modern"], stems: ["Bright", "Clear", "Simple", "Fresh", "Swift", "Smart", "Easy", "Neat"] },
  { key: "boutique", label: "Boutique serif", look: "soft", hero: "editorial", motion: "lively", radius: "md", fonts: ["bodoni-moda", "figtree"], mode: "pastel", plan: "complete", tags: ["boutique", "elegant", "feminine", "serif"], stems: ["Rosé", "Belle", "Camellia", "Peony", "Lace", "Silk", "Posy", "Rosette"], notFor: ["motoring", "trades", "industry", "specialist"] },
  { key: "scroll", label: "One-page scroll story", look: "soft", hero: "zoom", motion: "cinematic", radius: "lg", fonts: ["sora", "inter"], mode: "light", plan: "one", tags: ["one page", "scroll", "story", "cinematic"], stems: ["Scroll", "Journey", "Path", "Trail", "Chapter One", "Wander", "Drift", "Unfold"] },
  { key: "sand", label: "Warm minimal", look: "soft", hero: "split", motion: "cinematic", radius: "md", fonts: ["instrument-sans", "instrument-sans"], mode: "earth", plan: "story", tags: ["minimal", "warm", "neutral", "calm"], stems: ["Sand", "Dune", "Oat", "Stone", "Terra", "Ochre", "Sienna", "Umber"] },
  { key: "midnight", label: "Midnight editorial", look: "editorial", hero: "editorial", motion: "cinematic", radius: "none", fonts: ["cormorant", "geist"], mode: "midnight", plan: "core", tags: ["dark", "editorial", "luxury", "serif"], stems: ["Midnight", "Nocturne", "Starlight", "Moonrise", "Eclipse", "Dusk", "Twilight", "Lunar"], flagship: true, notFor: ["education"] },
  { key: "citrus", label: "Citrus fresh", look: "bold", hero: "image-bg", motion: "lively", radius: "lg", fonts: ["figtree", "figtree"], mode: "vivid", plan: "core", tags: ["bright", "fresh", "energetic", "colourful"], stems: ["Citrus", "Zest", "Lime", "Tangerine", "Mango", "Kiwi", "Peach", "Yuzu"] },
  { key: "atelier", label: "Atelier portfolio", look: "editorial", hero: "split", motion: "cinematic", radius: "none", fonts: ["newsreader", "geist"], mode: "light", plan: "work", tags: ["portfolio", "craft", "editorial", "photo-led"], stems: ["Workshop", "Bench", "Loom", "Kiln", "Forge", "Lathe", "Mill", "Anvil"] },
  { key: "retro", label: "Retro modern", look: "bold", hero: "centered", motion: "lively", radius: "lg", fonts: ["bricolage", "inter"], mode: "warm", plan: "duo", tags: ["retro", "vintage", "fun", "warm"], stems: ["Retro", "Jukebox", "Diner", "Groovy", "Vinyl", "Cassette", "Polaroid", "Disco"], notFor: ["health"] },
  { key: "calm", label: "Calm and clear", look: "soft", hero: "centered", motion: "lively", radius: "md", fonts: ["geist", "figtree"], mode: "light", plan: "full", tags: ["calm", "clear", "trusted", "clean"], stems: ["Calm", "Clarity", "Haven", "Serene", "Still", "Gentle", "Steady", "Kindred"] },
];

const TOWNS = [
  "Bath", "Brighton", "Bristol", "Cambridge", "Canterbury", "Cardiff", "Chester", "Cheltenham", "Durham", "Edinburgh",
  "Exeter", "Falmouth", "Glasgow", "Guildford", "Harrogate", "Hastings", "Inverness", "Kendal", "Leeds", "Lewes",
  "Liverpool", "Ludlow", "Manchester", "Margate", "Newcastle", "Norwich", "Nottingham", "Oxford", "Padstow", "Sheffield",
  "Shrewsbury", "St Albans", "Stirling", "Swansea", "Totnes", "Truro", "Whitby", "Winchester", "Windsor", "York",
];

// ---------- colour ----------

function hsl(hex: string): [number, number, number] {
  const n = parseInt(hex.replace("#", "").slice(0, 6), 16);
  const r = (n >> 16) / 255, g = ((n >> 8) & 255) / 255, b = (n & 255) / 255;
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, d = mx - mn;
  const s = d ? d / (1 - Math.abs(2 * l - 1)) : 0;
  let h = 0;
  if (d) h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [(h * 60 + 360) % 360, s, l];
}

function hex(h: number, s: number, l: number): string {
  const c = (1 - Math.abs(2 * l - 1)) * s, x = c * (1 - Math.abs(((h / 60) % 2) - 1)), m = l - c / 2;
  const [r, g, b] = h < 60 ? [c, x, 0] : h < 120 ? [x, c, 0] : h < 180 ? [0, c, x] : h < 240 ? [0, x, c] : h < 300 ? [x, 0, c] : [c, 0, x];
  return "#" + [r, g, b].map((v) => Math.round((v + m) * 255).toString(16).padStart(2, "0")).join("");
}

/** The style's colour treatment applied to the business type's own brand colour. */
function paletteFor(mode: Mode, brand: string): Template["palette"] {
  const [h0, s0] = hsl(brand);
  const neutral = s0 < 0.12;
  // Near-black brand colours (fashion, architecture) take a warm gold accent on dark grounds.
  const h = neutral ? 40 : h0;
  const sat = (want: number) => (neutral ? Math.min(want, 0.5) : want);
  switch (mode) {
    case "light": return { primary: brand, background: hex(h, neutral ? 0.08 : 0.3, 0.975), text: hex(h, 0.25, 0.1) };
    case "warm": return { primary: brand, background: hex(38, 0.45, 0.96), text: hex(28, 0.25, 0.1) };
    case "pastel": return { primary: hex(h, sat(Math.min(s0, 0.55)), 0.42), background: hex(h, neutral ? 0.15 : 0.55, 0.965), text: hex(h, 0.3, 0.12) };
    case "earth": return { primary: hex(h, sat(0.35), 0.36), background: hex(35, 0.3, 0.93), text: hex(25, 0.2, 0.12) };
    case "vivid": return { primary: hex(h, sat(0.85), 0.48), background: hex(h, 0.2, 0.99), text: hex(h, 0.3, 0.08) };
    case "mono": return { primary: hex(h, 0.18, 0.14), background: hex(h, 0.06, 0.955), text: hex(h, 0.1, 0.08) };
    case "dark": return { primary: hex(h, sat(0.65), 0.62), background: hex(h, 0.22, 0.065), text: hex(h, 0.15, 0.93) };
    case "midnight": return { primary: hex(h, sat(0.8), 0.66), background: hex(232, 0.35, 0.085), text: hex(230, 0.2, 0.94) };
    case "ink": return { primary: hex(h, sat(0.95), 0.6), background: hex(h, 0.1, 0.04), text: hex(h, 0.1, 0.95) };
  }
}

const DARK_MODES: Mode[] = ["dark", "midnight", "ink"];
const CHILDREN = new Set(["nursery", "kidsclub", "kidsparty", "tutor", "primaryschool", "softplay", "entertainer", "toys", "trampoline"]);
// Businesses that deal with loss stay calm: no neon, loud or playful styles.
const SOMBRE = new Set(["funeral", "funeralflorist", "memorials"]);
const LOUD = new Set(["neon", "brutal", "playful", "retro", "kinetic"]);
// Each business type from the directory gets this many styles, so the library stays browsable.
const DIRECTORY_KEYS = new Set(BUSINESS_TYPES.map(([, def]) => def.key));
const DIRECTORY_CAP = 10;

// ---------- pages ----------

// Photo sets without enough distinct photos to fill a portfolio page as well as the rest of a site.
const NO_PORTFOLIO = new Set(["pets"]);

function pagesFor(plan: Plan, ind: Industry): string[] {
  const svc = ind.copy?.menu ? "menu" : "services";
  const work = NO_PORTFOLIO.has(ind.photos ?? ind.key) ? null : "portfolio";
  switch (plan) {
    case "one": return [];
    case "duo": return [svc, "contact"];
    case "core": return [svc, "about", "contact"];
    case "story": return ["about", svc, "faq", "contact"];
    case "work": return work ? [work, svc, "about", "contact"] : [svc, "about", "testimonials", "contact"];
    case "full": return [svc, ...(work ? [work] : []), "about", "testimonials", "faq", "contact"];
    // Price lists only appear for businesses that have hand-written prices.
    // (and never twice, when the services page is already called "Prices").
    case "complete": return [svc, ...(ind.pricing && !/price/i.test(ind.copy?.servicesPage ?? "") ? ["pricing"] : work ? [work] : []), "about", "testimonials", "faq", "contact"];
  }
}

// ---------- the collection ----------

const slug = (s: string) => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/&/g, "and").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

/** A headline that reads naturally with the town added. */
function headlineFor(ind: Industry, styleIndex: number, town: string): string {
  const options = ind.headlines.map((h) => h.trim().replace(/[.!]$/, ""));
  const plain = options.filter((h) => !/[.?!:]/.test(h));
  const pool = plain.length ? plain : options;
  return `${pool[styleIndex % pool.length]} in ${town}`;
}

/** Every business type in every design style, skipping any that would repeat a hand-made template's layout. */
export function generateTemplates(handmade: Template[]): Template[] {
  const names = new Set(handmade.map((t) => t.name.toLowerCase()));
  const ids = new Set(handmade.map((t) => t.id));
  const layouts = new Set(handmade.map((t) => `${t.industry}|${t.look}|${t.hero}|${t.pages.length}`));
  const headlines = new Set(handmade.flatMap((t) => (t.copy ? [t.copy[0]] : [])));
  const inds = INDUSTRIES.filter((i) => CATEGORY[i.key]);
  const out: Template[] = [];
  const count = new Map<string, number>();

  // Round-robin, so neighbouring templates differ in both business type and style.
  for (let round = 0; round < DESIGN_STYLES.length; round++) {
    inds.forEach((ind, i) => {
      const si = (i + round) % DESIGN_STYLES.length;
      const st = DESIGN_STYLES[si];
      if (st.notFor?.includes(CATEGORY[ind.key])) return;
      // Children's businesses stay bright and friendly.
      if (CHILDREN.has(ind.key) && (DARK_MODES.includes(st.mode) || st.key === "luxe")) return;
      if (SOMBRE.has(ind.key) && (LOUD.has(st.key) || st.mode === "vivid")) return;
      if (DIRECTORY_KEYS.has(ind.key) && (count.get(ind.key) ?? 0) >= DIRECTORY_CAP) return;
      const pages = pagesFor(st.plan, ind);
      const layout = `${ind.key}|${st.look}|${st.hero}|${pages.length}`;
      if (layouts.has(layout)) return;

      let name = "";
      for (let k = 0; k < st.stems.length && !name; k++) {
        const candidate = `${st.stems[(i + k) % st.stems.length]} ${ind.noun}`;
        if (!names.has(candidate.toLowerCase())) name = candidate;
      }
      if (!name) return;

      let town = "", headline = "";
      for (let k = 0; k < TOWNS.length && !headline; k++) {
        const tw = TOWNS[(si * 7 + i * 3 + k) % TOWNS.length];
        const h = headlineFor(ind, si, tw);
        if (!headlines.has(h)) { town = tw; headline = h; }
      }
      if (!headline) return;

      let id = slug(name);
      if (ids.has(id)) id = `${id}-${st.key}`;
      if (ids.has(id)) return;

      names.add(name.toLowerCase()); ids.add(id); layouts.add(layout); headlines.add(headline);
      count.set(ind.key, (count.get(ind.key) ?? 0) + 1);
      const palette = paletteFor(st.mode, ind.palette.primary);
      out.push({
        id, name, industry: ind.key, category: CATEGORY[ind.key], style: st.label, look: st.look, palette, fonts: st.fonts,
        radius: st.radius, hero: st.hero, pages, home: st.home, location: town, motion: st.motion, copy: [headline, ind.intro],
        tags: [...st.tags, ...(DARK_MODES.includes(st.mode) ? ["dark"] : []), ...(pages.length ? [] : ["one page"]), st.motion === "cinematic" ? "cinematic" : "animated", "modern", st.key],
        styleKey: st.key,
      });
    });
  }
  return out;
}
