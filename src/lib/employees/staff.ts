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
    lead: "Ask me anything about marketing.",
    intro: "I'm Scout. I know your website and your business, and I keep an eye on your competitors, so my advice is made for you, not for everyone.",
    chips: ["What should I do first to get more customers?", "Check my website's marketing", "Compare me with a competitor"],
    placeholder: "How do I get more bookings?",
  },
  {
    id: "pip", name: "Pip", job: "Bookings Manager", apps: ["bookings", "events"],
    short: "Bookings and events",
    lead: "Let's fill your diary.",
    intro: "I'm Pip. I put a booking form on your website and look after your events, so customers can book a time or a place without picking up the phone.",
    chips: ["Switch on bookings", "Add an event", "What can you do?"],
    placeholder: "Take haircut bookings…",
  },
  {
    id: "millie", name: "Millie", job: "Reviews Manager", apps: ["reviews"],
    short: "Customer reviews",
    lead: "Happy customers sell for you.",
    intro: "I'm Millie. I collect reviews from your customers and show the best ones off on your website, so new people can see you're worth it.",
    chips: ["Switch on reviews", "How do I get more reviews?", "What can you do?"],
    placeholder: "Ask customers for reviews…",
  },
  {
    id: "ace", name: "Ace", job: "SEO Specialist", apps: ["seo", "qr"],
    short: "Google and QR codes",
    lead: "Let's get you found.",
    intro: "I'm Ace. I set your website up for Google, page by page, and make QR codes for your flyers, menus and shop window that send people straight to you.",
    chips: ["Set up my website for Google", "Make a QR code", "What can you do?"],
    placeholder: "Show up on Google…",
  },
  {
    id: "penny", name: "Penny", job: "Email Marketer", apps: ["signups"],
    short: "Email signups",
    lead: "Build a list that keeps coming back.",
    intro: "I'm Penny. I add a sign-up box to your website and keep everyone who joins in one list, ready for your news and offers.",
    chips: ["Add an email sign-up box", "Who has signed up?", "What can you do?"],
    placeholder: "Start a newsletter…",
  },
  {
    id: "bruno", name: "Bruno", job: "Office Manager", apps: ["contacts", "jobs"],
    short: "Contacts and hiring",
    lead: "Everyone in one tidy place.",
    intro: "I'm Bruno. I keep every customer who gets in touch in one contacts list, and when you're hiring I put your jobs on your website and collect the applications.",
    chips: ["Show my contacts", "Post a job", "What can you do?"],
    placeholder: "I'm hiring an assistant…",
  },
  {
    id: "dot", name: "Dot", job: "Receptionist", apps: ["whatsapp"],
    short: "WhatsApp messages",
    lead: "Never miss a message.",
    intro: "I'm Dot. I put a WhatsApp button on your website, so customers can message you in one tap, with a friendly greeting ready for them.",
    chips: ["Add a WhatsApp button", "Change my greeting", "What can you do?"],
    placeholder: "Add WhatsApp to my site…",
  },
  {
    id: "ziggy", name: "Ziggy", job: "Content Writer", apps: ["blog", "announcement"],
    short: "Blog and announcements",
    lead: "Let's give people something to read.",
    intro: "I'm Ziggy. I run your blog and the announcement bar along the top of your website, for news, offers and opening-hours changes.",
    chips: ["Start my blog", "Add an announcement bar", "What can you do?"],
    placeholder: "Announce a weekend sale…",
  },
  {
    id: "caspa", name: "Morgan", job: "Listings Manager", apps: ["directory", "properties"],
    short: "Directories and properties",
    lead: "Lists people can search.",
    intro: "I'm Morgan. I turn your website into a searchable directory of local businesses, or a property site with homes to buy or rent, each with its own page.",
    chips: ["Make a directory", "List a property", "What can you do?"],
    placeholder: "List my flats to rent…",
  },
];

export const staffById = (id: string): Staff | undefined => STAFF.find((s) => s.id === id);
export const isStaff = (v: unknown): v is StaffId => typeof v === "string" && STAFF.some((s) => s.id === v);
/** Who runs an app. */
export const staffForApp = (appId: string): Staff | undefined => STAFF.find((s) => s.apps.includes(appId));
/** An employee's page, with their chat. */
export const staffHref = (id: StaffId) => `/app/staff/${id}`;
