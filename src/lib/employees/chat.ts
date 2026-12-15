// Chatting with the AI team: who can do what, the quick replies shown under each chat, and
// how a plain message is understood when live AI isn't available. Pure, shared by the
// server and the browser.
import { CASPA, TEAM, type AdChannel, type EmailGoal, type EmployeeId, type MemberId } from "./roster";

export type ChatRole = "user" | "employee";
export type ChatLink = { label: string; href: string };
export type ChatCard =
  | { type: "work"; employee: EmployeeId; workId: string | null; result: unknown; live: boolean; to?: string; reviewId?: string }
  | { type: "plan"; workId: string | null; title: string; summary: string; count: number; formats: Record<string, number>; live: boolean }
  | { type: "links"; links: ChatLink[] }
  | { type: "upgrade" };
export type ChatMessage = { id: string; member: MemberId; role: ChatRole; body: string; card: ChatCard | null; created_at: string };

export const CHAT_MEMBERS: MemberId[] = ["caspa", ...TEAM.map((m) => m.id)];
export const isChatMember = (v: unknown): v is MemberId => typeof v === "string" && (CHAT_MEMBERS as string[]).includes(v);
export const memberOf = (id: MemberId) => (id === "caspa" ? CASPA : TEAM.find((m) => m.id === id)!);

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
  | { kind: "status" };
export type ActionKind = ChatAction["kind"];

/** Whose job each thing is. Ghozio, the manager, can ask anyone. */
export const OWNER: Record<ActionKind, MemberId> = {
  enquiry: "pip", review: "millie", social: "ziggy", email: "penny", seo: "dex", competitors: "scout", reception: "dot", ads: "ace", workflows: "bruno", status: "bruno",
};
export const canDo = (member: MemberId, kind: ActionKind) => member === "caspa" || OWNER[kind] === member;

/** The quick replies under each chat: things that work with one tap. */
export const CHIPS: Record<MemberId, string[]> = {
  caspa: ["What needs me today?", "Reply to my latest enquiry", "Make my social media week", "Check my website in Google"],
  pip: ["Reply to my latest enquiry", "What can you do?"],
  bruno: ["What needs me today?", "Set up a workflow"],
  millie: ["Reply to my latest review", "What can you do?"],
  dex: ["Check my website in Google", "What can you do?"],
  ziggy: ["Make my social media week", "Write one post about our best seller", "What can you do?"],
  scout: ["Compare me with a competitor", "What can you do?"],
  dot: ["Draft my missed-call text", "What can you do?"],
  ace: ["Make Facebook and Google ads", "Make a Google ad", "Make a Facebook ad"],
  penny: ["Write a newsletter email", "Write an email about a special offer", "Set up a welcome email series", "Win back old customers"],
};

/** What each teammate says when you open their chat for the first time. */
export const INTRO: Record<MemberId, string> = {
  caspa: "Hi, I'm Ghozio, your manager. Tell me what you need and I'll get the right person on it. You can also chat to anyone on the team directly.",
  pip: "Hi! I'm Pip. I write replies to the enquiries that come in through your website. Ask me to reply to your latest one, or paste a customer's message.",
  bruno: "Hello, Bruno here. I keep things organised: your workflows, follow-ups and reminders. Ask me what needs you today.",
  millie: "Hello, I'm Millie. I write thoughtful replies to your reviews. Ask me to reply to your latest one, or paste a review.",
  dex: "Hi, Dex here. I check how your website looks in Google and write better titles and descriptions. Ask me to check your website.",
  ziggy: "Hey, I'm Ziggy! I make your social media: a whole week of posts, carousels and short videos, in your brand. What shall we shout about?",
  scout: "Hi, I'm Scout. Send me a competitor's website or two and I'll show you how you compare and where you can stand out.",
  dot: "Hi, I'm Dot, your receptionist! Paste a customer's text and I'll draft a quick reply, ask the right questions and sum up the job. Nothing goes to a customer until you approve it.",
  ace: "Ace here! I write Facebook, Instagram and Google ads from your website, with the keywords, the audience and a budget plan. Tell me what you want more of, and I'll aim for the bullseye.",
  penny: "Hi, I'm Penny! I write your emails: newsletters, offers and invites, plus automatic series that welcome new subscribers, thank customers after a visit and win back the ones you haven't seen for a while. What shall we send?",
};

/** What each teammate can do, said in their own words. */
export const CAN_DO: Record<MemberId, string> = {
  caspa: "I can get Pip to reply to enquiries, Millie to answer reviews, Ziggy to make your social media, Penny to write your emails, Dex to check your website in Google, Scout to look at your competitors, Dot to text back missed calls, and Ace to write your Facebook and Google ads. Just tell me what you need. To teach the team something, start with \"Remember that\".",
  pip: "I reply to enquiries. Say \"reply to my latest enquiry\", or write \"reply to this:\" and paste the customer's message.",
  bruno: "I can tell you what needs you today and help you set up workflows, so follow-ups and reminders happen on their own.",
  millie: "I reply to reviews. Say \"reply to my latest review\", or write \"reply to this:\" and paste the review.",
  dex: "I check every page of your website for Google and write better titles and descriptions. Say \"check my website\".",
  ziggy: "I can make a whole week of social media, or one post about anything you like. For emails, chat to Penny.",
  scout: "Send me up to three competitors' website addresses and I'll compare them with yours.",
  dot: "I draft text replies to missed calls and customer messages. Say \"draft my missed-call text\", or write \"text back:\" and paste what the customer sent. Phone lines aren't connected yet, so you send the replies yourself for now.",
  ace: "I write paid ads: three Facebook and Instagram ads and a Google search ad with keywords, plus who to show them to and how to split your budget. Say \"make Facebook and Google ads\", or \"make a Google ad for\" and what you want to promote. I don't connect to your ad accounts yet, so you copy the ads in.",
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

export type Intent = ChatAction | { kind: "hello" } | { kind: "help" } | null;

export function detectIntent(raw: string): Intent {
  const text = raw.trim();
  const t = text.toLowerCase();
  if (!t) return null;
  if (/^(hi|hey|hello|hiya|yo|morning|good (morning|afternoon|evening)|afternoon|evening)\b[!. ]*$/.test(t)) return { kind: "hello" };
  if (/\b(what can you do|what do you do|help me|how do you work|what are you for)\b/.test(t)) return { kind: "help" };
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

/** A short "what's waiting" summary, said by Ghozio or Bruno. */
export function statusText(s: { enquiries: number; reviews: number; drafts: number; seoLeft: number | null }): string {
  const parts: string[] = [];
  if (s.drafts) parts.push(s.drafts === 1 ? "1 draft is ready for you to check" : `${s.drafts} drafts are ready for you to check`);
  if (s.enquiries) parts.push(s.enquiries === 1 ? "1 enquiry is waiting for a reply" : `${s.enquiries} enquiries are waiting for a reply`);
  if (s.reviews) parts.push(s.reviews === 1 ? "1 review needs an answer" : `${s.reviews} reviews need an answer`);
  if (s.seoLeft) parts.push(s.seoLeft === 1 ? "Dex found 1 thing to improve for Google" : `Dex found ${s.seoLeft} things to improve for Google`);
  if (!parts.length) return "You're all caught up. Nothing is waiting for you. Want Ziggy to make this week's social media?";
  return `Here's what's waiting: ${parts.join(", ")}.`;
}
