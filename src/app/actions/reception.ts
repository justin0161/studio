"use server";
// Saving Dot's hours and rules for one website.
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { canEdit, getContext } from "@/lib/data";
import { getWorkspaceSites } from "@/lib/current-site";
import { cleanSettings, type ReceptionSettings } from "@/lib/employees/reception";
import type { ActionResult } from "./sites";

export async function saveReception(siteId: string, input: ReceptionSettings): Promise<ActionResult<{ settings: ReceptionSettings }>> {
  const ctx = await getContext();
  if (!canEdit(ctx.role)) return { ok: false, error: "You have view-only access." };
  const sites = await getWorkspaceSites();
  if (typeof siteId !== "string" || !sites.some((s) => s.id === siteId)) return { ok: false, error: "Choose a website first." };
  const settings = cleanSettings(input);
  const supabase = await createClient();
  const { error } = await supabase.from("reception_settings").upsert(
    { site_id: siteId, workspace_id: ctx.workspace.id, settings, updated_at: new Date().toISOString() },
    { onConflict: "site_id" },
  );
  if (error) return { ok: false, error: "Couldn't save Dot's settings. Please try again." };
  revalidatePath("/app/employees/reception");
  return { ok: true, settings };
}
