// Dot, the 24/7 receptionist: her settings, business hours, and the text-back drafts she writes
// when live AI isn't switched on. Pure functions shared by the server and the desk, so they're easy to test.
//
// Honest by design: no phone line, SMS, WhatsApp or calendar is connected yet. Dot drafts every
// reply for the owner to approve, and nothing is ever sent to a customer from here.
import type { BusinessFacts } from "./work";
import { cleanText, type ReceptionLead, type ReceptionResult } from "./roster";

export type DayHours = { open: boolean; from: string; to: string };
export type ReceptionSettings = {
  /** Monday to Sunday. */
  hours: DayHours[];
  /** The text sent back to a missed call during work hours. {business} and {name} are filled in. */
  inHours: string;
  /** The text sent back to a missed call out of hours. */
  afterHours: string;
  /** What Dot asks to understand the job (2 or 3 short questions). */
  questions: string[];
  /** Off by default: every reply waits for the owner's approval. When on, simple questions could be answered on their own once a line is connected. */
  autoFaq: boolean;
  /** Hand ready-to-book jobs to Bruno (operations). */
  handoff: boolean;
};

export const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"] as const;
export const TEMPLATE_MAX = 320;
export const QUESTION_MAX = 120;

export const DEFAULT_RECEPTION: ReceptionSettings = {
  hours: DAYS.map((_, i) => ({ open: i < 5, from: "09:00", to: "17:30" })),
  inHours: "Hi, thanks for calling {business}! Sorry we missed you, we're with a customer right now. How can we help? Just reply to this text.",
  afterHours: "Hi, thanks for calling {business}! We're closed right now, but you can text us here. Let us know what you need and your postcode, and we'll get back to you first thing.",
  questions: ["What's your name?", "What's your postcode?", "What do you need help with?"],
  autoFaq: false,
  handoff: true,
};

/** Things Dot will connect to later. None of them is connected yet, so the desk shows them as coming soon. */
export const CHANNELS = [
  { id: "textback", label: "5-second missed-call text-back", note: "Texts every caller you miss, within seconds." },
  { id: "sms", label: "SMS two-way chat", note: "Keeps the conversation going by text." },
  { id: "whatsapp", label: "WhatsApp chat", note: "Replies to customers on WhatsApp." },
  { id: "voice", label: "After-hours and overflow answering", note: "Picks up when you're closed or on another call, and writes up the call." },
  { id: "spam", label: "Spam and robocall filtering", note: "Keeps sales calls and robots out of your inbox." },
] as const;
export const CALENDARS = ["Google Calendar", "Outlook", "Calendly", "Cliniko", "Fresha"] as const;

const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;
const str = (v: unknown, max: number) => (typeof v === "string" ? v.replace(/\u0000/g, "").trim().slice(0, max) : "");

/** Anything read from the database or a form becomes valid settings (missing bits use the defaults). */
export function cleanSettings(raw: unknown): ReceptionSettings {
  const o = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const hours = DAYS.map((_, i) => {
    const d = (Array.isArray(o.hours) ? o.hours[i] : null) as Record<string, unknown> | null;
    const def = DEFAULT_RECEPTION.hours[i];
    if (!d || typeof d !== "object") return { ...def };
    const from = TIME.test(String(d.from)) ? String(d.from) : def.from;
    const to = TIME.test(String(d.to)) ? String(d.to) : def.to;
    return { open: d.open === true, from, to };
  });
  const questions = (Array.isArray(o.questions) ? o.questions : DEFAULT_RECEPTION.questions).map((q) => str(q, QUESTION_MAX)).filter(Boolean).slice(0, 3);
  return {
    hours,
    inHours: str(o.inHours, TEMPLATE_MAX) || DEFAULT_RECEPTION.inHours,
    afterHours: str(o.afterHours, TEMPLATE_MAX) || DEFAULT_RECEPTION.afterHours,
    questions: questions.length ? questions : [...DEFAULT_RECEPTION.questions],
    autoFaq: o.autoFaq === true,
    handoff: o.handoff !== false,
  };
}

const minutes = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5));

/** Is the business open at this moment (in the owner's own time)? Handles hours that run past midnight. */
export function isOpenAt(s: ReceptionSettings, when: Date): boolean {
  const day = (when.getDay() + 6) % 7; // Monday = 0
  const now = when.getHours() * 60 + when.getMinutes();
  const today = s.hours[day], yesterday = s.hours[(day + 6) % 7];
  const inside = (d: DayHours, m: number) => {
    const a = minutes(d.from), b = minutes(d.to);
    return b > a ? m >= a && m < b : m >= a; // the evening half of an overnight shift
  };
  if (today.open && inside(today, now)) return true;
  // the early-morning half of yesterday's overnight shift
  return yesterday.open && minutes(yesterday.to) <= minutes(yesterday.from) && now < minutes(yesterday.to);
}

/** "Mon to Fri 09:00 to 17:30, Sat 10:00 to 14:00", for prompts and the desk. */
export function hoursText(s: ReceptionSettings): string {
  const parts: string[] = [];
  let i = 0;
  while (i < 7) {
    const d = s.hours[i];
    if (!d.open) { i++; continue; }
    let j = i;
    while (j + 1 < 7 && s.hours[j + 1].open && s.hours[j + 1].from === d.from && s.hours[j + 1].to === d.to) j++;
    const days = j > i ? `${DAYS[i].slice(0, 3)} to ${DAYS[j].slice(0, 3)}` : DAYS[i].slice(0, 3);
    parts.push(`${days} ${d.from} to ${d.to}`);
    i = j + 1;
  }
  return parts.join(", ") || "Closed every day";
}

export const fillTemplate = (t: string, business: string, name = "") =>
  t.replace(/\{business\}/g, business).replace(/\{name\}/g, name).replace(/\s+([,!.?])/g, "$1").replace(/ {2,}/g, " ").trim();

/* ------------------------------------------------------------ reading a customer's text */

const DAY_WORDS = ["today", "tonight", "tomorrow", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday", "weekend", "next week", "this week", "asap"];
const PARTS = [["morning", "AM"], ["am", "AM"], ["afternoon", "PM"], ["pm", "PM"], ["evening", "evening"], ["lunchtime", "lunchtime"]] as const;
const URGENT = /\b(urgent|emergency|asap|as soon as possible|leak(ing)?|flood(ing|ed)?|burst|no (heating|hot water|power|electric)|locked out|right now)\b/i;
// A UK postcode, or just its first half (like SW19 or M1).
const POSTCODE = /\b([A-PR-UWYZ][A-HK-Y]?\d[A-Z\d]?)(?:\s*(\d[ABD-HJLNP-UW-Z]{2}))?\b/i;
const NOT_NAMES = new Set(["hi", "hello", "hey", "thanks", "thank", "cheers", "please", "just", "looking", "wondering", "after", "interested", "here", "not", "free", "available", "able", "around", "home", "out", "back", "busy", "sorry", "trying", "calling", "texting", "in", "on", "at", "the", "a", "an", "so", "also", "still", "really", "very", "new"]);

const cap = (w: string) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase();

export function readName(text: string): string {
  const m = text.match(/\b(?:i'?m|i am|my name is|my name's|this is|it'?s|name:)\s+([a-z][a-z'-]+)(?:\s+([a-z][a-z'-]+))?/i);
  if (m && !NOT_NAMES.has(m[1].toLowerCase())) {
    const last = m[2] && /^[A-Z]/.test(m[2]) && !NOT_NAMES.has(m[2].toLowerCase()) ? ` ${cap(m[2])}` : "";
    return cap(m[1]) + last;
  }
  // signed off at the end, like "Thanks, Sarah" or "- Sarah J"
  const sign = text.trim().match(/(?:^|\n|[,.!-]\s*)(?:thanks|thank you|cheers|regards|best)?[,!\s-]*([A-Z][a-z'-]+(?:\s[A-Z][a-z'-]*)?)\.?\s*$/);
  if (sign && !NOT_NAMES.has(sign[1].split(" ")[0].toLowerCase()) && text.trim().split(/\s+/).length > 2) return sign[1];
  return "";
}

export function readPostcode(text: string): string {
  for (const m of text.matchAll(new RegExp(POSTCODE.source, "gi"))) {
    const out = m[1].toUpperCase();
    // "a1" style matches inside ordinary words are filtered by the word boundary; skip times like "9am"
    if (!/[A-Z]/.test(out.slice(0, 1))) continue;
    if (/^(AM|PM)\d?$/.test(out)) continue;
    return m[2] ? `${out} ${m[2].toUpperCase()}` : out;
  }
  return "";
}

export function readWhen(text: string): string {
  const t = ` ${text.toLowerCase()} `;
  const day = DAY_WORDS.find((d) => new RegExp(`\\b${d}\\b`).test(t));
  const part = PARTS.find(([w]) => new RegExp(`\\d?\\s?\\b${w}\\b`).test(t));
  const clock = t.match(/\b(\d{1,2})(?::(\d{2}))?\s?(am|pm)\b/);
  const bits = [day ? (day === "asap" ? "ASAP" : cap(day)) : "", clock ? `${clock[1]}${clock[2] ? `:${clock[2]}` : ""}${clock[3]}` : part ? part[1] : ""];
  return bits.filter(Boolean).join(" ");
}

/** What they need, in a few words: a service from the website if they mention one, otherwise their own words. */
export function readNeed(text: string, services: string[]): string {
  const t = text.toLowerCase();
  const hit = services.find((sv) => {
    const words = sv.toLowerCase().split(/[^a-z0-9]+/).filter((w) => w.length > 3);
    return words.length > 0 && words.some((w) => t.includes(w.replace(/s$/, "")));
  });
  if (hit) return hit;
  const clause = text
    .replace(/\b(hi|hello|hey)\b[,!.]?\s*/gi, "")
    .replace(/\b(?:i'?m|i am|my name is|this is|it'?s)\s+[A-Z][a-z'-]+[,.]?\s*/g, "")
    .split(/[.!?\n]/).map((x) => x.trim()).find((x) => x.split(/\s+/).length >= 3) ?? "";
  const short = clause.replace(/^(can you|could you|do you|are you able to|i need|i'd like|i would like|looking for|i'm looking for|wondering if you)\s+/i, "");
  return short ? (short.length > 60 ? `${short.slice(0, 57).trim()}…` : cap(short.charAt(0)) + short.slice(1)) : "";
}

/** A simple question Dot could answer from the website alone, if that's what they asked. */
export function readFaq(text: string, f: Pick<BusinessFacts, "hours" | "address" | "phone">, s: ReceptionSettings): { topic: string; answer: string } | null {
  const t = text.toLowerCase();
  if (/\b(open|opening|close|closing|hours)\b/.test(t)) return { topic: "Opening hours", answer: `We're open ${f.hours || hoursText(s)}.` };
  if (/\b(park|parking)\b/.test(t)) return { topic: "Parking", answer: f.address ? `You'll find us at ${f.address}. [Add parking details]` : "[Add parking details]" };
  if (/\b(where are you|address|located|location|find you)\b/.test(t) && f.address) return { topic: "Address", answer: `You'll find us at ${f.address}.` };
  return null;
}

/** One line for the lead card: "Sarah Jenkins · SW19 · Boiler service quote · Wants Thursday AM". */
export function leadLine(l: ReceptionLead): string {
  return [l.name, l.postcode, l.need, l.when && `Wants ${l.when}`].filter(Boolean).join(" · ");
}

/* ------------------------------------------------------------ Dot's draft */

export type ReceptionInput = { name: string; message: string; afterHours: boolean };

export function draftReception(f: BusinessFacts, m: ReceptionInput, s: ReceptionSettings): ReceptionResult {
  const text = m.message.trim();
  const lead: ReceptionLead = {
    name: m.name.trim() || readName(text),
    postcode: readPostcode(text),
    need: readNeed(text, f.services),
    when: readWhen(text),
  };
  const urgent = URGENT.test(text);
  // A missed call with no message: the owner's own text-back.
  if (!text) {
    const reply = fillTemplate(m.afterHours ? s.afterHours : s.inHours, f.name, lead.name);
    return { reply, lead, missing: ["name", "postcode", "need"], faq: "", urgent: false, handoff: "" };
  }
  const missing = (["name", "postcode", "need"] as const).filter((k) => !lead[k]);
  const faq = readFaq(text, f, s);
  const first = lead.name.split(" ")[0];
  const ask: Record<(typeof missing)[number], string> = { name: "your name", postcode: "your postcode", need: "what you need help with" };
  const askList = missing.map((k) => ask[k]);
  const askLine = askList.length ? `Could you send me ${askList.length > 1 ? `${askList.slice(0, -1).join(", ")} and ${askList.at(-1)}` : askList[0]}?` : "";
  const next = missing.length
    ? askLine
    : m.afterHours
      ? `Thanks, that's everything we need. We'll text you first thing to confirm a time${lead.when ? ` for ${lead.when}` : ""}.`
      : `Thanks, that's everything we need. We'll text you shortly to confirm a time${lead.when ? ` for ${lead.when}` : ""}.`;
  const lines = [
    `Hi ${first || "there"}, thanks for getting in touch with ${f.name}!`,
    urgent ? "Sorry to hear that, we'll treat it as urgent." : "",
    faq ? faq.answer : "",
    next,
  ].filter(Boolean);
  const handoff = !missing.length ? `${leadLine(lead)}. Ready to book in.` : "";
  return { reply: lines.join(" "), lead, missing: [...missing], faq: faq?.topic ?? "", urgent, handoff };
}

export function checkReception(raw: unknown): ReceptionResult | null {
  const o = (raw ?? {}) as Record<string, unknown>;
  const reply = cleanText(o.reply, 480);
  if (!reply) return null;
  const l = (o.lead ?? {}) as Record<string, unknown>;
  const lead: ReceptionLead = { name: cleanText(l.name, 60), postcode: cleanText(l.postcode, 12).toUpperCase(), need: cleanText(l.need, 80), when: cleanText(l.when, 40) };
  const missing = (Array.isArray(o.missing) ? o.missing : []).filter((k): k is "name" | "postcode" | "need" => k === "name" || k === "postcode" || k === "need");
  return { reply, lead, missing: [...new Set(missing)], faq: cleanText(o.faq, 40), urgent: o.urgent === true, handoff: cleanText(o.handoff, 200) };
}
