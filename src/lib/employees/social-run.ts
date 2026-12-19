import "server-only";
import { MEDIA_COLS, type SocialPhoto } from "@/lib/social/library";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { AppContext } from "@/lib/data";
import { aiLive } from "@/lib/config";
import { getAiSettings, recordUsage } from "@/lib/ai/service";
import { claudeTask } from "@/lib/ai/claude";
import { checkPlan, cleanReviews, learnFrom, planPrompt, templatePlan, withOwnerPhotos, type BrandKit, type Learnings, type MediaChoice, type ReviewQuote, type SocialPlan, type SocialPlatform, type SocialTrend } from "./social";
import type { BusinessFacts } from "./work";

export type OwnerPhotoRow = SocialPhoto;
/** Photos go into the brand kit; videos are kept for the owner to use in their own reels. */
export type SocialExtras = { photos: OwnerPhotoRow[]; videos: OwnerPhotoRow[]; designs: OwnerPhotoRow[]; reviews: ReviewQuote[]; learn: Learnings };

/** The owner's own photos, real reviews to quote, and what has worked before (from the numbers the owner entered). */
export async function loadSocialExtras(supabase: SupabaseClient, workspaceId: string, siteId: string): Promise<SocialExtras> {
  const [photos, reviews, work] = await Promise.all([
    supabase.from("social_photos").select(MEDIA_COLS).eq("workspace_id", workspaceId).eq("site_id", siteId).order("created_at", { ascending: true }).limit(200),
    supabase.from("reviews").select("name,rating,body").eq("workspace_id", workspaceId).eq("site_id", siteId).eq("status", "approved").gte("rating", 4).order("created_at", { ascending: false }).limit(20),
    supabase.from("employee_work").select("result").eq("workspace_id", workspaceId).eq("site_id", siteId).eq("employee", "social").order("created_at", { ascending: false }).limit(40),
  ]);
  return {
    // Saved designs already have words on them, so Ziggy doesn't design on top of them.
    photos: ((photos.data ?? []) as OwnerPhotoRow[]).filter((p) => p.kind !== "video" && p.source !== "design"),
    designs: ((photos.data ?? []) as OwnerPhotoRow[]).filter((p) => p.kind !== "video" && p.source === "design"),
    videos: ((photos.data ?? []) as OwnerPhotoRow[]).filter((p) => p.kind === "video"),
    reviews: cleanReviews(reviews.data ?? []),
    learn: learnFrom((work.data ?? []).map((w) => w.result)),
  };
}

/** The brand kit with the owner's own photos added. */
export const kitWithExtras = (kit: BrandKit, x: SocialExtras) => (kit.owned != null ? kit : withOwnerPhotos(kit, x.photos));

/**
 * Ziggy makes a week (or one post) and keeps it in his history. Used by the studio and the team chat.
 * The caller has already checked the plan and the AI allowance.
 */
export async function makeSocialPlan(
  supabase: SupabaseClient, ctx: AppContext, site: { id: string },
  f: BusinessFacts, kit: BrandKit,
  o: { days: number; topic: string; platforms: SocialPlatform[]; trend?: SocialTrend | null; photo?: number | null; review?: ReviewQuote | null; media?: MediaChoice | null },
  extras?: SocialExtras,
): Promise<{ plan: SocialPlan; live: boolean; fallback: boolean; workId: string | null }> {
  const x = extras ?? await loadSocialExtras(supabase, ctx.workspace.id, site.id);
  kit = kitWithExtras(kit, x);
  const opts = { ...o, days: o.days === 1 ? 1 : 7, today: new Date(), reviews: x.reviews, learn: x.learn };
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
  // A post made from one of the owner's photos always uses that photo.
  if (o.media) plan.media = o.media;
  if (opts.days === 1 && o.photo != null && o.photo >= 0 && o.photo < kit.photos.length) plan.pieces = plan.pieces.map((p) => ({ ...p, photo: o.photo! }));
  const { data: saved } = await supabase.from("employee_work").insert({
    workspace_id: ctx.workspace.id, site_id: site.id, employee: "social", title: plan.title.slice(0, 200), result: plan, live: isLive, status: "ready",
  }).select("id").maybeSingle();
  return { plan, live: isLive, fallback: live && !isLive, workId: saved?.id ?? null };
}
