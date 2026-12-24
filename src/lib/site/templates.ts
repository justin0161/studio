// The template library: hand-designed starting points for every kind of business.
//
// A template is a business type's hand-written content (industries.ts) combined with a
// fixed design: its own brand name, colours, fonts, corner style, layout personality,
// banner layout and set of pages. No two templates share the same combination, and
// tests/templates.test.ts checks every one passes the full site check.

import { normalizeKit, type FontKey, type Kit, type Section, type SiteDoc, type SpaceVariant, type Theme, type Tone } from "./schema";
import { createSection } from "./sections";
import { PhotoPicker, isHeroPhoto, unsplash } from "./photos";
import type { Industry, Look } from "./industries";
import { INDUSTRIES } from "./industries";
import { generateDemoSite, type TemplateDesign } from "./demo-generator";
import { polishSite } from "./quality";
import { CATEGORY, MODERN_TEMPLATES } from "./templates-modern";
import { SIGNATURE_TEMPLATES } from "./templates-signature";
import { SPACE_TEMPLATES } from "./templates-3d";
import { PREMIUM_TEMPLATES } from "./templates-premium";
import { THEME_KITS } from "./templates-kits";
import { darkPalette, modernFonts, modernHero } from "./theme-moods";

export const TEMPLATE_CATEGORIES = [
  { key: "food", label: "Food & drink" },
  { key: "health", label: "Health & wellbeing" },
  { key: "beauty", label: "Beauty & grooming" },
  { key: "fitness", label: "Fitness & sport" },
  { key: "trades", label: "Home & trades" },
  { key: "professional", label: "Professional services" },
  { key: "creative", label: "Creative & portfolio" },
  { key: "retail", label: "Shops & retail" },
  { key: "stays", label: "Hotels & stays" },
  { key: "events", label: "Events & travel" },
  { key: "property", label: "Property" },
  { key: "tech", label: "Tech & agencies" },
  { key: "education", label: "Education & childcare" },
  { key: "community", label: "Community & charity" },
  { key: "motoring", label: "Motoring" },
  { key: "pets", label: "Pets & animals" },
  { key: "leisure", label: "Entertainment & leisure" },
  { key: "industry", label: "Industrial & manufacturing" },
  { key: "outdoor", label: "Agriculture & outdoor" },
  { key: "lifestyle", label: "Personal & lifestyle" },
  { key: "specialist", label: "Specialist services" },
] as const;
export type TemplateCategory = (typeof TEMPLATE_CATEGORIES)[number]["key"];

export type Template = {
  id: string;
  name: string;
  industry: string;
  category: TemplateCategory;
  /** Short design description shown on the card, e.g. "Dark editorial". */
  style: string;
  look: Look;
  palette: { primary: string; background: string; text: string };
  fonts: [FontKey, FontKey];
  radius: Theme["radius"];
  hero: NonNullable<TemplateDesign["hero"]>;
  /** Pages after home. [] means a single scrolling page. */
  pages: string[];
  home?: NonNullable<Industry["home"]>;
  location: string;
  tags: string[];
  /** How the finished site animates. Older templates use the gentle default. */
  motion: Theme["motion"];
  /** The template's own banner copy (headline, intro). */
  copy?: [headline: string, intro: string];
  /** Scroll-driven 3D scenes added to the home page, straight after the banner. */
  immersive?: Immersive;
  /** Set on generated templates: the design style (templates-generated.ts) it was made from. */
  styleKey?: string;
  /** The theme's own design kit: top bar, footer, buttons, cards and headings. */
  kit?: Kit;
  /** How its services and reviews are laid out. */
  features?: "cards" | "list" | "bento";
  proof?: "cards" | "spotlight";
  /** The photo its banner opens with (a library photo id), unique to this theme. */
  heroPhoto?: string;
  /** One of the best few in its category, shown first and badged "Top pick". */
  topPick?: boolean;
  /** Our own favourite, badged "Staff favourite" and shown before everything else. */
  staffPick?: boolean;
};

/** Photos are library photo ids (see photos.ts), so every one has been checked by eye. */
export type Immersive = {
  story?: { eyebrow: string; heading: string; scenes: [title: string, text: string, detail: string, photo: string][] };
  showcase?: { eyebrow: string; heading: string; variant: "word" | "stage"; items: [title: string, value: string, text: string, photo: string, color: string][] };
  orbit?: { eyebrow: string; heading: string; text: string; tone?: Tone; photos: [photo: string, caption: string][] };
  depth?: { eyebrow: string; heading: string; text: string; tone?: Tone; photos: string[] };
  /** A 3D object built from photos: a turning cube, a spiral, a card deck or a tilted wall. */
  space?: { variant: SpaceVariant; eyebrow: string; heading: string; text: string; tone?: Tone; cta?: boolean; items: [title: string, text: string, photo: string][] };
  /** The order they appear in. Defaults to space, story, showcase, orbit, depth. */
  order?: ImmersiveKey[];
};

export type ImmersiveKey = "space" | "story" | "showcase" | "orbit" | "depth";

export function immersivePhotos(im: Immersive): string[] {
  return [
    ...(im.space?.items.map((x) => x[2]) ?? []),
    ...(im.story?.scenes.map((x) => x[3]) ?? []), ...(im.showcase?.items.map((x) => x[3]) ?? []),
    ...(im.orbit?.photos.map((x) => x[0]) ?? []), ...(im.depth?.photos ?? []),
  ];
}

/** Adds a template's scroll scenes to its home page: the first right after the banner, the rest spaced between the other sections. */
function addImmersive(doc: SiteDoc, im: Immersive): void {
  const home = doc.pages[0];
  const slugs = new Set(doc.pages.map((p) => p.slug));
  const contactHref = slugs.has("contact") ? "/contact" : "#contact";
  const made: Section[] = [];
  for (const key of im.order ?? (["space", "story", "showcase", "orbit", "depth"] as const)) {
    if (key === "space" && im.space) made.push(createSection("space", { variant: im.space.variant, eyebrow: im.space.eyebrow, heading: im.space.heading, text: im.space.text, cta: im.space.cta ? { label: "Get in touch", href: contactHref } : { label: "", href: "#" }, items: im.space.items.map(([title, text, photo]) => ({ title, text, image: unsplash(photo, 900, 1100) })) }, { tone: im.space.tone ?? "default" }));
    if (key === "story" && im.story) made.push(createSection("story", { eyebrow: im.story.eyebrow, heading: im.story.heading, scenes: im.story.scenes.map(([title, text, detail, photo]) => ({ title, text, detail, image: unsplash(photo, 2000, 1300) })) }));
    if (key === "showcase" && im.showcase) made.push(createSection("showcase", { eyebrow: im.showcase.eyebrow, heading: im.showcase.heading, variant: im.showcase.variant, items: im.showcase.items.map(([title, value, text, photo, color]) => ({ title, value, text, color, image: unsplash(photo, 900, 900) })) }));
    if (key === "orbit" && im.orbit) made.push(createSection("orbit", { eyebrow: im.orbit.eyebrow, heading: im.orbit.heading, text: im.orbit.text, images: im.orbit.photos.map(([photo, caption]) => ({ src: unsplash(photo, 700, 940), caption })) }, { tone: im.orbit.tone ?? "default" }));
    if (key === "depth" && im.depth) made.push(createSection("depth", { eyebrow: im.depth.eyebrow, heading: im.depth.heading, text: im.depth.text, cta: { label: "Get in touch", href: contactHref }, images: im.depth.photos.map((photo) => ({ src: unsplash(photo, 900, 675), caption: "" })) }, { tone: im.depth.tone ?? "default", align: "center" }));
  }
  // After the banner (and its ticker), then one between each of the following sections.
  let at = home.sections[1]?.type === "marquee" ? 2 : 1;
  for (const sec of made) {
    home.sections.splice(Math.min(at, home.sections.length), 0, sec);
    at += 2;
  }
}

type P = [primary: string, background: string, text: string];

// ---------------------------------------------------------------- helpers

/**
 * The collection: our flagship themes, the scroll-driven 3D and signature designs, and the best of
 * the modern set (one per business type). Every one is put together its own way (see templates-kits.ts),
 * and tests/templates.test.ts checks no two are alike.
 */
/** Too close to a flagship theme for the same kind of business, so left out. */
const RETIRED = new Set(["wild-stem", "common-ground"]);
/** Office-based businesses can share each other's photos. */
const OFFICE: string[] = ["professional", "tech", "creative", "property"];

function curate(): Template[] {
  const kitted = (t: Template): Template => {
    const k = THEME_KITS[t.id];
    if (!k) return t;
    const [header, footer, buttons, cards, headings, features, proof, mood, hero] = k;
    return { ...t, hero: (hero ?? t.hero) as Template["hero"], kit: normalizeKit({ mood, header, footer, buttons, cards, headings }), features: features as Template["features"], proof: proof as Template["proof"] };
  };
  // Every theme in its modern mood: its own banner style, current typefaces and, for dark, dark colours.
  const modern = (t: Template): Template => {
    const mood = t.kit?.mood ?? "classic";
    return { ...t, hero: THEME_KITS[t.id] ? t.hero : modernHero(t.hero, mood), fonts: modernFonts(t.fonts), palette: mood === "dark" ? darkPalette(t.palette) : t.palette };
  };
  const own = [...SPACE_TEMPLATES, ...SIGNATURE_TEMPLATES, ...MODERN_TEMPLATES].filter((t) => THEME_KITS[t.id] && !RETIRED.has(t.id)).map(kitted);
  const all = [...PREMIUM_TEMPLATES, ...own].map(modern);
  // Each theme opens with its own photo: the first one for its business type that no theme before it uses.
  const taken = new Set<string>();
  for (const t of all) {
    const ind = INDUSTRIES.find((i) => i.key === t.industry);
    const set = PhotoPicker.setFor(ind?.photos ?? t.industry);
    const near = set.related.map((k) => PhotoPicker.setFor(k));
    // Only wide, calm photos suit a banner (quality.ts swaps any other out).
    const pool = [...set.hero, ...set.scene, ...set.detail, ...near.flatMap((r) => [...r.hero, ...r.scene])].filter((id) => isHeroPhoto(unsplash(id)));
    const mine = t.immersive ? immersivePhotos(t.immersive) : [];
    const fallback = () => INDUSTRIES.filter((i) => (OFFICE.includes(t.category) ? OFFICE : [t.category]).includes(CATEGORY[i.key])).flatMap((i) => PhotoPicker.setFor(i.photos ?? i.key).hero).filter((id) => isHeroPhoto(unsplash(id)));
    const free = (id: string) => !taken.has(id) && !mine.includes(id);
    const pick = pool.find(free) ?? fallback().find(free);
    if (pick) { taken.add(pick); t.heroPhoto = pick; }
  }
  return all;
}

export const HANDMADE_TEMPLATES: Template[] = curate();

const TOP_PICKS_PER_CATEGORY = 6;

/** The best few in each category: flagship themes first, then the scroll-driven 3D designs, spread across business types. */
function markTopPicks(all: Template[]): void {
  const rank = (t: Template) => (t.tags.includes("flagship") ? 0 : t.immersive ? 1 : t.motion === "cinematic" ? 2 : 3);
  for (const c of TEMPLATE_CATEGORIES) {
    const pool = all.filter((t) => t.category === c.key).sort((a, b) => rank(a) - rank(b));
    const picked: Template[] = [];
    const types = new Set<string>();
    for (const t of pool) if (picked.length < TOP_PICKS_PER_CATEGORY && !types.has(t.industry)) { picked.push(t); types.add(t.industry); }
    for (const t of pool) if (picked.length < TOP_PICKS_PER_CATEGORY && !picked.includes(t)) picked.push(t);
    for (const t of picked) t.topPick = true;
  }
}

function assemble(): Template[] {
  const all = HANDMADE_TEMPLATES;
  markTopPicks(all);
  return all.map((t, i) => [t, i] as const).sort((a, b) => Number(!a[0].staffPick) - Number(!b[0].staffPick) || Number(!a[0].topPick) - Number(!b[0].topPick) || a[1] - b[1]).map(([t]) => t);
}

/** Every theme, in gallery order. */
export const TEMPLATES: Template[] = assemble();

const BY_ID = new Map(TEMPLATES.map((t) => [t.id, t]));
export const templateById = (id: string) => BY_ID.get(id);
export const categoryLabel = (key: string) => TEMPLATE_CATEGORIES.find((c) => c.key === key)?.label ?? key;
export const industryOf = (tpl: Template) => INDUSTRIES.find((i) => i.key === tpl.industry)!;

/** Pages a template has, including home (a one-page template has exactly 1). */
export const pageCount = (tpl: Template) => 1 + tpl.pages.length;

// Only the most recently viewed themes are kept built.
const CACHE_MAX = 150;
const cache = new Map<string, SiteDoc>();
/** The finished, polished website for a template. Deterministic, so it's cached per server. */
/** "dm-sans" → "DM Sans", for showing a template's fonts to people. */
export function fontLabel(key: string) {
  return key.split("-").map((w) => (w.length <= 2 ? w.toUpperCase() : w[0].toUpperCase() + w.slice(1))).join(" ");
}

/**
 * Banner copy for templates that share a business type with another template, so no two
 * designs open with the same words. The first template of each type uses that type's own copy.
 */
const OWN_COPY: Record<string, [headline: string, intro: string]> = {
  "nonna": ["Pasta rolled by hand, every single morning", "Proper Italian cooking, big tables and a warm welcome. Bring the whole family, we'll keep the bread coming."],
  "kin": ["Small plates, low lights, good company", "Seasonal sharing plates, natural wines and a kitchen that cooks over fire. Pull up a stool and order a few of everything."],
  "sugarloaf": ["Cakes as lovely as the day they're made for", "Wedding cakes, celebration bakes and patisserie, designed with you and finished entirely by hand in our Harrogate kitchen."],
  "tidal": ["Coffee, cake and the sound of the sea", "A little café a few steps from the harbour. Good coffee, proper breakfasts and homemade cakes, with a view thrown in."],
  "anchor": ["A proper pub with proper food", "Real ales, open fires and a Sunday roast people travel for. Muddy boots and well-behaved dogs are always welcome."],
  "gather": ["Food that brings everyone to the table", "Generous catering for offices, launches and parties of every size, cooked fresh, delivered on time and set up for you."],
  "marlow-dental": ["Considered dentistry, beautifully done", "Private and cosmetic dentistry in a calm, unhurried practice. Time to talk, clear prices and results that look natural."],
  "align": ["Move freely, without the ache", "Hands-on osteopathy for back pain, stiff necks and sports injuries. We find the cause, treat it and help you keep it away."],
  "core-pilates": ["Stronger from the inside out", "Small reformer classes with expert teachers who know your name, your goals and exactly when to push you a little further."],
  "oldtown-barbers": ["Traditional cuts, done the old way", "Hot towel shaves, sharp fades and classic cuts from barbers who've been at it for years. Walk in, sit down, look sharp."],
  "salt-hair": ["Effortless hair that grows out beautifully", "Considered cuts and lived-in colour from a small, friendly team. Low-maintenance hair that still looks great in week eight."],
  "lacquer": ["Nails worth showing off", "BIAB, gel and hand-painted nail art in a calm little studio. Every set is shaped and finished with care, never rushed."],
  "glow": ["Healthy skin, naturally confident", "Expert facials, skin treatments and aesthetics led by qualified practitioners. Honest advice and results that look like you."],
  "strong-pt": ["Get strong. Feel brilliant. Keep it up.", "One-to-one personal training built around your life, not the other way round. Real progress, without the gimmicks."],
  "parkside-fc": ["Everyone plays, everyone belongs", "A friendly community club with teams for juniors, adults and walking football. Come along to a session, your first one's free."],
  "greenline": ["Lawns and gardens, beautifully kept", "Regular mowing, hedges, planting and tidy-ups from a reliable local team, so your garden always looks its best."],
  "brassworks": ["Heating fixed fast. Boilers that last.", "Gas Safe engineers for boiler repairs, servicing and new installs. Clear quotes, tidy work and same-day call-outs."],
  "keystone": ["Period homes, carefully renewed", "Sensitive renovations, extensions and restorations from craftsmen who respect the character of older buildings."],
  "pristine": ["Spotless offices, every morning", "Reliable commercial cleaning that works around your hours, with vetted staff, clear checklists and one point of contact."],
  "tally": ["Bookkeeping that keeps you calm", "Friendly, fixed-fee bookkeeping and tax returns for sole traders and small businesses. No jargon, no nasty surprises."],
  "goldenhour": ["Your story, in warm light and real moments", "Relaxed, documentary photography for weddings and families, with a soft, timeless feel and plenty of real laughter."],
  "pressed": ["Handmade ceramics for everyday use", "Stoneware made slowly in a small studio, thrown, glazed and fired by hand. Pieces meant to be used and loved every day."],
  "pixel-dev": ["Fast, well-made websites and apps", "Independent developer helping startups and small teams ship reliable products, from first prototype to launch day."],
  "wildbunch": ["Flowers with a little bit of wild", "Seasonal bouquets, flower subscriptions and loose, natural arrangements, delivered across east London."],
  "goodstuff": ["Gifts you'll want to keep for yourself", "Bright homeware, cards and treats from independent makers, picked with love and wrapped for free in our Margate shop."],
  "saltwater": ["Wake up to the sea", "Bright, comfortable rooms by the harbour, with a proper breakfast, local tips and the beach right on your doorstep."],
  "tidesend": ["A quiet cottage at the edge of the sea", "A cosy stone cottage with a wood burner, a garden and long beach walks straight from the front door."],
  "basecamp": ["Big days out in wild places", "Guided hikes, scrambles and adventures in the Highlands for every level, led by qualified local mountain guides."],
  "confetti": ["Parties people talk about for years", "Themed parties, decorations and full event planning for birthdays and celebrations. You enjoy it, we sort everything."],
  "keyhouse": ["Letting made simple, for landlords and tenants", "Fair, transparent lettings and full property management, with a local team that answers the phone and fixes things fast."],
  "orbit": ["Your week, finally under control", "A simple planning app that turns scattered to-dos into a calm, achievable week."],
  "fieldwork": ["Brands with substance and a point of view", "An independent studio for branding, websites and campaigns. We do the thinking first, then make it beautiful."],
  "wordsmith": ["Confident readers, brilliant writers", "Patient one-to-one English tuition for GCSE, A level and 11+, helping students find their voice and their best grades."],
  "wildlife-trust": ["Protecting the river and everything that lives in it", "A local charity restoring wetlands, rescuing wildlife and helping people of every age fall in love with nature."],
  "village-motors": ["Your friendly local garage", "MOTs, servicing and honest repairs from mechanics who know the cars, the roads and the people round here."],
  "muddy-boots": ["Happy dogs, muddy paws, tired tails", "Small-group and solo dog walks across the moors, plus pet sitting from a fully insured, dog-mad local walker."],
};

export function buildTemplate(tpl: Template): SiteDoc {
  const hit = cache.get(tpl.id);
  if (hit) {
    // Most recently used last, so the oldest is dropped first.
    cache.delete(tpl.id); cache.set(tpl.id, hit);
    return structuredClone(hit);
  }
  const raw = generateDemoSite({
    prompt: "",
    industry: tpl.industry,
    design: { name: tpl.name, location: tpl.location === "Remote" ? undefined : tpl.location, look: tpl.look, palette: tpl.palette, fonts: tpl.fonts, radius: tpl.radius, hero: tpl.hero, motion: tpl.motion, heroPhoto: tpl.heroPhoto, kit: tpl.kit, features: tpl.features, proof: tpl.proof, pages: tpl.pages, home: tpl.home, reservedPhotos: tpl.immersive ? immersivePhotos(tpl.immersive) : undefined, headline: (tpl.copy ?? OWN_COPY[tpl.id])?.[0], intro: (tpl.copy ?? OWN_COPY[tpl.id])?.[1] },
  });
  if (tpl.immersive) addImmersive(raw, tpl.immersive);
  const { doc } = polishSite(raw, { structural: true });
  cache.set(tpl.id, doc);
  if (cache.size > CACHE_MAX) cache.delete(cache.keys().next().value!);
  return structuredClone(doc);
}

export const PAGE_FILTERS = [
  { key: "one", label: "One page", test: (n: number) => n === 1 },
  { key: "small", label: "2–4 pages", test: (n: number) => n >= 2 && n <= 4 },
  { key: "large", label: "5+ pages", test: (n: number) => n >= 5 },
] as const;
export const MOTION_FILTERS = [
  { key: "animated", label: "Animated", test: (m: Template["motion"]) => m !== "subtle" },
  { key: "cinematic", label: "Cinematic", test: (m: Template["motion"]) => m === "cinematic" },
] as const;
export const LOOK_FILTERS = [
  { key: "editorial", label: "Editorial" },
  { key: "bold", label: "Bold" },
  { key: "soft", label: "Soft" },
] as const;

