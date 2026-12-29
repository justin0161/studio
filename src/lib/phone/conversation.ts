// Dot's side of a text conversation with a customer who called and didn't get through.
// She opens straight away, asks one clear question at a time for only what the team needs,
// and always finishes by saying someone will get back to them soon. She never quotes prices,
// confirms bookings or gives advice. Pure, so every turn can be tested.
import type { BusinessFacts } from "@/lib/employees/work";
import type { ReceptionBucket, ReceptionLead } from "@/lib/employees/roster";
import { emergencyLabel, fillTemplate, fitSms, readFaq, readName, readNeed, readPostcode, readWhen, triage, type ReceptionSettings } from "@/lib/employees/reception";
import { OPT_OUT } from "./numbers";

export type Need = "need" | "postcode" | "when" | "name" | "photo";
export type ThreadState = {
  lead: ReceptionLead;
  bucket: ReceptionBucket | null;
  /** What we've already asked for, so she never asks twice. */
  asked: Need[];
  /** All the details are in and the team has been told. */
  done: boolean;
  turns: number;
  /** Everything the customer has written, for the owner's enquiry. */
  said: string[];
};

export const newThread = (): ThreadState => ({ lead: { name: "", postcode: "", need: "", when: "" }, bucket: null, asked: [], done: false, turns: 0, said: [] });

export function cleanThread(raw: unknown): ThreadState {
  const o = (raw && typeof raw === "object" ? raw : {}) as Partial<ThreadState>;
  const base = newThread();
  const l = (o.lead ?? {}) as Partial<ReceptionLead>;
  const s = (v: unknown, n: number) => (typeof v === "string" ? v.slice(0, n) : "");
  return {
    lead: { name: s(l.name, 60), postcode: s(l.postcode, 12), need: s(l.need, 80), when: s(l.when, 40) },
    bucket: (["EMERGENCY", "QUOTE", "BOOKING", "FAQ"] as const).find((b) => b === o.bucket) ?? null,
    asked: Array.isArray(o.asked) ? o.asked.filter((x): x is Need => ["need", "postcode", "when", "name", "photo"].includes(x as string)) : base.asked,
    done: o.done === true,
    turns: typeof o.turns === "number" ? Math.min(99, Math.max(0, o.turns)) : 0,
    said: Array.isArray(o.said) ? o.said.filter((x): x is string => typeof x === "string").slice(-12).map((x) => x.slice(0, 600)) : [],
  };
}

/** The first text, sent the moment a call is missed. */
export function opener(f: Pick<BusinessFacts, "name">, s: ReceptionSettings, afterHours: boolean): string {
  return fitSms(fillTemplate(afterHours ? s.afterHours : s.inHours, f.name));
}

/** The text the owner gets, so they know who to call back. */
export function ownerAlert(state: ThreadState, caller: string): string {
  const l = state.lead;
  const what = state.bucket === "EMERGENCY" ? `URGENT ${l.need || "emergency"}` : state.bucket === "QUOTE" ? "Quote request" : state.bucket === "BOOKING" ? "Booking request" : "New enquiry";
  const bits = [l.name, l.postcode, state.bucket !== "EMERGENCY" ? l.need : "", l.when].filter(Boolean).join(", ");
  return fitSms(`Dot: ${what}${bits ? ` from ${bits}` : ""}. Call them back on ${caller}. Full details in Maxxe.`);
}

const GOODBYE = "someone will get back to you soon";
const THANKS_ONLY = /^\s*(thanks|thank you|cheers|ta|ok|okay|great|lovely|perfect|brilliant|nice one|thx|ty)[\s!.]*$/i;
const PHOTO_SENT = /\b(photo|picture|pic)s?\b.*\b(attached|sent|here)\b|\b(attached|sent|here'?s)\b.*\b(photo|picture|pic)\b/i;
const NO_PHOTO = /\b(no|not|don'?t|can'?t|haven'?t)\b.*\b(photo|picture|pic)\b|^\s*(no|nope|not really)[\s.!]*$/i;

/** Did they just answer our last question in a word or two? Then take it as that answer. */
function shortAnswer(text: string, last: Need | undefined, lead: ReceptionLead) {
  const t = text.trim().replace(/[.!]+$/, "");
  if (!last || t.split(/\s+/).length > 6) return;
  if (last === "name" && !lead.name && t.split(/\s+/).length <= 3 && /^[A-Za-z][A-Za-z' -]{1,40}$/.test(t) && !NOT_A_NAME.test(t)) lead.name = t.split(/\s+/).slice(0, 2).map((w) => w[0].toUpperCase() + w.slice(1).toLowerCase()).join(" ");
  if (last === "need" && !lead.need && t.length >= 3) lead.need = t[0].toUpperCase() + t.slice(1);
  if (last === "when" && !lead.when && t.length >= 2) lead.when = t[0].toUpperCase() + t.slice(1);
}

const NOT_A_NAME = /\b(i|i'm|im|me|my|we|our|you|your|need|want|can|could|would|the|a|an|is|are|have|has|looking|please|no|yes|ok|okay|thanks|hello|hi|help|book|quote)\b/i;

const QUESTION: Record<Need, string> = {
  need: "What can we help you with?",
  postcode: "What's your postcode?",
  when: "What day and time would suit you best?",
  name: "And what's your name, so the team knows who to ask for?",
  photo: "If you can, send a photo of the job, as it helps us quote. If not, no problem.",
};

/** What each kind of enquiry needs before the team can pick it up, in the order she asks. */
function wanted(bucket: ReceptionBucket, life: boolean): Need[] {
  if (bucket === "EMERGENCY") return life ? ["name"] : ["postcode", "name"];
  if (bucket === "QUOTE") return ["need", "postcode", "photo", "name"];
  if (bucket === "BOOKING") return ["need", "when", "name"];
  return ["need", "name"];
}

export type Turn = { reply: string | null; state: ThreadState; /** The team should be told now (first time it's complete, or an emergency). */ alert: boolean };

/** Dot's reply to the customer's latest text. */
export function dotReply(f: BusinessFacts, s: ReceptionSettings, before: ThreadState, text: string): Turn {
  const state: ThreadState = { ...before, lead: { ...before.lead }, asked: [...before.asked], said: [...before.said, text.trim()].slice(-12), turns: before.turns + 1 };
  if (OPT_OUT.test(text)) return { reply: null, state: { ...state, done: true }, alert: false };

  const all = state.said.join(". ");
  const lead = state.lead;
  const last = state.asked.at(-1);
  lead.name ||= readName(text);
  lead.postcode ||= readPostcode(text);
  lead.when ||= readWhen(text);
  shortAnswer(text, last, lead);
  // A question about opening hours, parking or where they are isn't the job itself.
  if (!lead.need && !readFaq(text, f, s)) lead.need = readNeed(text, f.services);
  const first = lead.name.split(" ")[0];

  // What sort of enquiry: worked out from everything they've said. An emergency always wins.
  const now = triage(all);
  const wasEmergency = state.bucket === "EMERGENCY";
  if (now === "EMERGENCY" || !state.bucket || state.bucket === "FAQ") state.bucket = now;
  if (state.bucket === "EMERGENCY") lead.need = emergencyLabel(all);
  const life = /\b(gas|carbon monoxide|co alarm|smoke|fire|sparking|burning|shock|exposed wires?|chest|breathe|bleeding|unconscious|collapsed|seizure|swallowed|choking|allergic)\b/i.test(all);

  // Already handed over: thank them, add it to the notes, and reassure.
  if (state.done) {
    const reply = THANKS_ONLY.test(text) ? null : fitSms(`Thanks${first ? ` ${first}` : ""}, I've added that to your message for the team. ${cap(GOODBYE)}.`);
    return { reply, state, alert: false };
  }

  // A new emergency: safety first, every time.
  if (state.bucket === "EMERGENCY" && !wasEmergency) {
    const danger = life
      ? /\b(gas|carbon monoxide|co alarm)\b/i.test(all)
        ? "If you can smell gas, leave the property and call 0800 111 999, or 999 if anyone's in danger."
        : "If anyone's in danger, call 999 now."
      : "";
    const reach = s.escalation ? `You can reach the team directly on ${s.escalation}.` : "Someone will get back to you as soon as possible.";
    const next = wanted("EMERGENCY", life).find((n) => !has(lead, n) && !state.asked.includes(n));
    if (next) state.asked.push(next);
    else state.done = true;
    return { reply: fitSms(`Sorry to hear that${first ? `, ${first}` : ""}. I've flagged this as urgent to the team. ${danger} ${reach}${next ? ` ${QUESTION[next]}` : ""}`), state, alert: true };
  }

  // A simple question the website answers: answer it, then carry on.
  let answer = "";
  const faq = readFaq(text, f, s);
  if (faq && !/\[/.test(faq.answer)) answer = faq.answer;
  // Prices: never guessed.
  if (/\b(price|prices|cost|how much|charge|fee|quote)\b/i.test(text) && state.bucket !== "QUOTE") answer = "The team will confirm prices with you.";

  if (photoAnswered(text)) { if (!state.asked.includes("photo")) state.asked.push("photo"); }
  const next = wanted(state.bucket, life).find((n) => !has(lead, n) && !state.asked.includes(n));
  const giveUp = state.turns >= 7;

  if (!next || giveUp) {
    state.done = true;
    const sum = state.bucket === "BOOKING" && lead.need ? ` for ${lead.need.toLowerCase()}${lead.when ? ` ${lead.when}` : ""}` : "";
    const close = state.bucket === "EMERGENCY"
      ? `Thanks${first ? ` ${first}` : ""}. The team has your details and ${s.escalation ? "will call you as soon as possible" : "someone will get back to you as soon as possible"}.`
      : `Thanks${first ? ` ${first}` : ""}, that's everything we need${sum}. I've passed it to the team and ${GOODBYE}.`;
    return { reply: fitSms([answer, close].filter(Boolean).join(" ")), state, alert: true };
  }

  state.asked.push(next);
  const ack = state.turns === 1
    ? (state.bucket === "QUOTE" ? `Thanks${first ? ` ${first}` : ""}, happy to help with a quote.` : state.bucket === "BOOKING" ? `Thanks${first ? ` ${first}` : ""}, happy to help get you booked in.` : `Thanks${first ? ` ${first}` : ""} for your message.`)
    : "Thanks.";
  return { reply: fitSms([ack, answer, QUESTION[next]].filter(Boolean).join(" ")), state, alert: false };
}

const cap = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);
function has(l: ReceptionLead, n: Need) {
  return n === "photo" ? false : !!l[n as keyof ReceptionLead];
}
function photoAnswered(text: string) {
  return PHOTO_SENT.test(text) || NO_PHOTO.test(text);
}

/** A short write-up of the conversation for the owner's enquiry. */
export function threadSummary(state: ThreadState): string {
  const l = state.lead;
  const kind = state.bucket === "EMERGENCY" ? `URGENT: ${l.need}` : state.bucket === "QUOTE" ? "Quote request" : state.bucket === "BOOKING" ? "Booking request" : "Enquiry";
  const facts = [l.need && state.bucket !== "EMERGENCY" ? `Needs: ${l.need}` : "", l.postcode && `Postcode: ${l.postcode}`, l.when && `When: ${l.when}`].filter(Boolean).join("\n");
  return `${kind} by text, after a missed call.\n${facts}${facts ? "\n" : ""}\nWhat they said:\n${state.said.map((x) => `"${x}"`).join("\n")}`.slice(0, 4000);
}
