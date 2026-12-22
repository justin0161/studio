"use server";

import { NO_WORKSPACES } from "@/lib/features";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { canManage, getContext } from "@/lib/data";
import { SUPABASE_URL } from "@/lib/config";
import { forgetSite } from "@/lib/current-site";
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

const dbMessage = (msg: string | undefined, fallback: string) => {
  const m = /^(?:WORKSPACE_LIMIT|NAME_REQUIRED|NOT_MEMBER): (.+)$/.exec(msg ?? "");
  return m ? m[1] : fallback;
};

/** Creates a new workspace (a separate business, on the Free plan) and opens it. */
export async function createWorkspace(name: string): Promise<{ ok: true; id: string } | { ok: false; error: string }> {
  await getContext();
  // Workspaces are switched off for now: every website lives in the one account.
  if (NO_WORKSPACES) return { ok: false, error: "Workspaces are switched off for now. Add more websites under My websites instead." };
  const clean = typeof name === "string" ? name.replace(/\s+/g, " ").trim().slice(0, 80) : "";
  if (!clean) return { ok: false, error: "Please enter a name." };
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("create_workspace", { p_name: clean });
  if (error || typeof data !== "string") return { ok: false, error: dbMessage(error?.message, "Couldn't create the workspace. Please try again.") };
  await forgetSite();
  revalidatePath("/", "layout");
  return { ok: true, id: data };
}

/** Opens another workspace this person belongs to. Everything in the app then shows and saves to it. */
export async function switchWorkspace(id: string): Promise<ActionResult> {
  const ctx = await getContext();
  if (typeof id !== "string" || !ctx.workspaces.some((w) => w.id === id)) return { ok: false, error: "That workspace isn't one of yours." };
  if (id === ctx.workspace.id) return { ok: true };
  const supabase = await createClient();
  const { error } = await supabase.rpc("switch_workspace", { p_workspace: id });
  if (error) return { ok: false, error: dbMessage(error.message, "Couldn't open that workspace. Please try again.") };
  await forgetSite();
  revalidatePath("/", "layout");
  return { ok: true };
}
