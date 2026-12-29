// Dot, the 24/7 receptionist: her settings, business hours, and the text-back drafts she writes
// when live AI isn't switched on. Pure functions shared by the server and the desk, so they're easy to test.
//
// Honest by design: no phone line, SMS, WhatsApp or calendar is connected yet. Dot drafts every
// reply for the owner to approve, and nothing is ever sent to a customer from here.
import type { BusinessFacts } from "./work";
import { cleanText, type ReceptionBucket, type ReceptionLead, type ReceptionResult, type ReceptionRoute } from "./roster";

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
  /** The owner's direct number, given to customers with an emergency. */
  escalation: string;
  /** Off by default. When on (and a line is connected), the simple missed-call opener goes out on its own; nothing else ever does. */
  autoOpener: boolean;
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
  escalation: "",
  autoOpener: false,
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

/** A UK phone number as the owner typed it, or "" if it doesn't look like one. */
export function cleanPhone(v: unknown): string {
  const t = typeof v === "string" ? v.replace(/[^\d+ ()-]/g, "").replace(/\s+/g, " ").trim().slice(0, 20) : "";
  const digits = t.replace(/\D/g, "");
  return digits.length >= 10 && digits.length <= 13 ? t : "";
}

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
    escalation: cleanPhone(o.escalation),
    autoOpener: o.autoOpener === true,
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
  const sign = text.trim().match(/(?:^|\n|[,.!?-]\s*)(?:thanks|thank you|cheers|regards|best)?[,!\s-]*([A-Z][a-z'-]+(?:\s[A-Z][a-z'-]*)?)\.?\s*$/);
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
  // A service from the website counts only if every main word of it is mentioned (word stems, so
  // "service my boiler" finds "Boiler servicing" but not "Boiler installation").
  const hit = services.find((sv) => {
    const words = sv.toLowerCase().split(/[^a-z0-9]+/).filter((w) => w.length > 3);
    return words.length > 0 && words.every((w) => t.includes(w.slice(0, 5)));
  });
  if (hit) return hit;
  const clause = text
    .replace(/\b(hi|hello|hey)\b[,!.]?\s*/gi, "")
    .replace(/\b(?:i'?m|i am|my name is|this is|it'?s)\s+[A-Z][a-z'-]+[,.]?\s*/g, "")
    .split(/[.!?\n]/).map((x) => x.trim()).find((x) => x.split(/\s+/).length >= 3) ?? "";
  const short = clause
    .replace(/^(can i|could i|can we|could we)\s+(book|get|have|arrange)(\s+in)?(\s+for)?\s+/i, "")
    .replace(/^(i'?d like to|i would like to|i want to|i need to)\s+(book|get|arrange)(\s+in)?(\s+for)?\s+/i, "")
    .replace(/^(can you|could you|do you|are you able to|i need|i'd like|i would like|looking for|i'm looking for|wondering if you)\s+/i, "")
    .replace(/^(a|an|some)\s+/i, "");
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

/* ------------------------------------------------------------ triage */

// Danger now: gas, water pouring in, electrics, or an urgent health or safety problem.
const EMERGENCY = /\b(smell(s|ing)? (of )?gas|gas (smell|leak)|carbon monoxide|co alarm|burst (pipe|main|water)|pipe(s)? (has |have )?(just )?burst|water (is )?(pouring|gushing|coming through)|flood(ing|ed)?|leak(ing)? (through|from|into) (the |my |our )?(ceiling|roof|light)|leak(ing)? (everywhere|badly|won'?t stop)|active leak|sparks?|sparking|burning smell|smell of burning|smoke|on fire|electric(al)? shock|exposed wires?|chest pains?|can'?t breathe|cannot breathe|struggling to breathe|bleeding (heavily|badly|a lot|won'?t stop)|unconscious|collapsed|seizure|swallowed|severe (pain|bleeding|swelling|allergic)|choking)\b/i;
// Where a life could be at risk, so the reply tells them to call 999 first.
const LIFE = /\b(gas|carbon monoxide|co alarm|smoke|fire|sparking|burning|shock|exposed wires?|chest|breathe|bleeding|unconscious|collapsed|seizure|swallowed|choking|allergic)\b/i;
const GAS = /\b(gas|carbon monoxide|co alarm)\b/i;
/** A short name for the emergency, for the owner's card. */
export function emergencyLabel(text: string): string {
  if (/\b(carbon monoxide|co alarm)\b/i.test(text)) return "Carbon monoxide alarm";
  if (GAS.test(text)) return "Gas smell";
  if (/\bburst\b/i.test(text)) return "Burst pipe";
  if (/\b(leak|flood|water|ceiling)/i.test(text)) return "Water leak";
  if (/\b(spark|burning|smoke|fire|shock|wires?)\b/i.test(text)) return "Electrical or fire danger";
  return "Urgent health or safety issue";
}
const BOOKING = /\b(book(ing|ed)?|appointments?|slots?|availability|available|any space|fit me in|squeeze me in|reschedule|haircut|hair ?cut|trim|blow ?dry|colour|highlights|fade|beard|groom(ing)?|nails?|massage|facial|check[- ]?up|scale and polish|eye test|consultation|lesson|table for)\b/i;
const QUOTE = /\b(quotes?|quotation|estimate|how much (would|will|to|for|is it to)|price (for|to)|cost (of|to)|repair|fix(ing)?|install(ation|ing)?|fit(ting)? (a|an|new)|replace(ment)?|survey|rewire|extension|renovat\w*|refurb\w*|custom|bespoke|made to measure|photos?|pictures?|come (and|to) (look|see)|take a look)\b/i;
const SERVICE_WORD = /\b(hair ?cut|trim|blow ?dry|colour|highlights|fade|beard trim|groom(ing)?|nails|manicure|pedicure|massage|facial|check[- ]?up|scale and polish|eye test|consultation|lesson|table)\b/i;
const STRONG_QUOTE = /\b(quotes?|quotation|estimate|how much (would|will|to|for|is it to))\b/i;
const PHOTO_SENT = /\b(photo|picture|pic)s? (attached|below|above|sent)|(attached|sent|here'?s) (a |the )?(photo|picture|pic)/i;

/** Which of Dot's four buckets a customer's message belongs in. */
export function triage(text: string): ReceptionBucket {
  if (!text.trim()) return "FAQ";
  if (EMERGENCY.test(text)) return "EMERGENCY";
  const book = BOOKING.test(text), quote = QUOTE.test(text);
  if (quote && (!book || STRONG_QUOTE.test(text))) return "QUOTE";
  if (book) return "BOOKING";
  return "FAQ";
}

const ROUTE: Record<ReceptionBucket, ReceptionRoute> = { EMERGENCY: "Owner", QUOTE: "Quinn", BOOKING: "Pip", FAQ: "Owner" };
export const SMS_MAX = 320;

/** Fits a text into one SMS-sized reply, dropping whole sentences from the end rather than cutting one in half. */
export function fitSms(text: string, max = SMS_MAX): string {
  const t = text.replace(/\s+/g, " ").trim();
  if (t.length <= max) return t;
  const parts = t.match(/[^.!?]+[.!?]+/g) ?? [t];
  let out = "";
  for (const p of parts) { if ((out + p).trim().length > max) break; out += p; }
  return (out.trim() || t.slice(0, max - 1).trim() + "…");
}

const list = (xs: string[]) => (xs.length > 1 ? `${xs.slice(0, -1).join(", ")} and ${xs.at(-1)}` : xs[0] ?? "");

/* ------------------------------------------------------------ what the owner pasted */

// "A customer texted: ...", "Customer: ...", "text back: ...", or a quoted message.
const LEAD_IN = /^\s*(?:(?:a |my )?customer(?:'s)?(?: (?:just )?(?:texted|messaged|wrote|said|sent|asked|left|whatsapped))?(?: me)?(?: (?:about|saying|that))?|text back|reply to(?: this)?|draft a reply(?: to)?|try)\s*[:,-]?\s*/i;

/** What the customer actually wrote, from however the owner pasted it. "" means a missed call with no message. */
export function customerText(text: string): string {
  const quoted = text.match(/["“]([^"”]{3,})["”]/);
  if (quoted) return quoted[1].trim();
  if (/\b(missed[- ]call|text[- ]back)\b/i.test(text) && text.trim().split(/\s+/).length <= 6) return "";
  return text.replace(LEAD_IN, "").trim();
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
  const first = lead.name.split(" ")[0];
  const hi = `Hi ${first || "there"},`;
  const who = lead.name || "a customer";
  const pc = lead.postcode ? ` (${lead.postcode})` : "";

  // A missed call with no message: the owner's own opener. The only reply that may ever go out on its own.
  if (!text) {
    const reply = fitSms(fillTemplate(m.afterHours ? s.afterHours : s.inHours, f.name, lead.name));
    return { summary: "Missed call, no message left", bucket: "FAQ", route: "None", auto: s.autoOpener, reply, lead, missing: ["name", "postcode", "need"], faq: "", urgent: false, handoff: "" };
  }

  const bucket = triage(text);
  const route = ROUTE[bucket];
  let summary = "", reply = "", missing: ("name" | "postcode" | "need")[] = [], faqTopic = "";
  let finalRoute: ReceptionRoute = route;

  if (bucket === "EMERGENCY") {
    const life = LIFE.test(text);
    const danger = life
      ? GAS.test(text)
        ? "If you can smell gas, leave the property and call 0800 111 999, or 999 if anyone's in danger."
        : "If anyone's in danger, call 999 now."
      : "";
    const reach = s.escalation ? `You can reach the team directly on ${s.escalation}.` : "Someone will call you back as soon as possible.";
    // With a risk to life, the safety line comes first and we don't hold them up with questions.
    const ask = life || lead.postcode ? "" : " What's your postcode?";
    reply = fitSms(`${hi} I've flagged this as urgent. ${danger} ${reach}${ask}`);
    lead.need = emergencyLabel(text);
    summary = `URGENT: ${lead.need} reported by ${who}${pc}`;
    missing = lead.postcode ? [] : ["postcode"];
  } else if (bucket === "QUOTE") {
    const want = [!lead.postcode && "your postcode", !lead.need && "a quick description of the job", !PHOTO_SENT.test(text) && "a photo if you have one"].filter(Boolean) as string[];
    reply = want.length
      ? fitSms(`${hi} thanks for getting in touch with ${f.name}. Could you send ${list(want)}? The team will put a quote together for you.`)
      : fitSms(`${hi} thanks, that's everything we need. The team will look it over and send you a quote shortly.`);
    summary = `Quote request from ${who}${pc}: ${lead.need || "job details to follow"}`;
    missing = [!lead.postcode && "postcode", !lead.need && "need"].filter(Boolean) as ("postcode" | "need")[];
  } else if (bucket === "BOOKING") {
    // The service they asked for, in a word, if it isn't one from the website.
    const svc = f.services.find((x) => lead.need === x) ? lead.need : (text.match(SERVICE_WORD)?.[0] ?? "").toLowerCase().replace(/^hair ?cut$/, "haircut");
    lead.need = svc;
    const want = [!lead.need && "which service you'd like", !lead.when && "what day and time suits you best"].filter(Boolean) as string[];
    reply = want.length
      ? fitSms(`${hi} happy to help get you booked in with ${f.name}. Could you let us know ${list(want)}? We'll check the diary and confirm a time.`)
      : fitSms(`${hi} thanks! That's ${lead.need} ${lead.when}. We'll check the diary and confirm a time with you shortly.`);
    summary = `Booking request from ${who}: ${lead.need || "service to confirm"}${lead.when ? `, ${lead.when}` : ""}`;
    missing = lead.need ? [] : ["need"];
  } else {
    const faq = readFaq(text, f, s);
    // Prices, availability and anything the website doesn't say always go to the owner.
    const known = faq && !/\[/.test(faq.answer) && !/\b(price|cost|how much|charge|fee)\b/i.test(text);
    faqTopic = faq?.topic ?? (/\b(price|cost|how much|charge|fee)\b/i.test(text) ? "Prices" : "");
    reply = known
      ? fitSms(`Hi ${first || "there"}! ${faq!.answer} Is there anything else we can help with?`)
      : fitSms(`${hi} thanks for your message. I'll check with the team and get back to you shortly.`);
    finalRoute = known ? "None" : "Owner";
    summary = faqTopic ? `Question from ${who} about ${faqTopic.toLowerCase()}` : `Message from ${who}${pc}: ${lead.need || "needs a reply"}`;
  }

  const handoff = finalRoute === "None" ? "" : `${finalRoute}: ${leadLine(lead) || summary}`;
  return { summary, bucket, route: finalRoute, auto: false, reply, lead, missing, faq: faqTopic, urgent: bucket === "EMERGENCY" || URGENT.test(text), handoff };
}

/** The owner's approval card, as plain lines. */
export function approvalLines(r: ReceptionResult): { label: string; value: string }[] {
  const ps = [r.lead.postcode, r.lead.need].filter(Boolean).join(" · ") || "Unknown";
  return [
    { label: "Summary", value: r.summary },
    { label: "Bucket", value: r.bucket },
    { label: "Postcode & Service", value: ps },
    { label: "Draft reply", value: r.reply },
    { label: "Handoff", value: r.route },
  ];
}

const BUCKETS: ReceptionBucket[] = ["EMERGENCY", "QUOTE", "BOOKING", "FAQ"];
const ROUTES: ReceptionRoute[] = ["Quinn", "Pip", "Owner", "None"];

export function checkReception(raw: unknown): ReceptionResult | null {
  const o = (raw ?? {}) as Record<string, unknown>;
  const reply = fitSms(cleanText(o.reply, 600));
  if (!reply) return null;
  const l = (o.lead ?? {}) as Record<string, unknown>;
  const lead: ReceptionLead = { name: cleanText(l.name, 60), postcode: cleanText(l.postcode, 12).toUpperCase(), need: cleanText(l.need, 80), when: cleanText(l.when, 40) };
  const missing = (Array.isArray(o.missing) ? o.missing : []).filter((k): k is "name" | "postcode" | "need" => k === "name" || k === "postcode" || k === "need");
  const bucket = BUCKETS.includes(o.bucket as ReceptionBucket) ? (o.bucket as ReceptionBucket) : "FAQ";
  // An emergency always goes to the owner, whatever the model said.
  const route = bucket === "EMERGENCY" ? "Owner" : ROUTES.includes(o.route as ReceptionRoute) ? (o.route as ReceptionRoute) : ROUTE[bucket];
  const summary = cleanText(o.summary, 140) || leadLine(lead) || "New message";
  return { summary, bucket, route, auto: false, reply, lead, missing: [...new Set(missing)], faq: cleanText(o.faq, 40), urgent: bucket === "EMERGENCY" || o.urgent === true, handoff: cleanText(o.handoff, 200) };
}
