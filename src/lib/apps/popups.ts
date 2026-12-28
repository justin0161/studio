// Popups: Poppy's app. Friendly popups on the website that turn visitors into leads.
// Each popup asks for a few details (email, phone, name, a message), shows at the right moment
// (after a few seconds, part-way down the page, or as someone is about to leave) and sends what
// people enter to Enquiries, like the contact form. Pure, shared by the server, the owner's
// screen and the live website.
import { defaultChat, normalizeChat, type SiteChatSettings } from "./site-chat";

const text = (v: unknown, max: number, d = "") => (typeof v === "string" ? v.trim().slice(0, max) : d);
const bool = (v: unknown, d: boolean) => (typeof v === "boolean" ? v : d);
const num = (v: unknown, lo: number, hi: number, d: number) => { const n = Number(v); return Number.isFinite(n) ? Math.min(hi, Math.max(lo, Math.round(n))) : d; };

export type PopupTrigger = "delay" | "scroll" | "exit";
export type PopupLayout = "centre" | "corner";
export type PopupKind = "offer" | "callback" | "list" | "quote";
export type PopupFields = { name: boolean; email: boolean; phone: boolean; message: boolean };

export type Popup = {
  id: string;
  /** Only the owner sees this, like "Summer offer". */
  name: string;
  on: boolean;
  kind: PopupKind;
  headline: string;
  text: string;
  button: string;
  thanks: string;
  /** A reward shown after they send it, such as a discount code. */
  offer: string;
  fields: PopupFields;
  trigger: PopupTrigger;
  /** Seconds, for "delay". */
  delay: number;
  /** How far down the page (percent), for "scroll". */
  scroll: number;
  layout: PopupLayout;
  /** Every page, or one page by its slug ("" is the home page). */
  pages: "all" | { only: string };
  /** Days before someone who closed it sees it again. */
  quiet: number;
};

/** Popups, plus the chat assistant (see site-chat.ts), which lives in the same app. */
export type PopupSettings = { popups: Popup[]; chat: SiteChatSettings };

export const MAX_POPUPS = 6;

export const POPUP_KINDS: { id: PopupKind; label: string; hint: string }[] = [
  { id: "offer", label: "Offer", hint: "A discount for their email" },
  { id: "callback", label: "Call me back", hint: "Name and phone number" },
  { id: "list", label: "Join the list", hint: "Just their email" },
  { id: "quote", label: "Free quote", hint: "What they need, and how to reach them" },
];

/** A ready-made popup of each kind, written for the business. */
export function popupFromKind(kind: PopupKind, brand = "us", id = newPopupId()): Popup {
  const base = { id, on: true, kind, offer: "", layout: "centre" as PopupLayout, pages: "all" as const, quiet: 7, scroll: 50, delay: 8, trigger: "delay" as PopupTrigger };
  switch (kind) {
    case "callback":
      return { ...base, name: "Call me back", headline: "Want us to call you?", text: `Leave your number and someone from ${brand} will ring you back, usually the same day.`, button: "Call me back", thanks: "Thanks! We'll call you soon.",
        fields: { name: true, email: false, phone: true, message: false }, trigger: "scroll", layout: "corner" };
    case "list":
      return { ...base, name: "Email list", headline: "Hear it first", text: `News and offers from ${brand}, now and then. No spam, unsubscribe any time.`, button: "Sign me up", thanks: "You're on the list. Thank you!",
        fields: { name: false, email: true, phone: false, message: false }, delay: 12 };
    case "quote":
      return { ...base, name: "Free quote", headline: "Get a free quote", text: "Tell us what you need and we'll get back to you with a price. No obligation.", button: "Get my quote", thanks: "Thanks! We'll be in touch with your quote.",
        fields: { name: true, email: true, phone: true, message: true }, trigger: "exit" };
    default:
      return { ...base, name: "Welcome offer", headline: "10% off your first order", text: `Pop your email in and we'll send you a welcome code for ${brand}.`, button: "Get my code", thanks: "Here's your code. Enjoy!",
        offer: "WELCOME10", fields: { name: false, email: true, phone: false, message: false } };
  }
}

export const defaultPopups = (brand = "us"): PopupSettings => ({ popups: [popupFromKind("offer", brand, "p1")], chat: defaultChat(brand) });

export function newPopupId() {
  return `p${Math.random().toString(36).slice(2, 9)}`;
}

/** Whether a popup asks for a way to reach the person: an email or a phone number. */
export const reachable = (f: PopupFields) => f.email || f.phone;

export function normalizePopup(raw: unknown, i = 0): Popup {
  const o = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const kind: PopupKind = POPUP_KINDS.some((k) => k.id === o.kind) ? (o.kind as PopupKind) : "offer";
  const d = popupFromKind(kind, "us", "p");
  const f = (o.fields && typeof o.fields === "object" ? o.fields : {}) as Record<string, unknown>;
  const fields: PopupFields = { name: bool(f.name, d.fields.name), email: bool(f.email, d.fields.email), phone: bool(f.phone, d.fields.phone), message: bool(f.message, d.fields.message) };
  if (!reachable(fields)) fields.email = true;
  const pg = o.pages as unknown;
  const pages: Popup["pages"] = pg && typeof pg === "object" && typeof (pg as { only?: unknown }).only === "string"
    ? { only: text((pg as { only: string }).only, 120).replace(/^\/+|\/+$/g, "") } : "all";
  const id = typeof o.id === "string" && /^[a-z0-9]{1,12}$/i.test(o.id) ? o.id : `p${i + 1}`;
  return {
    id, kind, fields, pages,
    name: text(o.name, 40) || d.name,
    on: bool(o.on, true),
    headline: text(o.headline, 80) || d.headline,
    text: text(o.text, 240, d.text),
    button: text(o.button, 30) || d.button,
    thanks: text(o.thanks, 160) || d.thanks,
    offer: text(o.offer, 40),
    trigger: o.trigger === "scroll" || o.trigger === "exit" ? o.trigger : "delay",
    delay: num(o.delay, 0, 120, d.delay),
    scroll: num(o.scroll, 10, 90, 50),
    layout: o.layout === "corner" ? "corner" : "centre",
    quiet: num(o.quiet, 0, 90, 7),
  };
}

export function normalizePopups(raw: unknown): PopupSettings {
  const o = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const list = Array.isArray(o.popups) ? o.popups.slice(0, MAX_POPUPS).map(normalizePopup) : [];
  // Ids must be unique, so each popup's leads are counted on the right one.
  const seen = new Set<string>();
  for (const p of list) { while (seen.has(p.id)) p.id = `${p.id.slice(0, 10)}x`; seen.add(p.id); }
  return { popups: list, chat: normalizeChat(o.chat) };
}

/** The page a visitor is on, as a slug: "" for the home page. */
export const pageSlug = (path: string) => path.split(/[?#]/)[0].replace(/^\/+|\/+$/g, "");

/** The popup to show on a page: the first switched-on one meant for it. */
export function popupFor(s: Pick<PopupSettings, "popups">, path: string): Popup | null {
  const slug = pageSlug(path);
  return s.popups.find((p) => p.on && (p.pages === "all" || p.pages.only === slug)) ?? null;
}

/** When to show it, in words, for the owner. */
export function triggerLabel(p: Popup) {
  return p.trigger === "exit" ? "When someone is about to leave" : p.trigger === "scroll" ? `${p.scroll}% down the page` : p.delay ? `After ${p.delay} seconds` : "Straight away";
}

/** What the visitor sent, checked: the details the popup asked for, cleaned. */
export function checkLead(p: Popup, b: Record<string, unknown>): { ok: true; name: string; email: string; phone: string; message: string } | { ok: false; error: string } {
  const name = p.fields.name ? text(b.name, 200) : "";
  const email = p.fields.email ? text(b.email, 254) : "";
  const phone = p.fields.phone ? text(b.phone, 50) : "";
  const message = p.fields.message ? text(b.message, 2000) : "";
  const goodEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email), goodPhone = phone.replace(/\D/g, "").length >= 7;
  // Asking for both? Either will do, so nobody is turned away.
  if (p.fields.email && p.fields.phone) {
    if (email && !goodEmail) return { ok: false, error: "Please check your email." };
    if (phone && !goodPhone) return { ok: false, error: "Please check your phone number." };
    if (!goodEmail && !goodPhone) return { ok: false, error: "Please add your email or phone number." };
  } else if (p.fields.email && !goodEmail) return { ok: false, error: "Please enter a valid email." };
  else if (p.fields.phone && !goodPhone) return { ok: false, error: "Please enter a phone number." };
  return { ok: true, name, email, phone, message };
}
