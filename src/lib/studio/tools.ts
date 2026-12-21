import type { MemberId } from "@/lib/employees/roster";
import type { ToolKind } from "@/lib/content/tools";

// The AI Studio: every tool for making things for the business, in one place. Each tool is looked
// after by the teammate whose job it is, so the Studio and the team stay one idea.

export type StudioGroup = "create" | "write" | "brand" | "grow";
export const STUDIO_GROUPS: { id: StudioGroup; title: string; text: string }[] = [
  { id: "create", title: "Pictures and video", text: "Designs, posts and print" },
  { id: "write", title: "Writing", text: "Words for customers, staff and your website" },
  { id: "brand", title: "Plan and brand", text: "Ideas, names, logos and plans" },
  { id: "grow", title: "Get found", text: "Search, links and readability" },
];

/** One field on a writing tool's form. */
export type WriteField = { id: string; label: string; hint?: string; long?: boolean; required?: boolean; options?: string[] };

export type StudioTool = {
  id: string;
  name: string;
  /** What it does, in a few words. */
  short: string;
  group: StudioGroup;
  /** The teammate who looks after it. */
  member: MemberId;
  /** Brand colour for its tile. */
  color: string;
  /** Searchable words. */
  keywords: string;
} & (
  | { kind: "free"; tool: ToolKind }
  | { kind: "qr" }
  | { kind: "link"; href: string }
  | { kind: "write"; fields: WriteField[]; cta: string }
  | { kind: "soon"; detail: string }
);

const TONE: WriteField = { id: "tone", label: "Tone", options: ["Friendly", "Professional", "Warm and personal", "Short and direct"] };


export const STUDIO_TOOLS: StudioTool[] = [
  // Pictures and video
  { id: "images", name: "Image maker", short: "A picture from a sentence", group: "create", member: "ziggy", color: "#db2777", keywords: "image picture photo ai generate art illustration", kind: "soon", detail: "Describe a picture and get it made for your posts, website and ads. Coming soon." },
  { id: "video", name: "Video maker", short: "A short video from a sentence", group: "create", member: "ziggy", color: "#7c3aed", keywords: "video reel clip animation ai generate", kind: "soon", detail: "Describe a short video and get it made for Reels, TikTok and Shorts. Coming soon." },
  { id: "posts", name: "Social posts", short: "Designed posts, carousels and reels", group: "create", member: "ziggy", color: "#e11d48", keywords: "social instagram facebook post carousel reel design", kind: "link", href: "/app/employees/social?tab=create" },
  { id: "logo", name: "Logo maker", short: "A simple logo in minutes", group: "create", member: "maxxe", color: "#0891b2", keywords: "logo brand mark icon", kind: "free", tool: "logo" },
  { id: "card", name: "Business cards", short: "Print-ready cards", group: "create", member: "maxxe", color: "#0d9488", keywords: "business card print", kind: "free", tool: "card" },
  { id: "qr", name: "QR codes", short: "Codes for print and posters", group: "create", member: "maxxe", color: "#334155", keywords: "qr code print poster menu", kind: "qr" },

  // Writing
  {
    id: "quote", name: "Quote or proposal", short: "A clear quote to send a customer", group: "write", member: "bruno", color: "#ea580c", keywords: "quote proposal estimate price customer", kind: "write", cta: "Write my quote",
    fields: [
      { id: "customer", label: "Who it's for", hint: "Name or business" },
      { id: "job", label: "The job", hint: "What you'll do for them", long: true, required: true },
      { id: "price", label: "Price and what's included", hint: "Leave blank to fill in later", long: true },
      { id: "terms", label: "Timing and terms", hint: "Start date, how long, deposit…" },
      TONE,
    ],
  },
  {
    id: "job", name: "Job advert", short: "Hire someone good", group: "write", member: "bruno", color: "#ca8a04", keywords: "job advert hiring recruit staff vacancy", kind: "write", cta: "Write my advert",
    fields: [
      { id: "role", label: "The role", hint: "e.g. Part-time barista", required: true },
      { id: "duties", label: "What they'll do", long: true },
      { id: "offer", label: "Pay, hours and perks", hint: "Leave blank to fill in later", long: true },
      { id: "person", label: "Who you're looking for", long: true },
      TONE,
    ],
  },
  {
    id: "blog", name: "Blog article", short: "A helpful article for your website", group: "write", member: "maxxe", color: "#2563eb", keywords: "blog article post seo content website", kind: "write", cta: "Write my article",
    fields: [
      { id: "topic", label: "Topic", hint: "e.g. How to look after a new tattoo", required: true },
      { id: "points", label: "Points to include", long: true },
      { id: "reader", label: "Who's reading", hint: "e.g. first-time customers" },
      TONE,
    ],
  },
  {
    id: "faq", name: "FAQs", short: "Answers to what customers ask", group: "write", member: "pip", color: "#16a34a", keywords: "faq questions answers website help", kind: "write", cta: "Write my FAQs",
    fields: [
      { id: "questions", label: "Questions customers ask", hint: "One per line, or leave blank for common ones", long: true },
      { id: "facts", label: "Facts to use", hint: "Opening hours, delivery, booking, returns…", long: true },
      TONE,
    ],
  },
  {
    id: "product", name: "Product descriptions", short: "Words that help things sell", group: "write", member: "maxxe", color: "#9333ea", keywords: "product description shop ecommerce listing sell", kind: "write", cta: "Write descriptions",
    fields: [
      { id: "products", label: "Products", hint: "One per line, with any details", long: true, required: true },
      { id: "buyer", label: "Who buys them" },
      TONE,
    ],
  },
  {
    id: "reply", name: "Customer reply", short: "Answer a message or complaint well", group: "write", member: "pip", color: "#0284c7", keywords: "reply customer email complaint message answer", kind: "write", cta: "Write my reply",
    fields: [
      { id: "message", label: "Their message", long: true, required: true },
      { id: "want", label: "What you want to say", hint: "e.g. Offer a refund, or ask them to call", long: true },
      TONE,
    ],
  },
  { id: "email", name: "Emails and newsletters", short: "Offers, news and email series", group: "write", member: "penny", color: "#65a30d", keywords: "email newsletter campaign offer", kind: "link", href: "/app/employees/email" },
  { id: "ads", name: "Ads", short: "Google and social ads", group: "write", member: "ace", color: "#4f46e5", keywords: "ads advert google facebook campaign", kind: "link", href: "/app/employees/ads" },
  { id: "describe", name: "Business description", short: "For Google, bios and your website", group: "write", member: "maxxe", color: "#0891b2", keywords: "description about bio google profile", kind: "free", tool: "describe" },
  { id: "slogan", name: "Slogans", short: "A short line people remember", group: "write", member: "ziggy", color: "#f43f5e", keywords: "slogan tagline", kind: "free", tool: "slogan" },

  // Plan and brand
  { id: "plan", name: "Business plan", short: "A one-page plan with the numbers", group: "brand", member: "bruno", color: "#b45309", keywords: "business plan numbers finance", kind: "free", tool: "plan" },
  { id: "ideas", name: "Business ideas", short: "Find something to sell", group: "brand", member: "caspa", color: "#7c3aed", keywords: "ideas business start", kind: "free", tool: "ideas" },
  { id: "names", name: "Business names", short: "Shortlist names", group: "brand", member: "caspa", color: "#6366f1", keywords: "name business brand", kind: "free", tool: "names" },
  { id: "domain", name: "Web address checker", short: "See if a .com is free", group: "brand", member: "maxxe", color: "#059669", keywords: "domain web address com", kind: "free", tool: "domain" },

  // Get found
  { id: "serp", name: "Google preview", short: "How you look in search", group: "grow", member: "ace", color: "#2563eb", keywords: "google seo search title preview", kind: "free", tool: "serp" },
  { id: "plain", name: "Plain English check", short: "Make words easy to read", group: "grow", member: "maxxe", color: "#0f766e", keywords: "plain english readability", kind: "free", tool: "plain" },
  { id: "schema", name: "Business details for Google", short: "Help search engines understand you", group: "grow", member: "ace", color: "#475569", keywords: "schema local seo structured data", kind: "free", tool: "schema" },
  { id: "utm", name: "Campaign links", short: "See which posts bring visits", group: "grow", member: "ace", color: "#0369a1", keywords: "utm link tracking campaign", kind: "free", tool: "utm" },
  { id: "contrast", name: "Colour check", short: "Readable colours", group: "grow", member: "maxxe", color: "#a16207", keywords: "colour contrast accessibility", kind: "free", tool: "contrast" },
];

export const studioTool = (id: string) => STUDIO_TOOLS.find((t) => t.id === id);
export const toolHref = (t: StudioTool) => (t.kind === "link" ? t.href : `/app/studio/${t.id}`);
