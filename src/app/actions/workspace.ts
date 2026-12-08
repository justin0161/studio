"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { canManage, getContext } from "@/lib/data";
import type { ActionResult } from "./sites";

export async function renameWorkspace(name: string): Promise<ActionResult> {
  const ctx = await getContext();
  if (!canManage(ctx.role)) return { ok: false, error: "Only owners and admins can rename the workspace." };
  const clean = name.trim().slice(0, 80);
  if (!clean) return { ok: false, error: "Please enter a name." };
  const supabase = await createClient();
  const { error } = await supabase.from("workspaces").update({ name: clean }).eq("id", ctx.workspace.id);
  if (error) return { ok: false, error: error.message };
  revalidatePath("/", "layout");
  return { ok: true };
}

export async function updateProfile(fullName: string): Promise<ActionResult> {
  const ctx = await getContext();
  const supabase = await createClient();
  const { error } = await supabase.from("profiles").update({ full_name: fullName.trim().slice(0, 100) }).eq("id", ctx.userId);
  if (error) return { ok: false, error: error.message };
  revalidatePath("/", "layout");
  return { ok: true };
}

