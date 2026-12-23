// Demo-mode generator: builds a complete, structured website from a brief using
// rule-based understanding (business type, name, location, colours, style and
// requested pages) plus curated industry content. Used when no Claude API key is
// configured, and as a fallback if the AI call fails.

import { createSection } from "./sections";
import { PhotoPicker, unsplash } from "./photos";
import { detectIndustry, INDUSTRIES, lookFor, type Industry, type Look } from "./industries";
import { mix, luminance } from "./theme";
import { DEFAULT_KIT, newId, normalizeDoc, type FontKey, type Kit, type Page, type Section, type SiteDoc, type Theme } from "./schema";

export type ImportedFacts = {
  name?: string;
  description?: string;
  headings?: string[];
  paragraphs?: string[];
  phone?: string;
  email?: string;
  address?: string;
  images?: string[];
  navLabels?: string[];
};

export type GenerateInput = {
  prompt: string;
  facts?: ImportedFacts;
  palette?: string[]; // hex colours extracted from a reference image
  industry?: string; // force a business type (templates) instead of detecting it
  design?: TemplateDesign; // a template's fixed design choices
};

/** Design decisions a template fixes, so every template looks and reads differently. */
export type TemplateDesign = {
  name?: string;
  location?: string;
  look?: Look;
  palette?: { primary: string; background: string; text: string };
  fonts?: [FontKey, FontKey];
  radius?: Theme["radius"];
  hero?: "split" | "centered" | "image-bg" | "editorial" | "gradient" | "zoom";
  motion?: Theme["motion"];
  /** Pages after the home page. An empty list builds a single scrolling page. */
  pages?: string[];
  home?: NonNullable<Industry["home"]>;
  /** The template's own banner copy, so two designs for one business type never open with the same words. */
  headline?: string;
  intro?: string;
  /** The theme's own design kit (top bar, footer, buttons, cards, headings) and section styles. */
  kit?: Kit;
  features?: "cards" | "list" | "bento";
  proof?: "cards" | "spotlight";
  /** The library photo the banner opens with, so no two themes open with the same picture. */
  heroPhoto?: string;
  /** Library photo ids the template already uses elsewhere (e.g. in its scroll scenes), so they aren't picked again. */
  reservedPhotos?: string[];
};

const COLOR_WORDS: [string, string][] = [
  ["dark green", "#1f3d2b"], ["forest green", "#22442e"], ["sage", "#87a08a"], ["olive", "#5f6b2f"], ["emerald", "#047857"], ["mint", "#4fb59a"], ["green", "#2f7a4a"],
  ["navy", "#1b2a4a"], ["royal blue", "#2747c9"], ["sky blue", "#3a9ad9"], ["teal", "#0f7c80"], ["turquoise", "#14a3a3"], ["blue", "#2563eb"],
  ["burgundy", "#6d1f2f"], ["maroon", "#6b1d2a"], ["crimson", "#b4182d"], ["red", "#cc2f2f"], ["coral", "#e8664f"], ["terracotta", "#c0603d"], ["orange", "#e46a1c"],
  ["rose gold", "#b76e79"], ["blush", "#d89aa0"], ["pink", "#d9468f"], ["lavender", "#8b7bd8"], ["purple", "#6d3fc9"], ["violet", "#7046e0"],
  ["gold", "#c6a15b"], ["mustard", "#c9a227"], ["yellow", "#e6b800"], ["bronze", "#a0703a"], ["copper", "#b8733a"], ["brown", "#6b4a32"],
  ["charcoal", "#2b2d31"], ["grey", "#5f6670"], ["gray", "#5f6670"], ["silver", "#9ba3ad"],
];
const BG_WORDS: [string, string][] = [["cream", "#f8f3e7"], ["ivory", "#fbf8ef"], ["beige", "#f1e8d8"], ["off-white", "#faf9f6"], ["white", "#ffffff"], ["black", "#0c0c0d"]];

function parseColors(text: string): { primary?: string; background?: string; dark: boolean } {
  let t = text.toLowerCase();
  const found: { idx: number; hex: string }[] = [];
  let background: string | undefined;
  for (const [word, hex] of BG_WORDS) {
    const i = t.indexOf(word);
    if (i >= 0) { if (!background || word === "black") background = hex; t = t.slice(0, i) + " ".repeat(word.length) + t.slice(i + word.length); }
  }
  for (const [word, hex] of COLOR_WORDS) {
    const i = t.indexOf(word);
    if (i >= 0) { found.push({ idx: i, hex }); t = t.slice(0, i) + " ".repeat(word.length) + t.slice(i + word.length); }
  }
  found.sort((a, b) => a.idx - b.idx);
  const dark = /\bdark (mode|theme|background)\b|\bblack\b/.test(text.toLowerCase()) && !/black (text|font)/.test(text.toLowerCase());
  return { primary: found[0]?.hex, background, dark };
}

function parseName(text: string): string | undefined {
  const quoted = text.match(/["“']([^"”']{2,40})["”']/);
  if (quoted) return quoted[1].trim();
  // Capitalised words, allowing "&" / "and" between them (e.g. "Evergreen & Stone").
  const called = text.match(/\b(?:called|named|for)\s+([A-Z][\w'.-]*(?:\s+(?:&|and)\s+[A-Z][\w'.-]*|\s+[A-Z][\w'.-]*){0,4})/);
  if (called) {
    const n = called[1].trim();
    if (!/^(A|An|The|My|Our|London|Manchester)$/i.test(n) && n.split(" ").length <= 6) return n;
  }
  return undefined;
}

function parseLocation(text: string): string | undefined {
  const m = text.match(/\b(?:in|based in|serving|across)\s+([A-Z][a-zA-Z]+(?:[ -][A-Z][a-zA-Z]+)?)/);
  return m?.[1];
}

type Style = "premium" | "modern" | "friendly" | "minimal" | "bold" | null;
function parseStyle(text: string): Style {
  const t = text.toLowerCase();
  if (/luxur|premium|elegant|upscale|high[- ]end|sophisticat|refined/.test(t)) return "premium";
  if (/bold|vibrant|colourful|colorful|playful|energetic/.test(t)) return "bold";
  if (/minimal|clean|simple/.test(t)) return "minimal";
  if (/friendly|warm|welcoming|fun/.test(t)) return "friendly";
  if (/modern|sleek|tech|contemporary/.test(t)) return "modern";
  return null;
}

function parsePages(text: string, ind: Industry): string[] {
  const t = text.toLowerCase();
  const want = new Set<string>();
  const map: [RegExp, string][] = [
    [/\bservices?\b|\btreatments?\b|\bwhat we do\b/, "services"], [/\bportfolio\b|\bgallery\b|\bour work\b|\bprojects\b/, "portfolio"],
    [/\babout\b/, "about"], [/\bcontact\b/, "contact"], [/\bpricing\b|\bprices\b|\bpackages\b|\brates\b/, "pricing"],
    [/\btestimonials?\b|\breviews\b/, "testimonials"], [/\bmenu\b/, "menu"], [/\bteam\b/, "team"], [/\bfaqs?\b/, "faq"],
  ];
  for (const [re, page] of map) if (re.test(t)) want.add(page);
  if (want.size === 0 && ind.pages) ind.pages.forEach((p) => want.add(p));
  if (want.size === 0) {
    want.add("services"); want.add("about"); want.add("contact");
    if (ind.pricing) want.add("pricing");
    if (["landscaping", "creative", "events", "property", "trades"].includes(ind.key)) want.add("portfolio");
  }
  want.add("contact");
  return ["home", ...["services", "menu", "portfolio", "pricing", "about", "team", "testimonials", "faq", "contact"].filter((p) => want.has(p))];
}

function pick<T>(arr: T[], seed: string): T {
  let h = 0;
  for (const c of seed) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return arr[h % arr.length];
}

export function buildTheme(ind: Industry, colors: ReturnType<typeof parseColors>, style: Style, palette?: string[]): Theme {
  let { primary, background, surface, text } = ind.palette;
  let [headingFont, bodyFont]: FontKey[] = ind.fonts;

  if (palette && palette.length) {
    const sorted = [...palette].sort((a, b) => luminance(a) - luminance(b));
    const lightest = sorted[sorted.length - 1];
    const vivid = palette.find((c) => luminance(c) > 0.04 && luminance(c) < 0.6) ?? sorted[Math.floor(sorted.length / 2)];
    primary = vivid;
    if (luminance(lightest) > 0.75) background = lightest;
    else if (luminance(sorted[0]) < 0.03) background = sorted[0];
  }
  if (colors.primary) primary = colors.primary;
  if (colors.background) background = colors.background;
  if (colors.dark && !colors.background) background = "#0e0f11";

  const dark = luminance(background) < 0.2;
  if (dark) {
    text = "#f3f1ec";
    surface = mix(background, "#ffffff", 0.06);
    if (luminance(primary) < 0.08) primary = mix(primary, "#ffffff", 0.45);
  } else {
    if (luminance(text) > 0.3) text = "#16161d";
    surface = mix(background, primary, 0.06);
  }

  if (style === "premium") { headingFont = pick(["playfair", "cormorant", "fraunces"] as FontKey[], primary); bodyFont = "manrope"; }
  else if (style === "modern") { headingFont = "space-grotesk"; bodyFont = "inter"; }
  else if (style === "friendly") { headingFont = "outfit"; bodyFont = "dm-sans"; }
  else if (style === "minimal") { headingFont = "inter"; bodyFont = "inter"; }
  else if (style === "bold") { headingFont = "space-grotesk"; bodyFont = "dm-sans"; }

  return { primary, background, surface, text, headingFont, bodyFont, radius: style === "premium" ? "sm" : style === "friendly" || style === "bold" ? "lg" : "md", motion: style === "premium" ? "cinematic" : style === "bold" || style === "modern" ? "lively" : "subtle", kit: KIT_FOR_STYLE[style ?? ""] ?? DEFAULT_KIT };
}

/** Each style puts the website together its own way: top bar, footer, buttons, cards and headings. */
const KIT_FOR_STYLE: Record<string, Kit> = {
  premium: { mood: "classic", header: "centered", footer: "giant", buttons: "sharp", cards: "bordered", headings: "light" },
  bold: { mood: "classic", header: "solid", footer: "band", buttons: "offset", cards: "bold", headings: "upper" },
  friendly: { mood: "classic", header: "floating", footer: "centered", buttons: "pill", cards: "raised", headings: "normal" },
  minimal: { mood: "classic", header: "minimal", footer: "minimal", buttons: "outline", cards: "bordered", headings: "light" },
  modern: { mood: "classic", header: "split", footer: "columns", buttons: "soft", cards: "raised", headings: "normal" },
};

function cleanList(items: string[] | undefined, max: number, minLen = 3, maxLen = 80): string[] {
  const seen = new Set<string>();
  return (items ?? [])
    .map((s) => s.replace(/\s+/g, " ").trim())
    .filter((s) => s.length >= minLen && s.length <= maxLen && !seen.has(s.toLowerCase()) && seen.add(s.toLowerCase()))
    .slice(0, max);
}

export function generateDemoSite(input: GenerateInput): SiteDoc {
  const facts = input.facts ?? {};
  const corpus = [input.prompt, facts.name, facts.description, ...(facts.headings ?? []), ...(facts.paragraphs ?? []).slice(0, 10)].filter(Boolean).join(" ");
  const design = input.design ?? {};
  const baseInd = INDUSTRIES.find((i) => i.key === input.industry) ?? detectIndustry(corpus);
  const ind: Industry = design.palette || design.fonts
    ? { ...baseInd, palette: design.palette ? { ...design.palette, surface: baseInd.palette.surface } : baseInd.palette, fonts: design.fonts ?? baseInd.fonts }
    : baseInd;
  const copy = ind.copy ?? {};
  const location = design.location ?? parseLocation(input.prompt) ?? parseLocation(facts.description ?? "");
  const colors = parseColors(input.prompt);
  const style = parseStyle(input.prompt);
  const name = (design.name || facts.name?.trim() || parseName(input.prompt) || `${location ?? pick(["Northfield", "Oakwood", "Riverside", "Harbour", "Willow", "Summit"], input.prompt)} ${ind.noun}`).slice(0, 60);
  const theme = buildTheme(ind, colors, style, input.palette);
  if (design.radius) theme.radius = design.radius;
  if (design.motion) theme.motion = design.motion;
  if (design.kit) theme.kit = design.kit;
  const premium = style === "premium";

  // Photos: the business's own images first, then hand-picked library photos for
  // this exact business type. Nothing is ever repeated. Key slots are reserved
  // first; galleries get what's left, and inner pages fall back to a clean text
  // header rather than an off-topic photo.
  const onePage = design.pages?.length === 0;
  const pagesWanted = design.pages ? ["home", ...design.pages.filter((p) => p !== "home")] : parsePages(input.prompt, ind);
  const has = (p: string) => pagesWanted.includes(p);
  const homeBlocks = design.home ?? ind.home ?? ["services", "about", "stats", "testimonials"];
  const photos = new PhotoPicker(ind.photos ?? ind.key, name + input.prompt);
  const own = (facts.images ?? []).filter((u) => u.startsWith("https://")).slice(0, 12);
  own.forEach((u) => photos.markUsed(u));
  design.reservedPhotos?.forEach((id) => photos.markUsed(unsplash(id)));
  let ownIdx = 0;
  const photo = (role: "hero" | "scene" | "detail", w: number, h: number) => own[ownIdx++] ?? photos.take(role, w, h);
  if (design.heroPhoto && !own.length) photos.markUsed(unsplash(design.heroPhoto));
  const heroImg = design.heroPhoto && !own.length ? unsplash(design.heroPhoto, 2000, 1300) : photo("hero", 2000, 1300);
  const homeAboutImg = homeBlocks.includes("about") ? photo("scene", 1200, 1400) : "";
  const aboutPageImg = has("about") ? photo("scene", 1200, 1400) : "";
  const innerHeroes = (has("services") || has("menu") ? 1 : 0);
  const innerHeroImg = innerHeroes && (own.length > ownIdx || photos.ownLeft("hero") > 0) ? photo("hero", 2000, 1100) : "";
  let left = Math.max(0, own.length - ownIdx) + photos.ownLeft();
  const size = (max: number) => { const n = max >= 9 && left >= 9 ? 9 : left >= 5 ? 5 : left >= 4 ? 4 : 0; left -= n; return n; };
  const portfolioCount = has("portfolio") ? Math.max(size(9), 4) : 0; // a portfolio page always shows work
  const homeGalleryCount = homeBlocks.includes("gallery") ? size(5) : 0;
  const galleryImages = (n: number) => Array.from({ length: n }, (_, i) => ({ src: photo("detail", i === 0 ? 1400 : 900, i === 0 ? 1400 : 900), caption: "" }));
  const portfolioImages = galleryImages(portfolioCount);
  const homeGalleryImages = galleryImages(homeGalleryCount);

  // Facts from an imported website take priority over template copy.
  const importedServices = cleanList(facts.headings, 6, 4, 60);
  const services = importedServices.length >= 3
    ? importedServices.map((title, i) => ({ icon: ind.services[i % ind.services.length].icon, title, text: ind.services[i % ind.services.length].text }))
    : ind.services;
  const aboutText = cleanList(facts.paragraphs, 2, 60, 600).join("\n\n") || ind.about;
  const intro = facts.description && facts.description.length > 40 ? facts.description.slice(0, 300) : design.intro ?? ind.intro;
  const headline = design.headline ?? pick(ind.headlines, name);
  const cols = (n: number) => (n % 3 === 0 ? 3 : 2) as 2 | 3;
  const plans = () => (ind.pricing ?? []).map((x) => ({ ...x, cta: { label: "Enquire", href: "/contact" }, highlighted: !!x.highlighted }));

  const servicesSlug = has("menu") ? "menu" : has("services") ? "services" : "";
  const servicesTitle = has("menu") ? "Menu" : copy.servicesPage ?? "Services";
  const aboutHref = has("about") ? "/about" : "/contact";

  const ctaBlock = (heading = ind.ctaHeading, text = copy.ctaText ?? "") =>
    createSection("cta", { heading, text, button: { label: ind.ctaLabel, href: "/contact" } }, { tone: "primary" });
  const proof = (padding: "md" | "lg" = "md") => createSection("testimonials", { heading: copy.proof ?? "Kind words from our clients", items: ind.testimonials.slice(0, 3), variant: proofVariant }, { padding });
  const statsBlock = () => createSection("stats", { heading: "", items: ind.stats.slice(0, 3) }, { tone: "dark", padding: "sm" });
  const faqBlock = () => createSection("faq", { heading: copy.faq ?? "Questions we're often asked", items: ind.faq });

  // Design personality: chosen by business type, nudged by words in the brief.
  const look = design.look ?? (style === "bold" ? "bold" : style === "premium" ? "editorial" : style === "minimal" || style === "friendly" ? "soft" : lookFor(ind));
  const featureVariant = (n: number): "cards" | "list" | "bento" =>
    design.features && (design.features === "cards" || (n >= 3 && n <= 6)) ? design.features : look === "editorial" && n >= 3 && n <= 6 ? "list" : look === "bold" && n >= 3 && n <= 6 ? "bento" : "cards";
  const proofVariant: "cards" | "spotlight" = design.proof ?? (look === "soft" ? "cards" : "spotlight");
  const tickerItems = (look === "bold" ? [...services.map((x) => x.title), ...ind.bullets] : []).map((b) => b.replace(/[.!]$/, "")).filter((b) => b.length <= 34).slice(0, 6);

  const contactBlock = () => createSection("contact", {
    heading: ind.hours ? "Visit us" : "Get in touch",
    text: copy.contactText ?? "Send us a message and we'll reply within one working day.",
    email: facts.email ?? "", phone: facts.phone ?? "", address: facts.address ?? (location ?? ""),
    hours: ind.hours ?? "Mon–Fri 9am–5.30pm",
  }, { padding: "lg" });

  const pages: Page[] = [];
  const mk = (slug: string, title: string, sections: Section[], desc?: string): Page => {
    // Alternate light/muted backgrounds so neighbouring sections never blur together.
    let prev = "";
    for (const s of sections) {
      if (s.type === "hero" || s.type === "cta" || s.style.tone === "dark" || s.style.tone === "primary") { prev = s.style.tone; continue; }
      s.style.tone = prev === "default" ? "muted" : "default";
      prev = s.style.tone;
    }
    return {
      id: newId("p"), slug, title, sections,
      seo: { title: (slug ? `${title} | ${name}` : `${name} | ${ind.eyebrow}${location ? ` in ${location}` : ""}`).slice(0, 60), description: (desc ?? intro).slice(0, 155) },
    };
  };

  for (const p of pagesWanted) {
    if (p === "home") {
      const home: Section[] = [
        createSection("hero", {
          eyebrow: ind.eyebrow + (location ? ` · ${location}` : ""), heading: headline, subheading: intro,
          primaryCta: { label: ind.ctaLabel, href: "/contact" },
          secondaryCta: servicesSlug ? { label: copy.secondaryCta ?? servicesTitle, href: `/${servicesSlug}` } : has("portfolio") ? { label: "See our work", href: "/portfolio" } : { label: "", href: "#" },
          image: heroImg, layout: design.hero ?? (style === "minimal" ? "split" : look === "editorial" ? "editorial" : "image-bg"),
        }, { padding: "lg", align: premium && look !== "editorial" ? "center" : "left" }),
      ];
      if (tickerItems.length >= 3) home.push(createSection("marquee", { items: tickerItems }, { tone: "primary", padding: "sm" }));
      for (const block of homeBlocks) {
        if (block === "services") {
          const items = services.length >= 6 ? services.slice(0, 3) : services;
          home.push(createSection("features", { heading: copy.services ?? "What we do", subheading: copy.servicesSub ?? "", items, columns: cols(items.length), variant: featureVariant(items.length) }));
        } else if (block === "about") {
          home.push(createSection("textImage", { eyebrow: copy.aboutEyebrow ?? "About us", heading: copy.aboutHeading ?? `About ${name}`, text: aboutText.split("\n\n")[0], bullets: ind.bullets, image: homeAboutImg, imageSide: "right", cta: { label: has("about") ? "Our story" : ind.ctaLabel, href: aboutHref } }));
        } else if (block === "stats") home.push(statsBlock());
        else if (block === "testimonials") home.push(proof());
        else if (block === "gallery" && homeGalleryImages.length) home.push(createSection("gallery", { heading: ind.galleryTitle, subheading: "", images: homeGalleryImages }));
        else if (block === "faq") home.push(faqBlock());
        else if (block === "pricing" && ind.pricing) home.push(createSection("pricing", { heading: "Prices", subheading: "", plans: plans() }));
      }
      if (onePage) {
        // A single scrolling page: the hero's second button jumps to the services, and the page ends with the contact form.
        const hero = home[0].props as { secondaryCta: { label: string; href: string } };
        if (homeBlocks.includes("services")) hero.secondaryCta = { label: copy.secondaryCta ?? "What we do", href: "#services" };
        home.push(contactBlock());
      } else home.push(ctaBlock());
      pages.push(mk("", "Home", home));
    }
    if (p === "services" || p === "menu") {
      const isMenu = p === "menu";
      pages.push(mk(p, isMenu ? "Menu" : servicesTitle, [
        createSection("hero", { eyebrow: ind.eyebrow, heading: copy.servicesHero ?? (isMenu ? "On the menu" : `How we can help${location ? ` in ${location}` : ""}`), subheading: copy.servicesHeroSub ?? intro, primaryCta: { label: ind.ctaLabel, href: "/contact" }, secondaryCta: { label: "", href: "#" }, image: innerHeroImg, layout: innerHeroImg ? "image-bg" : "centered" }, { padding: "md", align: innerHeroImg ? "left" : "center" }),
        createSection("features", { heading: copy.services ?? "What we do", subheading: "", items: services, columns: cols(services.length), variant: featureVariant(services.length) }),
        ...(ind.pricing && !has("pricing") ? [createSection("pricing", { heading: "Prices", subheading: "Clear prices, agreed before we start.", plans: plans() })] : []),
        faqBlock(),
        ctaBlock(),
      ], `${servicesTitle} from ${name}. ${intro}`));
    }
    if (p === "portfolio") {
      pages.push(mk("portfolio", ind.key === "photographer" ? "Portfolio" : "Our work", [
        createSection("gallery", { heading: ind.galleryTitle, subheading: `A selection of recent work from ${name}.`, images: portfolioImages }, { padding: "lg" }),
        proof(),
        ctaBlock(),
      ]));
    }
    if (p === "pricing") {
      const list = ind.pricing ?? [
        { name: "Essential", price: "From £99", period: "", description: "For smaller projects", features: ["Initial consultation", "Core service"] },
        { name: "Signature", price: "From £249", period: "", description: "Most popular", features: ["Everything in Essential", "Priority scheduling", "Aftercare"], highlighted: true },
        { name: "Bespoke", price: "On request", period: "", description: "Tailored to you", features: ["Dedicated contact", "Custom scope"] },
      ];
      pages.push(mk("pricing", "Prices", [
        createSection("pricing", { heading: "Prices", subheading: "Clear prices, agreed before we start.", plans: list.map((x) => ({ ...x, cta: { label: "Enquire", href: "/contact" }, highlighted: !!x.highlighted })) }, { padding: "lg" }),
        faqBlock(),
        ctaBlock(),
      ]));
    }
    if (p === "about") {
      pages.push(mk("about", "About", [
        createSection("textImage", { eyebrow: copy.aboutEyebrow ?? "Our story", heading: copy.aboutHeading ?? `About ${name}`, text: aboutText, bullets: ind.bullets, image: aboutPageImg, imageSide: "left", cta: { label: "", href: "#" } }, { padding: "lg" }),
        statsBlock(),
        proof(),
        ctaBlock(),
      ]));
    }
    if (p === "team") {
      pages.push(mk("team", "Team", [
        createSection("team", { heading: "Meet the team", subheading: "The people you'll be working with.", members: ["Founder", "Manager", "Specialist"].map((role, i) => ({ name: "Team member", role, image: photos.portrait(i) })) }, { padding: "lg" }),
        ctaBlock(),
      ]));
    }
    if (p === "testimonials") pages.push(mk("testimonials", "Reviews", [proof("lg"), statsBlock(), ctaBlock()]));
    if (p === "faq") pages.push(mk("faq", "FAQ", [createSection("faq", { heading: copy.faq ?? "Questions we're often asked", items: ind.faq }, { padding: "lg" }), ctaBlock()]));
    if (p === "contact") {
      pages.push(mk("contact", "Contact", [contactBlock()]));
    }
  }

  const doc = normalizeDoc({
    version: 1,
    brand: { name, tagline: ind.eyebrow + (location ? ` in ${location}` : ""), logoUrl: "" },
    theme,
    seo: { title: `${name} | ${ind.eyebrow}`.slice(0, 60), description: intro.slice(0, 155) },
    nav: { cta: { label: ind.ctaLabel, href: "/contact" }, showCta: true },
    footer: { text: "", email: facts.email ?? "", phone: facts.phone ?? "", address: facts.address ?? (location ?? "") },
    pages,
  });
  if (onePage) {
    // Every internal link becomes a jump to a section on the same page.
    const jump: Record<string, string> = { "/contact": "#contact", "/services": "#services", "/menu": "#services", "/about": "#about", "/portfolio": "#work", "/pricing": "#prices" };
    const fix = (v: unknown): unknown => {
      if (Array.isArray(v)) return v.map(fix);
      if (v && typeof v === "object") {
        const o = v as Record<string, unknown>;
        for (const k of Object.keys(o)) o[k] = k === "href" && typeof o[k] === "string" ? (jump[o[k] as string] ?? o[k]) : fix(o[k]);
        return o;
      }
      return v;
    };
    fix(doc);
  }
  return doc;
}

export { parseColors, parseStyle };
