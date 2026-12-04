// Email Signups: the popup or bar that turns visitors into subscribers.
const text = (v: unknown, max: number, d = "") => (typeof v === "string" ? v.trim().slice(0, max) : d);

export type SignupSettings = {
  style: "popup" | "bar";
  headline: string;
  text: string;
  button: string;
  /** Optional reward shown after signing up, such as a discount code. */
  offer: string;
  thanks: string;
  /** Seconds before the popup appears. */
  delay: number;
  askName: boolean;
};

export const defaultSignups = (brand = "us"): SignupSettings => ({
  style: "popup",
  headline: "Get 10% off your first visit",
  text: `Join the ${brand} list for news, offers and the odd tip. No spam, unsubscribe any time.`,
  button: "Join the list",
  offer: "",
  thanks: "You're on the list. Thank you!",
  delay: 8,
  askName: false,
});

export function normalizeSignups(raw: unknown): SignupSettings {
  const d = defaultSignups();
  const o = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const delay = Number(o.delay);
  return {
    style: o.style === "bar" ? "bar" : "popup",
    headline: text(o.headline, 80) || d.headline,
    text: text(o.text, 240, d.text),
    button: text(o.button, 30) || d.button,
    offer: text(o.offer, 40),
    thanks: text(o.thanks, 160) || d.thanks,
    delay: Number.isFinite(delay) ? Math.min(120, Math.max(0, Math.round(delay))) : d.delay,
    askName: typeof o.askName === "boolean" ? o.askName : d.askName,
  };
}
