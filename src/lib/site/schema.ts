// The website document: one structured JSON format shared by the AI generator,
// the AI editor, the visual editor and the public renderer. Everything that
// enters the system (AI output, editor saves, imports) goes through
// normalizeDoc(), which whitelists fields, clamps lengths and sanitises URLs.
// Text is rendered by React (escaped), so no raw HTML is ever stored or served.

export const SECTION_TYPES = [
  "hero",
  "features",
  "textImage",
  "stats",
  "gallery",
  "testimonials",
  "pricing",
  "team",
  "faq",
  "cta",
  "contact",
  "marquee",
  "story",
  "showcase",
  "orbit",
  "depth",
  "space",
] as const;
export type SectionType = (typeof SECTION_TYPES)[number];

export const FONT_KEYS = [
  "inter",
  "dm-sans",
  "manrope",
  "outfit",
  "space-grotesk",
  "playfair",
  "fraunces",
  "lora",
  "cormorant",
  "bricolage",
  "plus-jakarta",
  "syne",
  "libre-baskerville",
  "geist",
  "inter-tight",
  "figtree",
  "instrument-sans",
  "sora",
  "unbounded",
  "newsreader",
  "bodoni-moda",
] as const;
export type FontKey = (typeof FONT_KEYS)[number];

export const ICONS = [
  "sparkles", "leaf", "shield", "clock", "star", "heart", "wrench", "home", "phone", "map",
  "users", "check", "zap", "award", "camera", "coffee", "scissors", "truck", "briefcase",
  "palette", "sun", "droplet", "hammer", "utensils", "dumbbell", "stethoscope", "scale",
  "code", "chart", "calendar", "gift", "globe", "music", "book", "paw", "car", "eye", "glass", "baby", "plane", "key", "smile"
] as const;
export type IconKey = (typeof ICONS)[number];

export type Link = { label: string; href: string };
export type Tone = "default" | "muted" | "primary" | "dark";
export type Padding = "sm" | "md" | "lg";

export type SectionStyle = { tone: Tone; padding: Padding; align: "left" | "center" };

export type HeroProps = {
  eyebrow: string; heading: string; subheading: string;
  primaryCta: Link; secondaryCta: Link; image: string;
  layout: "split" | "centered" | "image-bg" | "editorial" | "gradient" | "zoom";
};
export type FeaturesProps = {
  heading: string; subheading: string; columns: 2 | 3 | 4;
  /** cards: icon cards · list: editorial numbered rows · bento: one feature tile plus a mosaic */
  variant: "cards" | "list" | "bento";
  items: { icon: IconKey; title: string; text: string }[];
};
export type TextImageProps = {
  eyebrow: string; heading: string; text: string; image: string; imageSide: "left" | "right";
  bullets: string[]; cta: Link;
};
export type StatsProps = { heading: string; items: { value: string; label: string }[] };
export type GalleryProps = { heading: string; subheading: string; images: { src: string; caption: string }[] };
export type TestimonialsProps = { heading: string; variant: "cards" | "spotlight"; items: { quote: string; name: string; role: string }[] };
/** A moving ticker of short phrases (services, promises, places). */
export type MarqueeProps = { items: string[] };
/** Pinned, full-screen scenes that wipe in one after another as visitors scroll (a process, a journey, a day). */
export type StoryProps = { eyebrow: string; heading: string; scenes: { title: string; text: string; detail: string; image: string }[] };
/** A pinned stage: each item brings its own colour, a giant word or number, and a photo that turns in 3D. */
export type ShowcaseProps = {
  eyebrow: string; heading: string; variant: "word" | "stage";
  items: { title: string; value: string; text: string; image: string; color: string }[];
};
/** A ring of photos in 3D space that turns as visitors scroll. */
export type OrbitProps = { eyebrow: string; heading: string; text: string; images: { src: string; caption: string }[] };
/** Photos rush towards the camera as visitors scroll, then the message lands. */
export type DepthProps = { eyebrow: string; heading: string; text: string; cta: Link; images: { src: string; caption: string }[] };
/** The ways a 3D scene can be built from photos. */
export const SPACE_VARIANTS = ["cube", "helix", "stack", "wall"] as const;
export type SpaceVariant = (typeof SPACE_VARIANTS)[number];
/**
 * A 3D scene made of photos: a cube that turns face by face, a spiral staircase that climbs,
 * a deck of cards dealt one by one, or a tilted wall that slides past. All move with the scroll.
 */
export type SpaceProps = {
  eyebrow: string; heading: string; text: string; cta: Link; variant: SpaceVariant;
  items: { title: string; text: string; image: string }[];
};
export type PricingProps = {
  heading: string; subheading: string;
  plans: { name: string; price: string; period: string; description: string; features: string[]; cta: Link; highlighted: boolean }[];
};
export type TeamProps = { heading: string; subheading: string; members: { name: string; role: string; image: string }[] };
export type FaqProps = { heading: string; items: { q: string; a: string }[] };
export type CtaProps = { heading: string; text: string; button: Link };
export type ContactProps = {
  heading: string; text: string; email: string; phone: string; address: string; hours: string;
  formTitle: string; submitLabel: string; showPhoneField: boolean;
};

export type SectionPropsMap = {
  hero: HeroProps; features: FeaturesProps; textImage: TextImageProps; stats: StatsProps;
  gallery: GalleryProps; testimonials: TestimonialsProps; pricing: PricingProps; team: TeamProps;
  faq: FaqProps; cta: CtaProps; contact: ContactProps; marquee: MarqueeProps;
  story: StoryProps; showcase: ShowcaseProps; orbit: OrbitProps; depth: DepthProps; space: SpaceProps;
};

export type Section<T extends SectionType = SectionType> = {
  id: string;
  type: T;
  props: SectionPropsMap[T];
  style: SectionStyle;
};

export type Page = {
  id: string;
  slug: string; // "" = home page
  title: string;
  seo: { title: string; description: string };
  sections: Section[];
};

export type Theme = {
  primary: string;
  background: string;
  surface: string;
  text: string;
  headingFont: FontKey;
  bodyFont: FontKey;
  radius: "none" | "sm" | "md" | "lg";
  /** How much the published site moves: gentle fades, lively staggered entrances, or full cinematic motion. */
  motion: Motion;
  kit: Kit;
};
export const MOTIONS = ["subtle", "lively", "cinematic"] as const;

/**
 * The design kit: how the website is put together, beyond colours and fonts. Each theme has its own
 * top bar, footer, buttons, cards and headings, so no two themes are built the same way.
 */
export const HEADERS = ["classic", "centered", "split", "floating", "minimal", "utility", "solid"] as const;
export const FOOTERS = ["columns", "centered", "giant", "minimal", "band", "light"] as const;
export const BUTTONS = ["soft", "pill", "sharp", "outline", "offset"] as const;
export const CARDS = ["flat", "raised", "bordered", "bold"] as const;
export const HEADINGS = ["normal", "upper", "light"] as const;
/** The overall modern style: classic (the original look), clean and minimal, bold and expressive, or dark and premium. */
export const MOODS = ["classic", "clean", "bold", "dark"] as const;
export type Kit = { mood: (typeof MOODS)[number]; header: (typeof HEADERS)[number]; footer: (typeof FOOTERS)[number]; buttons: (typeof BUTTONS)[number]; cards: (typeof CARDS)[number]; headings: (typeof HEADINGS)[number] };
export const DEFAULT_KIT: Kit = { mood: "classic", header: "classic", footer: "columns", buttons: "soft", cards: "flat", headings: "normal" };
export type Motion = (typeof MOTIONS)[number];

export type SiteDoc = {
  version: 1;
  brand: { name: string; tagline: string; logoUrl: string };
  theme: Theme;
  seo: { title: string; description: string };
  nav: { cta: Link; showCta: boolean };
  footer: { text: string; email: string; phone: string; address: string };
  pages: Page[];
};

// ------------------------------------------------------------ sanitisers

const str = (v: unknown, max = 500, fallback = ""): string => {
  if (typeof v === "number") v = String(v);
  if (typeof v !== "string") return fallback;
  // strip control chars and any angle-bracket markup; text is plain text only
  return v.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, "").replace(/<[^>]*>/g, "").slice(0, max);
};

export function normalizeKit(v: unknown): Kit {
  const k = v && typeof v === "object" ? (v as Record<string, unknown>) : {};
  return {
    mood: oneOf(k.mood, MOODS, DEFAULT_KIT.mood),
    header: oneOf(k.header, HEADERS, DEFAULT_KIT.header), footer: oneOf(k.footer, FOOTERS, DEFAULT_KIT.footer),
    buttons: oneOf(k.buttons, BUTTONS, DEFAULT_KIT.buttons), cards: oneOf(k.cards, CARDS, DEFAULT_KIT.cards), headings: oneOf(k.headings, HEADINGS, DEFAULT_KIT.headings),
  };
}

const oneOf = <T extends string>(v: unknown, allowed: readonly T[], fallback: T): T =>
  typeof v === "string" && (allowed as readonly string[]).includes(v) ? (v as T) : fallback;

const arr = <T>(v: unknown, max: number, map: (x: unknown, i: number) => T | null): T[] =>
  Array.isArray(v) ? v.slice(0, max).map(map).filter((x): x is T => x !== null) : [];

const obj = (v: unknown): Record<string, unknown> =>
  v && typeof v === "object" && !Array.isArray(v) ? (v as Record<string, unknown>) : {};

export function safeHref(v: unknown): string {
  const s = str(v, 500).trim();
  if (!s) return "#";
  if (s.startsWith("/") && !s.startsWith("//")) return s.replace(/[^\w\-/#?=&.%]/g, "");
  if (s.startsWith("#")) return s.replace(/[^\w\-#]/g, "");
  if (/^mailto:[^\s]+$/i.test(s) || /^tel:[+\d\s()-]+$/i.test(s)) return s;
  try {
    const u = new URL(s);
    if (u.protocol === "https:" || u.protocol === "http:") return u.toString();
  } catch {}
  return "#";
}

export function safeImage(v: unknown): string {
  const s = str(v, 1000).trim();
  if (!s) return "";
  try {
    const u = new URL(s);
    if (u.protocol === "https:") return u.toString();
  } catch {}
  return "";
}

export function safeColor(v: unknown, fallback: string): string {
  const s = str(v, 9).trim();
  if (/^#[0-9a-fA-F]{6}$/.test(s)) return s.toLowerCase();
  if (/^#[0-9a-fA-F]{3}$/.test(s)) return ("#" + s.slice(1).split("").map((c) => c + c).join("")).toLowerCase();
  return fallback;
}

const link = (v: unknown, fallbackLabel = ""): Link => {
  const o = obj(v);
  return { label: str(o.label, 60, fallbackLabel), href: safeHref(o.href) };
};

const bool = (v: unknown, fallback = false) => (typeof v === "boolean" ? v : fallback);

export function newId(prefix = "s"): string {
  const bytes = new Uint8Array(6);
  crypto.getRandomValues(bytes);
  return prefix + "_" + Array.from(bytes, (b) => b.toString(36).padStart(2, "0")).join("").slice(0, 10);
}

function normalizeStyle(v: unknown, type: SectionType): SectionStyle {
  const o = obj(v);
  const defaultAlign = type === "hero" || type === "cta" || type === "stats" ? "center" : "left";
  return {
    tone: oneOf(o.tone, ["default", "muted", "primary", "dark"] as const, "default"),
    padding: oneOf(o.padding, ["sm", "md", "lg"] as const, "md"),
    align: oneOf(o.align, ["left", "center"] as const, defaultAlign),
  };
}

export function normalizeProps<T extends SectionType>(type: T, raw: unknown): SectionPropsMap[T] {
  const p = obj(raw);
  const out = (() => {
    switch (type) {
      case "hero":
        return {
          eyebrow: str(p.eyebrow, 80), heading: str(p.heading, 160, "Welcome"), subheading: str(p.subheading, 400),
          primaryCta: link(p.primaryCta), secondaryCta: link(p.secondaryCta), image: safeImage(p.image),
          layout: oneOf(p.layout, ["split", "centered", "image-bg", "editorial", "gradient", "zoom"] as const, "split"),
        } satisfies HeroProps;
      case "features": {
        const cols = Number(p.columns);
        return {
          heading: str(p.heading, 160), subheading: str(p.subheading, 400),
          columns: (cols === 2 || cols === 4 ? cols : 3) as 2 | 3 | 4,
          variant: oneOf(p.variant, ["cards", "list", "bento"] as const, "cards"),
          items: arr(p.items, 12, (x) => { const o = obj(x); return { icon: oneOf(o.icon, ICONS, "sparkles"), title: str(o.title, 80), text: str(o.text, 400) }; }),
        } satisfies FeaturesProps;
      }
      case "textImage":
        return {
          eyebrow: str(p.eyebrow, 80), heading: str(p.heading, 160), text: str(p.text, 2000), image: safeImage(p.image),
          imageSide: oneOf(p.imageSide, ["left", "right"] as const, "right"),
          bullets: arr(p.bullets, 8, (x) => str(x, 160) || null), cta: link(p.cta),
        } satisfies TextImageProps;
      case "stats":
        return { heading: str(p.heading, 160), items: arr(p.items, 6, (x) => { const o = obj(x); return { value: str(o.value, 20), label: str(o.label, 60) }; }) } satisfies StatsProps;
      case "gallery":
        return {
          heading: str(p.heading, 160), subheading: str(p.subheading, 400),
          images: arr(p.images, 24, (x) => { const o = obj(x); const src = safeImage(o.src); return src ? { src, caption: str(o.caption, 120) } : null; }),
        } satisfies GalleryProps;
      case "testimonials":
        return { heading: str(p.heading, 160), variant: oneOf(p.variant, ["cards", "spotlight"] as const, "cards"), items: arr(p.items, 9, (x) => { const o = obj(x); return { quote: str(o.quote, 600), name: str(o.name, 80), role: str(o.role, 80) }; }) } satisfies TestimonialsProps;
      case "pricing":
        return {
          heading: str(p.heading, 160), subheading: str(p.subheading, 400),
          plans: arr(p.plans, 4, (x) => { const o = obj(x); return {
            name: str(o.name, 60), price: str(o.price, 20), period: str(o.period, 30), description: str(o.description, 200),
            features: arr(o.features, 10, (f) => str(f, 120) || null), cta: link(o.cta, "Get started"), highlighted: bool(o.highlighted),
          }; }),
        } satisfies PricingProps;
      case "team":
        return {
          heading: str(p.heading, 160), subheading: str(p.subheading, 400),
          members: arr(p.members, 12, (x) => { const o = obj(x); return { name: str(o.name, 80), role: str(o.role, 80), image: safeImage(o.image) }; }),
        } satisfies TeamProps;
      case "faq":
        return { heading: str(p.heading, 160), items: arr(p.items, 15, (x) => { const o = obj(x); return { q: str(o.q, 200), a: str(o.a, 1000) }; }) } satisfies FaqProps;
      case "cta":
        return { heading: str(p.heading, 160), text: str(p.text, 400), button: link(p.button, "Get in touch") } satisfies CtaProps;
      case "marquee":
        return { items: arr(p.items, 12, (x) => str(x, 60) || null) } satisfies MarqueeProps;
      case "story":
        return {
          eyebrow: str(p.eyebrow, 80), heading: str(p.heading, 160),
          scenes: arr(p.scenes, 6, (x) => { const o = obj(x); return { title: str(o.title, 40), text: str(o.text, 300), detail: str(o.detail, 60), image: safeImage(o.image) }; }),
        } satisfies StoryProps;
      case "showcase":
        return {
          eyebrow: str(p.eyebrow, 80), heading: str(p.heading, 160), variant: oneOf(p.variant, ["word", "stage"] as const, "word"),
          items: arr(p.items, 6, (x) => { const o = obj(x); return { title: str(o.title, 24), value: str(o.value, 16), text: str(o.text, 300), image: safeImage(o.image), color: safeColor(o.color, "#1a1a1a") }; }),
        } satisfies ShowcaseProps;
      case "orbit":
        return {
          eyebrow: str(p.eyebrow, 80), heading: str(p.heading, 160), text: str(p.text, 400),
          images: arr(p.images, 12, (x) => { const o = obj(x); const src = safeImage(o.src); return src ? { src, caption: str(o.caption, 60) } : null; }),
        } satisfies OrbitProps;
      case "depth":
        return {
          eyebrow: str(p.eyebrow, 80), heading: str(p.heading, 160), text: str(p.text, 400), cta: link(p.cta),
          images: arr(p.images, 10, (x) => { const o = obj(x); const src = safeImage(o.src); return src ? { src, caption: str(o.caption, 60) } : null; }),
        } satisfies DepthProps;
      case "space":
        return {
          eyebrow: str(p.eyebrow, 80), heading: str(p.heading, 160), text: str(p.text, 400), cta: link(p.cta),
          variant: oneOf(p.variant, SPACE_VARIANTS, "cube"),
          items: arr(p.items, 12, (x) => { const o = obj(x); const image = safeImage(o.image); return image ? { title: str(o.title, 60), text: str(o.text, 300), image } : null; }),
        } satisfies SpaceProps;
      case "contact":
        return {
          heading: str(p.heading, 160, "Get in touch"), text: str(p.text, 600), email: str(p.email, 254), phone: str(p.phone, 40),
          address: str(p.address, 300), hours: str(p.hours, 200), formTitle: str(p.formTitle, 80, "Send us a message"),
          submitLabel: str(p.submitLabel, 40, "Send message"), showPhoneField: bool(p.showPhoneField, true),
        } satisfies ContactProps;
    }
  })();
  return out as SectionPropsMap[T];
}

export function normalizeSection(raw: unknown): Section | null {
  const o = obj(raw);
  const type = oneOf(o.type, SECTION_TYPES, "hero");
  if (o.type !== type) return null;
  const id = typeof o.id === "string" && /^[\w-]{1,40}$/.test(o.id) ? o.id : newId("s");
  return { id, type, props: normalizeProps(type, o.props), style: normalizeStyle(o.style, type) } as Section;
}

export function normalizePage(raw: unknown, index: number): Page | null {
  const o = obj(raw);
  let slug = str(o.slug, 40).toLowerCase().replace(/^\/+|\/+$/g, "").replace(/[^a-z0-9-]/g, "-").replace(/-+/g, "-").replace(/^-|-$/g, "");
  if (index === 0) slug = "";
  if (index > 0 && !slug) return null;
  const seo = obj(o.seo);
  const id = typeof o.id === "string" && /^[\w-]{1,40}$/.test(o.id) ? o.id : newId("p");
  return {
    id, slug, title: str(o.title, 60, index === 0 ? "Home" : slug),
    seo: { title: str(seo.title, 70), description: str(seo.description, 170) },
    sections: arr(o.sections, 30, (s) => normalizeSection(s)),
  };
}

export const DEFAULT_THEME: Theme = {
  primary: "#4f46e5", background: "#ffffff", surface: "#f5f5f7", text: "#16161d",
  headingFont: "inter", bodyFont: "inter", radius: "md", motion: "subtle",
  kit: DEFAULT_KIT,
};

export function normalizeDoc(raw: unknown): SiteDoc {
  const o = obj(raw);
  const brand = obj(o.brand), theme = obj(o.theme), seo = obj(o.seo), nav = obj(o.nav), footer = obj(o.footer);
  const pages: Page[] = [];
  const seenSlugs = new Set<string>();
  const seenIds = new Set<string>();
  arr(o.pages, 20, (p) => p).forEach((p) => {
    const page = normalizePage(p, pages.length);
    if (!page || seenSlugs.has(page.slug)) return;
    if (seenIds.has(page.id)) page.id = newId("p");
    seenSlugs.add(page.slug); seenIds.add(page.id);
    const sids = new Set<string>();
    page.sections.forEach((s) => { if (sids.has(s.id)) s.id = newId("s"); sids.add(s.id); });
    pages.push(page);
  });
  if (pages.length === 0) pages.push({ id: newId("p"), slug: "", title: "Home", seo: { title: "", description: "" }, sections: [] });

  return {
    version: 1,
    brand: { name: str(brand.name, 80, "My Website"), tagline: str(brand.tagline, 160), logoUrl: safeImage(brand.logoUrl) },
    theme: {
      primary: safeColor(theme.primary, DEFAULT_THEME.primary),
      background: safeColor(theme.background, DEFAULT_THEME.background),
      surface: safeColor(theme.surface, DEFAULT_THEME.surface),
      text: safeColor(theme.text, DEFAULT_THEME.text),
      headingFont: oneOf(theme.headingFont, FONT_KEYS, "inter"),
      bodyFont: oneOf(theme.bodyFont, FONT_KEYS, "inter"),
      radius: oneOf(theme.radius, ["none", "sm", "md", "lg"] as const, "md"),
      motion: oneOf(theme.motion, MOTIONS, "subtle"),
      kit: normalizeKit(theme.kit),
    },
    seo: { title: str(seo.title, 70), description: str(seo.description, 170) },
    nav: { cta: link(nav.cta, "Contact us"), showCta: bool(nav.showCta, true) },
    footer: { text: str(footer.text, 300), email: str(footer.email, 254), phone: str(footer.phone, 40), address: str(footer.address, 300) },
    pages,
  };
}

export function findPage(doc: SiteDoc, slug: string): Page | undefined {
  return doc.pages.find((p) => p.slug === slug);
}
