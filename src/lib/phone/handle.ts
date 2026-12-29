import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { createAdminClient } from "@/lib/supabase/admin";
import { DOMAINS } from "@/lib/domains";
import { normalizeDoc } from "@/lib/site/schema";
import { factsFromDoc } from "@/lib/employees/work";
import { cleanSettings, isOpenAt } from "@/lib/employees/reception";
import { cleanThread, dotReply, newThread, opener, ownerAlert, threadSummary, type ThreadState } from "./conversation";
import { isWithheld, londonNow, messageReply, prettyUk, sayAndHangUp, toE164 } from "./numbers";
import { sendSms, validTwilioRequest } from "./twilio";

// What happens when Twilio tells us about a call or a text on one of Dot's numbers.

type Line = { id: string; workspace_id: string; site_id: string; business_number: string; dot_number: string; status: string; auto_reply: boolean };

/** The exact public address Twilio called, which its signature is worked out from. */
export function publicUrl(req: Request): string {
  const u = new URL(req.url);
  const base = DOMAINS?.app ? DOMAINS.app.origin : u.origin;
  return base + u.pathname + u.search;
}

/** The posted fields, but only if Twilio really sent them. */
export async function twilioForm(req: Request): Promise<Record<string, string> | null> {
  const form = await req.formData().catch(() => null);
  if (!form) return null;
  const params: Record<string, string> = {};
  form.forEach((v, k) => { if (typeof v === "string") params[k] = v; });
  return validTwilioRequest(publicUrl(req), params, req.headers.get("x-twilio-signature")) ? params : null;
}

async function lineFor(db: SupabaseClient, to: string): Promise<Line | null> {
  const { data } = await db.from("phone_lines").select("id,workspace_id,site_id,business_number,dot_number,status,auto_reply").eq("dot_number", toE164(to) || to).maybeSingle();
  return (data as Line | null) ?? null;
}

async function business(db: SupabaseClient, line: Line) {
  const [{ data: site }, { data: rs }] = await Promise.all([
    db.from("sites").select("name,draft").eq("id", line.site_id).maybeSingle(),
    db.from("reception_settings").select("settings").eq("site_id", line.site_id).maybeSingle(),
  ]);
  const f = factsFromDoc(normalizeDoc(site?.draft));
  if (!f.name) f.name = site?.name ?? "us";
  return { f, settings: cleanSettings(rs?.settings) };
}

async function threadFor(db: SupabaseClient, line: Line, caller: string) {
  const { data } = await db.from("phone_threads").select("id,state,lead_id").eq("line_id", line.id).eq("caller", caller).maybeSingle();
  if (data) return { id: data.id as string, state: cleanThread(data.state), leadId: (data.lead_id as string | null) ?? null };
  const { data: made } = await db.from("phone_threads").insert({ line_id: line.id, workspace_id: line.workspace_id, site_id: line.site_id, caller, state: newThread() }).select("id").single();
  return { id: made!.id as string, state: newThread(), leadId: null };
}

async function log(db: SupabaseClient, line: Line, threadId: string, m: { direction: "in" | "out"; kind?: "call" | "sms"; body: string; sid?: string | null; status?: string }) {
  await db.from("phone_messages").insert({ thread_id: threadId, workspace_id: line.workspace_id, site_id: line.site_id, direction: m.direction, kind: m.kind ?? "sms", body: m.body.slice(0, 1600), provider_sid: m.sid || null, status: m.status ?? "sent" });
}

/** The customer's enquiry in the owner's inbox: made at the missed call, kept up to date as they text. */
async function saveLead(db: SupabaseClient, line: Line, caller: string, t: { id: string; state: ThreadState; leadId: string | null }, unread: boolean) {
  const l = t.state.lead;
  const row = {
    name: l.name || null, phone: prettyUk(caller), page_path: "Missed call",
    message: t.state.said.length ? threadSummary(t.state) : `Missed call from ${prettyUk(caller)}. Dot texted them back straight away.`,
    data: { source: "dot", bucket: t.state.bucket, postcode: l.postcode, need: l.need, when: l.when, done: t.state.done },
    ...(unread ? { read_at: null } : {}),
  };
  if (t.leadId) { await db.from("leads").update(row).eq("id", t.leadId).eq("site_id", line.site_id); return t.leadId; }
  const { data } = await db.from("leads").insert({ ...row, site_id: line.site_id, workspace_id: line.workspace_id }).select("id").single();
  const id = (data?.id as string) ?? null;
  if (id) await db.from("phone_threads").update({ lead_id: id }).eq("id", t.id);
  return id;
}

/** A call came in that the business didn't answer (forwarded to Dot's number). */
export async function onMissedCall(p: Record<string, string>): Promise<string> {
  const db = createAdminClient();
  const line = await lineFor(db, p.To ?? "");
  if (!line || line.status !== "active") return sayAndHangUp("Sorry, this number isn't taking calls at the moment.");
  const caller = toE164(p.From ?? "") || (p.From ?? "");
  const { f, settings } = await business(db, line);
  if (isWithheld(p.From ?? "")) return sayAndHangUp(`Sorry we missed your call to ${f.name}. Your number is hidden, so we can't text you back. Please call again, or leave us a message on our website.`);

  const t = await threadFor(db, line, caller);
  await log(db, line, t.id, { direction: "in", kind: "call", body: "Missed call", sid: p.CallSid });
  // A fresh conversation each time they call again after the last one finished.
  if (t.state.done) t.state = newThread();
  const text = opener(f, settings, !isOpenAt(settings, londonNow()));
  if (line.auto_reply) {
    const sid = await sendSms(line.dot_number, caller, text);
    await log(db, line, t.id, { direction: "out", body: text, sid, status: sid ? "sent" : "failed" });
  } else {
    await log(db, line, t.id, { direction: "out", body: text, status: "draft" });
  }
  await db.from("phone_threads").update({ state: t.state, last_at: new Date().toISOString() }).eq("id", t.id);
  await saveLead(db, line, caller, t, true);
  return sayAndHangUp(line.auto_reply ? `Sorry we missed your call to ${f.name}. We've just sent you a text, so reply to it and we'll get back to you soon.` : `Sorry we missed your call to ${f.name}. We'll get back to you soon.`);
}

/** The customer texted Dot's number. */
export async function onText(p: Record<string, string>): Promise<string> {
  const db = createAdminClient();
  const line = await lineFor(db, p.To ?? "");
  if (!line || line.status !== "active") return messageReply(null);
  const caller = toE164(p.From ?? "") || (p.From ?? "");
  // Twilio may retry: handle each message once.
  if (p.MessageSid) {
    const { data: seen } = await db.from("phone_messages").select("id").eq("provider_sid", p.MessageSid).maybeSingle();
    if (seen) return messageReply(null);
  }
  const photos = Number(p.NumMedia ?? 0) > 0;
  const body = `${(p.Body ?? "").slice(0, 1600)}${photos ? " (photo attached)" : ""}`.trim();
  const t = await threadFor(db, line, caller);
  await log(db, line, t.id, { direction: "in", body, sid: p.MessageSid });

  const { f, settings } = await business(db, line);
  const turn = dotReply(f, settings, t.state, body);
  t.state = turn.state;
  await db.from("phone_threads").update({ state: t.state, last_at: new Date().toISOString() }).eq("id", t.id);
  await saveLead(db, line, caller, t, turn.alert);

  // Tell the owner by text when it's urgent, or when everything's in.
  if (turn.alert) await sendSms(line.dot_number, line.business_number, ownerAlert(t.state, prettyUk(caller)));

  if (!turn.reply) return messageReply(null);
  if (!line.auto_reply) { await log(db, line, t.id, { direction: "out", body: turn.reply, status: "draft" }); return messageReply(null); }
  await log(db, line, t.id, { direction: "out", body: turn.reply });
  return messageReply(turn.reply);
}
