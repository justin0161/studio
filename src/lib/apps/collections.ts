// The site-builder apps (Online Store, Directory, Property Listings, SaaS Kit, Events, Careers)
// all manage a collection of things on the website: products, listings, properties, roadmap
// ideas, changelog posts, events and jobs. Each kind is described once here, and the same
// description drives the owner's editor, the server-side cleaning and the public pages.
import { validTimezone, zonedTime, dateIn } from "./bookings";
import { cleanRich } from "./rich";

export type CollectionApp = "store" | "directory" | "properties" | "saas" | "events" | "jobs" | "blog";
export type Kind = "product" | "listing" | "property" | "roadmap" | "changelog" | "event" | "job" | "post";
export type ItemStatus = "draft" | "published" | "pending" | "hidden";

export const COLLECTION_APPS: CollectionApp[] = ["store", "directory", "properties", "saas", "events", "jobs", "blog"];
export const isCollectionApp = (v: unknown): v is CollectionApp => typeof v === "string" && (COLLECTION_APPS as string[]).includes(v);

export type FieldType = "text" | "textarea" | "money" | "int" | "select" | "images" | "list" | "url" | "email" | "phone" | "date" | "datetime" | "toggle" | "rich";
export type Field = {
  key: string;
  label: string;
  type: FieldType;
  required?: boolean;
  /** Characters for text, the largest value for numbers. */
  max?: number;
  min?: number;
  options?: readonly (readonly [string, string])[];
  placeholder?: string;
  help?: string;
  /** Sits beside the next half-width field in the editor. */
  half?: boolean;
  maxItems?: number;
  /** Stored in its own column (so the database can keep it exact) rather than in the item's data. */
  column?: "stock" | "capacity";
  /** Only shown when another field has one of these values. */
  showIf?: { key: string; is: string[] };
};
export type KindDef = { app: CollectionApp; kind: Kind; noun: string; plural: string; path: string; fields: Field[]; empty: string };

const opts = <T extends string>(...pairs: [T, string][]) => pairs as readonly (readonly [T, string])[];

export const PROPERTY_STATUS = opts(["available", "Available"], ["under_offer", "Under offer"], ["sold_stc", "Sold STC"], ["sold", "Sold"], ["let_agreed", "Let agreed"], ["let", "Let"]);
export const PROPERTY_TYPES = opts(["house", "House"], ["flat", "Flat / apartment"], ["bungalow", "Bungalow"], ["cottage", "Cottage"], ["townhouse", "Townhouse"], ["land", "Land / plot"], ["commercial", "Commercial"], ["other", "Other"]);
export const ROADMAP_STAGES = opts(["idea", "Ideas"], ["planned", "Planned"], ["in_progress", "In progress"], ["done", "Shipped"]);
export const CHANGELOG_TAGS = opts(["new", "New"], ["improved", "Improved"], ["fixed", "Fixed"]);
export const JOB_TYPES = opts(["full_time", "Full-time"], ["part_time", "Part-time"], ["contract", "Contract"], ["temporary", "Temporary"], ["internship", "Internship"], ["volunteer", "Volunteer"]);
export const WORKPLACES = opts(["onsite", "On-site"], ["hybrid", "Hybrid"], ["remote", "Remote"]);

export const KINDS: Record<Kind, KindDef> = {
  product: {
    app: "store", kind: "product", noun: "product", plural: "products", path: "shop",
    empty: "Add what you sell, with photos, a price and how many you have.",
    fields: [
      { key: "title", label: "Name", type: "text", required: true, max: 120, placeholder: "Hand-thrown mug" },
      { key: "images", label: "Photos", type: "images", maxItems: 8, help: "The first photo is the one shown in the shop." },
      { key: "price", label: "Price", type: "money", required: true, half: true },
      { key: "compareAt", label: "Was (optional)", type: "money", half: true, help: "Shows a sale price when it's higher than the price." },
      { key: "stock", label: "Stock", type: "int", min: 0, max: 1000000, column: "stock", half: true, help: "Leave empty if you never run out." },
      { key: "category", label: "Category", type: "text", max: 60, half: true, placeholder: "Mugs" },
      { key: "summary", label: "Short description", type: "text", max: 200, placeholder: "One line shown under the name" },
      { key: "description", label: "Full description", type: "textarea", max: 5000 },
      { key: "choicesLabel", label: "Options name", type: "text", max: 30, half: true, placeholder: "Size" },
      { key: "choices", label: "Options", type: "list", maxItems: 20, max: 60, half: true, help: "Customers pick one, e.g. Small, Medium, Large." },
    ],
  },
  listing: {
    app: "directory", kind: "listing", noun: "listing", plural: "listings", path: "directory",
    empty: "Add the businesses, places or people in your directory.",
    fields: [
      { key: "title", label: "Name", type: "text", required: true, max: 120, placeholder: "Harbour Street Bakery" },
      { key: "category", label: "Category", type: "select", options: [], half: true },
      { key: "area", label: "Town or area", type: "text", max: 80, half: true, placeholder: "Whitby" },
      { key: "summary", label: "Short description", type: "text", max: 300 },
      { key: "images", label: "Logo or photos", type: "images", maxItems: 6 },
      { key: "description", label: "About", type: "textarea", max: 5000 },
      { key: "website", label: "Website", type: "url", half: true, placeholder: "https://" },
      { key: "phone", label: "Phone", type: "phone", half: true },
      { key: "email", label: "Email", type: "email", half: true },
      { key: "address", label: "Address", type: "text", max: 300, half: true },
      { key: "hours", label: "Opening hours", type: "textarea", max: 600, placeholder: "Mon–Fri 9am–5pm" },
      { key: "tags", label: "Tags", type: "list", maxItems: 12, max: 40, help: "Words people might search for." },
    ],
  },
  property: {
    app: "properties", kind: "property", noun: "property", plural: "properties", path: "properties",
    empty: "Add homes and premises for sale or to let, with photos, key facts and a viewing request form.",
    fields: [
      { key: "title", label: "Headline", type: "text", required: true, max: 120, placeholder: "3 bedroom semi-detached house" },
      { key: "images", label: "Photos", type: "images", maxItems: 24, help: "The first photo leads the listing. Use the arrows to change the order." },
      { key: "listing", label: "For", type: "select", options: opts(["sale", "Sale"], ["rent", "Rent"]), half: true, required: true },
      { key: "propertyStatus", label: "Status", type: "select", options: PROPERTY_STATUS, half: true },
      { key: "price", label: "Price", type: "money", required: true, half: true },
      { key: "qualifier", label: "Price label", type: "select", half: true, showIf: { key: "listing", is: ["sale"] },
        options: opts(["", "None"], ["guide", "Guide price"], ["offers_over", "Offers over"], ["oiro", "Offers in region of"], ["fixed", "Fixed price"]) },
      { key: "period", label: "Rent per", type: "select", half: true, showIf: { key: "listing", is: ["rent"] }, options: opts(["pcm", "Month"], ["pw", "Week"]) },
      { key: "type", label: "Type", type: "select", options: PROPERTY_TYPES, half: true },
      { key: "beds", label: "Bedrooms", type: "int", min: 0, max: 50, half: true },
      { key: "baths", label: "Bathrooms", type: "int", min: 0, max: 50, half: true },
      { key: "receptions", label: "Reception rooms", type: "int", min: 0, max: 50, half: true },
      { key: "size", label: "Floor area", type: "int", min: 0, max: 1000000, half: true, help: "In the unit chosen in Settings." },
      { key: "location", label: "Area shown to visitors", type: "text", required: true, max: 120, half: true, placeholder: "Clifton, Bristol" },
      { key: "postcode", label: "Postcode (optional)", type: "text", max: 12, half: true },
      { key: "address", label: "Street address (optional)", type: "text", max: 200, help: "Only shown if you fill it in. Many agents just show the area." },
      { key: "tenure", label: "Tenure", type: "select", half: true, options: opts(["", "Not shown"], ["freehold", "Freehold"], ["leasehold", "Leasehold"], ["share", "Share of freehold"], ["commonhold", "Commonhold"]) },
      { key: "epc", label: "EPC rating", type: "select", half: true, options: opts(["", "Not shown"], ["A", "A"], ["B", "B"], ["C", "C"], ["D", "D"], ["E", "E"], ["F", "F"], ["G", "G"]) },
      { key: "features", label: "Key features", type: "list", maxItems: 12, max: 100, help: "Short points, e.g. South-facing garden." },
      { key: "description", label: "Description", type: "textarea", max: 8000 },
      { key: "floorplans", label: "Floor plans", type: "images", maxItems: 4 },
      { key: "video", label: "Video or virtual tour link", type: "url", placeholder: "https://" },
    ],
  },
  roadmap: {
    app: "saas", kind: "roadmap", noun: "roadmap item", plural: "roadmap", path: "roadmap",
    empty: "Share what you're planning and working on, and let customers vote for what they want most.",
    fields: [
      { key: "title", label: "Title", type: "text", required: true, max: 120, placeholder: "Dark mode" },
      { key: "stage", label: "Stage", type: "select", options: ROADMAP_STAGES },
      { key: "description", label: "Details", type: "textarea", max: 1000 },
    ],
  },
  changelog: {
    app: "saas", kind: "changelog", noun: "update", plural: "changelog", path: "changelog",
    empty: "Tell customers what's new. Each update gets its own page.",
    fields: [
      { key: "title", label: "Title", type: "text", required: true, max: 120, placeholder: "Faster exports" },
      { key: "date", label: "Date", type: "date", required: true, half: true },
      { key: "tag", label: "Type", type: "select", options: CHANGELOG_TAGS, half: true },
      { key: "body", label: "What changed", type: "textarea", required: true, max: 8000 },
      { key: "images", label: "Screenshot", type: "images", maxItems: 2 },
    ],
  },
  event: {
    app: "events", kind: "event", noun: "event", plural: "events", path: "events",
    empty: "Add classes, open days, workshops or launches. Visitors RSVP and you see who's coming.",
    fields: [
      { key: "title", label: "Name", type: "text", required: true, max: 120, placeholder: "Spring open day" },
      { key: "images", label: "Photo", type: "images", maxItems: 4 },
      { key: "starts", label: "Starts", type: "datetime", required: true, half: true },
      { key: "ends", label: "Ends", type: "datetime", half: true },
      { key: "venue", label: "Venue", type: "text", max: 120, half: true, placeholder: "The Old School Hall" },
      { key: "address", label: "Address", type: "text", max: 200, half: true },
      { key: "link", label: "Online joining link (optional)", type: "url", help: "Only shown to people after they RSVP." },
      { key: "price", label: "Price", type: "text", max: 60, half: true, placeholder: "Free", help: "Payment is taken by you, not online." },
      { key: "capacity", label: "Places", type: "int", min: 1, max: 100000, column: "capacity", half: true, help: "Leave empty for no limit." },
      { key: "rsvp", label: "Take RSVPs on the website", type: "toggle" },
      { key: "summary", label: "Short description", type: "text", max: 200 },
      { key: "description", label: "Details", type: "textarea", max: 5000 },
    ],
  },
  job: {
    app: "jobs", kind: "job", noun: "job", plural: "jobs", path: "careers",
    empty: "Post the roles you're hiring for. Applications arrive in your Enquiries and here.",
    fields: [
      { key: "title", label: "Job title", type: "text", required: true, max: 120, placeholder: "Senior barista" },
      { key: "team", label: "Team", type: "text", max: 60, half: true, placeholder: "Front of house" },
      { key: "location", label: "Location", type: "text", max: 120, half: true, placeholder: "Leeds" },
      { key: "workplace", label: "Workplace", type: "select", options: WORKPLACES, half: true },
      { key: "type", label: "Contract", type: "select", options: JOB_TYPES, half: true },
      { key: "salary", label: "Pay", type: "text", max: 80, half: true, placeholder: "£26,000–£29,000" },
      { key: "closes", label: "Closing date", type: "date", half: true },
      { key: "summary", label: "Short description", type: "text", max: 200 },
      { key: "description", label: "About the role", type: "textarea", max: 8000 },
      { key: "requirements", label: "What you'll need", type: "list", maxItems: 15, max: 160 },
      { key: "benefits", label: "What you'll get", type: "list", maxItems: 15, max: 160 },
    ],
  },
  post: {
    app: "blog", kind: "post", noun: "post", plural: "posts", path: "blog",
    empty: "Write news, tips and stories for your customers. Each post gets its own page that Google can find.",
    fields: [
      { key: "title", label: "Title", type: "text", required: true, max: 140, placeholder: "Add a title" },
      { key: "body", label: "Post", type: "rich", required: true },
      { key: "images", label: "Cover photo", type: "images", maxItems: 1 },
      { key: "imageAlt", label: "Describe the cover photo", type: "text", max: 200 },
      { key: "summary", label: "Short summary", type: "text", max: 300 },
      { key: "category", label: "Category", type: "text", max: 40 },
      { key: "tags", label: "Tags", type: "list", maxItems: 10, max: 40 },
      { key: "author", label: "Author", type: "text", max: 80 },
      { key: "date", label: "Date", type: "date" },
      { key: "seoTitle", label: "Title in Google", type: "text", max: 70 },
      { key: "seoDescription", label: "Description in Google", type: "text", max: 170 },
    ],
  },
};

export const KINDS_FOR: Record<CollectionApp, Kind[]> = {
  store: ["product"], directory: ["listing"], properties: ["property"], saas: ["roadmap", "changelog"], events: ["event"], jobs: ["job"], blog: ["post"],
};
export const isKind = (v: unknown): v is Kind => typeof v === "string" && v in KINDS;

/* ---------------------------------------------------------------- cleaning */

const str = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");
export const MONEY_RE = /^\d{1,7}(\.\d{1,2})?$/;
/** Money as a number with at most two decimals, or null when blank or not a price. */
export function money(v: unknown): number | null {
  const s = typeof v === "number" ? String(v) : typeof v === "string" ? v.trim().replace(/[,£$€\s]/g, "") : "";
  if (!s) return null;
  const n = Number(s);
  if (!Number.isFinite(n) || n < 0 || n > 9_999_999.99) return null;
  return Math.round(n * 100) / 100;
}
export function int(v: unknown, min: number, max: number): number | null {
  const n = typeof v === "number" ? v : typeof v === "string" && v.trim() ? Number(v) : NaN;
  if (!Number.isFinite(n)) return null;
  return Math.min(max, Math.max(min, Math.round(n)));
}
export function webUrl(v: unknown): string {
  const s = str(v, 500);
  if (!s) return "";
  try {
    const u = new URL(/^https?:\/\//i.test(s) ? s : `https://${s}`);
    if (u.protocol !== "https:" && u.protocol !== "http:") return "";
    if (!u.hostname.includes(".") || /[\s<>"]/.test(s)) return "";
    return u.toString();
  } catch { return ""; }
}
const imageUrl = (v: unknown) => {
  const s = str(v, 600);
  return /^https:\/\/[^\s<>"']+$/.test(s) ? s : "";
};
export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const DATE = /^\d{4}-\d{2}-\d{2}$/;

/** Cleans one item's details. Event times arrive as local "YYYY-MM-DDTHH:MM" in `timezone` and are stored in UTC. */
export function cleanItem(kind: Kind, raw: unknown, ctx: { timezone?: string; categories?: string[] } = {}) {
  const o = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const data: Record<string, unknown> = {};
  const columns: { stock?: number | null; capacity?: number | null } = {};
  for (const f of KINDS[kind].fields) {
    const v = o[f.key];
    let out: unknown;
    switch (f.type) {
      case "text": case "textarea": out = str(v, f.max ?? (f.type === "text" ? 120 : 5000)); break;
      case "money": out = money(v); break;
      case "int": out = int(v, f.min ?? 0, f.max ?? 1_000_000); break;
      case "select": {
        const options = f.key === "category" && kind === "listing" ? (ctx.categories ?? []).map((c) => [c, c] as const) : f.options ?? [];
        out = options.some(([k]) => k === v) ? v : "";
        if (f.key === "category" && kind === "listing" && !out && typeof v === "string" && !(ctx.categories ?? []).length) out = str(v, 60);
        break;
      }
      case "images": out = (Array.isArray(v) ? v : []).map(imageUrl).filter(Boolean).slice(0, f.maxItems ?? 8); break;
      case "list": out = [...new Set((Array.isArray(v) ? v : typeof v === "string" ? v.split("\n") : []).map((x) => str(x, f.max ?? 120)).filter(Boolean))].slice(0, f.maxItems ?? 12); break;
      case "url": out = webUrl(v); break;
      case "email": { const e = str(v, 254).toLowerCase(); out = EMAIL_RE.test(e) ? e : ""; break; }
      case "phone": { const p = str(v, 40); out = /^[0-9+() .\-]{5,40}$/.test(p) ? p : ""; break; }
      case "date": out = typeof v === "string" && DATE.test(v) ? v : ""; break;
      case "datetime": out = toUtc(v, ctx.timezone); break;
      case "toggle": out = typeof v === "boolean" ? v : f.key === "rsvp"; break;
      case "rich": out = cleanRich(v) ?? ""; break;
    }
    if (f.column) { columns[f.column] = out as number | null; continue; }
    if (out === "" || out === null || (Array.isArray(out) && !out.length)) continue;
    data[f.key] = out;
  }
  // A sale price only makes sense when it's higher than the price.
  if (kind === "product" && typeof data.compareAt === "number" && (typeof data.price !== "number" || data.compareAt <= data.price)) delete data.compareAt;
  if (kind === "product" && !(data.choices as string[] | undefined)?.length) delete data.choicesLabel;
  if (kind === "event" && typeof data.ends === "string" && typeof data.starts === "string" && data.ends <= data.starts) delete data.ends;
  if (kind === "property") { if (data.listing === "rent") delete data.qualifier; else delete data.period; }
  return { data, ...columns };
}

/** What's missing before an item can go live, in plain English. */
export function missing(kind: Kind, data: Record<string, unknown>): string[] {
  return KINDS[kind].fields.filter((f) => f.required && !f.column && (data[f.key] === undefined || data[f.key] === "")).map((f) => f.label);
}

/** Local wall-clock time in a time zone to a UTC ISO string. Accepts ISO strings unchanged. */
export function toUtc(v: unknown, tz?: string): string {
  if (typeof v !== "string") return "";
  const m = /^(\d{4}-\d{2}-\d{2})T(\d{2}:\d{2})$/.exec(v.trim());
  if (m) return new Date(zonedTime(m[1], m[2], validTimezone(tz))).toISOString();
  return /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d+)?)?Z$/.test(v) ? new Date(v).toISOString() : "";
}
/** A UTC ISO time as "YYYY-MM-DDTHH:MM" in a time zone, for a datetime-local input. */
export function toLocalInput(iso: unknown, tz?: string): string {
  if (typeof iso !== "string" || !iso) return "";
  const at = Date.parse(iso);
  if (!Number.isFinite(at)) return "";
  const zone = validTimezone(tz);
  const time = new Intl.DateTimeFormat("en-GB", { timeZone: zone, hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(at);
  return `${dateIn(at, zone)}T${time}`;
}

/* ---------------------------------------------------------------- items as stored */

export type Item = {
  id: string; kind: Kind; slug: string; status: ItemStatus; featured: boolean; sort: number;
  data: Record<string, unknown>; stock: number | null; capacity: number | null; taken: number; votes: number;
  created_at: string; updated_at: string; submitter_email?: string | null;
};

export function normalizeItems(raw: unknown): Item[] {
  return (Array.isArray(raw) ? raw : []).flatMap((r): Item[] => {
    const o = (r && typeof r === "object" ? r : {}) as Record<string, unknown>;
    if (typeof o.id !== "string" || !isKind(o.kind) || typeof o.slug !== "string") return [];
    return [{
      id: o.id, kind: o.kind, slug: o.slug, status: (["draft", "published", "pending", "hidden"].includes(o.status as string) ? o.status : "published") as ItemStatus,
      featured: o.featured === true, sort: typeof o.sort === "number" ? o.sort : 0,
      data: o.data && typeof o.data === "object" && !Array.isArray(o.data) ? (o.data as Record<string, unknown>) : {},
      stock: typeof o.stock === "number" ? o.stock : null, capacity: typeof o.capacity === "number" ? o.capacity : null,
      taken: typeof o.taken === "number" ? o.taken : 0, votes: typeof o.votes === "number" ? o.votes : 0,
      created_at: String(o.created_at ?? ""), updated_at: String(o.updated_at ?? ""), submitter_email: typeof o.submitter_email === "string" ? o.submitter_email : null,
    }];
  });
}

// Typed readers for an item's details.
export const t = (i: Item, k: string) => (typeof i.data[k] === "string" ? (i.data[k] as string) : "");
export const n = (i: Item, k: string) => (typeof i.data[k] === "number" ? (i.data[k] as number) : null);
export const list = (i: Item, k: string) => (Array.isArray(i.data[k]) ? (i.data[k] as unknown[]).filter((x): x is string => typeof x === "string") : []);
export const optionLabel = (options: readonly (readonly [string, string])[], v: string) => options.find(([k]) => k === v)?.[1] ?? "";

/* ---------------------------------------------------------------- money */

export const CURRENCIES = ["GBP", "USD", "EUR", "CAD", "AUD", "NZD", "CHF", "SEK", "NOK", "DKK", "PLN", "JPY", "INR", "ZAR", "AED", "SGD", "HKD", "MXN", "BRL"] as const;
export const validCurrency = (v: unknown) => (typeof v === "string" && (CURRENCIES as readonly string[]).includes(v) ? v : "GBP");

export function formatMoney(amount: number, currency: string, opts: { always2?: boolean } = {}) {
  const whole = Math.round(amount * 100) % 100 === 0 && !opts.always2;
  try {
    return new Intl.NumberFormat("en-GB", { style: "currency", currency: validCurrency(currency), minimumFractionDigits: whole ? 0 : 2, maximumFractionDigits: 2 }).format(amount);
  } catch { return `${amount.toFixed(2)} ${currency}`; }
}

/* ---------------------------------------------------------------- app settings */

export type ShippingOption = { name: string; price: number; note: string; address: boolean };
export type PaymentId = "invoice" | "bank" | "collection";
export type PaymentMethod = { id: PaymentId; on: boolean; label: string; instructions: string };
export type StoreSettings = { navLabel: string; currency: string; intro: string; shipping: ShippingOption[]; freeOver: number | null; payments: PaymentMethod[]; thanks: string };
export const PAYMENT_DEFAULTS: Record<PaymentId, Omit<PaymentMethod, "on">> = {
  invoice: { id: "invoice", label: "Pay by card (we'll send a payment link)", instructions: "We'll email you a secure link to pay by card, usually within one working day. Your order is reserved until then." },
  bank: { id: "bank", label: "Bank transfer", instructions: "Please pay by bank transfer, using your order number as the reference. Our bank details: (add them in the Store settings)." },
  collection: { id: "collection", label: "Pay when you collect", instructions: "Pay by card or cash when you collect your order." },
};

export const defaultStore = (): StoreSettings => ({
  navLabel: "Shop", currency: "GBP", intro: "",
  shipping: [{ name: "Delivery", price: 0, note: "", address: true }],
  freeOver: null,
  payments: [{ ...PAYMENT_DEFAULTS.invoice, on: true }, { ...PAYMENT_DEFAULTS.bank, on: false }, { ...PAYMENT_DEFAULTS.collection, on: false }],
  thanks: "Thank you for your order! We've got it and will be in touch by email.",
});

export function normalizeStore(raw: unknown): StoreSettings {
  const d = defaultStore();
  const o = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const seen = new Set<string>();
  const shipping = (Array.isArray(o.shipping) ? o.shipping : []).flatMap((x): ShippingOption[] => {
    const s = (x && typeof x === "object" ? x : {}) as Record<string, unknown>;
    const name = str(s.name, 60);
    if (!name || seen.has(name.toLowerCase())) return [];
    seen.add(name.toLowerCase());
    return [{ name, price: money(s.price) ?? 0, note: str(s.note, 120), address: s.address !== false }];
  }).slice(0, 8);
  const given = new Map((Array.isArray(o.payments) ? o.payments : []).map((p) => [(p as Record<string, unknown>)?.id, p as Record<string, unknown>]));
  const payments = (Object.keys(PAYMENT_DEFAULTS) as PaymentId[]).map((id): PaymentMethod => {
    const p = given.get(id);
    const base = PAYMENT_DEFAULTS[id];
    return { id, on: p ? p.on === true : d.payments.find((x) => x.id === id)!.on, label: str(p?.label, 80) || base.label, instructions: str(p?.instructions, 1000) || base.instructions };
  });
  // There must always be a way to pay.
  if (!payments.some((p) => p.on)) payments[0].on = true;
  return {
    navLabel: str(o.navLabel, 24) || d.navLabel, currency: validCurrency(o.currency), intro: str(o.intro, 400),
    shipping: shipping.length ? shipping : d.shipping, freeOver: money(o.freeOver) || null, payments,
    thanks: str(o.thanks, 400) || d.thanks,
  };
}

export type DirectorySettings = { navLabel: string; title: string; intro: string; categories: string[]; submissions: boolean; submitIntro: string };
export const defaultDirectory = (brand = ""): DirectorySettings => ({
  navLabel: "Directory", title: brand ? `The ${brand} directory` : "Directory", intro: "", categories: [], submissions: false,
  submitIntro: "Tell us about your business. We check every listing before it appears.",
});
export function normalizeDirectory(raw: unknown): DirectorySettings {
  const d = defaultDirectory();
  const o = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const categories = [...new Set((Array.isArray(o.categories) ? o.categories : []).map((c) => str(c, 60)).filter(Boolean))].slice(0, 40);
  return { navLabel: str(o.navLabel, 24) || d.navLabel, title: str(o.title, 80) || d.title, intro: str(o.intro, 400), categories, submissions: o.submissions === true, submitIntro: str(o.submitIntro, 300) || d.submitIntro };
}

export type PropertySettings = { navLabel: string; currency: string; areaUnit: "sqft" | "sqm"; intro: string; mortgage: boolean; rate: number; deposit: number; term: number };
export const defaultProperties = (): PropertySettings => ({ navLabel: "Properties", currency: "GBP", areaUnit: "sqft", intro: "", mortgage: true, rate: 4.5, deposit: 10, term: 25 });
export function normalizeProperties(raw: unknown): PropertySettings {
  const d = defaultProperties();
  const o = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const num = (v: unknown, lo: number, hi: number, def: number) => { const x = typeof v === "number" ? v : Number(v); return Number.isFinite(x) ? Math.min(hi, Math.max(lo, Math.round(x * 100) / 100)) : def; };
  return {
    navLabel: str(o.navLabel, 24) || d.navLabel, currency: validCurrency(o.currency), areaUnit: o.areaUnit === "sqm" ? "sqm" : "sqft", intro: str(o.intro, 400),
    mortgage: o.mortgage !== false, rate: num(o.rate, 0, 20, d.rate), deposit: num(o.deposit, 0, 100, d.deposit), term: Math.round(num(o.term, 1, 40, d.term)),
  };
}

export type Plan = { name: string; monthly: number | null; yearly: number | null; blurb: string; features: string[]; highlight: boolean; cta: string; href: string };
export type SaasSettings = {
  navLabel: string; currency: string; pricingTitle: string; pricingIntro: string; yearlyNote: string; plans: Plan[];
  waitlist: { on: boolean; headline: string; text: string; button: string };
  roadmap: { on: boolean; ideas: boolean };
  changelog: { on: boolean };
};
export const defaultSaas = (): SaasSettings => ({
  navLabel: "Pricing", currency: "GBP", pricingTitle: "Simple, honest pricing", pricingIntro: "", yearlyNote: "", plans: [],
  waitlist: { on: true, headline: "Get early access", text: "Join the waitlist and we'll let you in as soon as there's room. Share your link to move up the list.", button: "Join the waitlist" },
  roadmap: { on: true, ideas: true }, changelog: { on: true },
});
/** A plan's button goes to the waitlist, a page on this website, or a full https address (e.g. your app's sign-up or a payment link). */
export function planHref(v: unknown): string {
  const s = str(v, 500);
  if (s === "#waitlist") return s;
  if (/^\/[a-z0-9\-/]*$/i.test(s)) return s;
  return webUrl(s);
}
export function normalizeSaas(raw: unknown): SaasSettings {
  const d = defaultSaas();
  const o = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const w = (o.waitlist && typeof o.waitlist === "object" ? o.waitlist : {}) as Record<string, unknown>;
  const r = (o.roadmap && typeof o.roadmap === "object" ? o.roadmap : {}) as Record<string, unknown>;
  const c = (o.changelog && typeof o.changelog === "object" ? o.changelog : {}) as Record<string, unknown>;
  const plans = (Array.isArray(o.plans) ? o.plans : []).flatMap((x): Plan[] => {
    const p = (x && typeof x === "object" ? x : {}) as Record<string, unknown>;
    const name = str(p.name, 40);
    if (!name) return [];
    return [{
      name, monthly: money(p.monthly), yearly: money(p.yearly), blurb: str(p.blurb, 160),
      features: [...new Set((Array.isArray(p.features) ? p.features : []).map((f) => str(f, 100)).filter(Boolean))].slice(0, 15),
      highlight: p.highlight === true, cta: str(p.cta, 30) || "Get started", href: planHref(p.href) || "#waitlist",
    }];
  }).slice(0, 4);
  // At most one plan is highlighted.
  let seen = false;
  for (const p of plans) { if (p.highlight && seen) p.highlight = false; if (p.highlight) seen = true; }
  return {
    navLabel: str(o.navLabel, 24) || d.navLabel, currency: validCurrency(o.currency), pricingTitle: str(o.pricingTitle, 80) || d.pricingTitle,
    pricingIntro: str(o.pricingIntro, 300), yearlyNote: str(o.yearlyNote, 40), plans,
    waitlist: { on: typeof w.on === "boolean" ? w.on : d.waitlist.on, headline: str(w.headline, 80) || d.waitlist.headline, text: str(w.text, 300) || d.waitlist.text, button: str(w.button, 30) || d.waitlist.button },
    roadmap: { on: typeof r.on === "boolean" ? r.on : true, ideas: typeof r.ideas === "boolean" ? r.ideas : true },
    changelog: { on: typeof c.on === "boolean" ? c.on : true },
  };
}

export type EventSettings = { navLabel: string; timezone: string; intro: string };
export const defaultEvents = (): EventSettings => ({ navLabel: "Events", timezone: "Europe/London", intro: "" });
export function normalizeEvents(raw: unknown): EventSettings {
  const o = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  return { navLabel: str(o.navLabel, 24) || "Events", timezone: validTimezone(o.timezone), intro: str(o.intro, 400) };
}

export type BlogSettings = { navLabel: string; title: string; intro: string; author: string; showAuthor: boolean; nav: boolean };
export const defaultBlog = (brand = ""): BlogSettings => ({ navLabel: "Blog", title: "Blog", intro: brand ? `News, tips and stories from ${brand}.` : "", author: "", showAuthor: true, nav: true });
export function normalizeBlog(raw: unknown): BlogSettings {
  const o = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  return {
    navLabel: str(o.navLabel, 24) || "Blog", title: str(o.title, 80) || "Blog", intro: str(o.intro, 400), author: str(o.author, 80),
    showAuthor: o.showAuthor !== false, nav: o.nav !== false,
  };
}

export type JobSettings = { navLabel: string; intro: string; why: string[] };
export const defaultJobs = (): JobSettings => ({ navLabel: "Careers", intro: "", why: [] });
export function normalizeJobs(raw: unknown): JobSettings {
  const o = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  return { navLabel: str(o.navLabel, 24) || "Careers", intro: str(o.intro, 600), why: [...new Set((Array.isArray(o.why) ? o.why : []).map((x) => str(x, 140)).filter(Boolean))].slice(0, 8) };
}

/* ---------------------------------------------------------------- property maths */

/** Monthly repayment on a repayment mortgage. Shown to visitors as an estimate only. */
export function monthlyRepayment(price: number, depositPct: number, ratePct: number, years: number): number {
  const loan = Math.max(0, price * (1 - depositPct / 100));
  const months = Math.max(1, Math.round(years * 12));
  const r = ratePct / 100 / 12;
  if (r === 0) return loan / months;
  return (loan * r) / (1 - Math.pow(1 + r, -months));
}

export function propertyPrice(i: Item, currency: string): { main: string; label: string } {
  const p = n(i, "price");
  if (p === null) return { main: "Price on application", label: "" };
  const main = formatMoney(p, currency);
  if (t(i, "listing") === "rent") return { main, label: t(i, "period") === "pw" ? "per week" : "per month" };
  const q = { guide: "Guide price", offers_over: "Offers over", oiro: "Offers in region of", fixed: "Fixed price" }[t(i, "qualifier")] ?? "";
  return { main, label: q };
}

/** Upcoming events first (soonest first), then past ones (most recent first). */
export function sortEvents(items: Item[], now: number) {
  const at = (i: Item) => Date.parse(t(i, "starts")) || 0;
  const end = (i: Item) => Date.parse(t(i, "ends")) || at(i) + 2 * 3600_000;
  return {
    upcoming: items.filter((i) => end(i) >= now).sort((a, b) => at(a) - at(b)),
    past: items.filter((i) => end(i) < now).sort((a, b) => at(b) - at(a)),
  };
}

/** Open jobs: not past their closing date (the closing day itself still counts). */
export const jobOpen = (i: Item, today: string) => !t(i, "closes") || t(i, "closes") >= today;
