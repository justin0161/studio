import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { AppContext } from "@/lib/data";
import { aiLive } from "@/lib/config";
import { getAiSettings, recordUsage } from "@/lib/ai/service";
import { claudeTask } from "@/lib/ai/claude";
import { checkPlan, planPrompt, templatePlan, type BrandKit, type SocialPlan, type SocialPlatform, type SocialTrend } from "./social";
import type { BusinessFacts } from "./work";

/**
 * Ziggy makes a week (or one post) and keeps it in his history. Used by the studio and the team chat.
 * The caller has already checked the plan and the AI allowance.
 */
export async function makeSocialPlan(
  supabase: SupabaseClient, ctx: AppContext, site: { id: string },
  f: BusinessFacts, kit: BrandKit,
  o: { days: number; topic: string; platforms: SocialPlatform[]; trend?: SocialTrend | null },
): Promise<{ plan: SocialPlan; live: boolean; fallback: boolean; workId: string | null }> {
  const opts = { ...o, days: o.days === 1 ? 1 : 7, today: new Date() };
  const live = aiLive();
  let plan: SocialPlan | null = null;
  if (live) {
    const { model } = await getAiSettings(supabase);
    try {
      const r = await claudeTask({ model, ...planPrompt(f, kit, opts), maxTokens: opts.days === 1 ? 3000 : 12000 });
      plan = checkPlan(r.json, kit.photos.length);
      await recordUsage(supabase, ctx, { kind: "employee", siteId: site.id, demo: false, model: r.model, input: r.input, output: r.output, success: !!plan });
    } catch (e) {
      await recordUsage(supabase, ctx, { kind: "employee", siteId: site.id, demo: false, model, success: false, error: e instanceof Error ? e.message : "AI error" });
    }
  } else {
    await recordUsage(supabase, ctx, { kind: "employee", siteId: site.id, demo: true, model: "demo" });
  }
  const isLive = !!plan;
  plan ??= templatePlan(f, kit, opts);
  const { data: saved } = await supabase.from("employee_work").insert({
    workspace_id: ctx.workspace.id, site_id: site.id, employee: "social", title: plan.title.slice(0, 200), result: plan, live: isLive, status: "ready",
  }).select("id").maybeSingle();
  return { plan, live: isLive, fallback: live && !isLive, workId: saved?.id ?? null };
}
