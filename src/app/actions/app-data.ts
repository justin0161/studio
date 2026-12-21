"use server";

// Changes owners make to what their apps have collected: bookings, reviews, subscribers and contacts.
// Row Level Security limits every change to the user's own workspace and to editors and above.
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { canEdit, getContext } from "@/lib/data";
import { BOOKING_STATUS, type BookingStatus } from "@/lib/apps/bookings";
import { REVIEW_STATUS, type ReviewStatus } from "@/lib/apps/reviews";
import { cleanTag, isStage } from "@/lib/apps/contacts";
import { webhookAllowed, webhookService } from "@/lib/apps/automations";
import type { ActionResult } from "./sites";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

async function editor() {
  const ctx = await getContext();
  if (!canEdit(ctx.role)) return { error: "You don't have permission to change this." } as const;
  return { ctx, supabase: await createClient() } as const;
}

const done = (app: string) => revalidatePath(`/app/apps/${app}`, "layout");

async function update(table: string, app: string, id: string, values: Record<string, unknown>): Promise<ActionResult> {
  if (!UUID.test(id)) return { ok: false, error: "Not found." };
  const e = await editor();
  if ("error" in e) return { ok: false, error: e.error! };
  const { data, error } = await e.supabase.from(table).update(values).eq("id", id).eq("workspace_id", e.ctx.workspace.id).select("id");
  if (error || !data?.length) return { ok: false, error: "Couldn't save that change." };
  done(app);
  return { ok: true };
}

async function remove(table: string, app: string, id: string): Promise<ActionResult> {
  if (!UUID.test(id)) return { ok: false, error: "Not found." };
  const e = await editor();
  if ("error" in e) return { ok: false, error: e.error! };
  const { data, error } = await e.supabase.from(table).delete().eq("id", id).eq("workspace_id", e.ctx.workspace.id).select("id");
  if (error || !data?.length) return { ok: false, error: "Couldn't delete that." };
  done(app);
  return { ok: true };
}

export async function setBookingStatus(id: string, status: BookingStatus) {
  if (!(status in BOOKING_STATUS)) return { ok: false, error: "Unknown status." } as ActionResult;
  return update("bookings", "bookings", id, { status });
}

export async function setReviewStatus(id: string, status: ReviewStatus) {
  if (!(status in REVIEW_STATUS)) return { ok: false, error: "Unknown status." } as ActionResult;
  const r = await update("reviews", "reviews", id, { status });
  revalidatePath("/s", "layout");
  return r;
}

export async function replyToReview(id: string, reply: string) {
  const r = await update("reviews", "reviews", id, { reply: reply.trim().slice(0, 2000) || null });
  revalidatePath("/s", "layout");
  return r;
}

export async function deleteReview(id: string) {
  const r = await remove("reviews", "reviews", id);
  revalidatePath("/s", "layout");
  return r;
}

export async function deleteSubscriber(id: string) {
  return remove("subscribers", "signups", id);
}

export async function updateContact(id: string, patch: { stage?: string; tags?: string[]; notes?: string; name?: string | null; phone?: string | null }) {
  const values: Record<string, unknown> = {};
  if (patch.stage !== undefined) { if (!isStage(patch.stage)) return { ok: false, error: "Unknown stage." } as ActionResult; values.stage = patch.stage; }
  if (patch.tags !== undefined) values.tags = [...new Set(patch.tags.map(cleanTag).filter(Boolean))].slice(0, 20);
  if (patch.notes !== undefined) values.notes = String(patch.notes).slice(0, 5000);
  if (patch.name !== undefined) values.name = String(patch.name ?? "").trim().slice(0, 200) || null;
  if (patch.phone !== undefined) values.phone = String(patch.phone ?? "").trim().slice(0, 50) || null;
  return update("contacts", "contacts", id, values);
}

export async function deleteContact(id: string) {
  return remove("contacts", "contacts", id);
}

export async function addContact(siteId: string, input: { email: string; name: string; phone: string }): Promise<ActionResult<{ id: string }>> {
  if (!UUID.test(siteId)) return { ok: false, error: "Website not found." };
  const e = await editor();
  if ("error" in e) return { ok: false, error: e.error! };
  const email = input.email.trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) return { ok: false, error: "Please enter a valid email." };
  const { data, error } = await e.supabase.from("contacts").insert({
    site_id: siteId, workspace_id: e.ctx.workspace.id, email, name: input.name.trim().slice(0, 200) || null, phone: input.phone.trim().slice(0, 50) || null, sources: ["manual"],
  }).select("id").single();
  if (error) return { ok: false, error: error.code === "23505" ? "That person is already in your contacts." : "Couldn't add the contact." };
  done("contacts");
  return { ok: true, id: data.id as string };
}

/** Sends a test message so owners can see a webhook works before relying on it. */
export async function testWebhook(url: string): Promise<ActionResult<{ service: string }>> {
  const e = await editor();
  if ("error" in e) return { ok: false, error: e.error! };
  if (!webhookAllowed(url)) return { ok: false, error: "Use a Slack, Discord, Zapier, Make, Google Chat, Teams, Pipedream or n8n webhook address starting with https://" };
  const service = webhookService(url);
  const summary = `Test from Work Office App Automations for ${e.ctx.workspace.name}. If you can see this, it works!`;
  const body = service === "Discord" ? { content: summary } : ["Slack", "Google Chat", "Microsoft Teams"].includes(service) ? { text: summary } : { event: "test", summary, sent_at: new Date().toISOString() };
  try {
    const res = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body), redirect: "error", signal: AbortSignal.timeout(8000) });
    if (!res.ok) return { ok: false, error: `${service} answered with an error (${res.status}). Check the address is complete and still active.` };
    return { ok: true, service };
  } catch {
    return { ok: false, error: `Couldn't reach ${service}. Check the address and try again.` };
  }
}
