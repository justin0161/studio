// Demo-mode generator: builds a complete, structured website from a brief using
// rule-based understanding (business type, name, location, colours, style and
// requested pages) plus curated industry content. Used when no Claude API key is
// configured, and as a fallback if the AI call fails.

import { createSection, img } from "./sections";
import { detectIndustry, type Industry } from "./industries";
import { mix, luminance } from "./theme";
import { newId, normalizeDoc, type FontKey, type Page, type Section, type SiteDoc, type Theme } from "./schema";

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
  const called = text.match(/\b(?:called|named|for)\s+((?:[A-Z][\w&'.-]*\s?){1,4})/);
  if (called) {
    const n = called[1].trim();
    if (!/^(A|An|The|My|Our|London|Manchester)$/i.test(n) && n.split(" ").length <= 4) return n;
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

  return { primary, background, surface, text, headingFont, bodyFont, radius: style === "premium" ? "sm" : style === "friendly" || style === "bold" ? "lg" : "md" };
}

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
  const ind = detectIndustry(corpus);
  const location = parseLocation(input.prompt) ?? parseLocation(facts.description ?? "");
  const colors = parseColors(input.prompt);
  const style = parseStyle(input.prompt);
  const name = (facts.name?.trim() || parseName(input.prompt) || `${location ?? pick(["Northfield", "Oakwood", "Riverside", "Harbour", "Willow", "Summit"], input.prompt)} ${ind.noun}`).slice(0, 60);
  const theme = buildTheme(ind, colors, style, input.palette);
  const seed = (name + ind.key).toLowerCase().replace(/[^a-z0-9]/g, "");
  const pic = (w: string, i: number, wd = 1200, h = 800) => img(`${seed}-${w}-${i}`, wd, h);
  const factImages = (facts.images ?? []).filter((u) => u.startsWith("https://")).slice(0, 8);
  const heroImage = factImages[0] ?? pic(ind.imageWords[0], 1, 1400, 1000);
  const where = location ? ` in ${location}` : "";

  // Facts from an imported website take priority over template copy.
  const importedServices = cleanList(facts.headings, 6, 4, 60);
  const services = importedServices.length >= 3
    ? importedServices.map((title, i) => ({ icon: ind.services[i % ind.services.length].icon, title, text: ind.services[i % ind.services.length].text }))
    : ind.services;
  const aboutText = cleanList(facts.paragraphs, 2, 60, 600).join("\n\n") || ind.about;
  const intro = facts.description && facts.description.length > 40 ? facts.description.slice(0, 300) : ind.intro + (location ? ` Proudly serving ${location} and the surrounding area.` : "");
  const headline = pick(ind.headlines, name);
  const dark = luminance(theme.background) < 0.2;
  const premium = style === "premium";

  const contact = createSection("contact", {
    heading: "Get in touch",
    text: `Tell us a little about what you need and we'll get back to you within one working day.`,
    email: facts.email ?? "", phone: facts.phone ?? "", address: facts.address ?? (location ?? ""),
    hours: ind.key === "restaurant" ? "Tue–Sun, 9am–10pm" : "Mon–Fri, 8am–6pm",
  });

  const pagesWanted = parsePages(input.prompt, ind);
  const pages: Page[] = [];
  const mk = (slug: string, title: string, sections: Section[], desc?: string): Page => ({
    id: newId("p"), slug, title, sections,
    seo: { title: slug ? `${title} | ${name}` : `${name}${where ? " | " + headline : ""}`.slice(0, 70), description: (desc ?? intro).slice(0, 160) },
  });

  for (const p of pagesWanted) {
    if (p === "home") {
      const home: Section[] = [
        createSection("hero", {
          eyebrow: ind.eyebrow + (location ? ` · ${location}` : ""), heading: headline, subheading: intro,
          primaryCta: { label: ind.ctaLabel, href: "/contact" },
          secondaryCta: { label: pagesWanted.includes("services") ? "Our services" : "Learn more", href: pagesWanted.includes("services") ? "/services" : "#" },
          image: heroImage, layout: premium || dark ? "image-bg" : "split",
        }, { padding: "lg", align: premium || dark ? "center" : "left" }),
        createSection("features", { heading: ind.key === "restaurant" ? "What we serve" : "What we do", subheading: "", items: services.slice(0, 3), columns: 3 }, { tone: "muted" }),
        createSection("textImage", { eyebrow: "About us", heading: `Why choose ${name}`, text: aboutText, bullets: ind.bullets, image: factImages[1] ?? pic(ind.imageWords[1], 2), cta: { label: "More about us", href: pagesWanted.includes("about") ? "/about" : "/contact" } }),
        createSection("stats", { heading: "", items: ind.stats }, { tone: "dark", padding: "sm" }),
        createSection("testimonials", { heading: "What our clients say", items: ind.testimonials }, { tone: "muted" }),
      ];
      if (!pagesWanted.includes("portfolio") && factImages.length < 3) {/* keep home focused */}
      else home.push(createSection("gallery", { heading: ind.galleryTitle, subheading: "", images: (factImages.length >= 3 ? factImages.slice(0, 6) : [1, 2, 3].map((i) => pic(ind.imageWords[i % ind.imageWords.length], 10 + i, 900, 700))).map((src) => ({ src, caption: "" })) }));
      home.push(createSection("cta", { heading: ind.ctaHeading, text: "Get in touch today for friendly advice and a no-obligation quote.", button: { label: "Contact us", href: "/contact" } }, { tone: "primary" }));
      pages.push(mk("", "Home", home));
    }
    if (p === "services" || p === "menu") {
      const isMenu = p === "menu";
      pages.push(mk(p, isMenu ? "Menu" : (ind.key === "beauty" ? "Treatments" : "Services"), [
        createSection("hero", { eyebrow: isMenu ? "Our menu" : "Services", heading: isMenu ? "Seasonal, local, delicious" : `How we can help${where}`, subheading: intro, primaryCta: { label: "Get in touch", href: "/contact" }, secondaryCta: { label: "", href: "#" }, image: "", layout: "centered" }, { padding: "md", tone: "muted" }),
        createSection("features", { heading: isMenu ? "Highlights" : "Our services", subheading: "", items: services, columns: services.length % 3 === 0 ? 3 : 2 }),
        ...(ind.pricing ? [createSection("pricing", { heading: "Pricing", subheading: "Clear, upfront prices. No hidden extras.", plans: ind.pricing.map((x) => ({ ...x, cta: { label: "Enquire", href: "/contact" }, highlighted: !!x.highlighted })) }, { tone: "muted" })] : []),
        createSection("faq", { heading: "Frequently asked questions", items: ind.faq }),
        createSection("cta", { heading: ind.ctaHeading, text: "", button: { label: "Contact us", href: "/contact" } }, { tone: "primary" }),
      ]));
    }
    if (p === "portfolio") {
      const imgs = factImages.length >= 4 ? factImages : [1, 2, 3, 4, 5, 6, 7, 8, 9].map((i) => pic(ind.imageWords[i % ind.imageWords.length], 20 + i, 900, 700));
      pages.push(mk("portfolio", ind.key === "creative" ? "Work" : "Portfolio", [
        createSection("gallery", { heading: ind.galleryTitle, subheading: `A selection of recent work from ${name}.`, images: imgs.map((src) => ({ src, caption: "" })) }, { padding: "lg" }),
        createSection("testimonials", { heading: "Kind words", items: ind.testimonials.slice(0, 3) }, { tone: "muted" }),
        createSection("cta", { heading: ind.ctaHeading, text: "", button: { label: "Start your project", href: "/contact" } }, { tone: "primary" }),
      ]));
    }
    if (p === "pricing" && !pagesWanted.includes("services")) {
      const plans = ind.pricing ?? [
        { name: "Essential", price: "From £99", period: "", description: "For smaller projects", features: ["Initial consultation", "Core service"] },
        { name: "Signature", price: "From £249", period: "", description: "Most popular", features: ["Everything in Essential", "Priority scheduling", "Aftercare"], highlighted: true },
        { name: "Bespoke", price: "POA", period: "", description: "Tailored to you", features: ["Dedicated contact", "Custom scope"] },
      ];
      pages.push(mk("pricing", "Pricing", [
        createSection("pricing", { heading: "Simple, transparent pricing", subheading: "Every quote is clear and fixed before work begins.", plans: plans.map((x) => ({ ...x, cta: { label: "Enquire", href: "/contact" }, highlighted: !!x.highlighted })) }, { padding: "lg" }),
        createSection("faq", { heading: "Questions", items: ind.faq }, { tone: "muted" }),
      ]));
    }
    if (p === "about") {
      pages.push(mk("about", "About", [
        createSection("textImage", { eyebrow: "Our story", heading: `About ${name}`, text: aboutText, bullets: ind.bullets, image: factImages[2] ?? pic(ind.imageWords[2 % ind.imageWords.length], 3), imageSide: "left" }, { padding: "lg" }),
        createSection("stats", { heading: "", items: ind.stats }, { tone: "muted", padding: "sm" }),
        createSection("team", { heading: "Meet the team", subheading: "", members: ["Alex Morgan|Founder", "Sam Patel|Operations lead", "Jo Williams|Senior specialist"].map((s, i) => { const [n, r] = s.split("|"); return { name: n, role: r, image: pic("portrait", 40 + i, 600, 750) }; }) }),
        createSection("cta", { heading: "Let's work together", text: "", button: { label: "Get in touch", href: "/contact" } }, { tone: "dark" }),
      ]));
    }
    if (p === "team" && !pagesWanted.includes("about")) {
      pages.push(mk("team", "Team", [createSection("team", { heading: "Meet the team", subheading: "", members: ["Alex Morgan|Founder", "Sam Patel|Operations lead", "Jo Williams|Senior specialist"].map((s, i) => { const [n, r] = s.split("|"); return { name: n, role: r, image: pic("portrait", 40 + i, 600, 750) }; }) }, { padding: "lg" })]));
    }
    if (p === "testimonials") {
      pages.push(mk("testimonials", "Reviews", [
        createSection("testimonials", { heading: "What our clients say", items: ind.testimonials }, { padding: "lg" }),
        createSection("stats", { heading: "", items: ind.stats }, { tone: "muted", padding: "sm" }),
      ]));
    }
    if (p === "faq") pages.push(mk("faq", "FAQ", [createSection("faq", { heading: "Frequently asked questions", items: ind.faq }, { padding: "lg" })]));
    if (p === "contact") pages.push(mk("contact", "Contact", [contact]));
  }

  return normalizeDoc({
    version: 1,
    brand: { name, tagline: ind.eyebrow + (location ? ` in ${location}` : ""), logoUrl: "" },
    theme,
    seo: { title: `${name} | ${ind.eyebrow}`.slice(0, 70), description: intro.slice(0, 160) },
    nav: { cta: { label: "Contact us", href: "/contact" }, showCta: true },
    footer: { text: "", email: facts.email ?? "", phone: facts.phone ?? "", address: facts.address ?? (location ?? "") },
    pages,
  });
}

export { parseColors, parseStyle };
