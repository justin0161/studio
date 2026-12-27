"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient, hasAdminKey } from "@/lib/supabase/admin";
import { canEdit, getContext } from "@/lib/data";
import { requestOrigin } from "@/lib/apps/public";
import { mailReady, sendMail } from "@/lib/mail/send";
import { cleanItems, isQuoteStatus, itemsTotal, money, normalizeQuoteSettings, quoteMessage, quoteRef, validEmail, type QuoteItem, type QuoteStatus } from "@/lib/apps/quotes";
import type { ActionResult } from "./sites";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export type QuoteRow = {
  id: string; site_id: string; token: string; number: number; title: string;
  customer_name: string; customer_email: string; customer_phone: string; items: QuoteItem[]; notes: string;
  total_pence: number; deposit_pence: number; valid_until: string | null; status: QuoteStatus; sent_via: string[];
  sent_at: string | null; viewed_at: string | null; accepted_at: string | null; accepted_name: string | null;
  preferred_date: string | null; customer_note: string | null; declined_at: string | null; deposit_paid_at: string | null;
  job_date: string | null; confirmed_at: string | null; created_at: string; updated_at: string;
};
const COLS = "id,site_id,token,number,title,customer_name,customer_email,customer_phone,items,notes,total_pence,deposit_pence,valid_until,status,sent_via,sent_at,viewed_at,accepted_at,accepted_name,preferred_date,customer_note,declined_at,deposit_paid_at,job_date,confirmed_at,created_at,updated_at";

async function editor() {
  const ctx = await getContext();
  if (!canEdit(ctx.role)) return { error: "You have view-only access." } as const;
  return { ctx, supabase: await createClient() } as const;
}
const str = (v: unknown, n: number) => (typeof v === "string" ? v.replace(/\s+/g, " ").trim().slice(0, n) : "");
const done = (siteId: string) => revalidatePath(`/app/apps/quotes/${siteId}`);

export async function quoteLink(token: string) { return `${await requestOrigin()}/q/${token}`; }

/** Creates a quote or changes one that hasn't been answered yet. */
export async function saveQuote(siteId: string, raw: Record<string, unknown>): Promise<ActionResult<{ quote: QuoteRow }>> {
  if (!UUID.test(siteId)) return { ok: false, error: "Website not found." };
  const r = await editor();
  if ("error" in r) return { ok: false, error: r.error! };
  const { ctx, supabase } = r;
  const items = cleanItems(raw.items);
  const customer_name = str(raw.customerName, 120);
  if (!customer_name) return { ok: false, error: "Add the customer's name." };
  if (!items.length) return { ok: false, error: "Add at least one thing to the quote, with a price." };
  const total = itemsTotal(items);
  const deposit = Math.min(total, Math.max(0, Math.round(Number(raw.depositPence) || 0)));
  const email = str(raw.customerEmail, 254);
  if (email && !validEmail(email)) return { ok: false, error: "That email address doesn't look right." };
  const valid = typeof raw.validUntil === "string" && /^\d{4}-\d{2}-\d{2}$/.test(raw.validUntil) ? raw.validUntil : null;
  const fields = {
    title: str(raw.title, 120), customer_name, customer_email: email, customer_phone: str(raw.customerPhone, 40),
    items, notes: typeof raw.notes === "string" ? raw.notes.trim().slice(0, 3000) : "",
    total_pence: total, deposit_pence: deposit, valid_until: valid, updated_at: new Date().toISOString(),
  };
  const id = typeof raw.id === "string" && UUID.test(raw.id) ? raw.id : null;
  if (id) {
    const { data, error } = await supabase.from("quotes").update(fields).eq("id", id).eq("workspace_id", ctx.workspace.id).in("status", ["draft", "sent", "viewed"]).select(COLS).maybeSingle();
    if (error || !data) return { ok: false, error: "This quote has been answered, so it can't be changed. Make a new one instead." };
    done(siteId);
    return { ok: true, quote: data as QuoteRow };
  }
  const { data: site } = await supabase.from("sites").select("id").eq("id", siteId).eq("workspace_id", ctx.workspace.id).maybeSingle();
  if (!site) return { ok: false, error: "Website not found." };
  // Numbered per website; retried once if two quotes are saved at the same moment.
  for (let attempt = 0; attempt < 2; attempt++) {
    const { data: last } = await supabase.from("quotes").select("number").eq("site_id", siteId).order("number", { ascending: false }).limit(1).maybeSingle();
    const { data, error } = await supabase.from("quotes").insert({ ...fields, site_id: siteId, workspace_id: ctx.workspace.id, number: (last?.number ?? 0) + 1 }).select(COLS).maybeSingle();
    if (data) { done(siteId); return { ok: true, quote: data as QuoteRow }; }
    if (error?.code !== "23505") break;
  }
  return { ok: false, error: "Couldn't save the quote. Please try again." };
}

/** Marks a quote as sent the way the owner chose (WhatsApp, text, copied link…). */
export async function markQuoteSent(id: string, via: string): Promise<ActionResult<{ quote: QuoteRow }>> {
  if (!UUID.test(id)) return { ok: false, error: "Quote not found." };
  const r = await editor();
  if ("error" in r) return { ok: false, error: r.error! };
  const { data: q } = await r.supabase.from("quotes").select(COLS).eq("id", id).eq("workspace_id", r.ctx.workspace.id).maybeSingle();
  if (!q) return { ok: false, error: "Quote not found." };
  const row = q as QuoteRow;
  const how = ["whatsapp", "text", "email", "link"].includes(via) ? via : "link";
  const patch: Record<string, unknown> = { sent_via: [...new Set([...(row.sent_via ?? []), how])].slice(0, 6), updated_at: new Date().toISOString() };
  if (row.status === "draft") { patch.status = "sent"; patch.sent_at = new Date().toISOString(); }
  const { data } = await r.supabase.from("quotes").update(patch).eq("id", id).select(COLS).maybeSingle();
  done(row.site_id);
  return data ? { ok: true, quote: data as QuoteRow } : { ok: false, error: "Couldn't update the quote." };
}

/** Emails the quote to the customer from Maxxe, with replies going to the business. */
export async function emailQuote(id: string): Promise<ActionResult<{ quote: QuoteRow }>> {
  if (!mailReady()) return { ok: false, error: "Sending email from Maxxe isn't set up yet. Use your own email instead." };
  if (!UUID.test(id)) return { ok: false, error: "Quote not found." };
  const r = await editor();
  if ("error" in r) return { ok: false, error: r.error! };
  const { data: q } = await r.supabase.from("quotes").select(COLS).eq("id", id).eq("workspace_id", r.ctx.workspace.id).maybeSingle();
  if (!q) return { ok: false, error: "Quote not found." };
  const row = q as QuoteRow;
  if (!validEmail(row.customer_email)) return { ok: false, error: "Add the customer's email address first." };
  const [{ data: site }, { data: app }] = await Promise.all([
    r.supabase.from("sites").select("name").eq("id", row.site_id).maybeSingle(),
    r.supabase.from("site_apps").select("settings").eq("site_id", row.site_id).eq("app_id", "quotes").maybeSingle(),
  ]);
  const cfg = normalizeQuoteSettings(app?.settings);
  const business = site?.name ?? "us";
  const link = await quoteLink(row.token);
  const text = quoteMessage({ customerName: row.customer_name, title: row.title, totalPence: row.total_pence, depositPence: row.deposit_pence, number: row.number }, business, link);
  const sent = await sendMail({
    to: row.customer_email, subject: `Your quote from ${business}`.slice(0, 180), text,
    html: quoteEmailHtml(business, row, link), replyTo: cfg.email || undefined,
  });
  if (!sent.ok) return { ok: false, error: "The email couldn't be sent. Try again, or use your own email." };
  return markQuoteSent(id, "email");
}

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
function quoteEmailHtml(business: string, q: QuoteRow, link: string) {
  return `<!doctype html><html><body style="margin:0;background:#f4f6fb;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#0f172a">
<div style="max-width:520px;margin:0 auto;padding:28px 16px"><div style="background:#fff;border-radius:18px;padding:28px;border:1px solid #e5e9f2">
<p style="margin:0 0 4px;font-size:13px;color:#64748b">${esc(business)} · ${quoteRef(q.number)}</p>
<h1 style="margin:0 0 6px;font-size:22px;line-height:1.3">Hi ${esc(q.customer_name.split(" ")[0] ?? "")}, here's your quote</h1>
${q.title ? `<p style="margin:0 0 18px;font-size:15px;color:#475569">${esc(q.title)}</p>` : ""}
<p style="margin:0;font-size:32px;font-weight:700;letter-spacing:-0.02em">${money(q.total_pence)}</p>
${q.deposit_pence ? `<p style="margin:4px 0 0;font-size:14px;color:#475569">Deposit to book: ${money(q.deposit_pence)}</p>` : ""}
<a href="${esc(link)}" style="display:block;margin:24px 0 0;background:#0f172a;color:#fff;text-align:center;padding:14px;border-radius:12px;font-weight:600;text-decoration:none">See your quote and accept</a>
<p style="margin:16px 0 0;font-size:13px;color:#64748b">Any questions? Just reply to this email.</p>
</div><p style="text-align:center;font-size:12px;color:#94a3b8;margin:16px 0 0">Sent for ${esc(business)} by Maxxe</p></div></body></html>`;
}

/** Moves a quote on: deposit paid, job confirmed (with a date), done or cancelled. */
export async function setQuoteStatus(id: string, status: string, jobDate?: string): Promise<ActionResult<{ quote: QuoteRow }>> {
  if (!UUID.test(id) || !isQuoteStatus(status) || !["accepted", "deposit_paid", "confirmed", "completed", "cancelled"].includes(status)) return { ok: false, error: "Can't do that." };
  const r = await editor();
  if ("error" in r) return { ok: false, error: r.error! };
  const now = new Date().toISOString();
  const patch: Record<string, unknown> = { status, updated_at: now };
  if (status === "deposit_paid") patch.deposit_paid_at = now;
  if (status === "accepted") patch.deposit_paid_at = null;
  if (status === "confirmed") {
    patch.confirmed_at = now;
    if (jobDate) { const d = new Date(jobDate); if (Number.isNaN(d.getTime())) return { ok: false, error: "Pick a date for the job." }; patch.job_date = d.toISOString(); }
  }
  const { data } = await r.supabase.from("quotes").update(patch).eq("id", id).eq("workspace_id", r.ctx.workspace.id).select(COLS).maybeSingle();
  if (!data) return { ok: false, error: "Couldn't update the quote." };
  done((data as QuoteRow).site_id);
  return { ok: true, quote: data as QuoteRow };
}

export async function deleteQuote(id: string): Promise<ActionResult> {
  if (!UUID.test(id)) return { ok: false, error: "Quote not found." };
  const r = await editor();
  if ("error" in r) return { ok: false, error: r.error! };
  const { data } = await r.supabase.from("quotes").delete().eq("id", id).eq("workspace_id", r.ctx.workspace.id).select("site_id").maybeSingle();
  if (data) done(data.site_id);
  return { ok: true };
}

/** The customer's answer, from their quote page. The owner is emailed when that's set up. */
export async function answerQuote(token: string, action: "accept" | "decline", name: string, date: string, note: string): Promise<ActionResult> {
  if (!UUID.test(token)) return { ok: false, error: "This quote could not be found." };
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("respond_quote", { p_token: token, p_action: action, p_name: name.slice(0, 120), p_date: date.slice(0, 80), p_note: note.slice(0, 1000) });
  const res = (data ?? {}) as { ok?: boolean; error?: string; siteId?: string; id?: string };
  if (error || !res.ok) return { ok: false, error: res.error ?? "Something went wrong. Please try again." };
  if (res.siteId && res.id) await notifyOwner(res.siteId, res.id).catch(() => {});
  return { ok: true };
}

async function notifyOwner(siteId: string, quoteId: string) {
  if (!mailReady() || !hasAdminKey()) return;
  const admin = createAdminClient();
  const [{ data: q }, { data: app }, { data: leads }, { data: site }] = await Promise.all([
    admin.from("quotes").select(COLS).eq("id", quoteId).maybeSingle(),
    admin.from("site_apps").select("settings").eq("site_id", siteId).eq("app_id", "quotes").maybeSingle(),
    admin.from("lead_settings").select("email").eq("site_id", siteId).maybeSingle(),
    admin.from("sites").select("name").eq("id", siteId).maybeSingle(),
  ]);
  const to = normalizeQuoteSettings(app?.settings).notifyEmail || (leads?.email as string | undefined) || "";
  if (!q || !validEmail(to)) return;
  const row = q as QuoteRow;
  const yes = row.status === "accepted";
  const dash = `${await requestOrigin()}/app/apps/quotes/${siteId}`;
  const lines = [
    yes ? `${row.accepted_name ?? row.customer_name} accepted quote ${quoteRef(row.number)} (${money(row.total_pence)}).` : `${row.customer_name} declined quote ${quoteRef(row.number)}.`,
    row.preferred_date ? `Preferred date: ${row.preferred_date}` : "",
    row.customer_note ? `Their note: ${row.customer_note}` : "",
    yes && row.deposit_pence ? `They've been shown how to pay the ${money(row.deposit_pence)} deposit. Mark it as paid when it arrives.` : "",
    `Open your quotes: ${dash}`,
  ].filter(Boolean);
  await sendMail({
    to, subject: `${yes ? "Accepted" : "Declined"}: ${quoteRef(row.number)} from ${row.customer_name} · ${site?.name ?? ""}`.slice(0, 180),
    text: lines.join("\n\n"),
    html: `<div style="font-family:-apple-system,Segoe UI,Roboto,sans-serif;font-size:15px;line-height:1.6;color:#0f172a;max-width:520px">${lines.map((l) => `<p>${esc(l)}</p>`).join("")}</div>`,
    replyTo: validEmail(row.customer_email) ? row.customer_email : undefined,
  });
}
