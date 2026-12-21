// The first screen has one box. Whatever a new user types, Work Office App works out what they meant:
// a web address (connect it, or rebuild it), a question (he answers in the chat),
// or a description of their business (he builds the website).

export type StartIntent =
  | { kind: "website"; url: string; host: string }
  | { kind: "question"; text: string }
  | { kind: "describe"; text: string }
  | { kind: "short" };

const QUESTION_START = /^(how|what|why|can|could|do|does|is|are|where|when|who|which|should|will|would|help)\b/i;
// A single word with a dot and a known-looking ending, with or without http(s):// and www.
const ADDRESS = /^(https?:\/\/)?(www\.)?[a-z0-9-]+(\.[a-z0-9-]+)*\.[a-z]{2,}(:\d+)?(\/\S*)?$/i;

export function routeStart(input: string): StartIntent {
  const text = input.replace(/\s+/g, " ").trim();
  if (!text) return { kind: "short" };
  if (!/\s/.test(text) && ADDRESS.test(text)) {
    const url = /^https?:\/\//i.test(text) ? text : `https://${text}`;
    let host = text;
    try { host = new URL(url).hostname.replace(/^www\./i, ""); } catch { /* keep what they typed */ }
    return { kind: "website", url, host };
  }
  if (text.endsWith("?") || QUESTION_START.test(text)) return { kind: "question", text };
  if (text.length < 8) return { kind: "short" };
  return { kind: "describe", text };
}
