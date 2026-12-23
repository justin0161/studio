/** The email an owner gets when someone fills in the contact form on their website. */

export type LeadDelivery = "dashboard" | "email" | "both";
export const DELIVERIES: LeadDelivery[] = ["dashboard", "email", "both"];
export const isDelivery = (v: unknown): v is LeadDelivery => typeof v === "string" && (DELIVERIES as string[]).includes(v);
export const sendsEmail = (d: LeadDelivery) => d === "email" || d === "both";
export const validEmail = (v: string) => v.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
// Header-safe: no line breaks, kept short.
const oneLine = (s: string, n: number) => s.replace(/[\r\n]+/g, " ").trim().slice(0, n);

export type LeadEmailInput = { site: string; name: string; email: string; phone?: string; message: string; path?: string; inbox: string };

export function leadEmail(l: LeadEmailInput) {
  const subject = oneLine(`New enquiry from ${l.name} via ${l.site}`, 180);
  const rows: [string, string][] = [["Name", l.name], ["Email", l.email], ...(l.phone ? [["Phone", l.phone] as [string, string]] : []), ...(l.path ? [["Page", l.path] as [string, string]] : [])];
  const text = [
    `Someone sent a message through ${l.site}.`, "",
    ...rows.map(([k, v]) => `${k}: ${v}`), "",
    l.message, "",
    "Reply to this email to answer them.",
    `See all your enquiries: ${l.inbox}`,
  ].join("\n");
  const html = `<!doctype html><html><body style="margin:0;background:#f4f6fb;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#0f172a">
<div style="max-width:560px;margin:0 auto;padding:28px 16px">
<div style="background:#ffffff;border-radius:16px;padding:28px;border:1px solid #e5e9f2">
<p style="margin:0 0 4px;font-size:13px;color:#2563eb;font-weight:600">New enquiry</p>
<h1 style="margin:0 0 18px;font-size:20px;line-height:1.3">${esc(l.name)} sent a message through ${esc(l.site)}</h1>
<table style="width:100%;border-collapse:collapse;font-size:14px;margin-bottom:18px">${rows.map(([k, v]) => `<tr><td style="padding:6px 0;color:#64748b;width:72px;vertical-align:top">${k}</td><td style="padding:6px 0">${k === "Email" ? `<a href="mailto:${esc(v)}" style="color:#2563eb">${esc(v)}</a>` : esc(v)}</td></tr>`).join("")}</table>
<div style="background:#f4f6fb;border-radius:12px;padding:16px;font-size:15px;line-height:1.6;white-space:pre-line">${esc(l.message)}</div>
<p style="margin:18px 0 0;font-size:13px;color:#64748b">Reply to this email to answer ${esc(l.name)} directly.</p>
</div>
<p style="text-align:center;font-size:12px;color:#94a3b8;margin:16px 0 0"><a href="${esc(l.inbox)}" style="color:#64748b">See all your enquiries</a> · Sent by Maxxe</p>
</div></body></html>`;
  return { subject, text, html, replyTo: validEmail(l.email) ? l.email : undefined };
}
