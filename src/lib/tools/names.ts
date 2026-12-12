import { cap, keywords, pick, rng, shuffle, stem, type Rand } from "./rand";
import { detectToolIndustry, GENERAL, industryById, type ToolIndustry } from "./industries";

/**
 * The built-in name generator used by the business name and website name tools.
 * It runs entirely in the browser: no AI, no network. It mixes the visitor's own words with
 * word banks for their type of business, using several naming patterns.
 */

export type NameStyle = "descriptive" | "compound" | "brandable" | "classic" | "local" | "short" | "fun" | "premium";
export const NAME_STYLES: { id: NameStyle; label: string; hint: string }[] = [
  { id: "descriptive", label: "Clear", hint: "Says what you do" },
  { id: "compound", label: "Two-word", hint: "Two words joined together" },
  { id: "brandable", label: "Brandable", hint: "Invented, easy to own" },
  { id: "classic", label: "Classic", hint: "Timeless and trusted" },
  { id: "local", label: "Local", hint: "Uses your town or area" },
  { id: "short", label: "Short", hint: "One word, 4 to 7 letters" },
  { id: "fun", label: "Playful", hint: "Friendly and memorable" },
  { id: "premium", label: "Premium", hint: "Elegant and upmarket" },
];

export type NameIdea = { name: string; style: NameStyle; domain: string };

export type NameOptions = {
  /** What the business does, in the visitor's words. */
  about: string;
  industry?: string;
  place?: string;
  styles?: NameStyle[];
  /** "website" favours short, brandable names that make good web addresses. */
  kind?: "business" | "website";
  seed?: number;
  count?: number;
};

const VOWELS = /[aeiou]/;

/** A web address for a name: lower case letters and numbers, "&" becomes "and". */
export function domainFor(name: string, tld = ".com"): string {
  const base = name.toLowerCase().replace(/&/g, "and").normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]/g, "");
  return base ? base + tld : "";
}

function blend(a: string, b: string): string | null {
  // Join two words where they share letters: "spark" + "kite" → "sparkite".
  const x = a.toLowerCase(), y = b.toLowerCase();
  for (let k = Math.min(3, x.length - 2, y.length - 2); k >= 1; k--) {
    if (x.slice(-k) === y.slice(0, k)) return cap(x + y.slice(k));
  }
  return null;
}

function coin(r: Rand, root: string): string {
  // A short invented word from a root: "groom" → "Groomo", "Groomly".
  const s = root.toLowerCase().replace(/[^a-z]/g, "");
  if (s.length < 2) return "";
  const cut = s.length > 5 ? s.slice(0, VOWELS.test(s.slice(3, 5)) ? 5 : 4) : s;
  const end = pick(r, ["o", "a", "ly", "io", "ify", "ora", "eo", "ix", "able", "ster", "wise", "hub", "go", "kit"]);
  const joined = /[aeiouy]$/.test(cut) && /^[aeiouy]/.test(end) ? cut.slice(0, -1) + end : cut + end;
  return cap(joined);
}

function goodName(n: string) {
  const plain = n.replace(/[^a-z]/gi, "");
  if (plain.length < 3 || n.length > 28) return false;
  const words = n.toLowerCase().split(/[\s&.]+/).filter(Boolean);
  return new Set(words).size === words.length && !/(.)\1\1/i.test(plain);
}

export function generateNames(o: NameOptions): NameIdea[] {
  const r = rng(o.seed ?? 1);
  const words = keywords(o.about);
  const ind: ToolIndustry | undefined = industryById(o.industry) ?? detectToolIndustry(words);
  const kws = words.length ? words : ind ? [ind.nouns[0].toLowerCase()] : ["bright"];
  const K = kws.map((w) => cap(w));
  const roots = kws.map((w) => cap(stem(w)));
  const nouns = ind ? ind.nouns : GENERAL.nature;
  const endings = ind ? ind.endings : ["Co.", "Studio", "Services", "Company"];
  const place = (o.place ?? "").trim().replace(/\s+/g, " ");
  const P = place ? place.split(" ").map(cap).join(" ") : "";
  const website = o.kind === "website";
  const styles = (o.styles?.length ? o.styles : (website ? ["brandable", "compound", "short", "fun", "descriptive"] : ["descriptive", "compound", "brandable", "classic", "short", "fun", "premium", ...(P ? ["local"] : [])]) as NameStyle[])
    .filter((s) => s !== "local" || P);
  const k = () => pick(r, K);
  const root = () => pick(r, roots);

  const make: Record<NameStyle, () => string> = {
    descriptive: () => pick(r, [
      () => `${k()} ${pick(r, endings)}`,
      () => `The ${k()} ${pick(r, ["Company", "Studio", "Room", "Place", "Shop", "House"])}`,
      () => `${pick(r, GENERAL.positive)} ${k()} ${pick(r, endings)}`,
      () => `${k()} ${pick(r, ["Experts", "Specialists", "Pros", "Hub", "Works"])}`,
    ])(),
    compound: () => pick(r, [
      () => { const x = root(); return x.length <= 5 ? `${pick(r, GENERAL.positive)}${x.toLowerCase()}` : `${pick(r, GENERAL.positive)} ${x}`; },
      () => { const x = root(); return x.length <= 6 ? `${x}${pick(r, nouns).toLowerCase()}` : `${x} ${pick(r, nouns)}`; },
      () => `${pick(r, GENERAL.nature)} & ${pick(r, nouns)}`,
      () => `${pick(r, GENERAL.nature)} ${pick(r, nouns)}`,
      () => `${pick(r, nouns)}${pick(r, ["field", "stone", "wood", "well", "bridge", "gate", "brook", "side", "light", "wise"])}`,
    ])(),
    brandable: () => pick(r, [
      () => coin(r, root().toLowerCase()),
      () => coin(r, pick(r, nouns)),
      () => blend(root(), pick(r, [...nouns, ...GENERAL.nature])) ?? coin(r, root()),
      () => { const x = root(); return x.length <= 7 ? `${x}${pick(r, GENERAL.brand)}` : coin(r, x); },
    ])(),
    classic: () => pick(r, [
      () => `${k()} ${pick(r, GENERAL.classic)}`,
      () => `${pick(r, GENERAL.nature)} ${pick(r, GENERAL.classic)}`,
      () => `${pick(r, GENERAL.nature)} ${pick(r, endings)}`,
      () => `${pick(r, ["Old", "Corner", "Village", "Market", "Little"])} ${k()} ${pick(r, ["Co.", "House", "Company"])}`,
    ])(),
    local: () => pick(r, [
      () => `${P} ${k()}`,
      () => `${P} ${pick(r, endings)}`,
      () => `${k()} of ${P}`,
      () => `${P} ${pick(r, nouns)} ${pick(r, ["Co.", "Company", "Studio"])}`,
      () => `${pick(r, GENERAL.positive)} ${P} ${pick(r, endings)}`,
    ])(),
    short: () => pick(r, [
      () => coin(r, root().slice(0, 4)),
      () => cap(pick(r, nouns).toLowerCase().slice(0, 5) + pick(r, ["o", "a", "y", "i"])),
      () => cap(pick(r, nouns)),
      () => cap(root().slice(0, 4).toLowerCase() + pick(r, ["r", "n", "x"]) + pick(r, ["a", "o"])),
    ])(),
    fun: () => {
      const w = k();
      const allit = [...GENERAL.positive, ...nouns, "Busy", "Jolly", "Cheeky", "Dapper", "Perky", "Zippy", "Plucky", "Snappy", "Toasty", "Fancy", "Merry", "Nifty"].filter((x) => x[0] === w[0] && x !== w);
      return pick(r, [
        () => (allit.length ? `${pick(r, allit)} ${w}` : `${pick(r, ["Hello", "Oh My", "Happy"])} ${w}`),
        () => `${pick(r, ["Hello", "Oh My", "Hey", "Pop", "Little"])} ${w}`,
        () => `${w} ${pick(r, ["Buddies", "Squad", "Crew", "Gang", "Club", "Society"])}`,
        () => `${pick(r, ["Two", "Three", "Five"])} ${pick(r, ["Foxes", "Owls", "Wrens", "Bees", "Hares"])} ${pick(r, endings)}`,
      ])();
    },
    premium: () => pick(r, [
      () => `${pick(r, GENERAL.premium)} ${k()}`,
      () => `${k()} ${pick(r, ["Atelier", "Maison", "Collection", "Rooms", "& Co."])}`,
      () => `${pick(r, GENERAL.premium)} ${pick(r, endings)}`,
      () => `House of ${k()}`,
    ])(),
  };

  const want = o.count ?? 48;
  const seen = new Set<string>();
  const out: NameIdea[] = [];
  for (let tries = 0; out.length < want && tries < want * 25; tries++) {
    const style = styles[tries % styles.length];
    const name = make[style]().replace(/\s+/g, " ").trim();
    const key = name.toLowerCase();
    if (!goodName(name) || seen.has(key) || kws.includes(key)) continue;
    if (website && name.replace(/[^a-z]/gi, "").length > 16) continue;
    seen.add(key);
    out.push({ name, style, domain: domainFor(name) });
  }
  return shuffle(r, out);
}
