// Automations: "when this happens on your website, do that". Rules are stored as the
// Automations app's settings and carried out by the database the moment something happens
// (see private.run_automations), so they work even when nobody is logged in.
import { isStage, type Stage } from "./contacts";

export const TRIGGERS = {
  enquiry: { label: "Someone sends an enquiry", app: "Contact form", short: "New enquiry" },
  booking: { label: "Someone books an appointment", app: "Bookings", short: "New booking" },
  review: { label: "Someone leaves a review", app: "Reviews", short: "New review" },
  signup: { label: "Someone joins your email list", app: "Email Signups", short: "New subscriber" },
  order: { label: "Someone places an order", app: "Online Store", short: "New order" },
  rsvp: { label: "Someone RSVPs to an event", app: "Events", short: "New RSVP" },
  listing: { label: "Someone asks to be listed", app: "Directory", short: "New listing request" },
  waitlist: { label: "Someone joins the waitlist", app: "SaaS Kit", short: "New waitlist signup" },
} as const;
export type Trigger = keyof typeof TRIGGERS;
/** Starting points people can pick. "order" belongs to the parked Online Store, so it isn't offered. */
export const OFFERED_TRIGGERS: Trigger[] = ["enquiry", "booking", "review", "signup", "rsvp", "waitlist", "listing"];

export const ACTIONS = {
  tag: { label: "Tag the contact", needs: "contacts" },
  stage: { label: "Move the contact to a stage", needs: "contacts" },
  approve_review: { label: "Publish the review", needs: "reviews" },
  confirm_booking: { label: "Confirm the booking", needs: "bookings" },
  webhook: { label: "Send it to Slack, Discord, Zapier, Make…", needs: null },
} as const;
export type ActionType = keyof typeof ACTIONS;

/** Which actions make sense for which trigger. */
export const ACTIONS_FOR: Record<Trigger, ActionType[]> = {
  enquiry: ["tag", "stage", "webhook"],
  booking: ["confirm_booking", "tag", "stage", "webhook"],
  review: ["approve_review", "tag", "stage", "webhook"],
  signup: ["tag", "stage", "webhook"],
  order: ["tag", "stage", "webhook"],
  rsvp: ["tag", "stage", "webhook"],
  listing: ["tag", "stage", "webhook"],
  waitlist: ["tag", "stage", "webhook"],
};

export type Action = { type: ActionType; value: string };
export type Condition = { minRating?: number; maxRating?: number; service?: string };
export type Rule = { id: string; name: string; enabled: boolean; trigger: Trigger; condition: Condition; actions: Action[] };
export type AutomationSettings = { rules: Rule[] };

/** Matches private.webhook_allowed in the database: well-known automation services, over HTTPS. */
const WEBHOOK = /^https:\/\/(hooks\.slack\.com\/services\/|discord(app)?\.com\/api\/webhooks\/|hooks\.zapier\.com\/hooks\/|hook\.[a-z0-9]+\.make\.com\/|chat\.googleapis\.com\/v1\/spaces\/|[a-z0-9-]+\.webhook\.office\.com\/|[a-z0-9-]+\.m\.pipedream\.net\/|[a-z0-9-]+\.app\.n8n\.cloud\/webhook)[A-Za-z0-9._~:/?#@!$&'()*+,;=%-]*$/;
export const webhookAllowed = (url: string) => url.length <= 500 && WEBHOOK.test(url);
export const WEBHOOK_SERVICES = ["Slack", "Discord", "Zapier", "Make", "Google Chat", "Microsoft Teams", "Pipedream", "n8n"];

export function webhookService(url: string): string {
  if (url.includes("hooks.slack.com")) return "Slack";
  if (/discord(app)?\.com/.test(url)) return "Discord";
  if (url.includes("zapier.com")) return "Zapier";
  if (url.includes("make.com")) return "Make";
  if (url.includes("chat.googleapis.com")) return "Google Chat";
  if (url.includes("webhook.office.com")) return "Microsoft Teams";
  if (url.includes("pipedream.net")) return "Pipedream";
  if (url.includes("n8n.cloud")) return "n8n";
  return "webhook";
}

const text = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");
const isTrigger = (v: unknown): v is Trigger => typeof v === "string" && v in TRIGGERS;

export function normalizeRule(raw: unknown): Rule | null {
  const o = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  if (!isTrigger(o.trigger)) return null;
  const trigger = o.trigger;
  const c = (o.condition && typeof o.condition === "object" ? o.condition : {}) as Record<string, unknown>;
  const condition: Condition = {};
  if (trigger === "review") {
    const min = Number(c.minRating), max = Number(c.maxRating);
    if (min >= 1 && min <= 5) condition.minRating = Math.round(min);
    if (max >= 1 && max <= 5) condition.maxRating = Math.round(max);
  }
  if (trigger === "booking" && text(c.service, 80)) condition.service = text(c.service, 80);
  const actions = (Array.isArray(o.actions) ? o.actions : []).flatMap((a): Action[] => {
    const x = (a && typeof a === "object" ? a : {}) as Record<string, unknown>;
    const type = x.type as ActionType;
    if (!(type in ACTIONS) || !ACTIONS_FOR[trigger].includes(type)) return [];
    if (type === "tag") { const v = text(x.value, 40); return v ? [{ type, value: v }] : []; }
    if (type === "stage") return isStage(x.value) ? [{ type, value: x.value as Stage }] : [];
    if (type === "webhook") { const v = text(x.value, 500); return webhookAllowed(v) ? [{ type, value: v }] : []; }
    return [{ type, value: "" }];
  }).slice(0, 10);
  const id = typeof o.id === "string" && /^[a-z0-9]{4,24}$/.test(o.id) ? o.id : Math.random().toString(36).slice(2, 12);
  return { id, name: text(o.name, 80) || TRIGGERS[trigger].short, enabled: o.enabled !== false, trigger, condition, actions };
}

export function normalizeAutomations(raw: unknown): AutomationSettings {
  const o = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const rules = (Array.isArray(o.rules) ? o.rules : []).map(normalizeRule).filter((r): r is Rule => r !== null).slice(0, 25);
  return { rules };
}

/** Ready-made automations, one click to add. `webhook` recipes ask for an address first. */
export const RECIPES: { id: string; title: string; text: string; apps: string[]; rule: Omit<Rule, "id" | "enabled"> }[] = [
  { id: "fans", title: "Publish 4 and 5 star reviews and tag them as fans", text: "Great reviews go live straight away and the reviewer is tagged so you can thank them.", apps: ["reviews", "contacts"],
    rule: { name: "Happy reviewers", trigger: "review", condition: { minRating: 4 }, actions: [{ type: "approve_review", value: "" }, { type: "tag", value: "Fan" }] } },
  { id: "unhappy", title: "Flag low reviews for a personal follow-up", text: "1 to 2 star reviews stay private, and the person is tagged so you can put things right.", apps: ["reviews", "contacts"],
    rule: { name: "Unhappy reviewers", trigger: "review", condition: { maxRating: 2 }, actions: [{ type: "tag", value: "Needs follow-up" }, { type: "stage", value: "contacted" }] } },
  { id: "customers", title: "Confirm bookings and mark people as customers", text: "Every booking is confirmed instantly and the person moves to Customer in Contacts.", apps: ["bookings", "contacts"],
    rule: { name: "Bookings become customers", trigger: "booking", condition: {}, actions: [{ type: "confirm_booking", value: "" }, { type: "stage", value: "customer" }] } },
  { id: "leads", title: "Tag new enquiries as leads", text: "Everyone who uses your contact form is tagged Lead, ready to follow up.", apps: ["contacts"],
    rule: { name: "New leads", trigger: "enquiry", condition: {}, actions: [{ type: "tag", value: "Lead" }] } },
  { id: "subscribers", title: "Tag new email subscribers", text: "People who join your list are tagged Subscriber in Contacts.", apps: ["signups", "contacts"],
    rule: { name: "New subscribers", trigger: "signup", condition: {}, actions: [{ type: "tag", value: "Subscriber" }] } },
  { id: "ping-booking", title: "Get a Slack or Discord message for every booking", text: "Your team chat pings the moment someone books.", apps: ["bookings"],
    rule: { name: "Booking alerts", trigger: "booking", condition: {}, actions: [{ type: "webhook", value: "" }] } },
  { id: "ping-enquiry", title: "Send enquiries to Zapier, Make or your team chat", text: "Pass every enquiry to thousands of other tools: Google Sheets, Mailchimp, HubSpot and more.", apps: [],
    rule: { name: "Enquiries to other tools", trigger: "enquiry", condition: {}, actions: [{ type: "webhook", value: "" }] } },
];

export function describeCondition(r: Rule): string {
  const c = r.condition;
  if (r.trigger === "review") {
    if (c.minRating && c.maxRating) return `rated ${c.minRating} to ${c.maxRating} stars`;
    if (c.minRating) return `rated ${c.minRating} stars or more`;
    if (c.maxRating) return `rated ${c.maxRating} stars or fewer`;
  }
  if (r.trigger === "booking" && c.service) return `for ${c.service}`;
  return "";
}
