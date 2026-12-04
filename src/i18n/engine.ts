// Pure translation helpers shared by the browser translator, the server
// route and the tests. Interface text is matched exactly (after collapsing
// whitespace); text built from a template such as `${n} to go` is stored as
// "{0} to go" and matched as a pattern.

export type Dict = Record<string, string>;
type Pattern = { re: RegExp; out: string; holes: number };
export type Compiled = { exact: Map<string, string>; patterns: Pattern[] };

export const norm = (s: string) => s.replace(/\s+/g, " ").trim();

const HOLE = /\{(\d+)\}/g;
export const holes = (s: string) => new Set([...s.matchAll(HOLE)].map((m) => m[1]));
export const isPattern = (s: string) => /\{\d+\}/.test(s);

/**
 * A translation may only use placeholders the English has. It may drop one: English
 * builds plurals like "{0} item{1}", and other languages word those differently.
 */
export function validTranslation(src: string, out: unknown): out is string {
  if (typeof out !== "string" || !out.trim() || out.length > src.length * 4 + 80 || /<\/?[a-z][^>]*>/i.test(out)) return false;
  const have = holes(src);
  return [...holes(out)].every((h) => have.has(h));
}

export function compile(dict: Dict): Compiled {
  const exact = new Map<string, string>();
  const patterns: Pattern[] = [];
  for (const [src, out] of Object.entries(dict)) {
    if (!validTranslation(src, out)) continue;
    if (!isPattern(src)) { exact.set(src, out); continue; }
    const static_ = src.replace(HOLE, "").replace(/[^\p{L}]/gu, "");
    if (static_.length < 3) continue; // "{0} {1}" says nothing on its own
    // A hole straight after a letter is an English plural suffix ("website{1}") and may be empty.
    const parts = src.split(HOLE);
    const body = parts.map((part, i) => (i % 2 ? `(?<h${part}>${/\p{L}$/u.test(parts[i - 1]) ? ".*?" : ".+?"})` : part.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"))).join("");
    try { patterns.push({ re: new RegExp(`^${body}$`, "su"), out, holes: (src.match(HOLE) ?? []).length }); } catch { /* skip */ }
  }
  // Most specific (longest) patterns first.
  patterns.sort((a, b) => b.re.source.length - a.re.source.length);
  return { exact, patterns };
}

/** Translation of one piece of interface text, or null if we don't have one. */
export function translate(c: Compiled, text: string): string | null {
  const t = norm(text);
  if (!t) return null;
  const hit = c.exact.get(t);
  if (hit !== undefined) return hit;
  if (!/\p{L}/u.test(t)) return null;
  for (const p of c.patterns) {
    const m = p.re.exec(t);
    if (!m?.groups) continue;
    return p.out.replace(HOLE, (_, i: string) => {
      const v = m.groups![`h${i}`] ?? "";
      return c.exact.get(v) ?? v; // "Install on {0}" keeps the site name; "{0} plan" translates "Free"
    });
  }
  return null;
}

/** Is this text worth translating at all (has letters, isn't a number, an email or a URL)? */
export function translatable(text: string) {
  const t = norm(text);
  return t.length > 1 && t.length <= 600 && /\p{L}{2}/u.test(t) && !/^(https?:\/\/|www\.)\S+$/i.test(t) && !/^\S+@\S+\.\S+$/.test(t);
}

/**
 * The catalog entry a piece of on-screen text came from ("425 to go" → "{0} to go"),
 * using a catalog compiled as an identity dictionary. Null if it isn't interface text.
 */
export function sourceKey(catalog: Compiled, text: string): string | null {
  const t = norm(text);
  if (catalog.exact.has(t)) return t;
  for (const p of catalog.patterns) if (p.re.test(t)) return p.out;
  return null;
}
