import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { rowToCustom, type CustomEmployee } from "./custom";

const COLS = "id,name,job,brief,look,skills,personality";

/** The employees this workspace made, oldest first (the order they joined). */
export async function listCustom(supabase: SupabaseClient, workspaceId: string): Promise<CustomEmployee[]> {
  const { data } = await supabase.from("custom_employees").select(COLS).eq("workspace_id", workspaceId).order("created_at");
  return ((data ?? []) as Record<string, unknown>[]).map(rowToCustom);
}

export async function getCustom(supabase: SupabaseClient, workspaceId: string, id: string): Promise<CustomEmployee | null> {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  const { data } = await supabase.from("custom_employees").select(COLS).eq("workspace_id", workspaceId).eq("id", id).maybeSingle();
  return data ? rowToCustom(data as Record<string, unknown>) : null;
}
