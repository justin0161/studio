// "My notes": sticky notes a person keeps for themselves. Shared by the server and the board.

export type NoteColor = "yellow" | "pink" | "blue" | "green" | "orange" | "purple";
export type PersonalNote = { id: string; body: string; color: NoteColor; sort: number; created_at: string; updated_at: string };

export const NOTE_BODY_MAX = 2000;
export const NOTE_MAX = 200;
export const NOTE_COLS = "id,body,color,sort,created_at,updated_at";

/** The paper colours, like a real pad: light top, a touch deeper at the bottom, and darker ink. */
export const NOTE_COLORS: Record<NoteColor, { label: string; top: string; bottom: string; ink: string; dot: string }> = {
  yellow: { label: "Yellow", top: "#fff7b1", bottom: "#ffe873", ink: "#4a3b00", dot: "#facc15" },
  pink: { label: "Pink", top: "#ffe0ec", bottom: "#ffc2d9", ink: "#5c1530", dot: "#f472b6" },
  blue: { label: "Blue", top: "#dff0ff", bottom: "#bfe0ff", ink: "#0f3458", dot: "#60a5fa" },
  green: { label: "Green", top: "#e3f9d3", bottom: "#c7efab", ink: "#20450a", dot: "#4ade80" },
  orange: { label: "Orange", top: "#ffe8cc", bottom: "#ffd29c", ink: "#5a2c00", dot: "#fb923c" },
  purple: { label: "Purple", top: "#efe6ff", bottom: "#dccbff", ink: "#33186b", dot: "#a78bfa" },
};
export const isNoteColor = (v: unknown): v is NoteColor => typeof v === "string" && v in NOTE_COLORS;

/** Each note sits at its own slight angle, the same every time, so the board looks hand-stuck. */
export function noteTilt(id: string): number {
  let h = 0;
  for (let i = 0; i < id.length; i++) h = (h * 33 + id.charCodeAt(i)) >>> 0;
  return ((h % 9) - 4) * 0.55; // -2.2 to 2.2 degrees
}

/** Tidies what someone typed: normal line breaks, no trailing spaces, within the limit. */
export function cleanNote(body: unknown): string {
  if (typeof body !== "string") return "";
  return body.replace(/\r\n?/g, "\n").replace(/[ \t]+$/gm, "").slice(0, NOTE_BODY_MAX);
}

/** The new order of ids after moving one note to where another is. */
export function moveId(ids: string[], from: string, to: string): string[] {
  const a = ids.indexOf(from), b = ids.indexOf(to);
  if (a < 0 || b < 0 || a === b) return ids;
  const out = ids.slice();
  out.splice(a, 1);
  out.splice(b, 0, from);
  return out;
}

// Morgan reads your notes so you can ask him about them. This is the search he uses:
// it works with or without AI, so it always finds what you actually wrote.
const STOP = new Set("a an and are at be can could did do does for from had has have how i in is it its me my of on or our so that the their them then there this to was we what when where which who why will with you your about any find tell show note notes wrote write written ghozio morgan please again".split(" "));

/** The words worth matching in a question or a note, lower case, without the little ones. */
export function noteWords(text: string): string[] {
  return (text.toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "").match(/[\p{L}\p{N}]+/gu) ?? [])
    .filter((w) => (w.length > 1 || /\d/.test(w)) && !STOP.has(w));
}

export type NoteMatch = { note: PersonalNote; score: number; words: string[] };

/**
 * The notes that answer a question, best first. A word counts when a note has it, or a
 * longer word that starts with it ("plumb" finds "plumber"); numbers count double.
 * `strict` asks for a clear match, for when the question might not be about notes at all.
 */
export function searchNotes(notes: PersonalNote[], question: string, opts: { limit?: number; strict?: boolean } = {}): NoteMatch[] {
  const asked = [...new Set(noteWords(question))];
  if (!asked.length) return [];
  const out: NoteMatch[] = [];
  for (const note of notes) {
    const have = noteWords(note.body);
    if (!have.length) continue;
    const words = asked.filter((q) => have.some((w) => w === q || (q.length >= 3 && w.startsWith(q)) || (w.length >= 4 && q.startsWith(w))));
    if (!words.length) continue;
    const score = words.reduce((n, w) => n + (/\d/.test(w) ? 2 : 1), 0) / asked.length + words.length * 0.01;
    if (opts.strict && words.length / asked.length < 0.5) continue;
    out.push({ note, score, words });
  }
  return out.sort((a, b) => b.score - a.score || b.note.updated_at.localeCompare(a.note.updated_at)).slice(0, opts.limit ?? 3);
}
