// What the AI employees know about a business, how their answers are checked, and the
// template drafts they write when live AI isn't switched on. Pure functions, so they're easy to test.
import { draftSeries, isSeries } from "./email";
import type { SiteDoc } from "@/lib/site/schema";
import type { CompetitorPage, CompetitorSignals } from "./competitors";
import {
  cleanText, SEO_DESC, SEO_TITLE,
  type CompetitorsResult, type EmailGoal, type EnquiryResult, type SocialResult, type EmailResult, type SeoResult, type Platform, type ReviewResult, type Tone,
} from "./roster";

export type PageFacts = { id: string; title: string; slug: string; seoTitle: string; seoDescription: string; summary: string };
export type BusinessFacts = {
  name: string; tagline: string; description: string; services: string[];
  email: string; phone: string; address: string; hours: string; url: string; pages: PageFacts[];
  /** Notes from the owner's business brain picked for this job (see lib/brain.ts). */
  brain?: string;
};

const s = (v: unknown) => (typeof v === "string" ? v.trim() : "");
const uniq = (a: string[]) => [...new Set(a.filter(Boolean))];

/** Pulls the facts the employees may use out of a website document. */
export function factsFromDoc(doc: SiteDoc, url = ""): BusinessFacts {
  const services: string[] = [];
  let email = s(doc.footer.email), phone = s(doc.footer.phone), address = s(doc.footer.address), hours = "";
  const pages: PageFacts[] = doc.pages.map((p) => {
    const bits: string[] = [];
    for (const sec of p.sections) {
      const o = sec.props as unknown as Record<string, unknown>;
      for (const k of ["heading", "subheading", "text"]) if (s(o[k])) bits.push(s(o[k]));
      if (sec.type === "features" && Array.isArray(o.items)) {
        for (const it of o.items as { title?: unknown; text?: unknown }[]) { if (s(it.title)) services.push(s(it.title)); }
      }
      if (sec.type === "contact") {
        email ||= s(o.email); phone ||= s(o.phone); address ||= s(o.address); hours ||= s(o.hours);
      }
    }
    return { id: p.id, title: s(p.title) || "Home", slug: p.slug, seoTitle: s(p.seo.title), seoDescription: s(p.seo.description), summary: bits.join(" · ").slice(0, 600) };
  });
  const home = doc.pages[0];
  const heroText = home?.sections.find((x) => x.type === "hero")?.props as unknown as Record<string, unknown> | undefined;
  return {
    name: s(doc.brand.name) || "our business",
    tagline: s(doc.brand.tagline),
    description: s(doc.seo.description) || s(heroText?.subheading) || s(doc.footer.text),
    services: uniq(services).slice(0, 12),
    email, phone, address, hours, url, pages,
  };
}

/** A compact, plain-text brief for the AI. */
export function briefText(f: BusinessFacts): string {
  return [
    `Business name: ${f.name}`,
    f.tagline && `Tagline: ${f.tagline}`,
    f.description && `About: ${f.description}`,
    f.services.length ? `Services or highlights: ${f.services.join("; ")}` : "",
    f.phone && `Phone: ${f.phone}`, f.email && `Email: ${f.email}`, f.address && `Address: ${f.address}`, f.hours && `Opening hours: ${f.hours}`,
    f.url && `Website: ${f.url}`,
    `Pages: ${f.pages.map((p) => p.title).join(", ")}`,
    f.brain ? `\nThe owner's business brain (notes the owner wrote about their business):\n<business_brain>\n${f.brain}\n</business_brain>` : "",
  ].filter(Boolean).join("\n");
}

const firstName = (name: string) => (name.trim().split(/\s+/)[0] || "").replace(/[^\p{L}'-]/gu, "") || "there";

/* ------------------------------------------------------------ validation */

export function checkEnquiry(raw: unknown): EnquiryResult | null {
  const o = (raw ?? {}) as Record<string, unknown>;
  const body = cleanText(o.body, 4000);
  return body ? { subject: cleanText(o.subject, 140) || "Thanks for getting in touch", body } : null;
}

export function checkReview(raw: unknown): ReviewResult | null {
  const reply = cleanText((raw as Record<string, unknown> | null)?.reply, 1500);
  return reply ? { reply } : null;
}

const PLATFORM_SET = new Set<Platform>(["instagram", "facebook", "linkedin"]);
export function checkSocial(raw: unknown): SocialResult | null {
  const list = Array.isArray((raw as Record<string, unknown> | null)?.posts) ? ((raw as Record<string, unknown>).posts as unknown[]) : [];
  const posts = list.flatMap((x) => {
    const o = (x ?? {}) as Record<string, unknown>;
    const platform = String(o.platform ?? "").toLowerCase() as Platform;
    const text = cleanText(o.text, 2200);
    if (!PLATFORM_SET.has(platform) || !text) return [];
    const hashtags = (Array.isArray(o.hashtags) ? o.hashtags : [])
      .map((h) => cleanText(h, 40).replace(/^#*/, "").replace(/[^\p{L}\p{N}_]/gu, ""))
      .filter(Boolean).slice(0, 8);
    return [{ platform, text, hashtags, photo: cleanText(o.photo, 200) }];
  }).slice(0, 12);
  return posts.length ? { posts } : null;
}

export function checkEmail(raw: unknown): EmailResult | null {
  const o = (raw ?? {}) as Record<string, unknown>;
  const body = cleanText(o.body, 5000);
  const subjects = (Array.isArray(o.subjects) ? o.subjects : []).map((x) => cleanText(x, 120)).filter(Boolean).slice(0, 4);
  return body && subjects.length ? { subjects, preview: cleanText(o.preview, 140), body } : null;
}

/** Merges Ace's search suggestions with the real pages, so only pages that exist can be changed. */
export function checkSeo(raw: unknown, f: BusinessFacts): SeoResult | null {
  const o = (raw ?? {}) as Record<string, unknown>;
  const byId = new Map(f.pages.map((p) => [p.id, p]));
  const pages = (Array.isArray(o.pages) ? o.pages : []).flatMap((x) => {
    const r = (x ?? {}) as Record<string, unknown>;
    const p = byId.get(String(r.pageId ?? ""));
    const title = cleanText(r.title, 70), description = cleanText(r.description, 170);
    if (!p || !title || !description) return [];
    byId.delete(p.id);
    return [{ pageId: p.id, page: p.title, oldTitle: p.seoTitle, title, oldDescription: p.seoDescription, description }];
  });
  if (!pages.length) return null;
  const tips = (Array.isArray(o.tips) ? o.tips : []).map((t) => cleanText(t, 240)).filter(Boolean).slice(0, 5);
  return { checks: seoChecks(f), pages, tips };
}

/* -------------------------------------------------------------- Google checks */

export function seoChecks(f: BusinessFacts): SeoResult["checks"] {
  const titles = f.pages.map((p) => p.seoTitle);
  const descs = f.pages.map((p) => p.seoDescription);
  const fits = (v: string, r: { min: number; max: number }) => v.length >= r.min && v.length <= r.max;
  return [
    { label: "Every page has its own title", ok: titles.every(Boolean) && new Set(titles).size === titles.length },
    { label: "Titles are a good length (30 to 60 characters)", ok: titles.every((t) => fits(t, SEO_TITLE)) },
    { label: "Every page has a description", ok: descs.every(Boolean) },
    { label: "Descriptions are a good length (110 to 160 characters)", ok: descs.every((d) => fits(d, SEO_DESC)) },
    { label: "Titles include your business name", ok: titles.every((t) => t.toLowerCase().includes(f.name.toLowerCase())) },
    { label: "Contact details are on the website", ok: Boolean(f.phone || f.email) },
  ];
}

function fitTitle(lead: string, name: string): string {
  const suffix = ` | ${name}`;
  let t = lead && lead.toLowerCase() !== name.toLowerCase() ? `${lead}${suffix}` : name;
  if (t.length > SEO_TITLE.max) t = `${lead.slice(0, Math.max(10, SEO_TITLE.max - suffix.length - 1)).trim()}…${suffix}`.slice(0, 70);
  return t;
}

function fitDesc(parts: string[]): string {
  let d = "";
  for (const p of parts.map((x) => x.replace(/\s+/g, " ").trim()).filter(Boolean)) {
    const next = d ? `${d} ${/[.!?]$/.test(d) ? "" : ". "}${p}`.replace(/\s+\./g, ".").replace(/\s{2,}/g, " ") : p;
    if (next.length > SEO_DESC.max) continue;
    d = next;
  }
  if (!d) d = parts.join(" ").slice(0, SEO_DESC.max - 1).replace(/\s+\S*$/, "") + "…";
  return /[.!?…]$/.test(d) ? d : `${d}.`;
}

/* ------------------------------------------------------------ template drafts */

export function draftEnquiry(f: BusinessFacts, msg: { name: string; message: string }, tone: Tone): EnquiryResult {
  const m = msg.message.toLowerCase();
  const hi = tone === "professional" ? `Dear ${firstName(msg.name)},` : `Hi ${firstName(msg.name)},`;
  const intent =
    /price|cost|quote|how much|£|\$|€|rates?\b/.test(m) ? "Thanks for asking about prices. I'd be happy to put together a quote for you. Could you tell me a little more about what you need and when you'd like it done?"
    : /book|appointment|availab|slot|reserv|table|when can/.test(m) ? "We'd love to book you in. Could you let me know a couple of days and times that suit you, and I'll confirm the first one we have free?"
    : /open|hours|time/.test(m) && f.hours ? `Our opening hours are ${f.hours}. Do let me know if there's anything else I can help with.`
    : /where|address|park|find you/.test(m) && f.address ? `You'll find us at ${f.address}. Let me know if you'd like any directions.`
    : "I've read your message and I'm happy to help. Could you share any extra details so I can give you the best answer?";
  const reach = [f.phone && `call us on ${f.phone}`, f.email && `email ${f.email}`].filter(Boolean).join(" or ");
  const lines = tone === "brief"
    ? [hi, "", `Thanks for your message. ${intent}`, "", "Best wishes,", f.name]
    : [hi, "", `Thank you for getting in touch with ${f.name}.`, "", intent, ...(reach ? ["", `If it's easier, you can also ${reach}.`] : []), "",
      tone === "professional" ? "Kind regards," : "Speak soon,", f.name];
  return { subject: `Re: your enquiry to ${f.name}`, body: lines.join("\n") };
}

export function draftReview(f: BusinessFacts, r: { name: string; rating: number; body: string }, tone: Tone): ReviewResult {
  const who = firstName(r.name);
  const contact = f.email ? `email us at ${f.email}` : f.phone ? `call us on ${f.phone}` : "get in touch with us directly";
  let reply: string;
  if (r.rating >= 4) {
    reply = tone === "brief"
      ? `Thank you, ${who}. We really appreciate it and look forward to seeing you again.`
      : `Thank you so much, ${who}. It means a lot that you took the time to share this, and we're so glad you had a great experience with ${f.name}. We look forward to seeing you again soon.`;
  } else if (r.rating === 3) {
    reply = `Thank you for your honest feedback, ${who}. We're glad parts of your visit went well, and we'd love to hear how we could make it even better next time. Please ${contact} if you'd like to tell us more.`;
  } else {
    reply = `${who}, thank you for letting us know, and I'm sorry we didn't get it right this time. We take feedback like this seriously and would really like to put things right. Please ${contact} so we can talk it through.`;
  }
  return { reply };
}

const TAGS: Record<Platform, number> = { instagram: 6, facebook: 2, linkedin: 3 };
const tagify = (v: string) => v.replace(/[^\p{L}\p{N}]+/gu, " ").trim().split(" ").map((w) => w[0]?.toUpperCase() + w.slice(1)).join("");

export function draftSocial(f: BusinessFacts, topic: string, platforms: Platform[], count: number): SocialResult {
  const items = uniq([topic, ...f.services]).filter(Boolean);
  const pool = items.length ? items : [f.tagline || f.name];
  const link = f.url ? `\n\n${f.url}` : "";
  const shapes = [
    (x: string) => `✨ ${x.charAt(0).toUpperCase()}${x.slice(1)} at ${f.name}\n\n${f.tagline || f.description}\n\nSend us a message to find out more.`,
    (x: string) => `Three reasons people love our ${x.toLowerCase()}:\n\n1. It's done properly\n2. It's made for you\n3. It's easy to book\n\nWant to see for yourself?`,
    (x: string) => `Behind the scenes at ${f.name}: here's a little look at how we do ${x.toLowerCase()}.`,
    (x: string) => `Thinking about ${x.toLowerCase()}? Send us a message and we'll help you get started.`,
  ];
  const photos = ["A bright, close-up photo of your work", "A short video behind the scenes", "A photo of you or your team at work", "A happy customer (with their permission)"];
  const posts: SocialResult["posts"] = [];
  for (let i = 0; i < count; i++) {
    for (const [pi, platform] of platforms.entries()) {
      // Each platform gets a different angle, so the posts don't repeat across apps.
      const k = i * platforms.length + pi;
      const x = pool[k % pool.length];
      let text = shapes[k % shapes.length](x);
      if (platform === "instagram") text += `\n\nLink in bio ✨`;
      else text += link;
      const hashtags = uniq([tagify(f.name), tagify(x), "SmallBusiness", "ShopLocal", "SupportLocal", "Local"]).slice(0, TAGS[platform]);
      posts.push({ platform, text, hashtags, photo: photos[k % photos.length] });
    }
  }
  return { posts };
}

export function draftSeo(f: BusinessFacts): SeoResult {
  const pages = f.pages.map((p, i) => {
    const extra = f.tagline || f.services[0] || "";
    // Short subpage titles ("About | Name") get a few words about the business so they reach a useful length.
    const lead = i === 0 ? (f.tagline || f.services.slice(0, 2).join(" and ")) : `${p.title} | ${f.name}`.length < SEO_TITLE.min && extra ? `${p.title}: ${extra}` : p.title;
    const title = fitTitle(lead, f.name);
    const where = f.address ? ` in ${f.address.split(",").slice(-2, -1)[0]?.trim() || f.address.split(",")[0]}` : "";
    const description = i === 0
      ? fitDesc([f.description || `${f.name}${where}`, f.services.length ? `${f.services.slice(0, 3).join(", ")}` : "", "Get in touch today"])
      : fitDesc(uniq([...p.summary.split(" · ").slice(0, 4), f.description, `Find out more at ${f.name}${where}`]));
    return { pageId: p.id, page: p.title, oldTitle: p.seoTitle, title, oldDescription: p.seoDescription, description };
  });
  const tips = [
    !f.phone && !f.email ? "Add a phone number or email so people can reach you straight from Google." : "",
    !f.address ? "If customers visit you, add your address so you can show up in local searches." : "",
    "Ask happy customers for reviews. They help people choose you.",
    "Share your website address on your social profiles and Google Business Profile.",
  ].filter(Boolean);
  return { checks: seoChecks(f), pages, tips };
}

export function draftEmail(f: BusinessFacts, goal: EmailGoal, details: string, tone: Tone): EmailResult {
  if (isSeries(goal)) return draftSeries(f, goal, details, tone);
  const d = details.trim();
  const cta = f.url ? `\n\n${goal === "event" ? "Save your place" : goal === "offer" ? "Claim the offer" : "Visit our website"}: ${f.url}` : "";
  const hello = tone === "professional" ? "Hello," : "Hi there,";
  const sign = `\n\n${tone === "professional" ? "Kind regards" : "Speak soon"},\n${f.name}`;
  const what = d || (goal === "newsletter" ? `what's been happening at ${f.name}` : f.services[0] || f.name);
  const T: Partial<Record<EmailGoal, EmailResult>> = {
    newsletter: {
      subjects: [`What's new at ${f.name}`, `A quick hello from ${f.name}`, "This month, in a nutshell"],
      preview: `News, ideas and a little something from ${f.name}.`,
      body: `${hello}\n\nHere's a quick update from all of us at ${f.name}.\n\n${d || "We've been busy behind the scenes, and we wanted to share a few things with you."}${f.services.length ? `\n\nAs always, we're here for ${f.services.slice(0, 3).join(", ").toLowerCase()}.` : ""}${cta}${sign}`,
    },
    offer: {
      subjects: [`A little something for you from ${f.name}`, "Your offer is inside", "Just for our subscribers"],
      preview: "An offer we're only sharing by email.",
      body: `${hello}\n\nAs a thank you for being on our list, we've got something special for you: ${what}.\n\nIt won't be around forever, so make the most of it while you can.${cta}${sign}`,
    },
    event: {
      subjects: [`You're invited: ${what}`.slice(0, 80), `Join us at ${f.name}`, "Save the date"],
      preview: "We'd love to see you there.",
      body: `${hello}\n\nWe'd love you to join us: ${what}.\n\nBring a friend, and let us know you're coming so we can save you a place.${cta}${sign}`,
    },
    announcement: {
      subjects: [`Big news from ${f.name}`, "We've got something to tell you", "It's finally here"],
      preview: `Some exciting news from ${f.name}.`,
      body: `${hello}\n\nWe've got some exciting news to share: ${what}.\n\nThank you for being part of our story. We can't wait for you to see it.${cta}${sign}`,
    },
  };
  return { ...(T[goal] ?? T.newsletter!), goal };
}

/* -------------------------------------------------------------- Competitors */

/** What a page says about itself, worked out from its text alone. */
export function readSignals(text: string, html = ""): CompetitorSignals {
  const prices = [...new Set((text.match(/(?:£|\$|€)\s?\d{1,4}(?:[.,]\d{2})?/g) ?? []).map((p) => p.replace(/\s/g, "")))].slice(0, 6);
  return {
    prices,
    booking: /\b(book (now|online|a|an|your)|booking|appointments?|reserve|reservation)\b/i.test(text),
    reviews: /\b(reviews?|testimonials?|rated|trustpilot|what our (clients|customers) say)\b|★/i.test(text),
    offers: /\b(\d{1,2}% off|discount|special offer|introductory offer|free (consultation|quote|trial))\b/i.test(text),
    hours: /\b(opening (hours|times)|mon(day)?\s*[-–to]+\s*(fri|sat|sun))/i.test(text),
    phone: /href=["']tel:/i.test(html) || /(\+44\s?\d{3,4}|\(?0\d{3,4}\)?)[\s-]?\d{3}[\s-]?\d{3,4}/.test(text),
    email: /href=["']mailto:/i.test(html) || /[\w.+-]+@[\w-]+\.[\w.-]+/.test(text),
  };
}

/** The same signals for the owner's own website. */
export function ownSignals(f: BusinessFacts): CompetitorSignals {
  const sig = readSignals([f.description, f.services.join(" "), ...f.pages.map((p) => `${p.title} ${p.summary}`)].join(" "));
  return { ...sig, hours: sig.hours || !!f.hours, phone: sig.phone || !!f.phone, email: sig.email || !!f.email };
}

/** Keeps only competitors that were really read, in the order they were given. */
export function checkCompetitors(raw: unknown, pages: CompetitorPage[]): CompetitorsResult | null {
  const o = (raw ?? {}) as Record<string, unknown>;
  const list = (v: unknown, n: number, max = 200) => (Array.isArray(v) ? v : []).map((x) => cleanText(x, max)).filter(Boolean).slice(0, n);
  const given = Array.isArray(o.competitors) ? (o.competitors as Record<string, unknown>[]) : [];
  const competitors = pages.map((p, i) => {
    // matched by address; by position only when the answer left the address out
    const c = given.find((g) => s(g?.url).replace(/\/$/, "") === p.url.replace(/\/$/, "")) ?? (given[i] && !s(given[i].url) ? given[i] : {});
    return { name: cleanText(c.name, 60) || p.name, url: p.url, summary: cleanText(c.summary, 300), strengths: list(c.strengths, 4), gaps: list(c.gaps, 4) };
  }).filter((c) => c.summary || c.strengths.length || c.gaps.length);
  const standOut = list(o.standOut, 4, 260), ideas = list(o.ideas, 5, 260);
  return competitors.length && (standOut.length || ideas.length) ? { competitors, standOut, ideas } : null;
}

/** A plain comparison built from what each page shows, for when live AI isn't switched on. */
export function draftCompetitors(f: BusinessFacts, pages: CompetitorPage[]): CompetitorsResult {
  const mine = ownSignals(f);
  const competitors = pages.map((p) => {
    const g = p.signals, strengths: string[] = [], gaps: string[] = [];
    if (g.prices.length) strengths.push(`Shows prices up front (${g.prices.slice(0, 3).join(", ")})`); else gaps.push("No prices on the home page");
    if (g.booking) strengths.push("Makes it easy to book"); else gaps.push("No obvious way to book online");
    if (g.reviews) strengths.push("Shows reviews or testimonials"); else gaps.push("No reviews on the home page");
    if (g.offers) strengths.push("Promotes an offer to win new customers");
    if (g.hours) strengths.push("Lists opening hours");
    if (!g.phone && !g.email) gaps.push("Hard to find a phone number or email");
    return { name: p.name, url: p.url, summary: p.description || p.title || `${p.name}'s website`, strengths: strengths.slice(0, 4), gaps: gaps.slice(0, 3) };
  });
  const n = pages.length, count = (k: keyof Omit<CompetitorSignals, "prices">) => pages.filter((p) => p.signals[k]).length;
  const withPrices = pages.filter((p) => p.signals.prices.length).length;
  const standOut: string[] = [], ideas: string[] = [];
  if (withPrices && !mine.prices.length) standOut.push(`${withPrices} of ${n} show prices and you don't yet. Adding yours could win people who are comparing.`);
  if (!withPrices && n) standOut.push("None of them show prices on their home page. Showing yours would make you the easy choice for people comparing.");
  if (count("reviews") < n) standOut.push(mine.reviews ? "You show reviews and not all of them do. Keep them near the top of your page." : `${n - count("reviews")} of ${n} don't show reviews either. Adding a few happy customers would set you apart.`);
  if (count("booking") < n && !mine.booking) standOut.push("Not all of them make booking easy. A clear \"Book now\" button would put you ahead.");
  if (count("offers")) ideas.push(`${count("offers")} of ${n} use an offer to win new customers. Consider a simple welcome offer of your own.`);
  if (f.services[0]) ideas.push(`Lead with what you're best at: put "${f.services[0]}" in your home page heading.`);
  ideas.push("Ask your three happiest customers for a review this week.");
  if (!mine.hours) ideas.push("Add your opening hours, so people know when they can reach you.");
  return { competitors, standOut: standOut.length ? standOut.slice(0, 4) : ["Your website covers the same basics as theirs. Make your home page say clearly why people should choose you."], ideas: ideas.slice(0, 4) };
}
