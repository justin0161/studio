// WhatsApp Chat: a floating button on the website that opens a WhatsApp chat with the business.
// It's a plain wa.me link, so there's nothing to connect and nothing to pay for.
const text = (v: unknown, max: number, d = "") => (typeof v === "string" ? v.replace(/\s+/g, " ").trim().slice(0, max) : d);

export type WhatsAppSettings = {
  /** The number in international format, digits only (e.g. 447700900123). Empty until the owner adds it. */
  number: string;
  /** The message that's typed in for the visitor when the chat opens. */
  message: string;
  /** The words on the button. */
  label: string;
  side: "right" | "left";
};

export const defaultWhatsApp = (brand = ""): WhatsAppSettings => ({
  number: "",
  message: brand ? `Hi ${brand}, I found you on your website and I'd like to ask about` : "Hi, I found you on your website and I'd like to ask about",
  label: "Chat on WhatsApp",
  side: "right",
});

/**
 * Turns what the owner typed into an international number: spaces, brackets and dashes go, a
 * leading + or 00 is dropped, and a UK number starting with 0 becomes 44. Returns "" if it can't
 * be a phone number (WhatsApp numbers are 8 to 15 digits).
 */
export function cleanNumber(raw: string): string {
  let d = String(raw ?? "").replace(/[^\d+]/g, "");
  if (d.startsWith("+")) d = d.slice(1);
  else if (d.startsWith("00")) d = d.slice(2);
  else if (/^0\d{9,10}$/.test(d)) d = `44${d.slice(1)}`;
  d = d.replace(/\D/g, "");
  return /^\d{8,15}$/.test(d) ? d : "";
}

export function normalizeWhatsApp(raw: unknown): WhatsAppSettings {
  const d = defaultWhatsApp();
  const o = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  return {
    number: cleanNumber(text(o.number, 30)),
    message: text(o.message, 300, d.message),
    label: text(o.label, 30) || d.label,
    side: o.side === "left" ? "left" : "right",
  };
}

/** The link that opens the chat, with the message filled in. */
export const whatsAppLink = (s: Pick<WhatsAppSettings, "number" | "message">) =>
  `https://wa.me/${s.number}${s.message ? `?text=${encodeURIComponent(s.message)}` : ""}`;
