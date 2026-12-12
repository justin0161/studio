import "server-only";
import { readFileSync } from "node:fs";
import path from "node:path";
import { parse, type Font } from "opentype.js";
import { generateNames } from "@/lib/tools/names";
import { generateSlogans } from "@/lib/tools/slogans";
import { describe } from "@/lib/tools/describe";
import { IDEAS, BUDGET_LABEL } from "@/lib/tools/ideas";
import { buildPlan, EMPTY_PLAN, money, planNumbers, type PlanInput } from "@/lib/tools/plan";
import { domainVariants, domainLabel } from "@/lib/tools/domains";
import { DEFAULT_LOGO, LOGO_FONTS, renderLogo, type FontSet, type LogoConfig, type LogoFontId } from "@/lib/tools/logo";
import { DEFAULT_CARD, renderCard, type CardConfig } from "@/lib/tools/card";
import { contrast, defaultStyle, qrSvg } from "@/lib/apps/qr";

/**
 * Real results for the "Examples" section of every tool page. Each one runs the tool's own engine
 * at build time with an example business's details, so what's shown is exactly what the tool produces.
 * The businesses are made-up examples and are labelled as such.
 */

export type ExampleOutput =
  | { kind: "list"; items: string[] }
  | { kind: "texts"; items: { label: string; text: string }[] }
  | { kind: "images"; items: { src: string; alt: string; wide?: boolean }[] }
  | { kind: "code"; code: string }
  | { kind: "stats"; items: { label: string; value: string; good?: boolean }[] };

export type ToolExample = { business: string; input: { label: string; value: string }[]; output: ExampleOutput; note?: string };

let fontCache: Map<string, Font | undefined> | null = null;
function fonts(): FontSet {
  if (!fontCache) {
    fontCache = new Map();
    for (const f of LOGO_FONTS) {
      try {
        const buf = readFileSync(path.join(process.cwd(), "public", "fonts", "logo", f.file));
        fontCache.set(f.id, parse(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength) as ArrayBuffer));
      } catch { fontCache.set(f.id, undefined); }
    }
  }
  const c = fontCache;
  return (id: LogoFontId) => c.get(id);
}

const svgSrc = (svg: string) => `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
const words = (s: string) => s.split(/\s+/).filter(Boolean).length;
const sentences = (s: string) => s.split(/(?<=[.!?])\s+/).filter(Boolean);

function names(about: string, place: string, kind: "business" | "website", seed: number) {
  return generateNames({ about, place, kind, seed, count: 48 }).map((n) => n.name).slice(0, 10);
}

function plan(p: Partial<PlanInput>): ExampleOutput {
  const full = { ...EMPTY_PLAN, ...p };
  const n = planNumbers(full);
  const s = buildPlan(full);
  return {
    kind: "stats",
    items: [
      { label: "Start-up costs", value: money(n.startup, full.currency) },
      { label: "Monthly costs", value: money(n.monthly, full.currency) },
      { label: "Profit on each sale", value: money(n.margin, full.currency) },
      { label: "Sales a month to break even", value: n.breakEven === null ? "Not reached" : String(n.breakEven) },
      { label: "Monthly profit at expected sales", value: n.profit === null ? "Not worked out" : money(n.profit, full.currency), good: (n.profit ?? 0) > 0 },
      { label: "Sections in the written plan", value: String(s.length) },
    ],
  };
}

function logo(c: Partial<LogoConfig>) {
  const r = renderLogo({ ...DEFAULT_LOGO, ...c }, fonts());
  return r.svg;
}

function card(c: Partial<CardConfig>, side: "front" | "back") {
  return renderCard({ ...DEFAULT_CARD, ...c }, fonts(), side).svg;
}

function serp(title: string, desc: string): ExampleOutput {
  const verdict = (n: number, good: number, max: number) => (n <= good ? "Good length" : n <= max ? "May be cut off" : "Likely to be cut off");
  return { kind: "stats", items: [
    { label: "Title", value: `${title.length} characters · ${verdict(title.length, 60, 70)}`, good: title.length <= 60 },
    { label: "Description", value: `${desc.length} characters · ${verdict(desc.length, 160, 180)}`, good: desc.length <= 160 },
  ] };
}

function ratio(fg: string, bg: string): ExampleOutput {
  const r = contrast(fg, bg);
  return { kind: "stats", items: [
    { label: "Contrast ratio", value: `${r.toFixed(2)}:1` },
    { label: "Normal text, AA (4.5:1)", value: r >= 4.5 ? "Pass" : "Fail", good: r >= 4.5 },
    { label: "Large text, AA (3:1)", value: r >= 3 ? "Pass" : "Fail", good: r >= 3 },
    { label: "Normal text, AAA (7:1)", value: r >= 7 ? "Pass" : "Fail", good: r >= 7 },
  ] };
}

function plainStats(text: string): ExampleOutput {
  const s = sentences(text);
  const w = words(text);
  return { kind: "stats", items: [
    { label: "Words", value: String(w) },
    { label: "Words per sentence", value: String(Math.round(w / Math.max(1, s.length))), good: w / Math.max(1, s.length) <= 20 },
    { label: "Sentences over 25 words", value: String(s.filter((x) => words(x) > 25).length), good: !s.some((x) => words(x) > 25) },
  ] };
}

function utm(url: string, tags: Record<string, string>) {
  const u = new URL(url);
  for (const [k, v] of Object.entries(tags)) u.searchParams.set(k, v);
  return u.toString();
}

const EXAMPLES: Record<string, () => ToolExample[]> = {
  "business-name-generator": () => [
    { business: "A sourdough bakery in York", input: [{ label: "What you do", value: "sourdough bakery" }, { label: "Area", value: "York" }], output: { kind: "list", items: names("sourdough bakery", "York", "business", 3) } },
    { business: "A mobile dog groomer", input: [{ label: "What you do", value: "mobile dog grooming" }], output: { kind: "list", items: names("mobile dog grooming", "", "business", 5) } },
  ],
  "ai-business-name-generator": () => [
    { business: "An eco cleaning company", input: [{ label: "About the business", value: "eco-friendly home cleaning using refillable products" }], output: { kind: "list", items: names("eco friendly home cleaning", "", "business", 7) },
      note: "These come from the built-in generator, which is what you get when AI isn't available. AI ideas are written fresh for each description, so they differ every time." },
  ],
  "website-name-generator": () => [
    { business: "A home baking blog", input: [{ label: "What the website is about", value: "home baking recipes" }], output: { kind: "list", items: names("home baking recipes", "", "website", 2) } },
    { business: "A personal trainer", input: [{ label: "What the website is about", value: "personal training" }], output: { kind: "list", items: names("personal training", "", "website", 4) } },
  ],
  "slogan-generator": () => [
    { business: "Bramble Bakes, York", input: [{ label: "Business name", value: "Bramble Bakes" }, { label: "What you do", value: "sourdough bakery" }, { label: "What customers get", value: "fresh bread every morning" }],
      output: { kind: "list", items: generateSlogans({ name: "Bramble Bakes", about: "sourdough bakery", benefit: "fresh bread every morning", place: "York", seed: 2 }).slice(0, 8).map((s) => s.text) } },
    { business: "Volt & Co, electricians", input: [{ label: "Business name", value: "Volt & Co" }, { label: "What you do", value: "electrician" }, { label: "Tone", value: "Bold" }],
      output: { kind: "list", items: generateSlogans({ name: "Volt & Co", about: "electrician", tones: ["bold"], seed: 1 }).slice(0, 6).map((s) => s.text) } },
  ],
  "business-description-generator": () => {
    const out = describe({ name: "Bramble Bakes", what: "sourdough bakery", place: "York", services: "sourdough loaves, pastries, celebration cakes", audience: "local families and cafés", different: "every loaf is fermented for 48 hours and baked the same morning", years: "", tone: "friendly", seed: 1 });
    return [{ business: "Bramble Bakes, York", input: [{ label: "What kind of business", value: "sourdough bakery" }, { label: "Main products", value: "sourdough loaves, pastries, celebration cakes" }, { label: "What makes it different", value: "every loaf is fermented for 48 hours and baked the same morning" }],
      output: { kind: "texts", items: out.filter((d) => d.id !== "about").slice(0, 3).map((d) => ({ label: d.label, text: d.text })) } }];
  },
  "business-ideas-generator": () => {
    const pick = (f: (i: (typeof IDEAS)[number]) => boolean) => IDEAS.filter(f).slice(0, 6).map((i) => `${i.title} (${BUDGET_LABEL[i.budget].toLowerCase()})`);
    return [
      { business: "Someone who loves food, on a small budget", input: [{ label: "Interests", value: "Food and drink" }, { label: "Budget", value: "Low start-up cost" }], output: { kind: "list", items: pick((i) => i.interest === "food" && i.budget === "low") } },
      { business: "A side hustle from home", input: [{ label: "Where", value: "From home" }, { label: "Side hustle", value: "Yes" }], output: { kind: "list", items: pick((i) => i.sideHustle && i.where.includes("home")) } },
    ];
  },
  "business-plan-generator": () => [
    { business: "A mobile coffee van", input: [{ label: "Price of a coffee", value: "£3.20" }, { label: "Cost to make one", value: "£0.90" }, { label: "Monthly costs", value: "pitch £300, insurance £60, fuel £120" }, { label: "Expected sales", value: "900 a month" }],
      output: plan({ name: "Little Bean Van", offer: "Specialty coffee from a converted van", place: "Leeds", price: "3.20", unitCost: "0.90", sales: "900",
        startup: [{ item: "Van and conversion", amount: "14000" }, { item: "Coffee machine", amount: "3500" }], monthly: [{ item: "Pitch fees", amount: "300" }, { item: "Insurance", amount: "60" }, { item: "Fuel", amount: "120" }],
        customers: "Commuters and market visitors", currency: "£" }) },
  ],
  "domain-name-checker": () => [
    { business: "Bramble Bakes, York", input: [{ label: "Name", value: "Bramble Bakes" }, { label: "Area", value: "York" }], output: { kind: "list", items: [domainLabel("Bramble Bakes"), ...domainVariants(domainLabel("Bramble Bakes"), "York")].map((d) => `${d}.co.uk`) },
      note: "Variations the checker suggests when the first choice is taken. Availability changes all the time, so the tool checks it live when you search." },
  ],
  "logo-maker": () => [
    { business: "Three example logos", input: [{ label: "Names", value: "Bramble Bakes, Paws & Bubbles, Northlight Studio" }],
      output: { kind: "images", items: [
        { src: svgSrc(logo({ name: "Bramble Bakes", tagline: "Bakery", icon: "croissant", font: "lora-600", text: "#3d2418", accent: "#c8553d", bg: "#fbf5ef" })), alt: "Logo for Bramble Bakes with a wheat icon" },
        { src: svgSrc(logo({ name: "Paws & Bubbles", tagline: "Dog grooming", icon: "paw-print", layout: "stack", font: "poppins-700", text: "#123c3a", accent: "#22a39f", bg: "#effaf8" })), alt: "Stacked logo for Paws & Bubbles with a paw icon" },
        { src: svgSrc(logo({ name: "Northlight Studio", tagline: "Photography", icon: "camera", layout: "side", shape: "square", font: "montserrat-800", text: "#f4ead5", accent: "#c9a227", bg: "#141414", upper: true })), alt: "Logo for Northlight Studio with a camera icon" },
      ] } },
  ],
  "business-card-maker": () => [
    { business: "Bramble Bakes", input: [{ label: "Name", value: "Sam Patel, Head baker" }, { label: "Template", value: "Classic" }],
      output: { kind: "images", items: [
        { src: svgSrc(card({ person: "Sam Patel", role: "Head baker", business: "Bramble Bakes", tagline: "Sourdough bakery", icon: "croissant", website: "bramblebakes.caspa.website", email: "hello@example.com", address: "York", font: "lora-600", accent: "#c8553d", text: "#3d2418", bg: "#fbf5ef" }, "front")), alt: "Front of a business card for Bramble Bakes", wide: true },
        { src: svgSrc(card({ person: "Sam Patel", role: "Head baker", business: "Bramble Bakes", tagline: "Sourdough bakery", icon: "croissant", website: "bramblebakes.caspa.website", email: "hello@example.com", address: "York", font: "lora-600", accent: "#c8553d", text: "#3d2418", bg: "#fbf5ef" }, "back")), alt: "Back of a business card for Bramble Bakes", wide: true },
      ] }, note: "Phone numbers and emails on these examples are placeholders." },
  ],
  "google-search-preview": () => {
    const before = ["Home | Bramble Bakes", "Welcome to our website. We are a bakery. Click here to find out more about us and what we do."];
    const after = ["Sourdough Bakery in York | Bramble Bakes", "Sourdough loaves fermented for 48 hours, pastries and celebration cakes, baked fresh every morning in York. Order online or visit us on Gillygate."];
    return [
      { business: "Before: a vague homepage result", input: [{ label: "Title", value: before[0] }, { label: "Description", value: before[1] }], output: serp(before[0], before[1]), note: "Fits, but says nothing about what or where. Few people would click." },
      { business: "After: specific and local", input: [{ label: "Title", value: after[0] }, { label: "Description", value: after[1] }], output: serp(after[0], after[1]) },
    ];
  },
  "colour-contrast-checker": () => [
    { business: "Pale grey text on white", input: [{ label: "Text", value: "#9a9aa6" }, { label: "Background", value: "#ffffff" }], output: ratio("#9a9aa6", "#ffffff"), note: "A very common problem. Hard to read on a phone outdoors." },
    { business: "Dark grey text on white", input: [{ label: "Text", value: "#4a4658" }, { label: "Background", value: "#ffffff" }], output: ratio("#4a4658", "#ffffff") },
    { business: "White text on a brand orange button", input: [{ label: "Text", value: "#ffffff" }, { label: "Background", value: "#f2a516" }], output: ratio("#ffffff", "#f2a516"), note: "Try dark text on light brand colours instead." },
  ],
  "local-business-schema-generator": () => [
    { business: "Bramble Bakes, York", input: [{ label: "Type", value: "Bakery" }, { label: "Opening hours", value: "Tuesday to Saturday, 7:30 to 15:00" }],
      output: { kind: "code", code: JSON.stringify({ "@context": "https://schema.org", "@type": "Bakery", name: "Bramble Bakes", url: "https://bramblebakes.caspa.website", address: { "@type": "PostalAddress", addressLocality: "York", addressCountry: "GB" }, openingHoursSpecification: [{ "@type": "OpeningHoursSpecification", dayOfWeek: ["Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"], opens: "07:30", closes: "15:00" }] }, null, 2) } },
  ],
  "plain-english-checker": () => {
    const before = "We utilise state-of-the-art ovens in order to facilitate the provision of bespoke celebration cakes for numerous residential and commercial customers across the York area, whilst ensuring that every order is subjected to comprehensive quality checks prior to dispatch.";
    const after = "We make celebration cakes to order for homes and businesses across York. Every cake is checked before it leaves the bakery.";
    return [
      { business: "Before", input: [{ label: "Text", value: before }], output: plainStats(before) },
      { business: "After a plain English rewrite", input: [{ label: "Text", value: after }], output: plainStats(after) },
    ];
  },
  "utm-link-builder": () => [
    { business: "A spring newsletter", input: [{ label: "Source", value: "newsletter" }, { label: "Medium", value: "email" }, { label: "Campaign", value: "spring-cakes" }],
      output: { kind: "list", items: [utm("https://bramblebakes.caspa.website/cakes", { utm_source: "newsletter", utm_medium: "email", utm_campaign: "spring-cakes" })] } },
    { business: "A flyer with a QR code", input: [{ label: "Source", value: "flyer" }, { label: "Medium", value: "qr" }, { label: "Campaign", value: "open-day" }],
      output: { kind: "list", items: [utm("https://bramblebakes.caspa.website", { utm_source: "flyer", utm_medium: "qr", utm_campaign: "open-day" })] } },
  ],
  "qr-code-generator": () => [
    { business: "Two example codes", input: [{ label: "Website link", value: "https://bramblebakes.caspa.website/order" }, { label: "Wi-Fi", value: "Network \"Bramble Guest\"" }],
      output: { kind: "images", items: [
        { src: svgSrc(qrSvg("https://bramblebakes.caspa.website/order", { ...defaultStyle("#3d2418"), caption: "Scan to order" }, { idPrefix: "ex1" })), alt: "QR code linking to an order page" },
        { src: svgSrc(qrSvg("WIFI:T:WPA;S:Bramble Guest;P:example-password;;", { ...defaultStyle("#123c3a"), dots: "dots", eyes: "circle", caption: "Free Wi-Fi" }, { idPrefix: "ex2" })), alt: "QR code that joins a Wi-Fi network" },
      ] }, note: "Real, scannable codes made by the generator. The Wi-Fi password is an example." },
  ],
};

export function toolExamples(slug: string): ToolExample[] {
  try { return EXAMPLES[slug]?.() ?? []; } catch { return []; }
}
