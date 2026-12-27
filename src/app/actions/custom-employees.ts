"use server";

import { revalidatePath } from "next/cache";
import { canEdit, getContext } from "@/lib/data";
import { createClient } from "@/lib/supabase/server";
import { cleanLook, cleanName, cleanSkills, cleanText, MAX_CUSTOM } from "@/lib/employees/custom";

type Result = { ok: true; id: string } | { ok: false; error: string };

/** Make a new employee, or change one. Their skills must be ones Maxxe really has. */
export async function saveCustomEmployee(input: { id?: string; name: unknown; job: unknown; brief: unknown; look: unknown; skills: unknown; personality: unknown }): Promise<Result> {
  const ctx = await getContext();
  if (!canEdit(ctx.role)) return { ok: false, error: "You have view-only access." };
  const name = cleanName(input.name);
  const job = cleanText(input.job, 40);
  const skills = cleanSkills(input.skills);
  if (!name) return { ok: false, error: "Give your employee a name." };
  if (!job) return { ok: false, error: "Give your employee a job title." };
  if (!skills.length) return { ok: false, error: "Pick at least one thing they can do." };
  const row = { name, job, brief: cleanText(input.brief, 600), look: cleanLook(input.look), skills, personality: cleanText(input.personality, 160), updated_at: new Date().toISOString() };
  const supabase = await createClient();
  if (input.id) {
    if (!/^[0-9a-f-]{36}$/i.test(input.id)) return { ok: false, error: "Employee not found." };
    const { data, error } = await supabase.from("custom_employees").update(row).eq("id", input.id).eq("workspace_id", ctx.workspace.id).select("id").maybeSingle();
    if (error || !data) return { ok: false, error: "Couldn't save the changes. Try again." };
    revalidatePath("/app", "layout");
    return { ok: true, id: data.id as string };
  }
  const { data, error } = await supabase.from("custom_employees").insert({ ...row, workspace_id: ctx.workspace.id }).select("id").maybeSingle();
  if (error || !data) return { ok: false, error: error?.message.includes("limit") ? `You can have up to ${MAX_CUSTOM} of your own employees. Remove one to make room.` : "Couldn't make your employee. Try again." };
  revalidatePath("/app", "layout");
  return { ok: true, id: data.id as string };
}

/** Let an employee go. Their chats go with them. */
export async function deleteCustomEmployee(id: string): Promise<{ ok: true } | { ok: false; error: string }> {
  const ctx = await getContext();
  if (!canEdit(ctx.role)) return { ok: false, error: "You have view-only access." };
  if (!/^[0-9a-f-]{36}$/i.test(id)) return { ok: false, error: "Employee not found." };
  const supabase = await createClient();
  const { error } = await supabase.from("custom_employees").delete().eq("id", id).eq("workspace_id", ctx.workspace.id);
  if (error) return { ok: false, error: "Couldn't remove them. Try again." };
  revalidatePath("/app", "layout");
  return { ok: true };
}
