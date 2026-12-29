// UK phone numbers, the forwarding codes people dial, and the little XML replies the phone
// provider expects. Pure functions, so they're easy to test.

/** A UK number in international form (+44...), or "" if it isn't one. */
export function toE164(raw: string): string {
  let t = (raw || "").replace(/[^\d+]/g, "");
  if (t.startsWith("0044")) t = `+44${t.slice(4)}`;
  else if (t.startsWith("44") && t.length >= 12) t = `+${t}`;
  else if (t.startsWith("0")) t = `+44${t.slice(1)}`;
  if (!/^\+44[1-9]\d{8,9}$/.test(t)) return "";
  return t;
}

/** +447700900123 → 07700 900123; landlines as 020 7946 0000 or 0113 496 0000. */
export function prettyUk(e164: string): string {
  if (!e164.startsWith("+44")) return e164;
  const n = `0${e164.slice(3)}`;
  if (/^07/.test(n)) return `${n.slice(0, 5)} ${n.slice(5)}`;
  if (/^02/.test(n)) return `${n.slice(0, 3)} ${n.slice(3, 7)} ${n.slice(7)}`;
  return `${n.slice(0, 4)} ${n.slice(4, 7)} ${n.slice(7)}`;
}

/** Callers who hide their number can't be texted back. */
export const isWithheld = (from: string) => !from || /anonymous|restricted|unknown|private|^\+?266696687$|^\+?7378742833$|^\+?2562533$|^\+?8656696$/i.test(from);

/** The codes UK mobile networks use to send unanswered calls to another number. */
export function forwardingCodes(dotNumber: string) {
  const n = `0${dotNumber.replace(/^\+44/, "")}`;
  return [
    { when: "When you don't answer", code: `**61*${n}#` },
    { when: "When you're on another call", code: `**67*${n}#` },
    { when: "When your phone is off or has no signal", code: `**62*${n}#` },
  ];
}
export const CANCEL_FORWARDING = "##002#";

/** Words that mean "stop texting me". The phone provider also blocks further messages on its side. */
export const OPT_OUT = /^\s*(stop|stopall|unsubscribe|cancel|end|quit|opt ?out)\s*[.!]?\s*$/i;

const esc = (t: string) => t.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/** The voice reply: a short, friendly line in a British voice, then hang up. */
export function sayAndHangUp(text: string) {
  return `<?xml version="1.0" encoding="UTF-8"?><Response><Say voice="Polly.Amy" language="en-GB">${esc(text)}</Say><Hangup/></Response>`;
}
/** A text message back, or nothing. */
export function messageReply(text: string | null) {
  return `<?xml version="1.0" encoding="UTF-8"?><Response>${text ? `<Message>${esc(text)}</Message>` : ""}</Response>`;
}

/** Now, as a wall clock in London, so opening hours line up whatever the server's time zone. */
export function londonNow(at = new Date()): Date {
  const parts = new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/London", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hour12: false }).formatToParts(at);
  const g = (k: string) => Number(parts.find((p) => p.type === k)?.value);
  return new Date(g("year"), g("month") - 1, g("day"), g("hour") % 24, g("minute"));
}
