import { cap, keywords, rng, shuffle } from "./rand";
import { detectToolIndustry, industryById } from "./industries";

/** Slogan and tagline ideas built from templates and the visitor's own words. No AI. */

export type SloganTone = "friendly" | "bold" | "premium" | "playful" | "local" | "short";
export const SLOGAN_TONES: { id: SloganTone; label: string }[] = [
  { id: "friendly", label: "Friendly" },
  { id: "bold", label: "Bold" },
  { id: "premium", label: "Premium" },
  { id: "playful", label: "Playful" },
  { id: "local", label: "Local" },
  { id: "short", label: "Short and punchy" },
];

// {name} business name, {thing} what they do, {Thing} capitalised, {benefit} what customers get, {place} area.
const T: Record<SloganTone, string[]> = {
  friendly: [
    "{Thing}, done with care.", "Your friendly {thing} team.", "{Benefit}, every time.", "Here to help, with {benefit}.", "{Thing} that feels like a favour from a friend.",
    "Making {thing} easy.", "We take care of the {thing}. You enjoy the rest.", "Good people. Great {thing}.", "{Thing} you can count on.", "Where {benefit} comes as standard.",
    "{name}: {benefit}, with a smile.", "Happy customers, {benefit}.", "Honest {thing}, fairly priced.", "Real people, real {thing}.",
  ],
  bold: [
    "{Thing}. Done right.", "Better {thing}. Full stop.", "The {thing} others measure up to.", "No shortcuts. Just {benefit}.", "Built for {benefit}.",
    "Serious about {thing}.", "{Benefit}. Guaranteed effort.", "Expect more from your {thing}.", "We don't do average {thing}.", "{name}. {Benefit}.",
    "Raising the bar for {thing}.", "Big on {benefit}.", "{Thing} without compromise.", "Do it once. Do it right.",
  ],
  premium: [
    "The art of {thing}.", "{Thing}, beautifully considered.", "Crafted for those who notice.", "Exceptional {thing}, quietly delivered.", "{Benefit}, elevated.",
    "Where craft meets {thing}.", "Uncommon {thing}.", "Considered {thing} for discerning clients.", "Simply exceptional.", "{name}. Crafted with intention.",
    "The finer side of {thing}.", "{Benefit}, refined.", "Detail is everything.", "Timeless {thing}.",
  ],
  playful: [
    "Seriously good {thing}. Not-so-serious people.", "{Thing}? We've got you.", "Life's too short for bad {thing}.", "Warning: may cause {benefit}.", "Ridiculously good {thing}.",
    "Oh, you'll love this.", "{Thing}, but make it fun.", "Your new favourite {thing}.", "Love at first {thing}.", "Go on, treat yourself.",
    "Happiness, now with {thing}.", "We put the fun in {thing}.", "Spoiler: it's {benefit}.", "Yes, it's that good.",
  ],
  local: [
    "{Place}'s favourite {thing}.", "Proudly serving {place}.", "{Thing} for {place}, by {place}.", "Your local {thing} experts.", "Born and bred in {place}.",
    "{Place}'s home of {benefit}.", "Bringing {benefit} to {place}.", "Local {thing}, done properly.", "{name}: {place}'s {thing} people.", "Right here in {place}.",
    "The {thing} {place} trusts.", "Your neighbours in {thing}.",
  ],
  short: [
    "{Benefit}.", "Simply {thing}.", "Just better.", "{Thing}, sorted.", "Always {benefit}.", "Made for you.", "Feel the difference.", "Think {name}.",
    "Pure {thing}.", "Good {thing} lives here.", "Done properly.", "Worth it.", "{name}. Obviously.", "More {benefit}.",
  ],
};

export type SloganOptions = { name: string; about: string; benefit?: string; place?: string; industry?: string; tones?: SloganTone[]; seed?: number };

const article = (w: string) => (/^[aeiou]/i.test(w) ? "an" : "a");

export function generateSlogans(o: SloganOptions): { text: string; tone: SloganTone }[] {
  const r = rng(o.seed ?? 1);
  const words = keywords(o.about, 3);
  const ind = industryById(o.industry) ?? detectToolIndustry(words);
  const thing = (o.about.trim() || (ind ? ind.label.split(" ")[0].toLowerCase() : "service")).replace(/\.$/, "").toLowerCase();
  const benefits = [o.benefit?.trim(), ...(ind?.benefits ?? ["great service", "a job well done", "real quality"])].filter((x): x is string => !!x);
  const name = o.name.trim() || "We";
  const place = (o.place ?? "").trim();
  const tones = (o.tones?.length ? o.tones : SLOGAN_TONES.map((t) => t.id)).filter((t) => t !== "local" || place);
  const out: { text: string; tone: SloganTone }[] = [];
  const seen = new Set<string>();
  for (const tone of tones) {
    for (const tpl of T[tone]) {
      if (tpl.includes("{name}") && !o.name.trim()) continue;
      if (tpl.includes("{place}") && !place) continue;
      const benefit = benefits[Math.floor(r() * benefits.length)];
      const text = tpl
        .replace(/\{name\}/g, name)
        .replace(/\{Place\}/g, cap(place)).replace(/\{place\}/g, place)
        .replace(/\{Thing\}/g, cap(thing)).replace(/\{thing\}/g, thing)
        .replace(/\{Benefit\}/g, cap(benefit)).replace(/\{benefit\}/g, benefit)
        .replace(/\b(a|an) (\w)/gi, (m, a: string, c: string) => `${a[0] === "A" ? cap(article(c)) : article(c)} ${c}`)
        .replace(/\s+/g, " ").trim();
      const key = text.toLowerCase();
      if (!seen.has(key) && text.length <= 70) { seen.add(key); out.push({ text, tone }); }
    }
  }
  return shuffle(r, out);
}
