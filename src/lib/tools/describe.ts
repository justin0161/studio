import { cap, pick, rng } from "./rand";

/**
 * Business descriptions in several lengths, built only from the facts the visitor types in.
 * Nothing is invented: no awards, years, reviews or claims they didn't give us.
 */

export type DescribeTone = "friendly" | "professional" | "premium";
export type DescribeInput = {
  name: string;
  what: string;
  place: string;
  services: string;
  audience: string;
  different: string;
  years: string;
  tone: DescribeTone;
  seed?: number;
};

export type Description = { id: string; label: string; hint: string; limit?: number; text: string };

const list = (items: string[]) => (items.length <= 1 ? items.join("") : `${items.slice(0, -1).join(", ")} and ${items[items.length - 1]}`);
const clean = (s: string) => s.trim().replace(/\s+/g, " ").replace(/[.!]+$/, "");
const lowerFirst = (s: string) => (/^[A-Z][a-z]/.test(s) ? s.charAt(0).toLowerCase() + s.slice(1) : s);
const sentence = (s: string) => { const t = clean(s); return t ? cap(t) + "." : ""; };
const article = (w: string) => (/^[aeiou]/i.test(w) ? "an" : "a");
const join = (...parts: string[]) => parts.filter(Boolean).join(" ").replace(/\s+/g, " ").trim();

function trimTo(text: string, max: number) {
  if (text.length <= max) return text;
  const cut = text.slice(0, max);
  const end = Math.max(cut.lastIndexOf(". "), cut.lastIndexOf("! "));
  return end > max * 0.5 ? cut.slice(0, end + 1) : cut.slice(0, cut.lastIndexOf(" ")).replace(/[,;:]$/, "") + "…";
}

export function describe(i: DescribeInput): Description[] {
  const r = rng(i.seed ?? 1);
  const name = clean(i.name) || "We";
  const what = lowerFirst(clean(i.what)) || "small business";
  const place = clean(i.place);
  const services = i.services.split(/[,\n;]+/).map((s) => lowerFirst(clean(s))).filter(Boolean).slice(0, 6);
  const audience = lowerFirst(clean(i.audience));
  const diff = lowerFirst(clean(i.different));
  const years = /^\d{1,3}$/.test(i.years.trim()) && Number(i.years) > 0 ? Number(i.years) : 0;
  const t = i.tone;
  const inPlace = place ? ` in ${place}` : "";
  const forWho = audience ? ` for ${audience}` : "";
  const isA = `${name} is ${article(what)} ${what}${inPlace}`;
  const yearsText = years ? `${years === 1 ? "a year" : `${years} years`}` : "";

  const close = pick(r, t === "premium"
    ? ["Get in touch to arrange a consultation.", "Enquire to begin.", "Contact us to start a conversation."]
    : t === "professional"
      ? ["Get in touch for a quote.", "Contact us to find out more.", "Call or message us to get started."]
      : ["Get in touch, we'd love to hear from you.", "Say hello and we'll get back to you soon.", "Drop us a message to get started."]);

  const servicesLine = services.length
    ? pick(r, [`We offer ${list(services)}.`, `Our services include ${list(services)}.`, `From ${services[0]}${services.length > 1 ? ` to ${services[services.length - 1]}` : ""}, we've got you covered.`])
    : "";
  const diffLine = diff ? pick(r, [`What makes us different: ${diff}.`, `${sentence(diff)}`, `We stand out because ${diff}.`]) : "";
  const yearsLine = years ? pick(r, [`We've been doing this for ${yearsText}.`, `With ${yearsText} of experience, we know what matters.`, `${cap(yearsText)} in, we still love what we do.`]) : "";
  const tonePromise = t === "premium"
    ? pick(r, ["Every detail is considered.", "We work with care, discretion and an eye for detail.", "Quality is never rushed."])
    : t === "professional"
      ? pick(r, ["We're reliable, clear about prices and easy to work with.", "You'll get clear communication and work done properly.", "We focus on quality, reliability and good value."])
      : pick(r, ["We're friendly, reliable and easy to talk to.", "We keep things simple, honest and friendly.", "You'll always get a warm welcome and an honest job."]);

  const oneLine = trimTo(join(`${cap(what)}${inPlace}${forWho}.`, diff ? sentence(diff) : ""), 110);
  const meta = trimTo(join(`${name}: ${what}${inPlace}${forWho}.`, services.length ? `${cap(list(services.slice(0, 3)))}.` : "", diff ? sentence(diff) : "", pick(r, ["Get in touch today.", "Contact us for a quote.", "Book today."])), 160);
  const bio = trimTo(join(`${cap(what)}${inPlace}`, services.length ? `· ${cap(list(services.slice(0, 2)))}` : "", diff ? `· ${cap(diff)}` : ""), 150);
  const about = join(
    `${isA}${forWho}.`,
    yearsLine,
    servicesLine,
    diffLine,
    tonePromise,
    close,
  );
  const google = trimTo(join(
    `${isA}${forWho}.`,
    servicesLine,
    diffLine,
    yearsLine,
    tonePromise,
    place ? `We serve ${place} and the surrounding area.` : "",
    close,
  ), 750);
  const pitch = join(
    pick(r, [`I run ${name === "We" ? "a business" : name},`, `${name === "We" ? "We're" : `${name} is`}`]) + ` ${article(what)} ${what}${inPlace}.`,
    audience ? pick(r, [`We help ${audience}`, `We work with ${audience}`]) + (services.length ? ` with ${list(services.slice(0, 3))}.` : ".") : servicesLine,
    diff ? `Unlike most, ${diff}.` : tonePromise,
  ).replace("I run We", "We are");

  return [
    { id: "one-line", label: "One-line description", hint: "For your homepage headline, flyers and email signatures.", limit: 110, text: oneLine },
    { id: "meta", label: "Search description", hint: "Your homepage meta description for Google (up to 160 characters).", limit: 160, text: meta },
    { id: "bio", label: "Social media bio", hint: "Fits Instagram's 150-character bio.", limit: 150, text: bio },
    { id: "about", label: "About us", hint: "For the About section of your website.", text: about },
    { id: "google", label: "Google Business Profile", hint: "Google allows up to 750 characters.", limit: 750, text: google },
    { id: "pitch", label: "Elevator pitch", hint: "What to say when someone asks what you do.", text: pitch },
  ];
}
