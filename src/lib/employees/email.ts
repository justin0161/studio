// Penny, the email marketing teammate: one-off emails and automatic email series.
// Pure functions shared by the server and the desk, so they're easy to test.
//
// Honest by design: Penny doesn't send emails or connect to an email tool yet. She writes them,
// checks them for things that often send emails to spam, and the owner pastes them into
// whatever they use (Mailchimp, Gmail and so on), which adds the unsubscribe link.
import type { BusinessFacts } from "./work";
import { EMAIL_GOALS, cleanText, type EmailGoal, type EmailResult, type EmailStep, type Tone } from "./roster";

/** Lengths Penny aims for. Phones show roughly the first 40 characters of a subject line. */
export const EMAIL_LIMITS = { subject: 50, phoneSubject: 40, preview: 90, words: 250 } as const;

/** The days each email in a series goes out, counted from what starts it. Empty for a one-off email. */
export const seriesDays = (goal: EmailGoal): number[] => EMAIL_GOALS.find((g) => g.value === goal)?.series ?? [];
export const isSeries = (goal: EmailGoal) => seriesDays(goal).length > 0;

/** What starts each series, for the owner's email tool. */
export const SERIES_TRIGGER: Partial<Record<EmailGoal, string>> = {
  welcome: "Starts when someone joins your mailing list.",
  thanks: "Starts after a customer visits or buys from you.",
  winback: "Starts when you haven't seen a customer for a while. 60 to 90 days suits most businesses.",
};

/** When to send, as plain advice (not a promise): the right time is whatever works for your own list. */
export const SEND_TIP: Record<EmailGoal, string> = {
  newsletter: "Send it at the same time each month, so people learn to expect it. A weekday morning is a good place to start.",
  offer: "Send it a few days before the offer ends, then once more the day before as a reminder to anyone who didn't open it.",
  event: "Send it two to three weeks before, then a short reminder two days before.",
  announcement: "Send it as soon as the news is ready, while it's still news.",
  welcome: "Turn it on once and it runs on its own. The first email goes out straight away, while they still remember signing up.",
  thanks: "The first email goes out the day after their visit, while it's fresh. Only send it to customers who agreed to hear from you.",
  winback: "Only send it to people who haven't opened your emails or visited for a while, and stop after the last email.",
};

/** Things that often push an email into spam or put people off. Plain checks, not a guarantee. */
const SPAMMY = /\b(act now|100% free|risk[- ]free|winner|you('ve| have) won|cash|click here|buy now|limited time only|urgent|guarantee(d)?|no obligation|free money|order now|congratulations|once in a lifetime|amazing deal)\b/i;
const CAPS = /\b[A-Z]{4,}\b/;
const GAP = /\[[^\]]{1,60}\]/;
const URL = /\bhttps?:\/\/[^\s<>"]+/;

export const words = (t: string) => (t.match(/\S+/g) ?? []).length;

export type EmailCheck = { id: string; label: string; ok: boolean; tip: string };

export function emailChecks(subject: string, preview: string, body: string): EmailCheck[] {
  const all = `${subject}\n${preview}\n${body}`;
  const capsWord = all.replace(/\bhttps?:\/\/\S+/g, "").match(CAPS)?.[0];
  const spam = all.match(SPAMMY)?.[0];
  const gap = all.match(GAP)?.[0];
  const n = words(body);
  return [
    { id: "subject", label: "Subject line fits on a phone", ok: subject.trim().length > 0 && subject.length <= EMAIL_LIMITS.subject, tip: `Keep it under ${EMAIL_LIMITS.subject} characters. Most phones cut it off after about ${EMAIL_LIMITS.phoneSubject}.` },
    { id: "preview", label: "Preview text adds something new", ok: preview.trim().length >= 15 && preview.trim().toLowerCase() !== subject.trim().toLowerCase(), tip: "The line people see after the subject. Use it to say a little more, not the same thing again." },
    { id: "spam", label: "No spammy words", ok: !spam, tip: spam ? `"${spam}" often sends emails to spam. Try saying it a different way.` : "Words like \"act now\" or \"you've won\" often send emails to spam." },
    { id: "caps", label: "No shouting in capitals", ok: !capsWord, tip: capsWord ? `"${capsWord}" is in capitals. It reads as shouting and can look like spam.` : "Words in capitals read as shouting and can look like spam." },
    { id: "bangs", label: "Easy on the exclamation marks", ok: (subject.match(/!/g) ?? []).length <= 1 && (body.match(/!/g) ?? []).length <= 3, tip: "One in the subject at most, and only a few in the email." },
    { id: "action", label: "One clear thing to do", ok: URL.test(body) || /\b(reply|call|book|pop in|visit|come)\b/i.test(body), tip: "Add a link or tell people exactly what to do next, like reply or book." },
    { id: "length", label: "Quick to read", ok: n > 0 && n <= EMAIL_LIMITS.words, tip: `It's ${n} words. Under ${EMAIL_LIMITS.words} words is quick to read on a phone.` },
    { id: "gaps", label: "Every [gap] is filled in", ok: !gap, tip: gap ? `Fill in ${gap} before you send it.` : "Penny leaves [gaps] where she doesn't know a detail." },
  ];
}

/* --------------------------------------------------------------- checking the AI's work */

const list = (v: unknown, max: number, n: number) => (Array.isArray(v) ? v : []).map((x) => cleanText(x, max)).filter(Boolean).slice(0, n);

function step(raw: unknown, day: number): EmailStep | null {
  const o = (raw ?? {}) as Record<string, unknown>;
  const body = cleanText(o.body, 5000);
  const subjects = list(o.subjects ?? (o.subject ? [o.subject] : []), 120, 4);
  return body && subjects.length ? { day, subjects, preview: cleanText(o.preview, 140), body } : null;
}

/** Checks what the AI wrote: one email, or every email in a series (null if anything is missing). */
export function checkEmailFor(raw: unknown, goal: EmailGoal): EmailResult | null {
  const days = seriesDays(goal);
  if (!days.length) {
    const one = step(raw, 0);
    return one ? { subjects: one.subjects, preview: one.preview, body: one.body, goal } : null;
  }
  const o = (raw ?? {}) as Record<string, unknown>;
  const emails = (Array.isArray(o.emails) ? o.emails : []).slice(0, days.length).map((e, i) => step(e, days[i]));
  if (emails.length < days.length || emails.some((e) => !e)) return null;
  const series = emails as EmailStep[];
  return { subjects: series[0].subjects, preview: series[0].preview, body: series[0].body, goal, series };
}

/* --------------------------------------------------------------- template drafts (no AI) */

export function draftSeries(f: BusinessFacts, goal: EmailGoal, details: string, tone: Tone): EmailResult {
  const days = seriesDays(goal);
  const d = details.trim();
  const hello = tone === "professional" ? "Hello," : "Hi there,";
  const sign = `\n\n${tone === "professional" ? "Kind regards" : "Speak soon"},\n${f.name}`;
  const link = (label: string) => (f.url ? `\n\n${label}: ${f.url}` : "");
  const services = f.services.slice(0, 3).join(", ").toLowerCase();
  const reach = f.phone ? `call us on ${f.phone}` : f.email ? `email us at ${f.email}` : "just reply to this email";
  const S: Record<string, [string[], string, string][]> = {
    welcome: [
      [[`Welcome to ${f.name}`, "Thanks for joining us", "You're on the list"], "Here's what to expect from us, and a little hello.",
        `${hello}\n\nThank you for joining the ${f.name} mailing list. We're really glad you're here.\n\n${f.description || f.tagline || `We'll keep you up to date with what's happening at ${f.name}.`}${d ? `\n\n${d}` : ""}\n\nWe'll only email when we've got something worth sharing. If you ever have a question, just reply to this email.${link("Have a look around")}${sign}`],
      [["What we do best", `The best of ${f.name}`, "A quick tour"], "The things our customers come back for.",
        `${hello}\n\nWe thought you might like to know a little more about what we do${services ? `: ${services}` : ""}.\n\nIf there's anything you'd like to ask, ${reach}. A real person will get back to you.${link("See everything we offer")}${sign}`],
      [["Ready when you are", "Any questions?", "Here when you need us"], "Whenever you're ready, we're here.",
        `${hello}\n\nJust a friendly note to say we're here whenever you need us.${d ? "" : "\n\n[Add a welcome offer here, if you have one.]"}\n\nThe easiest way to get started is to ${reach}.${link("Get started")}${sign}`],
    ],
    thanks: [
      [[`Thank you from ${f.name}`, "Thanks for coming in", "It was lovely to see you"], "A quick thank you from all of us.",
        `${hello}\n\nThank you for choosing ${f.name}. It really means a lot to a small business like ours.\n\nIf anything wasn't quite right, just reply to this email and we'll put it right.${sign}`],
      [["Could you help us out?", "Got a minute?", "How did we do?"], "One minute of your time would really help us.",
        `${hello}\n\nWe hope you're happy with everything. If you are, would you mind leaving us a quick review? It helps other people find us, and we read every single one.\n\n[Add the link to your Google reviews page here.]${sign}`],
      [["We'd love to see you again", "Time for your next visit?", `Missing ${f.name}?`], "Whenever you're ready, we're here.",
        `${hello}\n\nIt's been a little while since your visit, so we thought we'd say hello.${d ? `\n\n${d}` : ""}\n\nWhenever you're ready for your next one, ${reach}.${link("Book your next visit")}${sign}`],
    ],
    winback: [
      [["We've missed you", "It's been a while", `Hello from ${f.name}`], "A lot has happened since we last saw you.",
        `${hello}\n\nIt's been a while, and we've missed seeing you at ${f.name}.\n\n${d || "Here's what's new since your last visit: [add something new, like a service, product or opening hours]."}${link("See what's new")}${sign}`],
      [["A little something to welcome you back", "This one's for you", "Come back and see us"], "A thank you for being a customer.",
        `${hello}\n\nWe'd love to welcome you back, so here's a little something to say thank you: [add your welcome-back offer and when it ends].\n\nTo use it, ${reach}.${link("Claim it")}${sign}`],
      [["Should we stay in touch?", "Still want to hear from us?", "One last note from us"], "No hard feelings either way.",
        `${hello}\n\nWe don't want to fill your inbox with emails you don't want. If you'd still like to hear from us, you don't need to do anything.\n\nIf not, you can unsubscribe using the link at the bottom of this email. Thank you for being a customer.${sign}`],
    ],
  };
  const series = (S[goal] ?? S.welcome).map(([subjects, preview, body], i) => ({ day: days[i] ?? 0, subjects: subjects.map((x) => x.slice(0, 80)), preview, body }));
  return { subjects: series[0].subjects, preview: series[0].preview, body: series[0].body, goal, series };
}

/* --------------------------------------------------------------- exports */

/** The emails as a list: the series, or the one email. */
export const stepsOf = (r: EmailResult): EmailStep[] => r.series?.length ? r.series : [{ day: 0, subjects: r.subjects, preview: r.preview, body: r.body }];

const esc = (t: string) => t.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/** A simple, mobile-friendly HTML email to paste into an email tool. "Label: https://…" lines become a button. */
export function emailHtml(e: { subject: string; preview: string; body: string }, brand: { name: string; color: string }): string {
  const color = /^#[0-9a-f]{3,8}$/i.test(brand.color) ? brand.color : "#65a30d";
  const blocks = e.body.trim().split(/\n{2,}/).map((p) => {
    const btn = p.trim().match(/^([^\n:]{1,40}):\s*(https?:\/\/\S+)$/);
    if (btn) return `<p style="margin:24px 0"><a href="${esc(btn[2])}" style="display:inline-block;background:${color};color:#ffffff;text-decoration:none;font-weight:600;padding:12px 22px;border-radius:999px">${esc(btn[1])}</a></p>`;
    const html = esc(p).replace(/https?:\/\/[^\s<>&]+/g, (u) => `<a href="${u}" style="color:${color}">${u}</a>`).replace(/\n/g, "<br>");
    return `<p style="margin:0 0 16px">${html}</p>`;
  }).join("\n");
  return `<!doctype html>
<html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(e.subject)}</title></head>
<body style="margin:0;padding:0;background:#f4f4f5">
<div style="display:none;max-height:0;overflow:hidden;opacity:0">${esc(e.preview)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f4f4f5"><tr><td align="center" style="padding:24px 12px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border-radius:16px">
<tr><td style="padding:28px 28px 8px;font:600 18px/1.3 Arial,Helvetica,sans-serif;color:#18181b">${esc(brand.name)}</td></tr>
<tr><td style="padding:8px 28px 20px;font:16px/1.6 Arial,Helvetica,sans-serif;color:#27272a">
${blocks}
</td></tr></table>
</td></tr></table>
</body></html>`;
}

/** Everything as plain text, to keep or paste anywhere. */
export function emailText(r: EmailResult): string {
  const steps = stepsOf(r);
  return steps.map((s, i) => [
    steps.length > 1 ? `Email ${i + 1} of ${steps.length}, day ${s.day}` : "",
    `Subject: ${s.subjects[0] ?? ""}`,
    s.subjects.length > 1 ? `Other subject lines: ${s.subjects.slice(1).join(" / ")}` : "",
    s.preview ? `Preview text: ${s.preview}` : "",
    "",
    s.body,
  ].filter((x, k) => x || k === 4).join("\n")).join("\n\n----------\n\n");
}
