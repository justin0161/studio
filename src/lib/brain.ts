// "My business brain": notes the owner writes about their business, which the AI team reads before every job.
// Pure functions (picking the notes that matter for a job, finding an answer, splitting big files), so they're easy to test.

export const BRAIN_KINDS = [
  { id: "website", label: "From your website", hint: "What Morgan learned by reading your website.", ask: "What's your web address? Morgan can read your website for you." },
  { id: "about", label: "About us", hint: "Your story, what makes you different, where you work.", ask: "What's your story, and why do customers choose you?" },
  { id: "products", label: "Products & prices", hint: "What you sell, what it costs, what's included.", ask: "What do you sell, and what does each thing cost?" },
  { id: "faq", label: "Customer questions", hint: "Questions customers ask, with your answers.", ask: "What do customers ask you most, and what do you tell them?" },
  { id: "policies", label: "Policies", hint: "Bookings, cancellations, refunds, delivery, guarantees.", ask: "What are your rules for bookings, cancellations, refunds or delivery?" },
  { id: "voice", label: "How we talk", hint: "Your tone, words you love or avoid, how you sign off.", ask: "How should your team sound? Any words to use or avoid, and how do you sign off?" },
  { id: "customers", label: "Our customers", hint: "Who they are and what they care about.", ask: "Who are your best customers, and what do they care about?" },
  { id: "offers", label: "Offers & news", hint: "Current offers, events and things coming up.", ask: "Any offers, events or news coming up?" },
  { id: "team", label: "Team", hint: "Who's who, and who customers deal with.", ask: "Who's on your team, and what does each person do?" },
  { id: "other", label: "Other", hint: "Anything else your team should know.", ask: "Anything else your team should know?" },
] as const;
export type BrainKind = (typeof BRAIN_KINDS)[number]["id"];
export const isBrainKind = (v: unknown): v is BrainKind => BRAIN_KINDS.some((k) => k.id === v);
export const kindLabel = (k: string) => BRAIN_KINDS.find((x) => x.id === k)?.label ?? "Other";

export type BrainEntry = { id: string; kind: BrainKind; title: string; body: string; site_id: string | null; updated_at: string };

export const BRAIN_TITLE_MAX = 120;
export const BRAIN_BODY_MAX = 20000;
export const BRAIN_MAX_ENTRIES = 500;
/** How much of the brain goes with each job (about 3,000 words). The notes that matter most go first. */
export const BRAIN_BUDGET = 16000;

const STOP = new Set("a an and are as at be but by can do does for from has have how i if in is it its me my of on or our so that the their them then there they this to us was we what when where which who why will with you your yours about any some just also please".split(" "));

/** The words worth matching on: lower case, no tiny or common words. */
export function words(text: string): string[] {
  return (text.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? []).filter((w) => w.length > 2 && !STOP.has(w)).map((w) => (w.length > 4 && w.endsWith("s") ? w.slice(0, -1) : w));
}

/** "cancel" matches "cancellations", "book" matches "booking": the same word, or one starting the other (4 letters or more). */
function hit(w: string, q: Set<string>): boolean {
  if (q.has(w)) return true;
  for (const x of q) {
    const [a, b] = x.length < w.length ? [x, w] : [w, x];
    if (a.length >= 4 && b.startsWith(a)) return true;
  }
  return false;
}

function score(e: BrainEntry, q: Set<string>): number {
  if (!q.size) return 0;
  let s = 0;
  for (const w of new Set(words(e.body))) if (hit(w, q)) s += 1;
  for (const w of new Set(words(e.title))) if (hit(w, q)) s += 3;
  return s;
}

/**
 * Picks the notes for one job and writes them out for the AI. "How we talk" always goes first, then the notes
 * that match the job best, then the newest, until the budget is used. Notes too long to fit whole are cut short.
 */
export function brainText(entries: BrainEntry[], query = "", budget = BRAIN_BUDGET): { text: string; used: string[] } {
  const q = new Set(words(query));
  const ranked = entries
    .map((e) => ({ e, s: (e.kind === "voice" ? 1000 : 0) + score(e, q) }))
    .sort((a, b) => b.s - a.s || b.e.updated_at.localeCompare(a.e.updated_at));
  const parts: string[] = [], used: string[] = [];
  let left = budget;
  for (const { e } of ranked) {
    const head = `## ${e.title || kindLabel(e.kind)} (${kindLabel(e.kind)})\n`;
    if (left < head.length + 80) break;
    const body = e.body.length + head.length > left ? `${e.body.slice(0, left - head.length - 2).trimEnd()}…` : e.body;
    parts.push(head + body);
    used.push(e.id);
    left -= head.length + body.length + 2;
  }
  return { text: parts.join("\n\n"), used };
}

/**
 * Finds the part of the brain that best answers a question, for when live AI is off.
 * Returns the best matching paragraph (or question and answer) and the note it came from, or null.
 */
export function brainAnswer(entries: BrainEntry[], question: string): { entry: BrainEntry; snippet: string } | null {
  const q = new Set(words(question));
  if (!q.size) return null;
  let best: { entry: BrainEntry; snippet: string; s: number } | null = null;
  for (const e of entries) {
    const title = new Set(words(e.title).filter((w) => hit(w, q))).size * 2;
    for (const para of e.body.split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean)) {
      const hits = new Set(words(para).filter((w) => hit(w, q))).size + title;
      if (hits && (!best || hits > best.s)) best = { entry: e, snippet: para.slice(0, 700), s: hits };
    }
  }
  // Need at least two matching words, or one when the question only has one or two words worth matching.
  if (!best || best.s < (q.size <= 2 ? 1 : 2)) return null;
  return { entry: best.entry, snippet: best.snippet };
}

/** "Remember that we're closed on Mondays" → "We're closed on Mondays". */
export function rememberText(text: string): string | null {
  const m = text.trim().match(/^(?:(?:please|hey morgan|morgan|hey ghozio|ghozio)[\s,]+)?(?:can you\s+)?(?:remember|note|make a note(?: of)?|note down|write down|don'?t forget|keep in mind|for (?:future )?reference|fyi|(?:save|store|keep) (?:this|that)(?: for later| in your (?:memory|brain))?|add (?:this )?to (?:my|your|the) (?:business )?brain)\b(?:\s+that)?[\s:,-]*([\s\S]{4,})$/i);
  if (!m) return null;
  const t = m[1].trim().replace(/^that\s+/i, "");
  // "Don't forget to reply to my review" is a job, not a fact.
  if (/^to\s/i.test(t)) return null;
  return t.length >= 4 ? t.charAt(0).toUpperCase() + t.slice(1) : null;
}

/** A short title from the start of a note. */
export function titleFrom(body: string): string {
  const first = body.trim().split(/\n/)[0].replace(/\s+/g, " ");
  if (first.length <= 60) return first.replace(/[.:;,]+$/, "");
  const cut = first.slice(0, 60);
  return `${cut.slice(0, cut.lastIndexOf(" ") > 30 ? cut.lastIndexOf(" ") : 60)}…`;
}

/** Guesses which kind of note a remembered fact is. */
export function guessKind(text: string): BrainKind {
  const t = text.toLowerCase();
  if (/[£$€]\s?\d|\bprice|\bcost|\bper (hour|session|person)|\bmenu\b/.test(t)) return "products";
  if (/\bcancel|\brefund|\bdeposit|\bdeliver|\breturn|\bpolicy|\bguarantee/.test(t)) return "policies";
  if (/\boffer|\bdiscount|\bsale\b|\bevent|\blaunch|\bcoming up|\bthis (week|month)/.test(t)) return "offers";
  if (/\btone\b|\bsound\b|\bsign off|\bnever say|\balways say|\bemoji|\bwrite like/.test(t)) return "voice";
  if (/\?/.test(t)) return "faq";
  return "other";
}

/** Splits a big uploaded file into notes that fit, on paragraph breaks where possible. */
export function splitFile(text: string, max = BRAIN_BODY_MAX): string[] {
  const clean = text.replace(/\r\n?/g, "\n").replace(/\u0000/g, "").replace(/\n{3,}/g, "\n\n").trim();
  if (!clean) return [];
  const out: string[] = [];
  let rest = clean;
  while (rest.length > max) {
    let cut = rest.lastIndexOf("\n\n", max);
    if (cut < max / 2) cut = rest.lastIndexOf("\n", max);
    if (cut < max / 2) cut = max;
    out.push(rest.slice(0, cut).trim());
    rest = rest.slice(cut).trim();
  }
  if (rest) out.push(rest);
  return out;
}

/** Which kinds of note the owner has written, for the "what your team knows" checklist. */
export function coverage(entries: BrainEntry[]): { kind: BrainKind; count: number }[] {
  return BRAIN_KINDS.filter((k) => k.id !== "other").map((k) => ({ kind: k.id, count: entries.filter((e) => e.kind === k.id).length }));
}
