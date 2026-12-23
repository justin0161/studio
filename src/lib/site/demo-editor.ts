// Demo-mode AI editing: understands common instructions and applies them as
// structured changes to the website document. With a Claude API key the AI
// editor handles free-form instructions instead.

import { createSection, SECTION_LIBRARY } from "./sections";
import { PhotoPicker } from "./photos";
import { buildTheme, parseColors, parseStyle } from "./demo-generator";
import { detectIndustry } from "./industries";
import { newId, normalizeDoc, SECTION_TYPES, type Page, type SectionType, type SiteDoc } from "./schema";
import { luminance, mix } from "./theme";

const SECTION_WORDS: [RegExp, SectionType][] = [
  [/pricing|price list|packages/, "pricing"], [/testimonial|reviews?/, "testimonials"], [/faq|questions/, "faq"],
  [/gallery|portfolio|photos/, "gallery"], [/contact form|contact|enquiry form|form/, "contact"], [/stats|numbers|statistics/, "stats"],
  [/team|staff|people/, "team"], [/call to action|cta|banner/, "cta"], [/services|features/, "features"], [/hero|header banner/, "hero"],
  [/about|story|text and image|text \+ image/, "textImage"],
];

const PAGE_WORDS: Record<string, { title: string; sections: SectionType[] }> = {
  about: { title: "About", sections: ["textImage", "stats", "team", "cta"] },
  services: { title: "Services", sections: ["hero", "features", "faq", "cta"] },
  pricing: { title: "Pricing", sections: ["pricing", "faq"] },
  contact: { title: "Contact", sections: ["contact"] },
  gallery: { title: "Gallery", sections: ["gallery", "cta"] },
  portfolio: { title: "Portfolio", sections: ["gallery", "testimonials", "cta"] },
  faq: { title: "FAQ", sections: ["faq"] },
  team: { title: "Team", sections: ["team"] },
  reviews: { title: "Reviews", sections: ["testimonials"] },
  testimonials: { title: "Testimonials", sections: ["testimonials"] },
  blog: { title: "Blog", sections: ["hero", "features"] },
};

export type EditResult = { doc: SiteDoc; changes: string[] };

/**
 * Changes aimed at one selected section ("give this section a dark background", "move it up").
 * Returns null when the instruction isn't one of these, so the page-wide rules run instead.
 */
function applySectionEdit(doc: SiteDoc, page: Page, sectionId: string, t: string, ind: ReturnType<typeof detectIndustry>): string[] | null {
  const i = page.sections.findIndex((s) => s.id === sectionId);
  if (i < 0) return null;
  const sec = page.sections[i];
  const name = SECTION_LIBRARY[sec.type].label.toLowerCase();
  const out: string[] = [];
  if (/\b(remove|delete|get rid of)\b/.test(t)) { page.sections.splice(i, 1); return [`Removed the ${name} section`]; }
  if (/\b(duplicate|copy)\b/.test(t)) { page.sections.splice(i + 1, 0, { ...structuredClone(sec), id: newId("s") }); return [`Duplicated the ${name} section`]; }
  if (/move (it |this( section)? )?up|\bhigher\b/.test(t)) { if (i > 0) { page.sections.splice(i - 1, 0, ...page.sections.splice(i, 1)); out.push(`Moved the ${name} section up`); } else out.push(`The ${name} section is already at the top`); }
  else if (/move (it |this( section)? )?down|\blower\b/.test(t)) { if (i < page.sections.length - 1) { page.sections.splice(i + 1, 0, ...page.sections.splice(i, 1)); out.push(`Moved the ${name} section down`); } else out.push(`The ${name} section is already at the bottom`); }
  if (/\bdark\b|black background/.test(t)) { sec.style.tone = "dark"; out.push(`Gave the ${name} section a dark background`); }
  else if (/brand colou?r|primary colou?r|colou?rful/.test(t)) { sec.style.tone = "primary"; out.push(`Gave the ${name} section your brand colour`); }
  else if (/\bsoft\b|subtle|tinted|grey background|gray background/.test(t)) { sec.style.tone = "muted"; out.push(`Gave the ${name} section a soft background`); }
  else if (/plain|white background|\blight\b/.test(t)) { sec.style.tone = "default"; out.push(`Gave the ${name} section a plain background`); }
  if (/more space|spacious|breathing room|more padding|bigger/.test(t)) { sec.style.padding = "lg"; out.push(`Added more space around the ${name} section`); }
  else if (/less space|tighter|compact|less padding|smaller/.test(t)) { sec.style.padding = "sm"; out.push(`Tightened the space around the ${name} section`); }
  if (/cent(er|re)/.test(t)) { sec.style.align = "center"; out.push(`Centred the ${name} section`); }
  else if (/\bleft\b/.test(t)) { sec.style.align = "left"; out.push(`Aligned the ${name} section to the left`); }
  if (/rewrite|headline|punchier|better (words|copy|text)/.test(t)) {
    const p = sec.props as unknown as Record<string, unknown>;
    if (sec.type === "hero") {
      const options = ind.headlines.filter((h) => h !== p.heading);
      p.heading = options[Math.floor(Math.random() * options.length)] ?? p.heading;
      p.subheading = ind.intro;
      out.push("Rewrote the headline and introduction");
    } else if (sec.type === "textImage") { p.text = ind.about; out.push("Rewrote the about text"); }
  }
  if (/(replace|change|new|swap).*(image|photo|picture)/.test(t) && "image" in (sec.props as object)) {
    const picker = new PhotoPicker(ind.photos ?? "office", String(Date.now()));
    JSON.stringify(doc).match(/https:\/\/images\.unsplash\.com\/photo-[\w-]+/g)?.forEach((u) => picker.markUsed(u));
    const isHero = sec.type === "hero";
    (sec.props as { image: string }).image = picker.take(isHero ? "hero" : "scene", isHero ? 2000 : 1200, isHero ? 1300 : 900);
    out.push(`Replaced the photo in the ${name} section`);
  }
  return out.length ? out : null;
}

export function applyDemoEdit(input: SiteDoc, instruction: string, pageId: string, sectionId?: string): EditResult {
  const doc: SiteDoc = structuredClone(input);
  const t = instruction.toLowerCase();
  const changes: string[] = [];
  const page: Page = doc.pages.find((p) => p.id === pageId) ?? doc.pages[0];
  const ind = detectIndustry(JSON.stringify(doc).slice(0, 4000));

  if (sectionId) {
    const scoped = applySectionEdit(doc, page, sectionId, t, ind);
    if (scoped) return { doc: normalizeDoc(doc), changes: scoped };
  }

  // ---- colours / theme
  const colors = parseColors(instruction);
  const style = parseStyle(instruction);
  if (/colou?r|theme|palette|dark mode|light mode|darker|lighter/.test(t) || colors.primary || colors.background) {
    if (colors.primary) { doc.theme.primary = colors.primary; changes.push(`Changed the main colour`); }
    if (colors.background || /dark mode|darker|dark theme/.test(t)) {
      const bg = colors.background ?? "#0e0f11";
      doc.theme.background = bg;
      if (luminance(bg) < 0.2) { doc.theme.text = "#f3f1ec"; doc.theme.surface = mix(bg, "#ffffff", 0.06); }
      else { doc.theme.text = "#16161d"; doc.theme.surface = mix(bg, doc.theme.primary, 0.06); }
      changes.push(luminance(bg) < 0.2 ? "Switched to a dark background" : "Updated the background colour");
    } else if (/light mode|lighter|light theme|white background/.test(t)) {
      doc.theme.background = "#ffffff"; doc.theme.text = "#16161d"; doc.theme.surface = mix("#ffffff", doc.theme.primary, 0.05);
      changes.push("Switched to a light background");
    }
    if (luminance(doc.theme.background) < 0.2 && luminance(doc.theme.primary) < 0.08) doc.theme.primary = mix(doc.theme.primary, "#ffffff", 0.45);
  }

  // ---- style
  if (style && /more|make|feel|look|style|premium|luxur|elegant|modern|minimal|bold|friendly/.test(t)) {
    const themed = buildTheme(ind, { dark: false }, style, undefined);
    doc.theme.headingFont = themed.headingFont; doc.theme.bodyFont = themed.bodyFont; doc.theme.radius = themed.radius;
    if (style === "premium") {
      const hero = page.sections.find((s) => s.type === "hero");
      if (hero) { (hero.props as { layout: string }).layout = "image-bg"; hero.style.padding = "lg"; hero.style.align = "center"; }
      page.sections.forEach((s) => { if (s.type !== "stats") s.style.padding = "lg"; });
      changes.push("Applied a premium look: elegant serif headings, more spacious layout and a full-image hero");
    } else changes.push(`Applied a ${style} style to fonts and corners`);
  }

  // ---- fonts
  const fontMatch = t.match(/(serif|sans[- ]serif|playfair|fraunces|lora|cormorant|inter|manrope|outfit|space grotesk|dm sans)/);
  if (fontMatch && /font|typograph|heading/.test(t)) {
    const map: Record<string, SiteDoc["theme"]["headingFont"]> = { serif: "playfair", "sans serif": "inter", "sans-serif": "inter", playfair: "playfair", fraunces: "fraunces", lora: "lora", cormorant: "cormorant", inter: "inter", manrope: "manrope", outfit: "outfit", "space grotesk": "space-grotesk", "dm sans": "dm-sans" };
    doc.theme.headingFont = map[fontMatch[1]] ?? doc.theme.headingFont;
    changes.push(`Changed heading font`);
  }

  // ---- add / remove pages
  const pageAdd = t.match(/(?:add|create|make|new)\s+(?:an?\s+|the\s+)?(\w+)\s+page/);
  if (pageAdd) {
    const key = pageAdd[1];
    const def = PAGE_WORDS[key] ?? { title: key.charAt(0).toUpperCase() + key.slice(1), sections: ["hero", "textImage", "cta"] as SectionType[] };
    const slug = key.replace(/[^a-z0-9-]/g, "");
    if (doc.pages.some((p) => p.slug === slug)) changes.push(`A "${def.title}" page already exists`);
    else {
      doc.pages.push({
        id: newId("p"), slug, title: def.title, seo: { title: `${def.title} | ${doc.brand.name}`, description: "" },
        sections: def.sections.map((type) => type === "hero"
          ? createSection("hero", { eyebrow: def.title, heading: def.title, subheading: "", image: "", layout: "centered", secondaryCta: { label: "", href: "#" } }, { tone: "muted" })
          : type === "cta" ? createSection("cta", {}, { tone: "primary" }) : createSection(type, type === "testimonials" ? { items: ind.testimonials } : type === "faq" ? { items: ind.faq } : type === "stats" ? { items: ind.stats } : {})),
      });
      changes.push(`Created a new "${def.title}" page`);
    }
  }
  const pageRemove = t.match(/(?:remove|delete)\s+(?:the\s+)?(\w+)\s+page/);
  if (pageRemove) {
    const idx = doc.pages.findIndex((p, i) => i > 0 && (p.slug === pageRemove[1] || p.title.toLowerCase() === pageRemove[1]));
    if (idx > 0) { changes.push(`Removed the "${doc.pages[idx].title}" page`); doc.pages.splice(idx, 1); }
  }

  // ---- add / remove sections on current page
  if (/\b(add|include|insert|put)\b/.test(t) && !pageAdd) {
    for (const [re, type] of SECTION_WORDS) {
      if (re.test(t)) {
        const extra = type === "testimonials" ? { items: ind.testimonials } : type === "faq" ? { items: ind.faq } : type === "stats" ? { items: ind.stats }
          : type === "pricing" && ind.pricing ? { plans: ind.pricing.map((x) => ({ ...x, cta: { label: "Enquire", href: "/contact" }, highlighted: !!x.highlighted })) }
          : type === "features" ? { items: ind.services.slice(0, 6) } : {};
        const sec = createSection(type, extra, type === "cta" ? { tone: "primary" } : type === "testimonials" || type === "faq" ? { tone: "muted" } : {});
        // insert before a trailing CTA/contact so it reads naturally
        let at = page.sections.length;
        while (at > 0 && ["cta", "contact"].includes(page.sections[at - 1].type) && type !== "cta" && type !== "contact") at--;
        page.sections.splice(at, 0, sec);
        changes.push(`Added a ${SECTION_LIBRARY[type].label.toLowerCase()} section to the ${page.title} page`);
        break;
      }
    }
  }
  if (/\b(remove|delete|get rid of)\b/.test(t) && !pageRemove) {
    for (const [re, type] of SECTION_WORDS) {
      if (re.test(t)) {
        const idx = page.sections.findIndex((s) => s.type === type);
        if (idx >= 0) { page.sections.splice(idx, 1); changes.push(`Removed the ${SECTION_LIBRARY[type].label.toLowerCase()} section`); }
        break;
      }
    }
  }

  // ---- exact words: "change the headline to Fresh bread every morning"
  const said = instruction.match(/\b(headline|heading|main title|title|tagline|subheading|sub-heading|intro(?:duction)?|button)\b[^"'“]*?\b(?:to|say|says|read|reads)\s*[:"'“]?\s*(.+?)["'”]?\s*\.?$/i);
  if (said) {
    const hero = page.sections.find((s) => s.type === "hero");
    const words = said[2].trim().slice(0, 160);
    if (hero && words) {
      const p = hero.props as { heading: string; subheading: string; primaryCta?: { label: string } };
      const what = said[1].toLowerCase();
      if (/sub|intro|tagline/.test(what)) { p.subheading = words; changes.push(`Changed the introduction to "${words}"`); }
      else if (what === "button" && p.primaryCta) { p.primaryCta.label = words.slice(0, 40); changes.push(`Changed the main button to "${words.slice(0, 40)}"`); }
      else { p.heading = words; changes.push(`Changed the headline to "${words}"`); }
    }
  }

  // ---- copy rewrite
  if (/rewrite|improve the (copy|text|headline)|new headline|better headline|punchier|copy/.test(t)) {
    const hero = page.sections.find((s) => s.type === "hero");
    if (hero) {
      const p = hero.props as { heading: string; subheading: string };
      const options = ind.headlines.filter((h) => h !== p.heading);
      p.heading = options[Math.floor(Math.random() * options.length)] ?? p.heading;
      p.subheading = ind.intro;
      changes.push("Rewrote the headline and introduction");
    }
    page.sections.filter((s) => s.type === "textImage").forEach((s) => { (s.props as { text: string }).text = ind.about; });
  }

  // ---- images
  if (/(replace|change|new|swap).*(image|photo|picture)/.test(t)) {
    const target = /hero|main|top/.test(t) ? page.sections.find((s) => s.type === "hero") : page.sections.find((s) => "image" in (s.props as object));
    if (target && "image" in (target.props as object)) {
      const picker = new PhotoPicker(ind.photos ?? "office", String(Date.now()));
      JSON.stringify(doc).match(/https:\/\/images\.unsplash\.com\/photo-[\w-]+/g)?.forEach((u) => picker.markUsed(u));
      const isHero = target.type === "hero";
      (target.props as { image: string }).image = picker.take(isHero ? "hero" : "scene", isHero ? 2000 : 1200, isHero ? 1300 : 900);
      changes.push("Replaced the image (you can upload your own in the editor panel)");
    }
  }

  // ---- spacing / mobile
  if (/more space|spacious|breathing room|more padding/.test(t)) { page.sections.forEach((s) => (s.style.padding = "lg")); changes.push("Increased spacing between sections"); }
  if (/less space|tighter|compact|less padding/.test(t)) { page.sections.forEach((s) => (s.style.padding = "sm")); changes.push("Made the layout more compact"); }
  if (/mobile/.test(t)) {
    page.sections.forEach((s) => { if (s.style.padding === "lg") s.style.padding = "md"; });
    changes.push("Tightened large spacing so the page reads better on phones (all layouts are already responsive)");
  }
  if (/round(ed)? corners|rounder/.test(t)) { doc.theme.radius = "lg"; changes.push("Rounded the corners"); }
  if (/square corners|sharp corners/.test(t)) { doc.theme.radius = "none"; changes.push("Squared off the corners"); }

  // ---- business name
  const rename = instruction.match(/(?:business|company|site|brand) name to ["“']?([^"”'.]{2,50})/i);
  if (rename) { doc.brand.name = rename[1].trim(); changes.push(`Renamed the business to "${doc.brand.name}"`); }

  return { doc: normalizeDoc(doc), changes };
}

export const DEMO_EDIT_EXAMPLES = [
  "Change the colours to black and gold",
  "Make the homepage more premium",
  "Add a pricing section",
  "Create an about page",
  "Replace the hero image",
  "Rewrite the headline",
  "Add customer testimonials",
  "Add a contact form",
];

export const _sectionTypes = SECTION_TYPES;
