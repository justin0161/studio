// Chatting with Ziggy: what the owner asks for, worked out in plain code so it works
// without live AI. Anything that needs real writing ("make it funnier") is a rewrite,
// which uses AI when it's switched on.
import { addDays, parseKey } from "./social-calendar";
import type { SocialPiece } from "./social";

export type Field = "headline" | "caption" | "hook" | "cta" | "sub";

export type ZigIntent =
  // about one post
  | { k: "words"; field: Field; value: string }
  | { k: "shorter" }
  | { k: "emoji"; on: boolean }
  | { k: "hashtags"; op: "fewer" | "none" | "add"; tags?: string[] }
  | { k: "design"; to?: number }
  | { k: "photo" }
  | { k: "move"; date: string }
  | { k: "approve" }
  | { k: "remove" }
  | { k: "undo" }
  | { k: "rewrite"; ask: string }
  // about the studio
  | { k: "week" }
  | { k: "post"; topic: string }
  | { k: "next" }
  | { k: "calendar" }
  | { k: "help" }
  | { k: "unknown"; text: string };

const DAYS = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"];
const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
export const DESIGN_NAMES = ["photo", "split", "bold"];
const FIELD_WORDS: [RegExp, Field][] = [
  [/\b(headline|title|heading|big words?)\b/, "headline"],
  [/\b(caption|text|words|copy)\b/, "caption"],
  [/\b(hook|first line|opening line)\b/, "hook"],
  [/\b(button|call to action|cta)\b/, "cta"],
  [/\b(second line|subheading|sub line|small line)\b/, "sub"],
];

const pad = (n: number) => String(n).padStart(2, "0");

/** A day the owner wrote ("tomorrow", "friday", "next monday", "25 dec", "in 3 days", "2026-12-24"), as YYYY-MM-DD. */
export function parseDay(text: string, today: string): string | null {
  const t = text.toLowerCase();
  const iso = /\b(20\d\d)-(\d\d)-(\d\d)\b/.exec(t);
  if (iso) return `${iso[1]}-${iso[2]}-${iso[3]}`;
  if (/\btoday\b/.test(t)) return today;
  if (/\b(tomorrow|tmrw)\b/.test(t)) return addDays(today, 1);
  const inN = /\bin (\d{1,2}) days?\b/.exec(t);
  if (inN) return addDays(today, Number(inN[1]));
  if (/\bnext week\b/.test(t)) return addDays(today, 7);
  const wd = new RegExp(`\\b(next )?(${DAYS.join("|")}|${DAYS.map((d) => d.slice(0, 3)).join("|")})\\b`).exec(t);
  if (wd) {
    const want = DAYS.findIndex((d) => d.startsWith(wd[2].slice(0, 3)));
    const now = parseKey(today).getDay();
    let ahead = (want - now + 7) % 7 || 7;
    if (wd[1] && ahead < 7) ahead += 7;
    return addDays(today, ahead);
  }
  const m1 = new RegExp(`\\b(\\d{1,2})(?:st|nd|rd|th)?(?: of)? (${MONTHS.join("|")})[a-z]*\\b`).exec(t);
  const m2 = new RegExp(`\\b(${MONTHS.join("|")})[a-z]* (\\d{1,2})(?:st|nd|rd|th)?\\b`).exec(t);
  const dm = m1 ? [Number(m1[1]), MONTHS.indexOf(m1[2])] : m2 ? [Number(m2[2]), MONTHS.indexOf(m2[1])] : null;
  if (dm && dm[0] >= 1 && dm[0] <= 31) {
    const y = Number(today.slice(0, 4));
    let key = `${y}-${pad(dm[1] + 1)}-${pad(dm[0])}`;
    if (key < today) key = `${y + 1}-${pad(dm[1] + 1)}-${pad(dm[0])}`;
    return key;
  }
  return null;
}

/** The words after "to" / ":" in "change the headline to …", without quotes. */
function newValue(text: string): string {
  const m = /(?:\bto\b|\bsay\b|\bsays\b|\bread\b|:)\s*([\s\S]+)$/i.exec(text);
  return (m ? m[1] : "").trim().replace(/^["'“‘]|["'”’.]$/g, "").replace(/^["'“‘]|["'”’]$/g, "").trim();
}

export function parseZig(raw: string, o: { today: string; post: boolean }): ZigIntent {
  const text = raw.trim().slice(0, 600);
  const t = text.toLowerCase();
  if (!t) return { k: "help" };
  if (/^(help|\?|what can you do|how does this work)/.test(t)) return { k: "help" };

  if (o.post) {
    if (/^(undo|go back|put it back|change it back)\b/.test(t)) return { k: "undo" };
    if (/\b(delete|remove|bin|get rid of) (this|it|the post)\b/.test(t)) return { k: "remove" };
    if (/^(approve|looks? (good|great)|perfect|love it|ready|that'?s (good|great|perfect))\b/.test(t)) return { k: "approve" };
    if (/\b(move|post|schedule|put|change the date|reschedule)\b/.test(t)) {
      const d = parseDay(t, o.today);
      if (d) return { k: "move", date: d };
    }
    if (/\b(design|style|look|layout|template)\b/.test(t)) {
      const named = DESIGN_NAMES.findIndex((n) => new RegExp(`\\b${n}\\b`).test(t));
      return named >= 0 ? { k: "design", to: named } : { k: "design" };
    }
    if (/\b(photo|picture|image|pic)\b/.test(t) && /\b(another|different|other|change|new|swap|next)\b/.test(t)) return { k: "photo" };
    if (/\b(no|remove|without|less|fewer|lose the) emojis?\b/.test(t)) return { k: "emoji", on: false };
    if (/\b(add|more|some|with) (an )?emojis?\b/.test(t)) return { k: "emoji", on: true };
    if (/#\w/.test(t) && /\b(add|include|use)\b/.test(t)) return { k: "hashtags", op: "add", tags: [...text.matchAll(/#([\p{L}\p{N}_]+)/gu)].map((m) => m[1]) };
    if (/\b(no|remove|without|lose the) hashtags?\b/.test(t)) return { k: "hashtags", op: "none" };
    if (/\b(fewer|less) hashtags?\b/.test(t)) return { k: "hashtags", op: "fewer" };
    if (/^(shorter|make it shorter|too long|shorten( it)?|cut it down|less words)\b/.test(t)) return { k: "shorter" };
    for (const [re, field] of FIELD_WORDS) {
      if (re.test(t) && /\b(change|make|set|replace|should|to|say|says|read|:)\b|:/.test(t)) {
        const value = newValue(text);
        if (value && value.length >= 2 && !/^(shorter|longer|better|funnier|punchier|more|less)\b/i.test(value)) return { k: "words", field, value };
      }
    }
    return { k: "rewrite", ask: text };
  }

  if (/\b(plan|make|do|write)\b.*\b(week|7 days|seven days)\b/.test(t)) return { k: "week" };
  const post = /\b(?:a |one |another |new )?(?:post|reel|video|carousel|story)\b(?: (?:about|on|for|showing|of))?\s+([\s\S]{3,})$/i.exec(text);
  if (post && /\b(make|do|write|create|want|need|add|can you|could you|post about|reel about)\b/i.test(text)) return { k: "post", topic: post[1].trim().replace(/[.?!]+$/, "") };
  if (/\b(what'?s|what is|whats) (next|on|up|today)|what should i post|today'?s post\b/.test(t)) return { k: "next" };
  if (/\bcalendar\b/.test(t)) return { k: "calendar" };
  return { k: "unknown", text };
}

const SENTENCES = /(?<=[.!?])\s+/;
const EMOJI = /\p{Extended_Pictographic}\uFE0F?/gu;
const HAS_EMOJI = /\p{Extended_Pictographic}/u;
const LIMITS: Record<Field, number> = { headline: 60, caption: 2200, hook: 150, cta: 40, sub: 140 };
const FIELD_NAME: Record<Field, string> = { headline: "headline", caption: "caption", hook: "first line", cta: "button", sub: "second line" };

/** Makes a simple change to one post, or says why it can't. */
export function applyZig(p: SocialPiece, i: ZigIntent, o: { photos: number }): { piece: SocialPiece; reply: string } | { piece: null; reply: string } {
  switch (i.k) {
    case "words": {
      const value = i.value.slice(0, LIMITS[i.field]);
      return { piece: { ...p, [i.field]: value }, reply: `Done! The ${FIELD_NAME[i.field]} now says "${value}".` };
    }
    case "shorter": {
      const parts = p.caption.split(SENTENCES);
      const caption = parts.length > 2 ? parts.slice(0, 2).join(" ") : p.caption;
      const words = p.headline.split(/\s+/);
      const headline = words.length > 7 ? words.slice(0, 7).join(" ") : p.headline;
      if (caption === p.caption && headline === p.headline) return { piece: null, reply: "It's already nice and short. Want me to change a particular line?" };
      return { piece: { ...p, caption, headline }, reply: "Shorter and snappier. Have a look." };
    }
    case "emoji": {
      if (i.on) {
        if (HAS_EMOJI.test(p.hook)) return { piece: null, reply: "It's already got an emoji in the first line." };
        return { piece: { ...p, hook: `${p.hook} ✨` }, reply: "Added a little sparkle ✨" };
      }
      const strip = (s: string) => s.replace(EMOJI, "").replace(/ {2,}/g, " ").trim();
      return { piece: { ...p, hook: strip(p.hook), caption: strip(p.caption), headline: strip(p.headline) }, reply: "All the emojis are gone." };
    }
    case "hashtags": {
      if (i.op === "none") return { piece: { ...p, hashtags: [] }, reply: "No hashtags on this one." };
      if (i.op === "fewer") return { piece: { ...p, hashtags: p.hashtags.slice(0, 5) }, reply: p.hashtags.length > 5 ? "Down to your 5 best hashtags." : "It only has a few already." };
      const add = (i.tags ?? []).filter((x) => !p.hashtags.some((h) => h.toLowerCase() === x.toLowerCase()));
      return { piece: { ...p, hashtags: [...p.hashtags, ...add].slice(0, 30) }, reply: add.length ? `Added ${add.map((x) => `#${x}`).join(" ")}.` : "Those hashtags are already on it." };
    }
    case "design": {
      if (p.video) return { piece: null, reply: "This one uses your own video, so there's no design to change." };
      const now = typeof p.design === "number" ? p.design : 0;
      const to = i.to ?? (now + 1) % DESIGN_NAMES.length;
      return { piece: { ...p, design: to }, reply: to === now ? "That's the design it already has." : "New design on. Like it? Say \"another design\" to try the next one." };
    }
    case "photo": {
      if (o.photos < 2) return { piece: null, reply: "There's only one photo to choose from. Add more under Your photos and videos and I'll use them." };
      return { piece: { ...p, photo: (p.photo + 1) % o.photos }, reply: "Swapped the photo. Say \"another photo\" to keep going." };
    }
    case "approve":
      return { piece: { ...p, status: p.status === "posted" ? "posted" : "approved" }, reply: "Brilliant, it's marked ready to post." };
    default:
      return { piece: null, reply: "" };
  }
}

export const POST_HELP = "Tell me what to change, like \"make it shorter\", \"change the headline to Fresh bread daily\", \"another design\", \"another photo\" or \"move it to Friday\". Or tap one below.";
export const STUDIO_HELP = "Ask me for anything, like \"plan my week\", \"make a post about our Christmas opening hours\" or \"what's next?\". To change one post, tap my face on it.";
