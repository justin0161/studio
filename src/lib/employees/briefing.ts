import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { AppContext } from "@/lib/data";
import { normalizeDoc } from "@/lib/site/schema";
import type { EmployeeId } from "./roster";
import { factsFromDoc, seoChecks } from "./work";

export type WorkRow = {
  id: string; site_id: string | null; employee: EmployeeId; source: "lead" | "review" | null; source_id: string | null;
  title: string; result: unknown; live: boolean; status: "ready" | "done" | "dismissed"; created_at: string;
};
export type DeskLead = { id: string; site_id: string; name: string; email: string; message: string; read_at: string | null; created_at: string };
export type DeskReview = { id: string; site_id: string; name: string; rating: number; body: string; reply: string | null; created_at: string };
export type SiteScore = { id: string; name: string; live: boolean; score: number; total: number; misses: string[] };
export type Duty = { enquiry: boolean; review: boolean };

/** Dex's free check of each website (no AI needed): how many search basics are in place. */
export async function siteScores(supabase: SupabaseClient, ctx: AppContext, siteId: string | null): Promise<SiteScore[]> {
  if (!siteId) return [];
  const { data } = await supabase.from("sites").select("id,name,status,draft").eq("workspace_id", ctx.workspace.id).eq("id", siteId).neq("status", "archived");
  return (data ?? []).map((s) => {
    const checks = seoChecks(factsFromDoc(normalizeDoc(s.draft)));
    return { id: s.id, name: s.name, live: s.status === "published", score: checks.filter((c) => c.ok).length, total: checks.length, misses: checks.filter((c) => !c.ok).map((c) => c.label) };
  });
}

/** Whether Pip and Millie draft replies by themselves on this website (on unless switched off). */
export async function loadDuty(supabase: SupabaseClient, ctx: AppContext, siteId: string | null): Promise<Duty> {
  if (!siteId) return { enquiry: true, review: true };
  const { data } = await supabase.from("employee_duty").select("employee,on_duty").eq("workspace_id", ctx.workspace.id).eq("site_id", siteId);
  const off = new Set((data ?? []).filter((d) => !d.on_duty).map((d) => d.employee));
  return { enquiry: !off.has("enquiry"), review: !off.has("review") };
}

export async function loadWork(supabase: SupabaseClient, ctx: AppContext, siteId: string | null, employee?: EmployeeId, limit = 60): Promise<WorkRow[]> {
  if (!siteId) return [];
  let q = supabase.from("employee_work").select("id,site_id,employee,source,source_id,title,result,live,status,created_at").eq("workspace_id", ctx.workspace.id).eq("site_id", siteId).neq("status", "dismissed").order("created_at", { ascending: false }).limit(limit);
  if (employee) q = q.eq("employee", employee);
  const { data } = await q;
  return (data ?? []) as WorkRow[];
}

export async function loadLeads(supabase: SupabaseClient, ctx: AppContext, siteId: string | null, limit = 30): Promise<DeskLead[]> {
  if (!siteId) return [];
  const { data } = await supabase.from("leads").select("id,site_id,name,email,message,read_at,created_at").eq("workspace_id", ctx.workspace.id).eq("site_id", siteId).order("created_at", { ascending: false }).limit(limit);
  return (data ?? []) as DeskLead[];
}

export async function loadReviews(supabase: SupabaseClient, ctx: AppContext, siteId: string | null, limit = 30): Promise<DeskReview[]> {
  if (!siteId) return [];
  const { data } = await supabase.from("reviews").select("id,site_id,name,rating,body,reply,created_at").eq("workspace_id", ctx.workspace.id).eq("site_id", siteId).order("created_at", { ascending: false }).limit(limit);
  return (data ?? []) as DeskReview[];
}
