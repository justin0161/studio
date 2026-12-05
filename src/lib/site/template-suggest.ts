// The part of template search that runs in the browser: suggestions as you type.
// Kept apart from template-search.ts so the page doesn't download every template.

export type Suggestion = { kind: "business" | "category" | "template" | "colour"; label: string; count?: number; q?: string; category?: string; colour?: string; id?: string; hint?: string };

/** Lower case, no accents, "&" as "and", punctuation as spaces. */
export const fold = (s: string) => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/&/g, " and ").replace(/[^a-z0-9]+/g, " ").trim();

/** Damerau–Levenshtein distance, stopping early once it's over the limit. */
export function distance(a: string, b: string, max: number): number {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  const d: number[][] = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) {
    let best = Infinity;
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + cost);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
      best = Math.min(best, d[i][j]);
    }
    if (best > max) return max + 1;
  }
  return d[a.length][b.length];
}

/** Is this typed word a near-miss for one of these words? ("bakry" for "bakery") */
const nearMiss = (w: string, tokens: string[]) => w.length >= 4 && tokens.some((t) => distance(w, t.slice(0, w.length + 2), w.length >= 7 ? 2 : 1) <= (w.length >= 7 ? 2 : 1) || distance(w, t, w.length >= 7 ? 2 : 1) <= (w.length >= 7 ? 2 : 1));

/** Picks suggestions for what's been typed so far: business types first, then a few template names. */
export function suggest(all: Suggestion[], q: string, limit = 8): Suggestion[] {
  const words = fold(q).split(" ").filter(Boolean);
  if (!words.length) return [];
  const score = (s: Suggestion) => {
    const label = fold(s.label), hay = ` ${label} ${fold(s.hint ?? "")} `;
    if (!words.every((w) => hay.includes(w))) return 0;
    const starts = label.startsWith(words.join(" ")) ? 4 : label.startsWith(words[0]) ? 3 : hay.includes(` ${words[0]}`) ? 2 : 1;
    const kind = { business: 4, category: 3, colour: 3, template: 1 }[s.kind];
    return starts * 10 + kind;
  };
  let ranked = all.map((s) => ({ s, v: score(s) })).filter((x) => x.v > 0).sort((a, b) => b.v - a.v);
  if (!ranked.length) {
    // Nothing contains what was typed: allow small typos, business types first.
    ranked = all.map((s) => {
      const tokens = fold(`${s.label} ${s.hint ?? ""}`).split(" ");
      return { s, v: words.every((w) => tokens.some((t) => t.startsWith(w)) || nearMiss(w, tokens)) ? { business: 4, category: 3, colour: 3, template: 1 }[s.kind] : 0 };
    }).filter((x) => x.v > 0).sort((a, b) => b.v - a.v);
  }
  const kinds = ranked.filter((x) => x.s.kind !== "template").slice(0, 5);
  const names = ranked.filter((x) => x.s.kind === "template").slice(0, limit - kinds.length);
  return [...kinds, ...names].map((x) => x.s);
}
