// Quotes: the pure parts, shared by the owner's dashboard, the customer's page and the tests.
import { cleanNumber } from "./whatsapp";

export type QuoteItem = { label: string; qty: number; pricePence: number };
export type QuoteStatus = "draft" | "sent" | "viewed" | "accepted" | "declined" | "deposit_paid" | "confirmed" | "completed" | "cancelled";

/** The owner's quote settings, kept in site_apps.settings for the "quotes" app. */
export type QuoteSettings = {
  /** Deposit asked for on new quotes, as a percentage of the total (0 = no deposit). */
  depositPercent: number;
  /** How many days a new quote stays open. */
  validDays: number;
  /** The owner's own payment link for deposits (Stripe, SumUp, PayPal, Monzo…). */
  payLink: string;
  accountName: string;
  sortCode: string;
  accountNumber: string;
  /** Shown at the bottom of every quote. */
  terms: string;
  /** Contact details shown to customers; the website's are used when empty. */
  phone: string;
  email: string;
  /** Where to email the owner when a customer answers. */
  notifyEmail: string;
};

export const QUOTE_STATUSES: QuoteStatus[] = ["draft", "sent", "viewed", "accepted", "declined", "deposit_paid", "confirmed", "completed", "cancelled"];
export const isQuoteStatus = (v: unknown): v is QuoteStatus => typeof v === "string" && (QUOTE_STATUSES as string[]).includes(v);

/** Plain words for each step, with a tone for its badge. */
export const STATUS_INFO: Record<QuoteStatus, { label: string; tone: "muted" | "blue" | "amber" | "green" | "red" }> = {
  draft: { label: "Draft", tone: "muted" },
  sent: { label: "Sent", tone: "blue" },
  viewed: { label: "Opened", tone: "blue" },
  accepted: { label: "Accepted", tone: "amber" },
  declined: { label: "Declined", tone: "red" },
  deposit_paid: { label: "Deposit paid", tone: "green" },
  confirmed: { label: "Job confirmed", tone: "green" },
  completed: { label: "Done", tone: "muted" },
  cancelled: { label: "Cancelled", tone: "muted" },
};

const str = (v: unknown, n: number) => (typeof v === "string" ? v.replace(/\s+/g, " ").trim().slice(0, n) : "");
const int = (v: unknown, lo: number, hi: number, d: number) => {
  const n = typeof v === "number" ? v : typeof v === "string" && v.trim() ? Number(v) : NaN;
  return Number.isFinite(n) ? Math.min(hi, Math.max(lo, Math.round(n))) : d;
};

export const defaultQuoteSettings = (): QuoteSettings => ({
  depositPercent: 25, validDays: 30, payLink: "", accountName: "", sortCode: "", accountNumber: "",
  terms: "", phone: "", email: "", notifyEmail: "",
});

export function cleanPayLink(raw: unknown): string {
  const v = str(raw, 400);
  if (!v) return "";
  try {
    const u = new URL(/^https?:\/\//i.test(v) ? v : `https://${v}`);
    return u.protocol === "https:" && u.hostname.includes(".") ? u.toString() : "";
  } catch { return ""; }
}

export function normalizeQuoteSettings(raw: unknown): QuoteSettings {
  const d = defaultQuoteSettings();
  const o = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const digits = (v: unknown, n: number) => str(v, 20).replace(/\D/g, "").slice(0, n);
  const sort = digits(o.sortCode, 6);
  return {
    depositPercent: int(o.depositPercent, 0, 100, d.depositPercent),
    validDays: int(o.validDays, 1, 365, d.validDays),
    payLink: cleanPayLink(o.payLink),
    accountName: str(o.accountName, 80),
    sortCode: sort.length === 6 ? `${sort.slice(0, 2)}-${sort.slice(2, 4)}-${sort.slice(4)}` : "",
    accountNumber: digits(o.accountNumber, 8).length === 8 ? digits(o.accountNumber, 8) : "",
    terms: typeof o.terms === "string" ? o.terms.trim().slice(0, 1500) : "",
    phone: str(o.phone, 40),
    email: /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(str(o.email, 254)) ? str(o.email, 254) : "",
    notifyEmail: /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(str(o.notifyEmail, 254)) ? str(o.notifyEmail, 254) : "",
  };
}

/** Whether the customer will be shown a way to pay a deposit. */
export const canTakeDeposit = (s: Pick<QuoteSettings, "payLink" | "sortCode" | "accountNumber">) => Boolean(s.payLink || (s.sortCode && s.accountNumber));

/** Reads "£12.50", "12.5" or "12" as pence. */
export function parsePence(raw: unknown): number {
  if (typeof raw === "number") return Number.isFinite(raw) ? Math.max(0, Math.round(raw * 100)) : 0;
  const v = String(raw ?? "").replace(/[£,\s]/g, "");
  if (!/^\d{0,7}(\.\d{0,2})?$/.test(v) || !v || v === ".") return 0;
  return Math.round(Number(v) * 100);
}

export function cleanItems(raw: unknown): QuoteItem[] {
  if (!Array.isArray(raw)) return [];
  return raw.slice(0, 40).map((x) => {
    const o = (x && typeof x === "object" ? x : {}) as Record<string, unknown>;
    return { label: str(o.label, 160), qty: int(o.qty, 1, 9999, 1), pricePence: int(o.pricePence, 0, 10_000_000, 0) };
  }).filter((i) => i.label);
}

export const itemsTotal = (items: QuoteItem[]) => items.reduce((t, i) => t + i.qty * i.pricePence, 0);
/** The deposit for a total at a percentage, rounded to the nearest pound for tidy numbers over £20. */
export function depositFor(totalPence: number, percent: number): number {
  const raw = (totalPence * Math.min(100, Math.max(0, percent))) / 100;
  return Math.min(totalPence, raw >= 2000 ? Math.round(raw / 100) * 100 : Math.round(raw));
}

export function money(pence: number): string {
  const p = Math.round(pence);
  return `£${(p / 100).toLocaleString("en-GB", { minimumFractionDigits: p % 100 ? 2 : 0, maximumFractionDigits: 2 })}`;
}

export const quoteRef = (n: number) => `Q-${String(n).padStart(4, "0")}`;
const firstName = (name: string) => name.trim().split(/\s+/)[0] || "there";

/** The short message that goes with the link, for WhatsApp, a text or an email. */
export function quoteMessage(q: { customerName: string; title: string; totalPence: number; depositPence: number; number: number }, business: string, link: string): string {
  const what = q.title ? ` for ${q.title.charAt(0).toLowerCase()}${q.title.slice(1)}` : "";
  return [
    `Hi ${firstName(q.customerName)}, here's your quote${what} from ${business}: ${money(q.totalPence)}${q.depositPence ? ` (deposit ${money(q.depositPence)})` : ""}.`,
    `You can see the details and accept it here: ${link}`,
    "Any questions, just reply. Thanks!",
  ].join("\n\n");
}

export const whatsAppQuoteLink = (phone: string, message: string) => {
  const n = cleanNumber(phone);
  return `https://wa.me/${n}?text=${encodeURIComponent(message)}`;
};
export const smsQuoteLink = (phone: string, message: string) => `sms:${phone.replace(/[^\d+]/g, "")}?&body=${encodeURIComponent(message)}`;
export const canWhatsApp = (phone: string) => Boolean(cleanNumber(phone));
export const validEmail = (v: string) => v.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);

/** Whether a quote can still be answered on a given day (YYYY-MM-DD). */
export const quoteOpen = (status: QuoteStatus, validUntil: string | null, today: string) =>
  (status === "sent" || status === "viewed") && (!validUntil || validUntil >= today);

/** Today's date in the UK, as YYYY-MM-DD. */
export const ukToday = (d = new Date()) => d.toLocaleDateString("en-CA", { timeZone: "Europe/London" });
export const addDays = (ymd: string, days: number) => {
  const d = new Date(`${ymd}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
};
