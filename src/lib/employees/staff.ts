// The AI employees: each ghost looks after one or two of the website's apps, and you chat
// with them the same way as Maxxe. Their apps' dashboards are their desks. Pure, shared by
// the server and the browser, so nothing secret lives here.
import type { MemberId } from "./roster";

export type StaffId = Exclude<MemberId, "maxxe">;

export type Staff = {
  id: StaffId;
  name: string;
  /** Their job, like "Bookings Manager". */
  job: string;
  /** The apps they run, by app id (see the app catalogue). The first is their main one. */
  apps: string[];
  /** What they do, in a few words, under their name. */
  short: string;
  /** The bold first words of their first message. */
  lead: string;
  /** The rest of their first message. */
  intro: string;
  /** Quick replies, under their first message. */
  chips: string[];
  /** An example in the message box. */
  placeholder: string;
};

/** In the order they're listed in the menu. */
export const STAFF: Staff[] = [
  {
    // No app: Scout gives advice, made for your website and business.
    id: "scout", name: "Scout", job: "Marketing Expert", apps: [],
    short: "Ask me anything",
    lead: "I'm your marketing expert.",
    intro: "I'm Scout. I know your website and your business. Ask me anything about getting more customers.",
    chips: ["What should I do first to get more customers?", "Check my website's marketing", "Compare me with a competitor"],
    placeholder: "How do I get more bookings?",
  },
  {
    id: "pip", name: "Pip", job: "Bookings Manager", apps: ["bookings", "events"],
    short: "Bookings and events",
    lead: "I take your bookings.",
    intro: "I'm Pip. Customers book online, any time. Ask me to set it up or add an event.",
    chips: ["Switch on bookings", "Add an event", "What can you do?"],
    placeholder: "Take haircut bookings…",
  },
  {
    id: "millie", name: "Millie", job: "Reviews Manager", apps: ["reviews"],
    short: "Customer reviews",
    lead: "I get you reviews.",
    intro: "I'm Millie. I collect reviews and show the best ones on your website. Ask me any time.",
    chips: ["Switch on reviews", "How do I get more reviews?", "What can you do?"],
    placeholder: "Ask customers for reviews…",
  },
  {
    id: "ace", name: "Ace", job: "SEO Specialist", apps: ["seo", "qr"],
    short: "Google and QR codes",
    lead: "I get you found on Google.",
    intro: "I'm Ace. I set up your website for Google and make QR codes. Ask me any time.",
    chips: ["Set up my website for Google", "Make a QR code", "What can you do?"],
    placeholder: "Show up on Google…",
  },
  {
    id: "penny", name: "Penny", job: "Email Marketer", apps: ["signups"],
    short: "Email signups",
    lead: "I build your email list.",
    intro: "I'm Penny. I add a sign-up box to your website and keep everyone in one list.",
    chips: ["Add an email sign-up box", "Who has signed up?", "What can you do?"],
    placeholder: "Start a newsletter…",
  },
  {
    id: "bruno", name: "Bruno", job: "Office Manager", apps: ["contacts", "jobs"],
    short: "Contacts and hiring",
    lead: "I keep your customers organised.",
    intro: "I'm Bruno. Every customer in one list, plus job adverts when you're hiring.",
    chips: ["Show my contacts", "Post a job", "What can you do?"],
    placeholder: "I'm hiring an assistant…",
  },
  {
    id: "dot", name: "Dot", job: "Receptionist", apps: ["whatsapp"],
    short: "Missed calls and texts",
    lead: "I reply to the customers you miss.",
    intro: "I'm Dot. Connect your phone number and I'll text everyone you miss within seconds, find out what they need, and tell them someone will get back to them soon. You can also paste any customer's message and I'll write the reply.",
    chips: ["Connect my phone number", "A customer texted: my pipe has burst!", "Customer: can I book a haircut Saturday?", "What can you do?"],
    placeholder: "Paste a customer's message…",
  },
  {
    id: "ziggy", name: "Ziggy", job: "Social Media Designer", apps: ["announcement"],
    short: "Social media posts",
    lead: "I design your social media posts.",
    intro: "I'm Ziggy. Ask for a post for any social media site and I'll design it at exactly the right size, ready to save. I also run the announcement bar on your website.",
    chips: ["Instagram post for a weekend offer", "Carousel: 3 tips for my customers", "Facebook cover photo", "What sizes do I need?"],
    placeholder: "An Instagram story for 20% off this weekend…",
  },

  {
    id: "poppy", name: "Poppy", job: "Popups & Chat Manager", apps: ["popups"],
    short: "Popups and a website chat",
    lead: "I turn visitors into leads.",
    intro: "I'm Poppy. I make friendly popups for your website, and a chat that answers visitors' questions from your website. Anything it can't answer, and every popup reply, lands in your Enquiries.",
    chips: ["Add a chat to my website", "Make me a popup", "How does the chat work?"],
    placeholder: "Add a chat to my website…",
  },
  {
    id: "quinn", name: "Quinn", job: "Quotes Manager", apps: ["quotes"],
    short: "Sends quotes, takes deposits",
    lead: "I send your quotes.",
    intro: "I'm Quinn. Customers accept in one tap and pay a deposit. Ask me any time to send one.",
    chips: ["Switch on quotes", "How do deposits work?", "What can you do?"],
    placeholder: "Quote £120 for a full colour…",
  },
];

export const staffById = (id: string): Staff | undefined => STAFF.find((s) => s.id === id);
export const isStaff = (v: unknown): v is StaffId => typeof v === "string" && STAFF.some((s) => s.id === v);
/** Who runs an app. */
export const staffForApp = (appId: string): Staff | undefined => STAFF.find((s) => s.apps.includes(appId));
/** An employee's page, with their chat. */
export const staffHref = (id: StaffId) => `/app/staff/${id}`;
