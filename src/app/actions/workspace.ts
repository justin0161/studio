"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { canManage, getContext, type Role } from "@/lib/data";
import type { ActionResult } from "./sites";

export async function switchWorkspace(workspaceId: string): Promise<ActionResult> {
  const ctx = await getContext();
  if (!ctx.workspaces.some((w) => w.id === workspaceId)) return { ok: false, error: "Workspace not found." };
  const supabase = await createClient();
  const { error } = await supabase.from("profiles").update({ current_workspace_id: workspaceId }).eq("id", ctx.userId);
  if (error) return { ok: false, error: error.message };
  revalidatePath("/", "layout");
  return { ok: true };
}

export async function createWorkspace(name: string): Promise<ActionResult<{ id: string }>> {
  const ctx = await getContext();
  const clean = name.trim().slice(0, 80);
  if (!clean) return { ok: false, error: "Please enter a name." };
  const supabase = await createClient();
  const { data, error } = await supabase.from("workspaces").insert({ name: clean, owner_id: ctx.userId }).select("id").single();
  if (error || !data) return { ok: false, error: error?.message ?? "Could not create workspace." };
  await supabase.from("profiles").update({ current_workspace_id: data.id }).eq("id", ctx.userId);
  revalidatePath("/", "layout");
  return { ok: true, id: data.id };
}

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

export async function inviteMember(email: string, role: Exclude<Role, "owner">): Promise<ActionResult<{ token: string }>> {
  const ctx = await getContext();
  if (!canManage(ctx.role)) return { ok: false, error: "Only owners and admins can invite people." };
  const clean = email.trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clean)) return { ok: false, error: "Please enter a valid email address." };
  if (!["admin", "editor", "viewer"].includes(role)) return { ok: false, error: "Invalid role." };
  const supabase = await createClient();
  const [{ count: members }, { count: pending }] = await Promise.all([
    supabase.from("workspace_members").select("user_id", { count: "exact", head: true }).eq("workspace_id", ctx.workspace.id),
    supabase.from("workspace_invitations").select("id", { count: "exact", head: true }).eq("workspace_id", ctx.workspace.id).is("accepted_at", null),
  ]);
  if ((members ?? 0) + (pending ?? 0) >= ctx.plan.team_members)
    return { ok: false, error: `The ${ctx.plan.name} plan includes ${ctx.plan.team_members} team member${ctx.plan.team_members === 1 ? "" : "s"}. Upgrade to invite more people.` };
  const { data, error } = await supabase.from("workspace_invitations").insert({ workspace_id: ctx.workspace.id, email: clean, role, invited_by: ctx.userId }).select("token").single();
  if (error || !data) return { ok: false, error: error?.message ?? "Could not create invitation." };
  await supabase.from("audit_log").insert({ actor_id: ctx.userId, workspace_id: ctx.workspace.id, action: "team.invite", target: clean, meta: { role } });
  revalidatePath("/app/team");
  return { ok: true, token: data.token };
}

export async function revokeInvite(id: string): Promise<ActionResult> {
  const ctx = await getContext();
  if (!canManage(ctx.role)) return { ok: false, error: "Not allowed." };
  const supabase = await createClient();
  const { error } = await supabase.from("workspace_invitations").delete().eq("id", id);
  if (error) return { ok: false, error: error.message };
  revalidatePath("/app/team");
  return { ok: true };
}

export async function changeMemberRole(userId: string, role: Exclude<Role, "owner">): Promise<ActionResult> {
  const ctx = await getContext();
  if (!canManage(ctx.role)) return { ok: false, error: "Not allowed." };
  if (!["admin", "editor", "viewer"].includes(role)) return { ok: false, error: "Invalid role." };
  const supabase = await createClient();
  const { data, error } = await supabase.from("workspace_members").update({ role }).eq("workspace_id", ctx.workspace.id).eq("user_id", userId).select("user_id");
  if (error) return { ok: false, error: error.message };
  if (!data?.length) return { ok: false, error: "That member's role can't be changed." };
  await supabase.from("audit_log").insert({ actor_id: ctx.userId, workspace_id: ctx.workspace.id, action: "team.role", target: userId, meta: { role } });
  revalidatePath("/app/team");
  return { ok: true };
}

export async function removeMember(userId: string): Promise<ActionResult> {
  const ctx = await getContext();
  const supabase = await createClient();
  const { data, error } = await supabase.from("workspace_members").delete().eq("workspace_id", ctx.workspace.id).eq("user_id", userId).select("user_id");
  if (error) return { ok: false, error: error.message };
  if (!data?.length) return { ok: false, error: "That member can't be removed." };
  await supabase.from("audit_log").insert({ actor_id: ctx.userId, workspace_id: ctx.workspace.id, action: "team.remove", target: userId });
  revalidatePath("/app/team");
  return { ok: true };
}

export async function acceptInvite(token: string) {
  await getContext();
  const supabase = await createClient();
  const { error } = await supabase.rpc("accept_invitation", { p_token: token });
  if (error) return { ok: false as const, error: error.message };
  revalidatePath("/", "layout");
  redirect("/app");
}
