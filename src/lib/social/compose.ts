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

/* ------------------------------------------------------------------ one version per platform */

/** What each platform's readers expect, for the AI and for the simple rewrite. */
export const STYLE: Record<AccountPlatform, { tags: number; advice: string }> = {
  instagram: { tags: 10, advice: "Instagram: a strong first line (only it shows before 'more'), short paragraphs, emojis welcome, links don't work in captions so say 'link in bio', hashtags together at the end." },
  facebook: { tags: 3, advice: "Facebook: friendly and conversational, like talking to neighbours. Links work. At most 3 hashtags, or none." },
  linkedin: { tags: 3, advice: "LinkedIn: professional and useful, first person from the business, a clear point or lesson, no more than 1 or 2 emojis, 3 hashtags at the end." },
  x: { tags: 2, advice: "X: one punchy thought, under 260 characters in total including hashtags, at most 2 hashtags, no filler." },
  tiktok: { tags: 5, advice: "TikTok: a short caption for a video, a hook in the first few words, casual and fun, 3 to 5 hashtags." },
  youtube: { tags: 3, advice: "YouTube: a video description, the first line says what the video shows, then a sentence or two, then up to 3 hashtags." },
  pinterest: { tags: 0, advice: "Pinterest: a helpful, searchable description under 500 characters with the words people would search for, no hashtags, few or no emojis." },
};

const TAG_RE = /#[\p{L}\p{N}_]+/gu;
const EMOJI_RE = /[\p{Extended_Pictographic}\uFE0F\u200D]/gu;
const URL_RE = /https?:\/\/\S+/g;
const tidy = (s: string) => s.replace(/[ \t]+\n/g, "\n").replace(/\n{3,}/g, "\n\n").replace(/[ \t]{2,}/g, " ").trim();

/** Split a post into its words and the hashtags at the end (and any used inside it). */
export function splitTags(text: string): { body: string; tags: string[] } {
  const t = text.trim();
  const tail = t.match(/(?:\s*#[\p{L}\p{N}_]+)+\s*$/u)?.[0] ?? "";
  const body = t.slice(0, t.length - tail.length).trim();
  const tags = [...new Set((tail.match(TAG_RE) ?? []).map((h) => h.slice(1)))];
  return { body, tags };
}

/** Cut to `max` characters at a sentence or word, never mid-word. */
function fit(text: string, max: number): string {
  if (text.length <= max) return text;
  const cut = text.slice(0, max - 1);
  const sentence = cut.match(/^[\s\S]*[.!?](?=\s|$)/)?.[0];
  if (sentence && sentence.length > max * 0.5) return sentence.trim();
  return `${cut.replace(/\s+\S*$/, "").trim()}…`;
}

/** A version of the post made for one platform by simple rules, so it works without AI. */
export function offlineTailor(text: string, platform: AccountPlatform, link = ""): string {
  const { body: raw, tags } = splitTags(text);
  const max = platformInfo(platform)?.max ?? 2200;
  const keep = tags.slice(0, STYLE[platform].tags).map((h) => `#${h}`).join(" ");
  let body = raw;
  if (platform === "instagram") body = body.replace(URL_RE, "(link in bio)");
  if (platform === "linkedin") body = body.replace(EMOJI_RE, "");
  if (platform === "pinterest") body = body.replace(TAG_RE, "").replace(EMOJI_RE, "");
  body = tidy(body);
  if (platform === "tiktok" && body.length > 300) body = offlineShorter(body);
  if (platform === "x") {
    const room = 280 - (keep ? keep.length + 2 : 0) - (link ? 25 : 0);
    if (body.length > room) body = offlineShorter(body.replace(/\n+/g, " "));
    body = fit(body.replace(/\n{2,}/g, "\n"), room);
  }
  return fit([body, keep].filter(Boolean).join("\n\n"), max);
}

export function tailorPrompt(f: BusinessFacts, text: string, link: string, platforms: AccountPlatform[]) {
  return {
    system: [
      "You are Ziggy, the social media manager in a small business's AI team. You adapt one post for each platform so it feels native there, in the business's own voice.",
      "Keep every fact, offer and call to action. Never invent prices, offers, awards, reviews, statistics or facts. British English unless the business is clearly elsewhere.",
      ...platforms.map((p) => `- ${STYLE[p].advice} Maximum ${platformInfo(p)?.max} characters.`),
      link ? `The post links to ${link}; the link is added separately, so don't repeat it in the text.` : "",
      `Answer with JSON only: {"versions": {${platforms.map((p) => `"${p}": string`).join(", ")}}}`,
    ].filter(Boolean).join("\n"),
    prompt: `${briefText(f)}\n\nAdapt this post for each platform:\n<post>\n${text}\n</post>`,
  };
}

/** The AI's versions, only for the platforms asked for and within each one's limit. */
export function checkTailor(raw: unknown, platforms: AccountPlatform[]): Partial<Record<AccountPlatform, string>> {
  const v = ((raw ?? {}) as { versions?: unknown }).versions;
  const o = (v && typeof v === "object" ? v : {}) as Record<string, unknown>;
  const out: Partial<Record<AccountPlatform, string>> = {};
  for (const p of platforms) {
    const t = typeof o[p] === "string" ? tidy((o[p] as string).replace(/\r/g, "")) : "";
    if (t) out[p] = fit(t, platformInfo(p)?.max ?? 2200);
  }
  return out;
}
