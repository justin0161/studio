"use server";
// Testing only: switch the workspace to Business, or back to Free, without paying.
// The database checks the user is an owner or admin of the workspace (public.free_test_plan).
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { getContext } from "@/lib/data";
import { FREE_UPGRADES } from "@/lib/features";
import type { ActionResult } from "./sites";

export async function switchPlanFree(plan: "business" | "free"): Promise<ActionResult> {
  if (!FREE_UPGRADES) return { ok: false, error: "Free upgrades have ended." };
  if (plan !== "business" && plan !== "free") return { ok: false, error: "That plan can't be switched to for free." };
  const ctx = await getContext();
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("free_test_plan", { p_ws: ctx.workspace.id, p_plan: plan });
  const r = data as { ok?: boolean; error?: string } | null;
  if (error || !r?.ok) return { ok: false, error: r?.error ?? "Couldn't change your plan. Try again." };
  revalidatePath("/app", "layout");
  return { ok: true };
}
