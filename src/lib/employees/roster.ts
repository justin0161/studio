// The AI team: Morgan the manager and his teammates, each with their own personality,
// and the jobs they can do for you today. Shared by the server (prompts) and the browser
// (cards and desks), so nothing secret lives here.

/** A job someone on the team can do. Also the address of its desk: /app/employees/{id}. */
export type EmployeeId = "enquiry" | "review" | "social" | "seo" | "email" | "competitors" | "reception" | "ads";
export type MemberId = "caspa" | "pip" | "bruno" | "millie" | "ziggy" | "dot" | "ace" | "penny" | "maxxe" | "scout" | "quinn" | "poppy";

type Colors = { body: string; rim: string; face: string; from: string; to: string; soft: string };

export type Member = {
  id: MemberId;
  name: string;
  /** Their business title, like "Customer Experience". */
  title: string;
  /** Who they are in a few words, like "The friendly one". */
  nickname: string;
  /** Their character, in a few words. */
  traits: string;
  /** What they look after, in plain words. */
  about: string;
  catchphrase: string;
  colors: Colors;
  /** The jobs they can do for you today (Morgan answers questions in the chat instead). */
  jobs: EmployeeId[];
  /** What they really do for you today, in one sentence (for the website). */
  today: string;
  /** What they do, in a few words (under their face in the team line-up). */
  short: string;
};

export const CASPA: Member = {
  id: "caspa", name: "Morgan", title: "The Manager", nickname: "The heart of the business",
  traits: "Clever, warm, confident, reassuring and resourceful.",
  about: "Morgan knows the business inside out. He understands what the owner wants, makes suggestions, delegates to the right team members and keeps everything moving.",
  catchphrase: "Leave it with me!",
  colors: { body: "#e2e8f0", rim: "#475569", face: "#1e293b", from: "#94a3b8", to: "#475569", soft: "#f1f5f9" },
  jobs: [],
  short: "Your manager, here to help",
    today: "Answers any question about Maxxe, any time, in the Ask Morgan chat.",
};

/** The teammates, in the order they stand on the team page. */
export const TEAM: Member[] = [
  {
    id: "pip", name: "Pip", title: "Customer Experience", nickname: "The friendly one",
    traits: "Cheerful, chatty, attentive, helpful and endlessly patient.",
    about: "Pip loves people. Handles enquiries, welcomes customers, answers questions, manages bookings and makes sure nobody is left waiting.",
    catchphrase: "I'll look after them!",
    colors: { body: "#e3ece1", rim: "#4d7c5a", face: "#24452e", from: "#93b89b", to: "#4d7c5a", soft: "#f1f6f0" },
    jobs: ["enquiry"],
    short: "Replies to every enquiry",
    today: "Writes a friendly reply to every enquiry from your website, ready for you to send.",
  },
  {
    id: "bruno", name: "Bruno", title: "Business Operations", nickname: "The dependable one",
    traits: "Organised, practical, calm, dependable and quietly funny.",
    about: "Bruno keeps the business running smoothly. Organises tasks, schedules, workflows, reminders and everyday operations. If something needs sorting, Bruno is on it.",
    catchphrase: "Consider it organised!",
    colors: { body: "#efe3d2", rim: "#8b5e34", face: "#4a2f17", from: "#c9a57e", to: "#8b5e34", soft: "#f8f2ea" },
    jobs: [],
    short: "Runs your follow-ups",
    today: "Runs your workflows, so follow-ups and reminders happen on their own.",
  },
  {
    id: "millie", name: "Millie", title: "Customer Relationships", nickname: "The caring one",
    traits: "Empathetic, thoughtful, sociable, affectionate and observant.",
    about: "Millie makes customers feel special. Looks after customer relationships, encourages repeat visits, follows up and helps build loyalty.",
    catchphrase: "It's the little things!",
    colors: { body: "#f3e0d0", rim: "#b0541f", face: "#62290c", from: "#dc9a6c", to: "#b0541f", soft: "#faf1ea" },
    jobs: ["review"],
    short: "Answers your customer reviews",
    today: "Writes a caring public reply to every review your customers leave.",
  },
  {
    id: "ziggy", name: "Ziggy", title: "Social Media Manager", nickname: "The creative one",
    traits: "Imaginative, energetic, enthusiastic, adventurous and full of ideas.",
    about: "Ziggy runs your social media. Learns your brand from your website, then writes the captions and designs your posts, carousels and short videos every week, ready for you to check.",
    catchphrase: "Let's make some noise!",
    colors: { body: "#f8ebc4", rim: "#b7791f", face: "#6b3d0c", from: "#e6c05a", to: "#b7791f", soft: "#fcf6e3" },
    jobs: ["social"],
    short: "Runs your social media",
    today: "Designs a week of posts, carousels and short videos in your brand.",
  },
  {
    id: "dot", name: "Dot", title: "24/7 Receptionist", nickname: "The always-on one",
    traits: "Quick, warm, unflappable, tidy-minded and never off duty.",
    about: "Dot catches every missed call and text. Replies in seconds using what your website says, asks the right few questions, offers a time and hands the job to Bruno, so no customer slips away while you're busy.",
    catchphrase: "Got it, I'll text them back!",
    colors: { body: "#e5e7eb", rim: "#b91c1c", face: "#111827", from: "#9ca3af", to: "#374151", soft: "#f3f4f6" },
    jobs: ["reception"],
    short: "Texts back missed calls",
    today: "Drafts the text back to a missed call or message, asks the right questions and sums up the lead, ready for you to approve.",
  },
  {
    id: "ace", name: "Ace", title: "Marketing", nickname: "The marketing guy",
    traits: "Confident, upbeat, sharp, numbers-minded and always looking for the next customer.",
    about: "Ace is your marketing guy. Keeps an eye on your competitors, gets you found on Google and in local searches, writes your Google ads and helps you win more five-star reviews, all from what your website says.",
    catchphrase: "Let's get you found!",
    colors: { body: "#dbe3f8", rim: "#1d4ed8", face: "#1e3a8a", from: "#7f9cf0", to: "#1d4ed8", soft: "#eef2fd" },
    jobs: ["ads", "seo", "competitors"],
    short: "Gets you more customers",
    today: "Checks your competitors, your Google pages, local search and reviews, and writes your Google ads, all on one page.",
  },
  {
    id: "penny", name: "Penny", title: "Email Marketing", nickname: "The pen pal",
    traits: "Chatty, thoughtful, organised, a little bit nosy and never forgets a customer.",
    about: "Penny keeps your customers coming back by email. Writes newsletters, offers and invites people actually open, and sets up automatic emails that welcome new subscribers, thank customers after a visit and win back the ones you haven't seen for a while.",
    catchphrase: "You've got mail!",
    colors: { body: "#d9ebdf", rim: "#15803d", face: "#14532d", from: "#7fbf95", to: "#15803d", soft: "#eef7f1" },
    jobs: ["email"],
    short: "Writes your emails",
    today: "Writes newsletters, offers and automatic email series with subject lines, preview text and a spam check, ready to paste into your email tool.",
  },
  {
    id: "maxxe", name: "Maxxe", title: "Web Designer", nickname: "The creative perfectionist",
    traits: "Creative, precise, patient, tidy-minded and happiest when a page looks just right.",
    about: "Maxxe builds and looks after your website. Makes you a new one from a sentence, changes anything you ask in the editor, tries new looks, adds apps like bookings and reviews, and sorts out your web address. Just say what you want.",
    catchphrase: "Leave the pixels to me!",
    // The white ghost with the purple rim (the Maxxe logo character).
    colors: { body: "#f5f8fc", rim: "#2563eb", face: "#172554", from: "#60a5fa", to: "#2563eb", soft: "#eaf1fe" },
    jobs: [],
    short: "Builds and updates your website",
    today: "Makes your website from a sentence, then changes anything you ask in the editor, with a preview to keep or discard.",
  },
];

/**
 * Scout, the marketing expert: one of the AI employees (see staff.ts), not part of the old AI team,
 * so the old team's pages and line-ups don't list them.
 */
export const SCOUT: Member = {
    id: "scout", name: "Scout", title: "Marketing Expert", nickname: "The one who knows what works",
    traits: "Curious, sharp, encouraging, practical and always on the lookout.",
    about: "Scout is your marketing expert. Knows your website and your business, keeps an eye on your competitors and gives you advice made for you, not for everyone.",
    catchphrase: "Here's what I'd do.",
    colors: { body: "#ebe9d4", rim: "#6b6a2a", face: "#34340f", from: "#b3b07a", to: "#6b6a2a", soft: "#f6f5ea" },
    jobs: [],
    short: "Marketing advice made for you",
    today: "Answers any marketing question with advice made for your website and business, and compares you with your competitors.",
  };

/** Quinn, the quotes manager: one of the AI employees (see staff.ts), like Scout. */
export const QUINN: Member = {
  id: "quinn", name: "Quinn", title: "Quotes Manager", nickname: "The one who turns prices into bookings",
  traits: "Tidy, quick, friendly and good with numbers.",
  about: "Quinn sends your quotes by WhatsApp, text or email, takes the deposit and helps you confirm the job.",
  catchphrase: "Quote sent!",
  colors: { body: "#d6ece8", rim: "#0f766e", face: "#134e4a", from: "#6fb8ae", to: "#0f766e", soft: "#ecf6f4" },
  jobs: [],
  short: "Sends quotes, takes deposits",
  today: "Sends quotes your customers accept in one tap, then takes the deposit and confirms the job.",
};
/** Poppy, the popups manager: one of the AI employees (see staff.ts), like Scout. */
export const POPPY: Member = {
  id: "poppy", name: "Poppy", title: "Popups Manager", nickname: "The one who turns visitors into leads",
  traits: "Warm, cheerful, thoughtful and never pushy.",
  about: "Poppy makes friendly popups for your website, offers, call-backs, free quotes and sign-ups, shows them at just the right moment and sends every answer to your Enquiries.",
  catchphrase: "Ooh, a new lead!",
  colors: { body: "#fbe3ea", rim: "#db2777", face: "#831843", from: "#f9a8d4", to: "#db2777", soft: "#fdf2f8" },
  jobs: [],
  short: "Popups that win you leads",
  today: "Makes friendly popups for your website that turn visitors into leads, and sends every answer to your Enquiries.",
};
/** The AI employees who aren't part of the old AI team. */
export const EXTRA: Member[] = [SCOUT, QUINN, POPPY];

/** Teammates who help on every plan, because they look after the basics: Maxxe and the website. */
export const ALWAYS_ON: MemberId[] = ["caspa", "maxxe"];
export const isAlwaysOn = (id: MemberId) => ALWAYS_ON.includes(id);

/** The AI team comes with the Business plan and up (plans.app_level 2, the same level that unlocks every app). */
export const AI_TEAM_PLAN = "Business";
export const hasAiTeam = (plan: { app_level?: number | null }) => (plan.app_level ?? 0) >= 2;

export const memberById = (id: string): Member | undefined => (id === "caspa" ? CASPA : id === "scout" ? SCOUT : id === "quinn" ? QUINN : id === "poppy" ? POPPY : TEAM.find((m) => m.id === id));

/** One job, done by one teammate. Their name, title and colours come from the teammate. */
export type Employee = {
  id: EmployeeId;
  member: MemberId;
  name: string;
  role: string;
  catchphrase: string;
  colors: Colors;
  /** Their character, for the AI. */
  personality: string;
  /** The button that starts this job. */
  label: string;
  /** What this job does, in one line. */
  tagline: string;
  /** What they do for you, in plain words. */
  does: string[];
  /** The first thing they say when you open this desk. */
  hello: string;
  /** Shown while they work. */
  working: string[];
  /** The voice they write in (for the AI). */
  voice: string;
};

type JobCopy = Omit<Employee, "name" | "role" | "catchphrase" | "colors" | "personality">;
const seat = (j: JobCopy): Employee => {
  const m = memberById(j.member)!;
  return { ...j, name: m.name, role: m.title, catchphrase: m.catchphrase, colors: m.colors, personality: `${m.traits} ${m.about}` };
};

export const EMPLOYEES: Employee[] = [
  seat({
    id: "enquiry", member: "pip", label: "Answer an enquiry",
    tagline: "Writes friendly replies to every enquiry, so nobody is left waiting.",
    does: ["Reads the enquiries from your websites", "Writes a reply in your voice", "Opens it in your email, ready to send"],
    hello: "Hi, I'm Pip! Pick an enquiry or paste a message, and I'll write a lovely reply for you.",
    working: ["Reading the message…", "Checking your services…", "Writing a friendly reply…"],
    voice: "Warm, cheerful and helpful, like a great receptionist. Thank them, answer what they asked using only facts from the business information, and suggest a clear next step.",
  }),
  seat({
    id: "review", member: "millie", label: "Reply to a review",
    tagline: "Replies to every review with care, so every customer feels heard.",
    does: ["Reads the reviews on your websites", "Writes a thoughtful public reply", "Posts it on your website in one click"],
    hello: "Hello, I'm Millie. Choose a review and I'll write a reply that makes them feel special.",
    working: ["Reading the review…", "Finding the right words…", "Adding a personal touch…"],
    voice: "Caring, gracious and sincere. Thank the reviewer by first name, mention something specific they said, and keep it short. For unhappy reviews: apologise without arguing, never admit legal fault, and invite them to get in touch directly.",
  }),
  seat({
    id: "social", member: "ziggy", label: "Social media",
    tagline: "Designs a week of posts, carousels and short videos in your brand.",
    does: ["Learns your business and brand from your website", "Designs posts, carousels, stories and short videos", "Plans a fresh week by himself, every week"],
    hello: "Hey, I'm Ziggy! I plan your whole week of social media, and you post each one with a tap.",
    working: ["Dreaming up ideas…", "Writing hooks…", "Picking hashtags…"],
    voice: "Upbeat, natural and human, never cheesy. Strong first line, short paragraphs, a clear call to action, a few emojis where they fit (fewer on LinkedIn).",
  }),
  seat({
    id: "seo", member: "ace", label: "Check my website",
    tagline: "Checks every page and finds what would help you show up in Google.",
    does: ["Checks the titles and descriptions of every page", "Rewrites them so people click", "Applies the fixes to your website for you"],
    hello: "Ace here! I'll check how your website looks in Google and write better titles and descriptions.",
    working: ["Reading every page…", "Checking titles and descriptions…", "Writing better ones…"],
    voice: "Clear and precise. Page titles of 30 to 60 characters with the business name at the end, descriptions of 120 to 155 characters that say what the page offers and where, written for people first.",
  }),
  seat({
    id: "email", member: "penny", label: "Email marketing",
    tagline: "Writes newsletters, offers and automatic email series people actually open.",
    does: ["Writes a newsletter, offer, invite or big news email", "Sets up welcome, thank-you and win-back series", "Gives you subject lines, preview text and a spam check"],
    hello: "Hi, I'm Penny! Pick an email, or a series that sends itself, and I'll write it for you.",
    working: ["Brainstorming subject lines…", "Writing your email…", "Checking it won't land in spam…"],
    voice: "Warm, personal and concise, like a note from a friend who runs the business. A subject line under 50 characters that makes people curious without clickbait, a preview line that adds to it, one idea per email, short paragraphs and one clear call to action. No ALL CAPS, at most one exclamation mark.",
  }),
  seat({
    id: "competitors", member: "ace", label: "Check my competitors",
    tagline: "Reads your competitors' websites and shows you where you can stand out.",
    does: ["Reads up to 3 competitor websites", "Compares them with your business", "Shows you where you can stand out"],
    hello: "Ace here! Give me up to 3 competitor websites and I'll show you how you compare.",
    working: ["Reading their websites…", "Comparing them with yours…", "Spotting where you can stand out…"],
    voice: "Sharp, fair and practical. Compare businesses honestly, never insult a competitor, and turn every finding into something the owner can do this week.",
  }),
  seat({
    id: "ads", member: "ace", label: "Marketing",
    tagline: "Competitor insights, Google, local search, reviews and Google ads, all in one place.",
    does: ["Shows how you compare with your competitors", "Gets you found on Google and in local searches", "Writes your Google ads and helps you win more reviews"],
    hello: "Ace here! I look after your marketing. Pick anything below and I'll get to work.",
    working: ["Reading your website…", "Picking your audience…", "Writing your ads…", "Checking every character limit…"],
    voice: "Punchy, clear and specific. Lead with what the customer gets, name the place, one idea per ad and a clear call to action. Plain words, no hype, no ALL CAPS, no exclamation marks in Google ads.",
  }),
  seat({
    id: "reception", member: "dot", label: "Answer a missed call or text",
    tagline: "Texts back every missed call in seconds, asks the right questions and sums up the job for you.",
    does: ["Drafts a text back to every missed call or message", "Asks for their name, postcode and what they need", "Sums up the lead in one line, ready for you to approve"],
    hello: "Hi, I'm Dot! Paste a customer's text, or pretend you missed their call, and I'll draft the reply for you to approve.",
    working: ["Reading their message…", "Checking your website…", "Drafting a quick text back…"],
    voice: "Like a brilliant receptionist texting: warm, quick and clear. Short text messages of 1 to 3 sentences, no email greetings or sign-offs beyond the business name, at most one emoji. Answer what they asked using only facts from the business information, ask for any of name, postcode and what they need that is still missing, and never promise a time or price that isn't in the business information.",
  }),
];

export const employeeById = (id: string): Employee | undefined => EMPLOYEES.find((e) => e.id === id);

/** Old desk addresses (from before the team was renamed) and teammates' names, so links keep working.
 *  Checking your website and your competitors now live on Ace's marketing page. */
export const IN_MARKETING: EmployeeId[] = ["seo", "competitors"];
export const DESK_ALIASES: Record<string, string> = {
  ivy: "enquiry", rex: "review", juno: "social", ollie: "seo", mae: "email",
  pip: "enquiry", millie: "review", dex: "seo", ziggy: "social", dot: "reception", scout: "competitors", ace: "ads", penny: "email",
};

/* ------------------------------------------------------------------ jobs */

export type Tone = "friendly" | "professional" | "brief";
export const TONES: { value: Tone; label: string }[] = [
  { value: "friendly", label: "Friendly" },
  { value: "professional", label: "Professional" },
  { value: "brief", label: "Short and sweet" },
];

export type Platform = "instagram" | "facebook" | "linkedin";
export const PLATFORMS: { value: Platform; label: string }[] = [
  { value: "instagram", label: "Instagram" },
  { value: "facebook", label: "Facebook" },
  { value: "linkedin", label: "LinkedIn" },
];

export type EmailGoal = "newsletter" | "offer" | "event" | "announcement" | "welcome" | "thanks" | "winback";
/** One email to send now, or a series that an email tool sends on its own (days are after the trigger). */
export const EMAIL_GOALS: { value: EmailGoal; label: string; series?: number[] }[] = [
  { value: "newsletter", label: "Newsletter" },
  { value: "offer", label: "Special offer" },
  { value: "event", label: "Event invite" },
  { value: "announcement", label: "Big news" },
  { value: "welcome", label: "Welcome series", series: [0, 2, 6] },
  { value: "thanks", label: "After-visit series", series: [1, 5, 30] },
  { value: "winback", label: "Win-back series", series: [0, 5, 12] },
];
export const isEmailGoal = (v: unknown): v is EmailGoal => EMAIL_GOALS.some((g) => g.value === v);

/** What each employee hands back. */
export type EnquiryResult = { subject: string; body: string };
export type ReviewResult = { reply: string };
export type SocialResult = { posts: { platform: Platform; text: string; hashtags: string[]; photo: string }[] };
export type SeoResult = {
  checks: { label: string; ok: boolean }[];
  pages: { pageId: string; page: string; oldTitle: string; title: string; oldDescription: string; description: string }[];
  tips: string[];
};
/** One email. A series also lists every email in order (the first is the same as the top level). */
export type EmailStep = { day: number; subjects: string[]; preview: string; body: string };
export type EmailResult = { subjects: string[]; preview: string; body: string; goal?: EmailGoal; series?: EmailStep[]; /** The business name, for the inbox preview. */ from?: string };
export type CompetitorsResult = {
  competitors: { name: string; url: string; summary: string; strengths: string[]; gaps: string[] }[];
  standOut: string[];
  ideas: string[];
};

/** Dot's text back, the questions she still needs answered and a one-line lead summary. */
export type ReceptionLead = { name: string; postcode: string; need: string; when: string };
/** Dot sorts every enquiry into one of these. */
export type ReceptionBucket = "EMERGENCY" | "QUOTE" | "BOOKING" | "FAQ";
/** Who picks it up next: Quinn (quotes), Pip (bookings), the owner, or nobody. */
export type ReceptionRoute = "Quinn" | "Pip" | "Owner" | "None";
export type ReceptionResult = {
  /** One line for the owner's approval inbox. */
  summary: string;
  bucket: ReceptionBucket;
  route: ReceptionRoute;
  /** Only the simple missed-call opener, and only when the owner switched auto-send on. Everything else waits for approval. */
  auto: boolean;
  reply: string;
  lead: ReceptionLead;
  /** What Dot still needs to know, asked in the reply. */
  missing: ("name" | "postcode" | "need")[];
  /** A simple question she could answer on her own (opening hours, parking, prices), if that's all it is. */
  faq: string;
  urgent: boolean;
  /** A short note for Bruno when the job is ready to book. */
  handoff: string;
};

/** Ace's ads: Facebook/Instagram ads, a Google search ad and a budget plan. Limits are in ads.ts. */
export type AdChannel = "meta" | "google";
export type AdGoal = "enquiries" | "bookings" | "visits" | "offer";
export type MetaAd = { angle: string; primary: string; headline: string; description: string; cta: string };
export type AdsResult = {
  goal: AdGoal;
  /** For the previews: the business name and its web address ("" when it isn't live yet). */
  brand: { name: string; domain: string };
  meta: { ads: MetaAd[]; audience: { area: string; radius: string; ages: string; interests: string[] }; image: string } | null;
  google: { headlines: string[]; descriptions: string[]; paths: string[]; keywords: string[]; negatives: string[] } | null;
  budget: { daily: number; currency: string; meta: number; google: number };
  tips: string[];
};

export type EmployeeResult =
  | { employee: "enquiry"; data: EnquiryResult }
  | { employee: "review"; data: ReviewResult }
  | { employee: "social"; data: SocialResult }
  | { employee: "seo"; data: SeoResult }
  | { employee: "email"; data: EmailResult }
  | { employee: "competitors"; data: CompetitorsResult }
  | { employee: "reception"; data: ReceptionResult }
  | { employee: "ads"; data: AdsResult };

/** Short, plain text: no markdown, no em dashes, capped length. */
export function cleanText(v: unknown, max: number): string {
  if (typeof v !== "string") return "";
  return v.replace(/\r/g, "").replace(/[ \t]*—[ \t]*/g, ", ").replace(/\*\*/g, "").replace(/\n{3,}/g, "\n\n").trim().slice(0, max);
}

/** Title and description lengths Ace aims for. */
export const SEO_TITLE = { min: 30, max: 60 };
export const SEO_DESC = { min: 110, max: 160 };
