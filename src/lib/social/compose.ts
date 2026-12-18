// Ziggy's help in the post composer: write a post, make it shorter, add hashtags, and so on.
// The AI instructions and the checks on its answer, plus simple versions that work without AI.
// Pure functions, easy to test.
import { briefText, type BusinessFacts } from "@/lib/employees/work";
import { cleanTags } from "@/lib/employees/social";
import { platformInfo, type AccountPlatform } from "./platforms";

export type ComposeMode = "write" | "shorter" | "fun" | "pro" | "hashtags" | "emojis" | "question";
export const COMPOSE_MODES: ComposeMode[] = ["write", "shorter", "fun", "pro", "hashtags", "emojis", "question"];
export const isComposeMode = (v: unknown): v is ComposeMode => COMPOSE_MODES.includes(v as ComposeMode);
/** Modes that only make sense with live AI (rewriting the voice of a post). */
export const NEEDS_AI: ComposeMode[] = ["fun", "pro", "emojis"];

const ASK: Record<ComposeMode, string> = {
  write: "Write one social media post about the topic below. Start with a scroll-stopping first line, keep paragraphs short, end with a clear call to action. Emojis only where natural.",
  shorter: "Make this post about half as long. Keep the first line strong, the key facts and the call to action.",
  fun: "Rewrite this post so it's warmer, more playful and fun, in the voice of a friendly local business. Keep every fact.",
  pro: "Rewrite this post so it sounds more polished and professional. Keep every fact. No jargon.",
  hashtags: "Suggest 6 to 10 hashtags for this post: a mix of niche, local and broader tags that real people follow.",
  emojis: "Add a few fitting emojis to this post where they feel natural (3 to 6 in total). Change nothing else.",
  question: "Add one short, friendly question at the end of this post that invites comments. Change nothing else.",
};

export function composePrompt(f: BusinessFacts, mode: ComposeMode, text: string, topic: string, platforms: AccountPlatform[]) {
  const where = platforms.map((p) => platformInfo(p)?.label).filter(Boolean).join(", ") || "Instagram and Facebook";
  const limit = Math.min(...platforms.map((p) => platformInfo(p)?.max ?? 2200), 2200);
  return {
    system: [
      "You are Ziggy, the social media manager in a small business's AI team. You write posts that sound like the business, never like an ad agency.",
      "Never invent prices, offers, awards, reviews, statistics or facts that aren't in the business details. British English unless the business is clearly elsewhere.",
      `It will be posted on: ${where}. Keep it under ${limit} characters.`,
      'Answer with JSON only: {"text": string} or, for hashtags, {"hashtags": string[]} (without #).',
    ].join("\n"),
    prompt: `${briefText(f)}\n\n${ASK[mode]}\n\n${mode === "write" ? `Topic: ${topic || "something that shows what the business does best"}` : `The post:\n<post>\n${text}\n</post>`}`,
  };
}

export function checkCompose(raw: unknown, mode: ComposeMode): { text?: string; hashtags?: string[] } | null {
  const o = (raw ?? {}) as Record<string, unknown>;
  if (mode === "hashtags") { const h = cleanTags(o.hashtags, 12); return h.length ? { hashtags: h } : null; }
  const t = typeof o.text === "string" ? o.text.replace(/\r/g, "").trim().slice(0, 5000) : "";
  return t ? { text: t } : null;
}

/* ------------------------------------------------------------------ without AI */

const word = (s: string) => s.replace(/[^\p{L}\p{N}]+/gu, "");
const tagOf = (s: string) => word(s.split(/\s+/).map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()).join(""));

/** Hashtags from the business's own details: its name, services and town. */
export function offlineHashtags(f: BusinessFacts, text: string): string[] {
  const town = f.address.split(",").map((x) => x.trim()).reverse().find((p) => /^[A-Za-z][A-Za-z .'-]{2,}$/.test(p) && !/^(uk|united kingdom|england|scotland|wales)$/i.test(p)) ?? "";
  const tags = [tagOf(f.name), ...f.services.slice(0, 4).map(tagOf), town ? tagOf(town) : "", town ? `${tagOf(town)}Business` : "", "SmallBusiness", "SupportLocal"];
  const have = new Set((text.match(/#[\p{L}\p{N}_]+/gu) ?? []).map((h) => h.slice(1).toLowerCase()));
  return cleanTags(tags.filter((t) => t.length > 2 && t.length <= 30 && !have.has(t.toLowerCase())), 10);
}

/** The first sentences that fit in about half the length, keeping the last line if it's a call to action. */
export function offlineShorter(text: string): string {
  const t = text.trim();
  if (t.length < 120) return t;
  const lines = t.split(/\n+/).map((l) => l.trim()).filter(Boolean);
  const last = lines.length > 1 && lines.at(-1)!.length < 90 ? lines.at(-1)! : "";
  const body = (last ? lines.slice(0, -1) : lines).join(" ");
  const sentences = body.match(/[^.!?]+[.!?]+["')\]]?|[^.!?]+$/g) ?? [body];
  const out: string[] = [];
  for (const s of sentences) { if (out.join(" ").length + s.length > t.length / 2 && out.length) break; out.push(s.trim()); }
  return [out.join(" "), last].filter(Boolean).join("\n\n");
}

/** A friendly question at the end, picked to fit the post. */
export function offlineQuestion(text: string): string {
  // Hashtags stay at the very end, after the question.
  const tags = text.trim().match(/(?:\n\s*(?:#[\p{L}\p{N}_]+\s*)+)$/u)?.[0] ?? "";
  const t = text.trim().slice(0, text.trim().length - tags.length).trim();
  if (/\?\s*$/.test(t)) return text.trim();
  const q = /book|appointment|visit|table/i.test(t) ? "When are you coming to see us?"
    : /new|launch|just/i.test(t) ? "What do you think?"
    : /favourite|favorite|best/i.test(t) ? "What's your favourite?"
    : "Have you tried it yet? Tell us below 👇";
  return [`${t}\n\n${q}`, tags.trim()].filter(Boolean).join("\n\n");
}

/** A simple post about a topic, from the website alone. */
export function offlineWrite(f: BusinessFacts, topic: string): string {
  const about = topic.trim() || f.services[0] || f.tagline || "what we do";
  const contact = f.url ? `Find out more: ${f.url}` : f.phone ? `Call us on ${f.phone}` : "Send us a message to find out more.";
  return [`${about.charAt(0).toUpperCase()}${about.slice(1)} at ${f.name} ✨`, f.description || f.tagline, contact].filter(Boolean).join("\n\n").slice(0, 2000);
}
