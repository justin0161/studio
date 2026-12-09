"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { canManage, getContext } from "@/lib/data";
import { SUPABASE_URL } from "@/lib/config";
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


/** Sets (or clears) the signed-in person's profile photo. The photo must be in their own avatars folder. */
export async function setProfilePhoto(url: string | null): Promise<ActionResult> {
  const ctx = await getContext();
  if (ctx.isGuest) return { ok: false, error: "Create a free account to add a photo." };
  const folder = `${SUPABASE_URL}/storage/v1/object/public/avatars/${ctx.userId}/`;
  if (url !== null && (!url.startsWith(folder) || url.length > 480 || !/^[\w./:-]+$/.test(url))) return { ok: false, error: "That photo couldn't be used." };
  const supabase = await createClient();
  const { error } = await supabase.from("profiles").update({ avatar_url: url }).eq("id", ctx.userId);
  if (error) return { ok: false, error: "Couldn't save your photo. Please try again." };
  // Tidy up older photos so only the current one is kept.
  const { data: files } = await supabase.storage.from("avatars").list(ctx.userId, { limit: 100 });
  const keep = url ? url.slice(folder.length) : null;
  const old = (files ?? []).map((f) => f.name).filter((n) => n !== keep).map((n) => `${ctx.userId}/${n}`);
  if (old.length) await supabase.storage.from("avatars").remove(old);
  revalidatePath("/", "layout");
  return { ok: true };
}
