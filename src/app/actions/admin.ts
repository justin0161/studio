"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { getContext } from "@/lib/data";
import { adminPanelAccess } from "@/lib/admin/page-access";
import type { ActionResult } from "./sites";

// While the panel is open to everyone (ADMIN_PAGE_OPEN), plans, prices and AI settings can be changed by
// anyone, using the server's own key. Making someone a platform admin always needs an admin account,
// checked here AND by a database trigger.
async function requireAdmin() {
  const ctx = await getContext();
  if (!ctx.profile.is_admin) throw new Error("Not allowed");
  return ctx;
}
async function panel() {
  const a = await adminPanelAccess();
  if (!a) throw new Error("Not allowed");
  return { db: a.db, userId: (await getContext()).userId };
}

export async function setWorkspacePlan(workspaceId: string, planId: string): Promise<ActionResult> {
  const ctx = await panel();
  const supabase = ctx.db;
  const { error } = await supabase.from("workspaces").update({ plan_id: planId }).eq("id", workspaceId);
  if (error) return { ok: false, error: error.message };
  await supabase.from("audit_log").insert({ actor_id: ctx.userId, workspace_id: workspaceId, action: "admin.set_plan", target: workspaceId, meta: { planId } });
  revalidatePath("/", "layout");
  return { ok: true };
}

export async function updatePlan(planId: string, values: { name: string; price_pennies: number; max_websites: number; ai_generations_per_month: number; ai_cost_cap_usd: number; team_members: number; custom_domains: boolean; remove_branding: boolean }): Promise<ActionResult> {
  const ctx = await panel();
  const v = values;
  if (![v.price_pennies, v.max_websites, v.ai_generations_per_month, v.team_members].every((n) => Number.isInteger(n) && n >= 0) || !(v.ai_cost_cap_usd >= 0))
    return { ok: false, error: "Numbers must be zero or more." };
  const supabase = ctx.db;
  const { error } = await supabase.from("plans").update({ ...v, name: v.name.slice(0, 40) }).eq("id", planId);
  if (error) return { ok: false, error: error.message };
  revalidatePath("/", "layout");
  return { ok: true };
}

export async function updateAiSettings(model: string, effort: string): Promise<ActionResult> {
  const ctx = await panel();
  if (!/^claude-[a-z0-9-]+$/.test(model)) return { ok: false, error: "Invalid model id." };
  if (!["low", "medium", "high"].includes(effort)) return { ok: false, error: "Invalid effort." };
  const supabase = ctx.db;
  const { error } = await supabase.from("platform_settings").update({ value: { model, effort }, updated_at: new Date().toISOString() }).eq("key", "ai");
  if (error) return { ok: false, error: error.message };
  revalidatePath("/admin");
  return { ok: true };
}

export async function setUserAdmin(userId: string, isAdmin: boolean): Promise<ActionResult> {
  const ctx = await requireAdmin();
  if (userId === ctx.userId && !isAdmin) return { ok: false, error: "You can't remove your own admin access." };
  const supabase = await createClient();
  const { error } = await supabase.from("profiles").update({ is_admin: isAdmin }).eq("id", userId);
  if (error) return { ok: false, error: error.message };
  revalidatePath("/admin");
  return { ok: true };
}
