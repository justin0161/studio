import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { aiLive } from "@/lib/config";
import { monthStart, type AppContext } from "@/lib/data";
import { costUsd, DEFAULT_MODEL } from "./claude";

export type AiKind = "generate_prompt" | "generate_url" | "generate_image" | "edit" | "help" | "translate" | "employee" | "blog";

export class LimitError extends Error {}

export async function getAiSettings(supabase: SupabaseClient): Promise<{ model: string; effort: string }> {
  const { data } = await supabase.rpc("ai_settings");
  const v = (data ?? {}) as { model?: string; effort?: string };
  return { model: process.env.AI_MODEL || v.model || DEFAULT_MODEL, effort: v.effort || "low" };
}

export type UsageSummary = { liveUsed: number; demoUsed: number; limit: number; costUsd: number; costCap: number };

export async function getUsage(supabase: SupabaseClient, ctx: AppContext): Promise<UsageSummary> {
  const { data: boosts } = await supabase.from("workspace_rewards").select("amount")
    .eq("workspace_id", ctx.workspace.id).eq("reward", "ai_boost").eq("month", monthStart().slice(0, 10));
  const bonus = (boosts ?? []).reduce((n, r) => n + Number(r.amount || 0), 0);
  const { data } = await supabase
    .from("ai_usage")
    .select("demo,cost_usd,success,kind")
    .eq("workspace_id", ctx.workspace.id)
    .gte("created_at", monthStart());
  const rows = data ?? [];
  return {
    // Helper answers and translations share the cost cap but are not website generations.
    liveUsed: rows.filter((r) => !r.demo && r.success && !["help", "translate", "employee"].includes(r.kind)).length,
    demoUsed: rows.filter((r) => r.demo && !["help", "translate", "employee"].includes(r.kind)).length,
    limit: ctx.plan.ai_generations_per_month + bonus, // includes AI boosts bought with Work Office Points
    costUsd: rows.reduce((s, r) => s + Number(r.cost_usd || 0), 0),
    costCap: Number(ctx.plan.ai_cost_cap_usd),
  };
}

/** Server-side checks before any AI request. Demo generations are free and don't count towards the monthly allowance. */
/** `costOnly`: for writing jobs that aren't website generations (they share the cost cap, not the generation count). */
export async function checkAiAllowed(supabase: SupabaseClient, ctx: AppContext, opts: { costOnly?: boolean } = {}) {
  const since = new Date(Date.now() - 60_000).toISOString();
  const { count } = await supabase.from("ai_usage").select("id", { count: "exact", head: true }).eq("user_id", ctx.userId).gte("created_at", since);
  if ((count ?? 0) >= 8) throw new LimitError("You're going a little fast. Please wait a minute and try again.");
  if (!aiLive()) return;
  const u = await getUsage(supabase, ctx);
  if (!opts.costOnly && u.liveUsed >= u.limit) throw new LimitError(`You've used all ${u.limit} AI generations included in the ${ctx.plan.name} plan this month. Upgrade for more.`);
  if (u.costUsd >= u.costCap) throw new LimitError("You've reached this month's AI usage allowance for your plan. Upgrade for more.");
}

export async function recordUsage(
  supabase: SupabaseClient, ctx: AppContext,
  r: { kind: AiKind; siteId?: string | null; demo: boolean; model: string; input?: number; output?: number; success?: boolean; error?: string; extraUsd?: number },
) {
  await supabase.from("ai_usage").insert({
    workspace_id: ctx.workspace.id, user_id: ctx.userId, site_id: r.siteId ?? null, kind: r.kind, model: r.demo ? "demo" : r.model, demo: r.demo,
    input_tokens: r.input ?? 0, output_tokens: r.output ?? 0, cost_usd: r.demo ? 0 : costUsd(r.model, r.input ?? 0, r.output ?? 0) + (r.extraUsd ?? 0),
    success: r.success ?? true, error: r.error?.slice(0, 500) ?? null,
  });
}
