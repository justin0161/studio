/** Small helpers shared by the free tools. Everything here is deterministic for a given seed. */

export function rng(seed: number) {
  let a = seed >>> 0 || 1;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export type Rand = () => number;

export const pick = <T,>(r: Rand, list: readonly T[]): T => list[Math.floor(r() * list.length)];

export function shuffle<T>(r: Rand, list: readonly T[]): T[] {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
export const titleCase = (s: string) => s.split(/\s+/).filter(Boolean).map((w) => (/^(and|of|the|&)$/i.test(w) ? w.toLowerCase() : cap(w))).join(" ").replace(/^./, (c) => c.toUpperCase());

const STOP = new Set("a an and are as at be best but by for from get good great have i in into is it its local my near new of offering on or our provide providing quality service services shop small that the their this to we with you your business company based run running help helping people who what which will class classes firm firms client clients customer customers blog about website site online offer offers things stuff thing ideas idea name names".split(" "));

/** The meaningful words in a phrase, in order, without duplicates. */
export function keywords(text: string, max = 5): string[] {
  const out: string[] = [];
  for (const w of text.toLowerCase().replace(/[^a-z0-9À-ɏ\s'-]/g, " ").split(/[\s-]+/)) {
    const t = w.replace(/^'+|'+$/g, "").replace(/'s$/, "");
    if (t.length < 2 || STOP.has(t) || /^\d+$/.test(t) || out.includes(t)) continue;
    out.push(t);
    if (out.length >= max) break;
  }
  return out;
}

/** A rough stem, used to blend words: "grooming" → "groom", "bakery" → "bake". */
export function stem(w: string): string {
  const x = w.toLowerCase();
  if (x.length > 6 && x.endsWith("ing")) return x.slice(0, -3);
  if (x.length > 5 && x.endsWith("ery")) return x.slice(0, -3) + (x.length === 6 ? "e" : "");
  if (x.length > 5 && /(ers|ies)$/.test(x)) return x.slice(0, -3) + (x.endsWith("ies") ? "y" : "");
  if (x.length > 4 && x.endsWith("er")) return x.slice(0, -2);
  if (x.length > 5 && x.endsWith("sses")) return x.slice(0, -2);
  if (x.length > 4 && x.endsWith("s") && !x.endsWith("ss")) return x.slice(0, -1);
  return x;
}
