// Automatic quality control for generated websites.
//
// polishSite() fixes what can be fixed safely (contrast, images, links, AI-sounding
// copy, heading case, grid sizes, section rhythm, SEO lengths).
// assessSite() then inspects the result and reports pass / warn / fail checks,
// so every site is measured against the same house standard before anyone sees it.

import { detectIndustry, INDUSTRIES } from "./industries";
import { isHeroPhoto, isLibraryPhoto, photoId, PhotoPicker } from "./photos";
import { createSection } from "./sections";
import type { Page, Section, SiteDoc } from "./schema";
import { contrast, mix, luminance, mutedColor } from "./theme";

export type CheckStatus = "pass" | "warn" | "fail";
export type QualityCheck = { id: string; group: string; label: string; status: CheckStatus; detail?: string };
export type QualityReport = { score: number; passed: number; total: number; checks: QualityCheck[] };

// ---------------------------------------------------------------- copy rules

/** Phrases that make a website read as machine-written, with plain replacements. */
const CLICHES: [RegExp, string][] = [
  [/\bin today'?s (?:fast-paced|digital|modern|ever-changing) (?:world|landscape|age),?\s*/gi, ""],
  [/\blook no further\b[.!]?\s*/gi, ""],
  [/\bnestled (?:in|within)\b/gi, "in"],
  [/\bstate[- ]of[- ]the[- ]art\b/gi, "modern"],
  [/\bcutting[- ]edge\b/gi, "modern"],
  [/\bworld[- ]class\b/gi, "first-rate"],
  [/\bgame[- ]chang(?:er|ing)\b/gi, "big step forward"],
  [/\bseamlessly\b/gi, "smoothly"],
  [/\bseamless\b/gi, "smooth"],
  [/\belevate(?:s|d)? your\b/gi, "improve your"],
  [/\belevated\b/gi, "refined"],
  [/\belevate\b/gi, "lift"],
  [/\bunlock(?:s|ing)? (?:the|your)\b/gi, "find your"],
  [/\bunleash(?:es|ing)? (?:the|your)\b/gi, "bring out your"],
  [/\bdelve(?:s)? into\b/gi, "look at"],
  [/\bdive into\b/gi, "explore"],
  [/\bembark on\b/gi, "start"],
  [/\ba testament to\b/gi, "proof of"],
  [/\byour one[- ]stop[- ]shop\b/gi, "everything you need"],
  [/\bone[- ]stop[- ]shop\b/gi, "all-in-one service"],
  [/\bwe pride ourselves on\b/gi, "we care about"],
  [/\btailored solutions\b/gi, "services"],
  [/\bbespoke solutions\b/gi, "bespoke work"],
  [/\binnovative solutions\b/gi, "new ideas"],
  [/\bsolutions\b(?= for)/gi, "services"],
  [/\bleverag(?:e|es|ing)\b/gi, "use"],
  [/\bempower(?:s|ing)?\b/gi, "help"],
  [/\bsynerg(?:y|ies)\b/gi, "teamwork"],
  [/\bholistic\b/gi, "complete"],
  [/\brevolutioni[sz]e(?:s)?\b/gi, "transform"],
  [/\bunparalleled\b/gi, "exceptional"],
  [/\bbreathtaking\b/gi, "beautiful"],
  [/\bjourney with us\b/gi, "work with us"],
  [/\bthe perfect blend of\b/gi, "a mix of"],
  [/\bwhere (\w+) meets (\w+)\b/gi, "$1 and $2"],
];
const PLACEHOLDER = /lorem ipsum|\[(?:your|insert|company|business)[^\]]*\]|\{\{|TODO|placeholder text/i;
const GENERIC_HEADINGS = /^(why choose (us|[a-z ]+)\??|what (our|my) clients say|our services|welcome( to .*)?|about us|get in touch today|testimonials|services)$/i;

function fixCopy(text: string): string {
  let t = text;
  for (const [re, rep] of CLICHES) t = t.replace(re, rep);
  // Em dashes are a giveaway of machine-written copy; use the punctuation a person would.
  t = t.replace(/\s*—\s*/g, ", ").replace(/,\s*,/g, ",");
  t = t.replace(/!{2,}/g, "!").replace(/[ \t]{2,}/g, " ").trim();
  // Re-capitalise if a replacement removed the start of a sentence.
  return t.replace(/(^|[.!?]\s+)([a-z])/g, (_, a, b) => a + b.toUpperCase());
}

const ALWAYS_CAPS = new Set(["I", "UK", "US", "EU", "MOT", "VAT", "GCSE", "SEO", "FAQ", "FAQs", "AI", "EV", "B&B", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun",
  "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday", "January", "February", "March", "April", "May", "June", "July", "August",
  "September", "October", "November", "December", "British", "English", "Christmas", "Easter", "Pilates", "Invisalign", "Xero", "QuickBooks", "Gas", "Safe", "NICEIC", "RIBA", "DBS"]);

/** Removes the business name from a heading so its words don't count as Title Case. */
let BRAND = "";
const withoutBrand = (h: string) => (BRAND ? h.split(BRAND).join("Brand") : h);

function isTitleCase(h: string, keep: Set<string> = new Set()) {
  const words = withoutBrand(h).split(/\s+/).slice(1).map((w) => w.replace(/[^\w'’]/g, "")).filter((w) => /^[A-Za-z]/.test(w) && w.length > 3 && !keep.has(w) && !ALWAYS_CAPS.has(w));
  if (words.length < 2) return false;
  return words.filter((w) => /^[A-Z][a-z]/.test(w)).length / words.length >= 0.75;
}

function sentenceCase(h: string, keep: Set<string>) {
  const parts = BRAND ? h.split(BRAND) : [h];
  return parts.map((part, pi) => sentenceCasePart(part, keep, pi === 0)).join(BRAND);
}

function sentenceCasePart(h: string, keep: Set<string>, atStart: boolean) {
  return h.split(/(\s+)/).map((w, i) => {
    if (i === 0 && atStart) return w;
    if (!/^[A-Z][a-z'’]+[.,:;!?]?$/.test(w)) return w;
    const bare = w.replace(/[.,:;!?]$/, "");
    if (keep.has(bare) || ALWAYS_CAPS.has(bare)) return w;
    return w.charAt(0).toLowerCase() + w.slice(1);
  }).join("");
}

/** Words that are probably proper nouns: brand words, and words capitalised mid-sentence in body copy. */
function properNouns(doc: SiteDoc): Set<string> {
  const keep = new Set<string>();
  BRAND = doc.brand.name.trim();
  const add = (s: string) => s.split(/[\s·,&|/-]+/).forEach((w) => /^[A-Z]/.test(w) && keep.add(w.replace(/[^\w'’]/g, "")));
  add(doc.brand.tagline.replace(/^.*\bin\s+/, ""));
  const body = allText(doc, "body").join(" ");
  for (const m of body.matchAll(/[a-z,]\s+([A-Z][a-z'’]+)/g)) keep.add(m[1]);
  return keep;
}

// ---------------------------------------------------------------- traversal

type Field = { section: Section; page: Page; key: string; kind: "heading" | "body" | "label"; get: () => string; set: (v: string) => void };

function fields(doc: SiteDoc): Field[] {
  const out: Field[] = [];
  for (const page of doc.pages) for (const section of page.sections) {
    const p = section.props as unknown as Record<string, unknown>;
    const f = (obj: Record<string, unknown>, key: string, kind: Field["kind"]) => {
      if (typeof obj[key] === "string") out.push({ section, page, key, kind, get: () => obj[key] as string, set: (v) => { obj[key] = v; } });
    };
    f(p, "heading", "heading"); f(p, "eyebrow", "label"); f(p, "subheading", "body"); f(p, "text", "body"); f(p, "formTitle", "heading");
    for (const k of ["primaryCta", "secondaryCta", "cta", "button"]) if (p[k] && typeof p[k] === "object") f(p[k] as Record<string, unknown>, "label", "label");
    for (const k of ["items", "plans", "members"]) if (Array.isArray(p[k])) for (const it of p[k] as Record<string, unknown>[]) {
      f(it, "title", "heading"); f(it, "text", "body"); f(it, "a", "body"); f(it, "q", "heading"); f(it, "description", "body"); f(it, "quote", "body");
      if (it.cta && typeof it.cta === "object") f(it.cta as Record<string, unknown>, "label", "label");
    }
  }
  return out;
}

function allText(doc: SiteDoc, kind?: Field["kind"]) {
  return fields(doc).filter((f) => !kind || f.kind === kind).map((f) => f.get());
}

type ImgRef = { section: Section; page: Page; role: "hero" | "scene" | "detail" | "portrait"; get: () => string; set: (v: string) => void };
function images(doc: SiteDoc): ImgRef[] {
  const out: ImgRef[] = [];
  for (const page of doc.pages) for (const section of page.sections) {
    const p = section.props as unknown as Record<string, unknown>;
    if (section.type === "hero" || section.type === "textImage") {
      const isHero = section.type === "hero" && (p.layout === "image-bg" || p.layout === "split" || p.layout === "zoom");
      if (section.type === "hero" && p.layout === "centered" && !p.image) continue; // text-only page header
      out.push({ section, page, role: isHero ? "hero" : "scene", get: () => p.image as string, set: (v) => { p.image = v; } });
    }
    if (section.type === "gallery") for (const im of p.images as { src: string }[]) out.push({ section, page, role: "detail", get: () => im.src, set: (v) => { im.src = v; } });
    if (section.type === "team") for (const m of p.members as { image: string }[]) out.push({ section, page, role: "portrait", get: () => m.image, set: (v) => { m.image = v; } });
    if (section.type === "story") for (const sc of p.scenes as { image: string }[]) out.push({ section, page, role: "scene", get: () => sc.image, set: (v) => { sc.image = v; } });
    if (section.type === "showcase") for (const it of p.items as { image: string }[]) out.push({ section, page, role: "detail", get: () => it.image, set: (v) => { it.image = v; } });
    if (section.type === "space") for (const it of p.items as { image: string }[]) out.push({ section, page, role: "detail", get: () => it.image, set: (v) => { it.image = v; } });
    if (section.type === "orbit" || section.type === "depth") for (const im of p.images as { src: string }[]) out.push({ section, page, role: "detail", get: () => im.src, set: (v) => { im.src = v; } });
  }
  return out;
}

const imgKey = (u: string) => photoId(u) ?? u.split("?")[0];
const PLACEHOLDER_IMG = /picsum\.photos|placehold|via\.placeholder|dummyimage|placekitten|source\.unsplash\.com/i;

function hrefOk(href: string, slugs: Set<string>) {
  if (!href || href === "#") return false;
  if (/^(mailto:|tel:|https:\/\/)/.test(href)) return true;
  if (href.startsWith("#")) return true;
  if (href.startsWith("/")) return slugs.has(href.slice(1).split(/[?#]/)[0]);
  return false;
}

function links(doc: SiteDoc) {
  const out: { section?: Section; page?: Page; link: { label: string; href: string } }[] = [];
  if (doc.nav.showCta) out.push({ link: doc.nav.cta });
  for (const page of doc.pages) for (const section of page.sections) {
    const p = section.props as unknown as Record<string, unknown>;
    for (const k of ["primaryCta", "secondaryCta", "cta", "button"]) {
      const l = p[k] as { label: string; href: string } | undefined;
      if (l && l.label) out.push({ section, page, link: l });
    }
    if (section.type === "pricing") for (const pl of p.plans as { cta: { label: string; href: string } }[]) if (pl.cta?.label) out.push({ section, page, link: pl.cta });
  }
  return out;
}

const clip = (s: string, n: number) => (s.length <= n ? s : s.slice(0, n).replace(/\s+\S*$/, "").replace(/[\s,;:|–-]+$/, ""));

// ---------------------------------------------------------------- polish

export type PolishOptions = {
  /** Allow layout changes (section order, tones, trimming lists, adding closing CTAs). Off for edits the owner asked for. */
  structural?: boolean;
};

/** Neutral sans families designed to carry both headings and body text on their own. */
const SINGLE_FAMILY = new Set<string>(["inter", "inter-tight", "geist", "figtree", "instrument-sans", "plus-jakarta", "dm-sans", "manrope"]);

export function polishSite(input: SiteDoc, opts: PolishOptions = {}): { doc: SiteDoc; fixes: string[] } {
  const structural = opts.structural ?? true;
  const doc: SiteDoc = JSON.parse(JSON.stringify(input));
  const fixes = new Set<string>();
  const t = doc.theme;

  // --- colour contrast
  if (contrast(t.text, t.background) < 7) {
    const dark = luminance(t.background) < 0.2;
    t.text = dark ? "#f3f1ec" : "#16161d";
    fixes.add("Adjusted text colour for readability");
  }
  if (Math.max(contrast(t.primary, "#ffffff"), contrast(t.primary, "#111111")) < 4.5) {
    for (let i = 1; i <= 10 && Math.max(contrast(t.primary, "#ffffff"), contrast(t.primary, "#111111")) < 4.5; i++) t.primary = mix(t.primary, "#000000", 0.08);
    fixes.add("Deepened the brand colour so button text stays readable");
  }
  if (contrast(t.surface, t.background) < 1.03 || contrast(t.surface, t.text) < 7) {
    t.surface = mix(t.background, t.primary, luminance(t.background) < 0.2 ? 0.1 : 0.06);
    fixes.add("Adjusted the alternate section colour");
  }

  // --- images: real photos only, the right photo in each slot, nothing repeated
  const ind = detectIndustry([doc.brand.name, doc.brand.tagline, ...allText(doc).slice(0, 60)].join(" "));
  const picker = new PhotoPicker(ind.photos ?? ind.key, doc.brand.name);
  const refs = images(doc);
  refs.forEach((r) => picker.markUsed(r.get()));
  const seen = new Set<string>();
  let portraitN = 0;
  for (const r of refs) {
    const url = r.get();
    const bad = !url || !url.startsWith("https://") || PLACEHOLDER_IMG.test(url);
    const dupe = !bad && seen.has(imgKey(url));
    const weakHero = !bad && r.role === "hero" && isLibraryPhoto(url) && !isHeroPhoto(url);
    if (bad || dupe || weakHero) {
      const [w, h] = r.role === "hero" ? [2000, 1300] : r.role === "scene" ? [1200, 1400] : r.role === "portrait" ? [600, 750] : [900, 900];
      r.set(r.role === "portrait" ? picker.portrait(portraitN++) : picker.take(r.role, w, h));
      fixes.add(bad ? "Replaced missing or placeholder images with real photography" : dupe ? "Replaced repeated photos so every image is unique" : "Swapped in a wider photo suited to the hero banner");
    }
    seen.add(imgKey(r.get()));
  }

  // --- links
  const slugs = new Set(doc.pages.map((p) => p.slug));
  const fallback = slugs.has("contact") ? "/contact" : "/";
  for (const { section, link } of links(doc)) {
    if (hrefOk(link.href, slugs)) continue;
    if (section?.type === "hero" && section.props && (section.props as { secondaryCta?: unknown }).secondaryCta === link && link.href === "#") {
      const target = doc.pages.find((p) => p.slug && p.slug !== "contact");
      if (target) { link.href = "/" + target.slug; } else { link.label = ""; }
    } else link.href = fallback;
    fixes.add("Fixed buttons that pointed nowhere");
  }

  // --- copy
  const keep = properNouns(doc);
  for (const f of fields(doc)) {
    const before = f.get();
    let v = fixCopy(before);
    if (f.kind === "heading" && f.section.type !== "faq") {
      if (isTitleCase(before, keep) || isTitleCase(v, keep)) { v = sentenceCase(v, keep); fixes.add("Changed Title Case headings to natural sentence case"); }
      v = v.replace(/\s*!$/, "");
    }
    if (v !== before) { f.set(v); if (fixCopy(before) !== before) fixes.add("Rewrote stock phrases that read as machine-written"); }
  }

  // --- SEO lengths
  if (!doc.seo.title) doc.seo.title = clip(`${doc.brand.name} | ${doc.brand.tagline}`, 60);
  if (doc.seo.title.length > 60) { doc.seo.title = clip(doc.seo.title, 60); fixes.add("Shortened page titles for search results"); }
  for (const p of doc.pages) {
    const hero = p.sections.find((s) => s.type === "hero")?.props as { subheading?: string } | undefined;
    if (!p.seo.title) p.seo.title = p.slug ? `${p.title} | ${doc.brand.name}` : doc.seo.title;
    if (p.seo.title.length > 60) { p.seo.title = clip(p.seo.title, 60); fixes.add("Shortened page titles for search results"); }
    if (!p.seo.description || p.seo.description.length < 50) {
      const d = hero?.subheading || doc.seo.description;
      if (d && d !== p.seo.description) { p.seo.description = d; fixes.add("Added search descriptions"); }
    }
    if (p.seo.description.length > 160) { p.seo.description = clip(p.seo.description, 157) + "…"; fixes.add("Shortened search descriptions"); }
  }
  if (!doc.seo.description || doc.seo.description.length > 160) doc.seo.description = clip(doc.seo.description || doc.pages[0]?.seo.description || "", 157);

  if (structural) {
    for (const page of doc.pages) {
      for (const s of page.sections) {
        const p = s.props as unknown as Record<string, unknown>;
        // Grids that always fill their rows.
        if (s.type === "features") {
          const items = p.items as unknown[];
          if (items.length > 6) { p.items = items.slice(0, 6); fixes.add("Trimmed long lists so grids stay tidy"); }
          const n = (p.items as unknown[]).length;
          if (p.variant === "bento" && n < 3) { p.variant = "cards"; fixes.add("Switched a feature block to cards so it has enough tiles"); }
          const want = n % 3 === 0 ? 3 : 2;
          if (p.columns !== want && n !== 4) { p.columns = want; fixes.add("Balanced grid columns so no row is left half-empty"); }
          if (n === 4 && p.columns === 3) { p.columns = 2; fixes.add("Balanced grid columns so no row is left half-empty"); }
        }
        if (s.type === "gallery") {
          const imgs = p.images as unknown[];
          const n = imgs.length;
          const to = n > 9 ? 9 : n >= 6 && n <= 8 ? 5 : n;
          if (to !== n) { p.images = imgs.slice(0, to); fixes.add("Resized galleries to a layout that fills every row"); }
        }
        if (s.type === "testimonials") {
          const items = p.items as unknown[];
          if (p.variant !== "spotlight" && items.length > 3 && items.length % 3 !== 0) { p.items = items.slice(0, 3); fixes.add("Kept the strongest three reviews so the row is balanced"); }
        }
        if (s.type === "marquee" && (p.items as unknown[]).length < 3) {
          page.sections = page.sections.filter((x) => x !== s);
          fixes.add("Removed a ticker band with too few phrases");
          break;
        }
        if (s.type === "pricing") {
          const plans = p.plans as { highlighted: boolean }[];
          if (plans.length > 4) { p.plans = plans.slice(0, 4); fixes.add("Limited pricing to four plans"); }
          if ((p.plans as { highlighted: boolean }[]).filter((x) => x.highlighted).length > 1) {
            let first = true;
            for (const x of p.plans as { highlighted: boolean }[]) { if (x.highlighted && !first) x.highlighted = false; if (x.highlighted) first = false; }
            fixes.add("Highlighted a single recommended plan");
          }
        }
      }
      // Neighbouring sections never share a background.
      for (let i = 1; i < page.sections.length; i++) {
        const a = page.sections[i - 1], b = page.sections[i];
        if (b.type === "hero" || a.type === "hero") continue;
        if (a.style.tone === b.style.tone && (b.style.tone === "default" || b.style.tone === "muted")) {
          b.style.tone = b.style.tone === "default" ? "muted" : "default";
          fixes.add("Alternated section backgrounds for a clearer rhythm");
        }
      }
      // Every page ends by telling the visitor what to do next.
      const last = page.sections[page.sections.length - 1];
      if (page.sections.length && last.type !== "cta" && last.type !== "contact") {
        page.sections.push(createSection("cta", { heading: "Ready when you are", text: "", button: { label: doc.nav.cta.label || "Get in touch", href: fallback } }, { tone: "primary" }));
        fixes.add("Added a clear call to action at the end of each page");
      }
    }
  }
  return { doc, fixes: [...fixes] };
}

// ---------------------------------------------------------------- assess

const SAMPLE_QUOTES = new Set(INDUSTRIES.flatMap((i) => i.testimonials.map((x) => x.quote)));

export function assessSite(doc: SiteDoc): QualityReport {
  const checks: QualityCheck[] = [];
  const add = (group: string, id: string, label: string, ok: boolean | CheckStatus, detail?: string) =>
    checks.push({ group, id, label, status: ok === true ? "pass" : ok === false ? "fail" : ok, detail: ok === true ? undefined : detail });
  const t = doc.theme;
  const darkBg = luminance(t.background) < 0.2;
  const darkTone = darkBg ? mix(t.background, "#000000", 0.35) : mix(t.text, "#000000", 0.15);

  // Design
  add("Design", "text-contrast", "Body text is easy to read", contrast(t.text, t.background) >= 7 ? true : contrast(t.text, t.background) >= 4.5 ? "warn" : false, `Text contrast is ${contrast(t.text, t.background).toFixed(1)}:1 (aim for 7:1).`);
  add("Design", "muted-contrast", "Secondary text is readable", contrast(mutedColor(t), t.background) >= 4.5 && contrast(mutedColor(t), t.surface) >= 4.5 ? true : "warn", "Supporting text is a little faint.");
  add("Design", "button-contrast", "Button labels stand out", Math.max(contrast(t.primary, "#ffffff"), contrast(t.primary, "#111111")) >= 4.5, "The brand colour is too mid-toned for readable button text.");
  add("Design", "dark-contrast", "Dark sections are readable", contrast(darkBg ? t.text : "#ffffff", darkTone) >= 7, "Text on dark sections lacks contrast.");
  add("Design", "fonts", "Typography is a deliberate pairing", t.headingFont !== t.bodyFont || SINGLE_FAMILY.has(t.headingFont) ? true : "warn", "Heading and body use the same display font.");

  // Images
  const refs = images(doc);
  const urls = refs.map((r) => r.get());
  const missing = refs.filter((r) => !r.get() || !r.get().startsWith("https://"));
  const placeholders = urls.filter((u) => PLACEHOLDER_IMG.test(u));
  const keys = urls.filter(Boolean).map(imgKey);
  const dupes = keys.filter((k, i) => keys.indexOf(k) !== i);
  const heroes = refs.filter((r) => r.role === "hero" && isLibraryPhoto(r.get()));
  add("Images", "images-present", "Every image slot has a photo", missing.length === 0, `${missing.length} image slot${missing.length === 1 ? " is" : "s are"} empty.`);
  add("Images", "no-placeholders", "No placeholder images", placeholders.length === 0, `${placeholders.length} placeholder image${placeholders.length === 1 ? "" : "s"} found.`);
  add("Images", "unique-images", "No photo is used twice", dupes.length === 0, `${new Set(dupes).size} photo${new Set(dupes).size === 1 ? " is" : "s are"} repeated.`);
  add("Images", "hero-images", "Banner photos are wide and calm", heroes.every((r) => isHeroPhoto(r.get())), "A banner uses a close-up photo that won't crop well.");
  const galleries = doc.pages.flatMap((p) => p.sections).filter((s) => s.type === "gallery");
  add("Images", "gallery-grid", "Galleries fill every row", galleries.every((s) => [4, 5, 9].includes((s.props as { images: unknown[] }).images.length)) ? true : "warn", "A gallery has a count that leaves a gap (use 4, 5 or 9).");

  // Layout
  const sections = doc.pages.flatMap((p) => p.sections);
  add("Layout", "home-hero", "Home page opens with a banner", doc.pages[0]?.sections[0]?.type === "hero", "The home page doesn't start with a hero.");
  const gridIssues = sections.filter((s) => {
    const p = s.props as unknown as Record<string, unknown>;
    if (s.type === "features") { const n = (p.items as unknown[]).length; if (p.variant === "list") return n > 8; if (p.variant === "bento") return n < 3 || n > 7; return n > 6 || n === 1 || (n % 3 === 0 ? p.columns !== 3 : n === 4 ? p.columns === 3 : p.columns !== 2); }
    if (s.type === "testimonials") { const n = (p.items as unknown[]).length; return p.variant !== "spotlight" && n > 3 && n % 3 !== 0; }
    if (s.type === "pricing") { const n = (p.plans as unknown[]).length; return n < 2 || n > 4; }
    return false;
  });
  add("Layout", "grids", "Card grids are balanced", gridIssues.length === 0 ? true : "warn", `${gridIssues.length} grid${gridIssues.length === 1 ? " leaves" : "s leave"} a half-empty row.`);
  const rhythm = doc.pages.filter((p) => p.sections.some((s, i) => i > 0 && p.sections[i - 1].type !== "hero" && s.style.tone === p.sections[i - 1].style.tone && (s.style.tone === "default" || s.style.tone === "muted")));
  add("Layout", "rhythm", "Sections alternate clearly", rhythm.length === 0 ? true : "warn", `On ${rhythm.map((p) => p.title).join(", ")} two neighbouring sections share a background.`);
  const noEnd = doc.pages.filter((p) => !["cta", "contact"].includes(p.sections[p.sections.length - 1]?.type ?? ""));
  add("Layout", "page-endings", "Every page ends with a next step", noEnd.length === 0 ? true : "warn", `${noEnd.map((p) => p.title).join(", ")} end${noEnd.length === 1 ? "s" : ""} without a call to action.`);
  add("Layout", "nav-size", "Menu is short and clear", doc.pages.length <= 6 ? true : "warn", `${doc.pages.length} pages in the menu; six or fewer is easier to scan.`);
  const empty = doc.pages.filter((p) => p.sections.length === 0);
  add("Layout", "no-empty-pages", "No empty pages", empty.length === 0, `${empty.map((p) => p.title).join(", ")} ${empty.length === 1 ? "has" : "have"} no content.`);

  // Links
  const slugs = new Set(doc.pages.map((p) => p.slug));
  const broken = links(doc).filter((l) => !hrefOk(l.link.href, slugs));
  add("Links", "links", "Every button goes somewhere", broken.length === 0, `${broken.length} button${broken.length === 1 ? "" : "s"} (${broken.slice(0, 3).map((b) => `“${b.link.label}”`).join(", ")}) ${broken.length === 1 ? "has" : "have"} no working link.`);
  const hasContact = doc.pages.some((p) => p.sections.some((s) => s.type === "contact"));
  add("Links", "contact", "Visitors can get in touch", hasContact, "There's no contact form anywhere on the site.");
  const longCtas = links(doc).filter((l) => l.link.label.split(/\s+/).length > 4);
  add("Links", "cta-labels", "Button labels are short and direct", longCtas.length === 0 ? true : "warn", `${longCtas.map((l) => `“${l.link.label}”`).join(", ")} could be shorter.`);

  // Copy
  const fs = fields(doc);
  const text = fs.map((f) => f.get());
  const cliche = text.filter((s) => CLICHES.some(([re]) => { re.lastIndex = 0; const hit = re.test(s); re.lastIndex = 0; return hit; }) || /—/.test(s));
  add("Copy", "no-cliches", "Copy sounds human, not machine-written", cliche.length === 0, `${cliche.length} passage${cliche.length === 1 ? " uses" : "s use"} stock phrases (e.g. “${(cliche[0] ?? "").slice(0, 60)}”).`);
  add("Copy", "no-placeholders", "No placeholder text", !text.some((s) => PLACEHOLDER.test(s)), "Placeholder text was found.");
  const nouns = properNouns(doc);
  const titleCase = fs.filter((f) => f.kind === "heading" && f.section.type !== "faq" && isTitleCase(f.get(), nouns));
  add("Copy", "sentence-case", "Headings use natural sentence case", titleCase.length === 0 ? true : "warn", `${titleCase.length} heading${titleCase.length === 1 ? " is" : "s are"} in Title Case.`);
  const generic = fs.filter((f) => f.key === "heading" && GENERIC_HEADINGS.test(f.get().trim()));
  add("Copy", "specific-headings", "Headings are specific to the business", generic.length === 0 ? true : "warn", `Generic headings: ${[...new Set(generic.map((g) => `“${g.get()}”`))].slice(0, 3).join(", ")}.`);
  const heroH = doc.pages.flatMap((p) => p.sections).filter((s) => s.type === "hero").map((s) => (s.props as { heading: string }).heading);
  add("Copy", "headline-length", "Headlines are punchy", heroH.every((h) => h.length > 0 && h.length <= 70) ? true : "warn", "A banner headline is very long or empty.");
  const emptyHeadings = sections.filter((s) => !["stats", "hero", "marquee"].includes(s.type) && !(s.props as { heading?: string }).heading);
  add("Copy", "headings-present", "Every section has a heading", emptyHeadings.length === 0 ? true : "warn", `${emptyHeadings.length} section${emptyHeadings.length === 1 ? " has" : "s have"} no heading.`);

  // SEO
  const titles = [doc.seo.title, ...doc.pages.map((p) => p.seo.title)];
  add("Search", "seo-titles", "Page titles fit in search results", titles.every((x) => x.length >= 10 && x.length <= 60) ? true : "warn", "Some page titles are missing, too short or longer than 60 characters.");
  const descs = doc.pages.map((p) => p.seo.description);
  add("Search", "seo-descriptions", "Every page has a search description", descs.every((d) => d.length >= 50 && d.length <= 160) ? true : "warn", "Some search descriptions are missing or the wrong length.");
  const dupTitles = titles.slice(1).filter((x, i, a) => a.indexOf(x) !== i);
  add("Search", "seo-unique", "Page titles are unique", dupTitles.length === 0 ? true : "warn", "Several pages share the same title.");

  // Before publishing: things only the owner can provide.
  const sampleReviews = sections.filter((s) => s.type === "testimonials" && (s.props as { items: { quote: string }[] }).items.some((i) => SAMPLE_QUOTES.has(i.quote)));
  add("Before you publish", "real-reviews", "Reviews are from real customers", sampleReviews.length === 0 ? true : "warn", "Sample reviews are shown. Replace them with real ones (or remove the section) before publishing.");
  const sampleTeam = sections.filter((s) => s.type === "team" && (s.props as { members: { name: string }[] }).members.some((m) => /^team member$/i.test(m.name)));
  add("Before you publish", "real-team", "Team members are real people", sampleTeam.length === 0 ? true : "warn", "Add your team's names and photos, or remove the team section.");
  const contactSec = sections.find((s) => s.type === "contact")?.props as { email?: string; phone?: string } | undefined;
  add("Before you publish", "contact-details", "Contact details are filled in", !!(doc.footer.email || doc.footer.phone || contactSec?.email || contactSec?.phone) ? true : "warn", "Add your email or phone number so people can reach you directly.");

  const total = checks.length;
  const passed = checks.filter((c) => c.status === "pass").length;
  const warns = checks.filter((c) => c.status === "warn").length;
  const score = Math.round(((passed + warns * 0.6) / total) * 100);
  return { score, passed, total, checks };
}
