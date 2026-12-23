import "server-only";

/*
 * Sends email through Resend (resend.com). Both settings live only in the server's environment
 * (Vercel → Project → Settings → Environment Variables), never in code or the browser:
 *   RESEND_API_KEY  the API key from Resend
 *   RESEND_FROM     a sender on a domain verified in Resend, e.g. "Maxxe <messages@yourdomain>"
 * Without them nothing is sent, and messages still land in the Enquiries inbox.
 */

const key = () => (process.env.RESEND_API_KEY ?? "").trim();
const from = () => (process.env.RESEND_FROM ?? "").trim();

/** Whether email can be sent: the key and a sender are both set. */
export const mailReady = () => key().startsWith("re_") && from().includes("@");

export type Mail = { to: string; subject: string; html: string; text: string; replyTo?: string };

export async function sendMail(m: Mail): Promise<{ ok: true } | { ok: false; error: string }> {
  if (!mailReady()) return { ok: false, error: "Email sending isn't set up." };
  try {
    const r = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${key()}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from: from(), to: [m.to], subject: m.subject, html: m.html, text: m.text, ...(m.replyTo ? { reply_to: m.replyTo } : {}) }),
      signal: AbortSignal.timeout(8000),
    });
    if (!r.ok) return { ok: false, error: `Email service answered ${r.status}.` };
    return { ok: true };
  } catch {
    return { ok: false, error: "Couldn't reach the email service." };
  }
}
