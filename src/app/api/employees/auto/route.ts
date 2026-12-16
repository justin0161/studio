import { loadFired } from "@/lib/employees/hires";
import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { canEdit, getContext } from "@/lib/data";
import { sameOrigin } from "@/lib/http/origin";
import { runEmployeeJob } from "@/lib/employees/run";
import { hasAiTeam } from "@/lib/employees/roster";
import { getCurrentSite } from "@/lib/current-site";

export const maxDuration = 180;

/** At most this many drafts each time the owner opens the team, so costs stay small and predictable. */
const PER_VISIT = 3;
const RECENT_DAYS = 14;

/**
 * "On duty": when the owner opens their AI team, Pip and Millie prepare drafts for any new
 * enquiries and reviews that don't have one yet. Nothing is ever sent or posted without the owner.
 */
export async function POST(req: Request) {
  if (!sameOrigin(req)) return NextResponse.json({ error: "Bad origin" }, { status: 403 });
  const ctx = await getContext();
  if (!canEdit(ctx.role) || !hasAiTeam(ctx.plan)) return NextResponse.json({ done: [] });
  // Only the website the owner is looking at: each website has its own team settings.
  const site = await getCurrentSite();
  if (!site) return NextResponse.json({ done: [] });
  const supabase = await createClient();
  const since = new Date(Date.now() - RECENT_DAYS * 86_400_000).toISOString();

  const [{ data: duty }, { data: work }, fired] = await Promise.all([
    supabase.from("employee_duty").select("employee,on_duty").eq("workspace_id", ctx.workspace.id).eq("site_id", site.id),
    supabase.from("employee_work").select("source,source_id").eq("workspace_id", ctx.workspace.id).eq("site_id", site.id).not("source", "is", null).gte("created_at", since),
    loadFired(supabase, ctx.workspace.id),
  ]);
  const off = new Set((duty ?? []).filter((d) => !d.on_duty).map((d) => d.employee));
  // A fired teammate does no work: Pip answers enquiries, Millie answers reviews.
  if (fired.includes("pip")) off.add("enquiry");
  if (fired.includes("millie")) off.add("review");
  const handled = new Set((work ?? []).map((w) => `${w.source}:${w.source_id}`));

  const queue: { employee: "enquiry" | "review"; leadId?: string; reviewId?: string }[] = [];
  if (!off.has("enquiry")) {
    const { data } = await supabase.from("leads").select("id").eq("workspace_id", ctx.workspace.id).eq("site_id", site.id).is("read_at", null).gte("created_at", since).order("created_at", { ascending: false }).limit(20);
    for (const l of data ?? []) if (!handled.has(`lead:${l.id}`)) queue.push({ employee: "enquiry", leadId: l.id });
  }
  if (!off.has("review")) {
    const { data } = await supabase.from("reviews").select("id").eq("workspace_id", ctx.workspace.id).eq("site_id", site.id).is("reply", null).gte("created_at", since).order("created_at", { ascending: false }).limit(20);
    for (const r of data ?? []) if (!handled.has(`review:${r.id}`)) queue.push({ employee: "review", reviewId: r.id });
  }

  const origin = new URL(req.url).origin;
  const done: { employee: string; workId: string | null }[] = [];
  for (const item of queue.slice(0, PER_VISIT)) {
    const out = await runEmployeeJob(supabase, ctx, { ...item }, origin);
    if (!out.ok || !out.workId) break; // over the allowance or something went wrong: stop quietly
    done.push({ employee: item.employee, workId: out.workId });
  }
  return NextResponse.json({ done, waiting: Math.max(0, queue.length - done.length) });
}
