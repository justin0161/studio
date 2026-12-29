"use server";
// Connecting Dot's phone line for one website: a UK number from Twilio that the owner forwards
// their missed calls to. Only owners, admins and editors can change it.
import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { canEdit, getContext } from "@/lib/data";
import { getWorkspaceSites } from "@/lib/current-site";
import { DOMAINS } from "@/lib/domains";
import { toE164 } from "@/lib/phone/numbers";
import { buyUkNumber, phoneReady, releaseNumber } from "@/lib/phone/twilio";
import type { ActionResult } from "./sites";

async function allowed(siteId: string) {
  const ctx = await getContext();
  if (!canEdit(ctx.role)) return { error: "You have view-only access." } as const;
  const sites = await getWorkspaceSites();
  if (typeof siteId !== "string" || !sites.some((s) => s.id === siteId)) return { error: "Choose a website first." } as const;
  return { ctx } as const;
}

async function appOrigin() {
  if (DOMAINS?.app) return DOMAINS.app.origin;
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "";
  return `${host.startsWith("localhost") ? "http" : "https"}://${host}`;
}

export async function connectPhoneLine(siteId: string, businessNumber: string): Promise<ActionResult<{ dotNumber: string }>> {
  const a = await allowed(siteId);
  if ("error" in a) return { ok: false, error: a.error! };
  if (!phoneReady()) return { ok: false, error: "Phone lines aren't switched on for Maxxe yet." };
  const business = toE164(businessNumber);
  if (!business) return { ok: false, error: "Enter your business number as a UK number, like 07700 900123 or 0113 496 0000." };
  const supabase = await createClient();
  const { data: existing } = await supabase.from("phone_lines").select("dot_number").eq("site_id", siteId).maybeSingle();
  if (existing?.dot_number) return { ok: true, dotNumber: existing.dot_number };
  const origin = await appOrigin();
  const bought = await buyUkNumber(`${origin}/api/phone/voice`, `${origin}/api/phone/sms`);
  if (!bought.ok) return { ok: false, error: bought.error };
  const { error } = await supabase.from("phone_lines").upsert({
    workspace_id: a.ctx.workspace.id, site_id: siteId, business_number: business, dot_number: bought.number, provider_sid: bought.sid, status: "active", auto_reply: true, updated_at: new Date().toISOString(),
  }, { onConflict: "site_id" });
  if (error) { await releaseNumber(bought.sid); return { ok: false, error: "Couldn't save your phone line. Please try again." }; }
  revalidatePath("/app/phone");
  return { ok: true, dotNumber: bought.number };
}

export async function updatePhoneLine(siteId: string, patch: { autoReply?: boolean; paused?: boolean; businessNumber?: string }): Promise<ActionResult<object>> {
  const a = await allowed(siteId);
  if ("error" in a) return { ok: false, error: a.error! };
  const row: Record<string, unknown> = { updated_at: new Date().toISOString() };
  if (typeof patch.autoReply === "boolean") row.auto_reply = patch.autoReply;
  if (typeof patch.paused === "boolean") row.status = patch.paused ? "paused" : "active";
  if (typeof patch.businessNumber === "string") {
    const n = toE164(patch.businessNumber);
    if (!n) return { ok: false, error: "Enter a UK number, like 07700 900123." };
    row.business_number = n;
  }
  const supabase = await createClient();
  const { error } = await supabase.from("phone_lines").update(row).eq("site_id", siteId).eq("workspace_id", a.ctx.workspace.id);
  if (error) return { ok: false, error: "Couldn't save that. Please try again." };
  revalidatePath("/app/phone");
  return { ok: true };
}

export async function disconnectPhoneLine(siteId: string): Promise<ActionResult<object>> {
  const a = await allowed(siteId);
  if ("error" in a) return { ok: false, error: a.error! };
  const supabase = await createClient();
  const { data } = await supabase.from("phone_lines").select("provider_sid").eq("site_id", siteId).eq("workspace_id", a.ctx.workspace.id).maybeSingle();
  if (data?.provider_sid) await releaseNumber(data.provider_sid);
  await supabase.from("phone_lines").delete().eq("site_id", siteId).eq("workspace_id", a.ctx.workspace.id);
  revalidatePath("/app/phone");
  return { ok: true };
}
