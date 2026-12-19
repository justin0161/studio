import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { SocialPlan } from "@/lib/employees/social";
import { dueTimes } from "./schedule";

/**
 * Keep the posting queue in step with a saved plan: posts the owner approved for connected
 * accounts wait in the queue at their time; anything changed or unapproved comes out.
 * A post that is being posted right now is left alone, so it never goes out twice.
 */
export async function syncQueue(supabase: SupabaseClient, o: { workspaceId: string; siteId: string; workId: string; plan: SocialPlan; base: string; tz: string }) {
  const want = dueTimes(o.plan, o.base, o.tz);
  const { data } = await supabase.from("social_queue").select("id,piece_id,status").eq("work_id", o.workId).eq("workspace_id", o.workspaceId);
  const have = (data ?? []) as { id: string; piece_id: string; status: string }[];
  const gone = have.filter((h) => (h.status === "pending" || h.status === "failed") && !want.some((w) => w.piece_id === h.piece_id)).map((h) => h.id);
  if (gone.length) await supabase.from("social_queue").delete().in("id", gone).eq("workspace_id", o.workspaceId);
  const rows = want.filter((w) => !have.some((h) => h.piece_id === w.piece_id && h.status === "posting")).map((w) => ({
    workspace_id: o.workspaceId, site_id: o.siteId, work_id: o.workId, piece_id: w.piece_id, due_at: w.due_at,
    status: "pending", attempts: 0, error: "", updated_at: new Date().toISOString(),
  }));
  if (rows.length) await supabase.from("social_queue").upsert(rows, { onConflict: "work_id,piece_id" });
}

export type QueueItem = { work_id: string; piece_id: string; due_at: string; status: "pending" | "posting" | "done" | "failed"; error: string };

/** What's waiting to go out (or couldn't), for the calendar. */
export async function loadQueue(supabase: SupabaseClient, workspaceId: string, siteId: string): Promise<QueueItem[]> {
  const { data } = await supabase.from("social_queue").select("work_id,piece_id,due_at,status,error").eq("workspace_id", workspaceId).eq("site_id", siteId).in("status", ["pending", "posting", "failed"]).limit(500);
  return (data ?? []) as QueueItem[];
}
