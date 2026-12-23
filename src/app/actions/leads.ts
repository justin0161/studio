"use server";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { canEdit, getContext } from "@/lib/data";
import { isDelivery, sendsEmail, validEmail } from "@/lib/mail/lead-email";
import type { ActionResult } from "./sites";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Where a website's contact-form messages go: the Enquiries inbox, an email address, or both. */
export async function saveLeadDelivery(siteId: string, delivery: string, email: string): Promise<ActionResult> {
  if (!UUID.test(siteId) || !isDelivery(delivery)) return { ok: false, error: "Something went wrong. Please try again." };
  const ctx = await getContext();
  if (!canEdit(ctx.role)) return { ok: false, error: "You don't have permission to change this." };
  const to = email.trim().toLowerCase();
  if (sendsEmail(delivery) && !validEmail(to)) return { ok: false, error: "Please enter a valid email address." };
  const supabase = await createClient();
  const { data: site } = await supabase.from("sites").select("id").eq("id", siteId).eq("workspace_id", ctx.workspace.id).maybeSingle();
  if (!site) return { ok: false, error: "Website not found." };
  const { error } = await supabase.from("lead_settings").upsert({
    site_id: siteId, workspace_id: ctx.workspace.id, delivery, email: to || null, updated_by: ctx.userId, updated_at: new Date().toISOString(),
  });
  if (error) return { ok: false, error: "Couldn't save. Please try again." };
  revalidatePath("/app/leads");
  return { ok: true };
}
