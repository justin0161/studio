import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { BRAIN_MAX_ENTRIES, brainText, type BrainEntry } from "./brain";

export const BRAIN_COLS = "id,kind,title,body,site_id,updated_at";

/**
 * The owner's business brain for one website: notes for that website plus notes for every website.
 * Read through Row Level Security, so only this workspace's notes come back. Empty if anything goes wrong.
 */
export async function loadBrain(supabase: SupabaseClient, workspaceId: string, siteId: string | null, opts: { all?: boolean } = {}): Promise<BrainEntry[]> {
  let q = supabase.from("business_brain").select(BRAIN_COLS).eq("workspace_id", workspaceId).order("updated_at", { ascending: false }).limit(BRAIN_MAX_ENTRIES);
  if (!opts.all) q = siteId ? q.or(`site_id.is.null,site_id.eq.${siteId}`) : q.is("site_id", null);
  const { data, error } = await q;
  if (error) return [];
  return (data ?? []) as BrainEntry[];
}

/** The brain notes that matter for one job, written out for the AI ("" when there are none). */
export async function brainFor(supabase: SupabaseClient, workspaceId: string, siteId: string | null, query: string): Promise<string> {
  return brainText(await loadBrain(supabase, workspaceId, siteId), query).text;
}
