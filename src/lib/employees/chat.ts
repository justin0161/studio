import type { MadePost } from "@/lib/social/maker";
// Chatting with the AI team: who can do what, the quick replies shown under each chat, and
// how a plain message is understood when live AI isn't available. Pure, shared by the
// server and the browser.
import { mediaAsk } from "@/lib/site/media-place";
import { BRAIN_ON, TEAM_ON } from "@/lib/features";
import { CASPA, EXTRA, TEAM, type AdChannel, type EmailGoal, type EmployeeId, type MemberId } from "./roster";

export type ChatRole = "user" | "employee";
export type ChatLink = { label: string; href: string };
export type ChatCard =
  | { type: "work"; employee: EmployeeId; workId: string | null; result: unknown; live: boolean; to?: string; reviewId?: string }
  | { type: "plan"; workId: string | null; title: string; summary: string; count: number; formats: Record<string, number>; live: boolean }
  | { type: "links"; links: ChatLink[] }
  | { type: "upgrade" }
  /** Maxxe building a website in the chat: "pending" until the chat starts the build, then "done" with the new website. */
  | { type: "name"; prompt: string }
  | { type: "build"; prompt: string; theme?: string; state: "pending" | "building" | "done" | "failed"; siteId?: string; name?: string; slug?: string; error?: string }
  /** The website, live in the chat. After a change it lists what changed, with one tap to undo. */
  | { type: "site"; siteId: string; name: string; slug: string; changes?: string[]; undo?: string | null; undone?: boolean; rev?: number }
  /** Themes to try, in a row the owner can swipe. */
  | { type: "themes"; themes: { id: string; name: string; style: string }[]; hasSite: boolean }
  /** A social media post Ziggy designed, at the platform's exact size. */
  | { type: "social"; post: MadePost };
export type ChatMessage = { id: string; member: MemberId; role: ChatRole; body: string; card: ChatCard | null; created_at: string };

export const CHAT_MEMBERS: MemberId[] = ["caspa", ...TEAM.map((m) => m.id), ...EXTRA.map((m) => m.id)];
export const isChatMember = (v: unknown): v is MemberId => typeof v === "string" && (CHAT_MEMBERS as string[]).includes(v);
export const memberOf = (id: MemberId) => (id === "caspa" ? CASPA : [...TEAM, ...EXTRA].find((m) => m.id === id)!);

/* ------------------------------------------------------------------ what each teammate does */

export type ChatAction =
  | { kind: "enquiry"; message?: string; leadId?: string }
  | { kind: "review"; message?: string; reviewId?: string }
  | { kind: "social"; days: 1 | 7; topic: string }
  | { kind: "email"; goal: EmailGoal; details: string }
  | { kind: "seo" }
  | { kind: "competitors"; urls: string[] }
  | { kind: "reception"; message?: string }
  | { kind: "ads"; channels: AdChannel[]; promote: string }
  | { kind: "workflows" }
  | { kind: "website"; want: WebsiteWant; ask: string }
  | { kind: "status" };

/** What Maxxe can help with on your website. */
export const WEBSITE_WANTS = ["create", "edit", "publish", "look", "apps", "domain", "connect", "visits", "show"] as const;
export type WebsiteWant = (typeof WEBSITE_WANTS)[number];
export const isWebsiteWant = (v: unknown): v is WebsiteWant => typeof v === "string" && (WEBSITE_WANTS as readonly string[]).includes(v);
export type ActionKind = ChatAction["kind"];

/** Whose job each thing is. Morgan, the manager, can ask anyone. */
export const OWNER: Record<ActionKind, MemberId> = {
  enquiry: "pip", review: "millie", social: "ziggy", email: "penny", seo: "ace", competitors: "ace", reception: "dot", ads: "ace", workflows: "bruno", website: "maxxe", status: "bruno",
};
export const canDo = (member: MemberId, kind: ActionKind) => member === "caspa" || OWNER[kind] === member;

/** The quick replies under each chat: things that work with one tap. */
/** The first quick reply in Maxxe's chat: it starts the request in the box for the owner to finish. */
export const NEW_SITE_CHIP = "Create a new website";
export const NEW_SITE_START = "Make me a new website for ";

export const CHIPS: Record<MemberId, string[]> = {
  caspa: [...(BRAIN_ON ? ["What do you know about my business?"] : []), "What needs me today?", "How do I publish my website?", "Make my social media week"],
  pip: ["Reply to my latest enquiry", "What can you do?"],
  bruno: ["What needs me today?", "Set up a workflow"],
  millie: ["Reply to my latest review", "What can you do?"],
  ziggy: ["Make my social media week", "Write one post about our best seller", "What can you do?"],
  dot: ["Draft my missed-call text", "What can you do?"],
  ace: ["Check my website in Google", "Compare me with a competitor", "Make a Google ad", "Make Facebook and Google ads"],
  quinn: ["Send a quote", "Show my quotes", "How do deposits work?"],
  poppy: ["Make me a popup", "Which popup gets the most leads?", "What can you do?"],
  scout: ["What should I do first to get more customers?", "Check my website's marketing", "Compare me with a competitor"],
  penny: ["Write a newsletter email", "Write an email about a special offer", "Set up a welcome email series", "Win back old customers"],
  // Without the team, Maxxe's chat is Home, so its quick replies cover the whole dashboard.
  maxxe: TEAM_ON
    ? [NEW_SITE_CHIP, "Change my website's headline", "Try a new look", "Add a booking form"]
    : [NEW_SITE_CHIP, "Show me some themes", "Show me my website", "Change my website's headline", "Make it look more premium", "Put my website online", "Show my enquiries"],
};

/** What each teammate says when you open their chat for the first time. */
export const INTRO: Record<MemberId, string> = {
  caspa: BRAIN_ON
    ? "Hi, I'm Morgan, your manager. Ask me anything about Maxxe or your business, or tell me what you need and I'll get the right person on it. I'm also your business brain: start a message with \"Remember that\" and I'll keep it, so the whole team knows it from now on."
    : "Hi, I'm Morgan, your manager. Ask me anything about Maxxe or your business, or tell me what you need and I'll get the right person on it.",
  pip: "Hi! I'm Pip. I write replies to the enquiries that come in through your website. Ask me to reply to your latest one, or paste a customer's message.",
  bruno: "Hello, Bruno here. I keep things organised: your workflows, follow-ups and reminders. Ask me what needs you today.",
  millie: "Hello, I'm Millie. I write thoughtful replies to your reviews. Ask me to reply to your latest one, or paste a review.",
  ziggy: "Hey, I'm Ziggy! I make your social media: a whole week of posts, carousels and short videos, in your brand. What shall we shout about?",
  dot: "Hi, I'm Dot, your receptionist! Paste a customer's text and I'll draft a quick reply, ask the right questions and sum up the job. Nothing goes to a customer until you approve it.",
  ace: "Ace here, your marketing guy! I check how your website looks in Google, compare you with your competitors and write your Google, Facebook and Instagram ads. Tell me what you want more of and I'll get you found.",
  quinn: "Hi, I'm Quinn. I send your quotes and take the deposit.",
  poppy: "Hi, I'm Poppy! I make friendly popups for your website that turn visitors into leads. Shall I make you one?",
  scout: "Hi, I'm Scout, your marketing expert. Ask me anything about getting more customers and I'll answer for your business, not everyone's.",
  penny: "Hi, I'm Penny! I write your emails: newsletters, offers and invites, plus automatic series that welcome new subscribers, thank customers after a visit and win back the ones you haven't seen for a while. What shall we send?",
  maxxe: "Hi, I'm Maxxe! I create your website. Tell me about your business to start, or ask me any time to make an edit." + (TEAM_ON ? "" : " I can take you to your enquiries or visitors too."),
};

/** What each teammate can do, said in their own words. */
export const CAN_DO: Record<MemberId, string> = {
  caspa: BRAIN_ON
    ? "I can get Pip to reply to enquiries, Millie to answer reviews, Ziggy to make your social media, Penny to write your emails, Dot to text back missed calls, Ace to look after your marketing: checking your website in Google, looking at your competitors and writing your Facebook and Google ads, and Maxxe to build and change your website. Just tell me what you need. To teach the team something, start with \"Remember that\"."
    : "I can get Pip to reply to enquiries, Millie to answer reviews, Ziggy to make your social media, Penny to write your emails, Dot to text back missed calls, Ace to look after your marketing: checking your website in Google, looking at your competitors and writing your Facebook and Google ads, and Maxxe to build and change your website. Just tell me what you need.",
  pip: "I reply to enquiries. Say \"reply to my latest enquiry\", or write \"reply to this:\" and paste the customer's message.",
  bruno: "I can tell you what needs you today and help you set up workflows, so follow-ups and reminders happen on their own.",
  millie: "I reply to reviews. Say \"reply to my latest review\", or write \"reply to this:\" and paste the review.",
  ziggy: "I can make a whole week of social media, or one post about anything you like. For emails, chat to Penny.",
  dot: "I draft text replies to missed calls and customer messages. Say \"draft my missed-call text\", or write \"text back:\" and paste what the customer sent. Phone lines aren't connected yet, so you send the replies yourself for now.",
  ace: "I check your website for Google and write better titles and descriptions (say \"check my website\"), compare you with up to three competitors (send me their website addresses), and write paid ads: three Facebook and Instagram ads and a Google search ad with keywords, plus who to show them to and how to split your budget. Say \"make Facebook and Google ads\", or \"make a Google ad for\" and what you want to promote. I don't connect to your ad accounts yet, so you copy the ads in.",
  maxxe: "I create your website and make any edit you ask for, like \"change the headline to Fresh bread every morning\". One tap undoes it. I can also show you themes, publish your website and help with your web address.",
  quinn: "I send quotes by WhatsApp, text or email. Customers accept in one tap and pay the deposit.",
  poppy: "I make popups: a welcome offer, a call-back, a free quote or your email list. I show them at the right moment, never more than once a visit, and every answer goes to your Enquiries.",
  scout: "Ask me any marketing question. I know your website, so my advice is made for you. Send me a competitor's web address and I'll compare you with them.",
  penny: "I write emails: a newsletter, an offer, an event invite or big news. I also write automatic series: a welcome series for new subscribers, an after-visit series that thanks customers and asks for a review, and a win-back series. Say \"write a newsletter about\" and your news. I don't send emails yet, so you paste them into your email tool.",
};

/* ------------------------------------------------------------------ understanding a message (no AI) */

const URL_RE = /\b(?:https?:\/\/)?(?:[a-z0-9-]+\.)+[a-z]{2,}(?:\/[^\s,]*)?/gi;
export function findUrls(text: string): string[] {
  const noEmails = text.replace(/\S+@\S+/g, " ");
  return [...new Set((noEmails.match(URL_RE) ?? []).filter((u) => /\.[a-z]{2,}/i.test(u)))].slice(0, 3);
}

/** Text after "reply to this:" (or any colon), when it's long enough to be a pasted message. */
export function pasted(text: string): string | undefined {
  const i = text.indexOf(":");
  if (i < 0) return undefined;
  const rest = text.slice(i + 1).trim().replace(/^["“']|["”']$/g, "");
  return rest.length >= 20 ? rest.slice(0, 3000) : undefined;
}

/** "What do you know about my business?": Morgan answers from the business brain. */
export function isBrainQuestion(text: string) {
  return /\bwhat (do|did) you (know|remember)\b|\bwhat have you (learn(ed|t)|remembered)\b|\bwhat'?s in (my|your|the) (business )?brain\b/i.test(text);
}

export type Intent = ChatAction | { kind: "hello" } | { kind: "help" } | null;

export function detectIntent(raw: string): Intent {
  const text = raw.trim();
  const t = text.toLowerCase();
  if (!t) return null;
  if (/^(hi|hey|hello|hiya|yo|morning|good (morning|afternoon|evening)|afternoon|evening)\b[!. ]*$/.test(t)) return { kind: "hello" };
  if (/\b(what can you do|what do you do|help me|how do you work|what are you for)\b/.test(t)) return { kind: "help" };
  // A photo from the Media suite and where it goes ("use … as my banner"): a website change, whatever words its address has in it.
  if (mediaAsk(text)) return { kind: "website", want: "edit", ask: text.slice(0, 1500) };
  if (/\b(competitor|competition|rival|other businesses)\b/.test(t)) return { kind: "competitors", urls: findUrls(text) };
  if (/\b(ads?|adverts?|advertis\w*|ppc|pay per click|paid (search|social)|boost(ed)? post)\b/.test(t)) {
    const google = /\bgoogle\b/.test(t), meta = /\b(facebook|instagram|meta|insta)\b/.test(t);
    return { kind: "ads", channels: google === meta ? ["meta", "google"] : google ? ["google"] : ["meta"], promote: adTopic(text) };
  }
  if (/\b(welcome (series|emails?)|win[- ]?back|after[- ]visit|thank[- ]you emails?|emails? (series|sequence)|drip (campaign|emails?))\b/.test(t)) {
    const goal: EmailGoal = /\bwin[- ]?back|lapsed|haven'?t (seen|been)/.test(t) ? "winback" : /\b(after[- ]visit|thank[- ]you)/.test(t) ? "thanks" : "welcome";
    return { kind: "email", goal, details: text.slice(0, 1500) };
  }
  if (/\b(missed call|missed-call|text ?back|text message|sms|whatsapp|voicemail|receptionist)\b/.test(t)) return { kind: "reception", message: pasted(text) };
  if (/\breview/.test(t)) return { kind: "review", message: pasted(text) };
  if (/\b(enquir|inquir|lead|customer message|reply to (this|them|the customer))/.test(t)) return { kind: "enquiry", message: pasted(text) };
  const web = websiteWant(t);
  if (web) return { kind: "website", want: web, ask: text.slice(0, 1500) };
  if (/\b(seo|google|search|rank|ranking|titles?|meta)\b/.test(t)) return { kind: "seo" };
  if (/\b(workflow|automat|follow-?ups?|reminders?)\b/.test(t)) return { kind: "workflows" };
  if (/\b(needs? me|to ?do|on my list|waiting|catch me up|what'?s new|today)\b/.test(t) && !/\b(post|email)\b/.test(t)) return { kind: "status" };
  if (/\b(email|newsletter|mailing)\b/.test(t)) {
    const goal: EmailGoal = /\b(win (them |customers |people )?back|old customers|lapsed)\b/.test(t) ? "winback" : /\b(offer|discount|sale|deal|% ?off|promo)/.test(t) ? "offer" : /\b(event|open day|party|workshop|evening|launch night)\b/.test(t) ? "event" : /\b(news|announce|moved|moving|new (shop|menu|service|opening)|opening)\b/.test(t) ? "announcement" : "newsletter";
    return { kind: "email", goal, details: text.slice(0, 1500) };
  }
  if (/\b(post|posts|social|instagram|insta|facebook|tiktok|linkedin|reel|reels|carousel|story|stories|content|caption|hashtag)/.test(t)) {
    const one = /\b(one|a single|1|a)\s+(post|reel|carousel|story)\b/.test(t) && !/\bweek\b/.test(t);
    return { kind: "social", days: one ? 1 : 7, topic: socialTopic(text) };
  }
  return null;
}

/** Is this a job for Maxxe? Google, social media and email jobs belong to Ace, Ziggy and Penny. */
export function websiteWant(t: string): WebsiteWant | null {
  const site = /\b(web ?sites?|site|web ?page|home ?page|landing page)\b/.test(t);
  if (/\b(make|build|create|design|start|set up|need|want)\b.{0,20}\b(a|an|new|another|second)\s+(new\s+)?(web ?site|site|web ?page|landing page)\b/.test(t)) return "create";
  if (/\b(connect|link|use|bring)\b.*\b(existing|other|old|current|wordpress|wix|squarespace|shopify)\b.*\b(web ?site|site)\b|\balready have a (web ?site|site)\b/.test(t)) return "connect";
  if (/\b(google|seo|search|rank|ranking)\b/.test(t)) return null;
  if (/\b(posts?|social|instagram|facebook|tiktok|emails?|newsletter|ads?|adverts?|reviews?|enquir\w*|competitors?)\b/.test(t) && !site) return null;
  if (/\b(show|see|view|preview|open|look at)\b.{0,12}\b(my|the|our)\s+(web ?site|site|home ?page)\b/.test(t) && !/\b(visitors|stats)\b/.test(t)) return "show";
  if (/\b(publish|go live|put (it|my (web ?)?site|my website) (live|online)|make (it|my (web ?)?site) live)\b/.test(t)) return "publish";
  if (/\b(domain|web address|custom address|my own address)\b/.test(t)) return "domain";
  if (/\b(visitors|analytics|traffic|how many (people|visits|views)|page views)\b/.test(t)) return "visits";
  if (/\b(themes?|templates?)\b|\b(new|fresh|different) (look|design|style)\b|\bredesign\b/.test(t)) return "look";
  if (/\b(booking (form|app|button|page|system)|add (a |an )?(app|apps|shop|online shop|gallery|blog|menu app|price list app|map|chat button))\b|\bapps?\b/.test(t)) return "apps";
  const verb = /\b(change|edit|update|rewrite|re-?word|fix|add|remove|delete|move|replace|swap|make|put|tweak|improve)\b/.test(t);
  const part = /\b(web ?site|site|page|headline|heading|title|section|photos?|images?|pictures?|text|wording|words|button|menu|footer|header|logo|hero|colou?rs?|fonts?|layout|testimonials?|prices|opening hours|contact (form|details)|faqs?|look|feel|style|design)\b/.test(t);
  return verb && part ? "edit" : null;
}

/** "Write one post about our new cakes" -> "our new cakes". */
export function socialTopic(text: string): string {
  const m = text.match(/\b(?:about|for|on|promoting|promote)\s+(.{3,})$/i);
  const topic = (m ? m[1] : "").replace(/[.!?]+$/, "").trim();
  return /^(my|our|the)?\s*(social media|socials|week|instagram|facebook|tiktok)( week)?$/i.test(topic) ? "" : topic.slice(0, 600);
}

/** "Make a Google ad for puppy trims" -> "puppy trims". */
export function adTopic(text: string): string {
  const m = text.match(/\b(?:for|about|promoting|promote|advertising)\s+(.{3,})$/i);
  const topic = (m ? m[1] : "").replace(/[.!?]+$/, "").trim();
  return /^(my|our|the)?\s*(business|website|company|shop)$/i.test(topic) ? "" : topic.slice(0, 200);
}

/** A short "what's waiting" summary, said by Morgan or Bruno. */
export function statusText(s: { enquiries: number; reviews: number; drafts: number; seoLeft: number | null }): string {
  const parts: string[] = [];
  if (s.drafts) parts.push(s.drafts === 1 ? "1 draft is ready for you to check" : `${s.drafts} drafts are ready for you to check`);
  if (s.enquiries) parts.push(s.enquiries === 1 ? "1 enquiry is waiting for a reply" : `${s.enquiries} enquiries are waiting for a reply`);
  if (s.reviews) parts.push(s.reviews === 1 ? "1 review needs an answer" : `${s.reviews} reviews need an answer`);
  if (s.seoLeft) parts.push(s.seoLeft === 1 ? "Ace found 1 thing to improve for Google" : `Ace found ${s.seoLeft} things to improve for Google`);
  if (!parts.length) return "You're all caught up. Nothing is waiting for you. Want Ziggy to make this week's social media?";
  return `Here's what's waiting: ${parts.join(", ")}.`;
}

/* ------------------------------------------------------------------ Maxxe, the one place to ask */

const go = (label: string, href: string): ChatCard => ({ type: "links", links: [{ label, href }] });

/**
 * Questions about the rest of the dashboard, answered with a link to the right page. Website changes
 * ("add a booking form", "change the headline") are left for Maxxe's website work.
 */
export function maxxeShortcut(raw: string, site: { id: string } | null): { body: string; card: ChatCard | null } | null {
  const t = raw.trim().toLowerCase();
  if (!t) return null;
  if (/\bblog\b/.test(t)) return { body: "Blogs aren't part of Maxxe right now. Your homepage and service pages are what Google finds, and I can make those better for you.", card: null };
  if (/\b(my websites|all (my )?websites|other websites?|switch (web ?site|site)|another website i (made|have))\b/.test(t)) return { body: "Here are all your websites. Open one to work on it.", card: go("My websites", "/app/sites") };
  if (websiteWant(t)) return null;
  if (/\b(enquir\w*|inquir\w*|messages?|leads?|contact form)\b/.test(t)) return { body: "Messages from your website's contact form are in Enquiries.", card: go("Open Enquiries", "/app/leads") };
  if (/\b(visitors?|visits|traffic|stats|statistics|analytics|how many people)\b/.test(t)) return { body: "Here's who visits your website and how they found it.", card: go("See visitors", "/app/analytics") };
  if (/\b(domain|web address|\.com|\.co\.uk|url)\b/.test(t)) return { body: "You can get your own web address, like yourname.com, or use one you already have.", card: go("Web address", site ? `/app/hosting/${site.id}` : "/app/sites") };
  if (/\b(plan|upgrade|billing|subscription|invoice|pay(ment)?)\b/.test(t)) return { body: "Your plan and billing are here.", card: go("Upgrade & plan", "/app/billing") };
  if (/\b(settings|account|password|profile|my email)\b/.test(t)) return { body: "Your account settings are here.", card: go("Account settings", "/app/settings") };
  if (/\b(notes?)\b/.test(t)) return { body: "Your notes are here.", card: go("My notes", "/app/notes") };
  if (/\b(reviews?)\b/.test(t)) return { body: "Millie, our reviews manager, collects reviews and shows them on your website.", card: go("Chat with Millie", "/app/staff/millie") };
  if (/\b(social|instagram|facebook|tiktok|linkedin|newsletter|emails?|ads?|adverts?|seo|google)\b/.test(t))
    return { body: "I can't do social media, email or ads yet. That's coming soon. For now I build and look after your websites: ask me for any change.", card: null };
  return null;
}

/** "Choose a name for me", "you pick", "skip": the owner leaves the name to Maxxe. */
export const NAME_SKIP = /\b(choose|pick|decide|make up|think of|come up with)\b.{0,20}\b(name|one|it|for me)\b|^(skip|you (pick|choose|decide)|no idea|not sure|don'?t know|surprise me|anything)\b/i;

/**
 * Reads a website name out of a reply to "What would you like to call it?" ("It's called Glow
 * Studio", "glow studio", "Call it Glow."). Null when it doesn't read like a name.
 */
export function nameFromReply(raw: string): string | null {
  let t = raw.trim().replace(/^["'“‘]|["'”’.!]+$/g, "").trim();
  t = t.replace(/^(it'?s|it is|its|call it|we'?re|we are|the name is|name is|name'?s|called|i'?d like|let'?s go with|go with)\s+(called\s+)?/i, "").replace(/^["'“‘]|["'”’.!]+$/g, "").trim();
  if (!t || t.length > 60 || t.split(/\s+/).length > 8 || /[?]/.test(t)) return null;
  return t.replace(/\b\w/g, (c) => c.toUpperCase());
}

/** Does a request for a website already say what it's called? */
export const hasName = (ask: string) => /\b(called|named)\s+\S/i.test(ask);
