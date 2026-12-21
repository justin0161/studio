import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { canEdit, getContext } from "@/lib/data";
import { sameOrigin } from "@/lib/http/origin";
import { aiLive } from "@/lib/config";
import { getCurrentSite } from "@/lib/current-site";
import { siteHref } from "@/lib/domains";
import { normalizeDoc } from "@/lib/site/schema";
import { checkAiAllowed, getAiSettings, LimitError, recordUsage } from "@/lib/ai/service";
import { claudeResearch, claudeTask } from "@/lib/ai/claude";
import { factsFromDoc } from "@/lib/employees/work";
import { brainFor } from "@/lib/brain-load";
import { kitWithExtras, loadSocialExtras, makeSocialPlan } from "@/lib/employees/social-run";
import { AI_TEAM_PLAN, hasAiTeam } from "@/lib/employees/roster";
import { NEEDS_AI, checkCompose, checkTailor, composePrompt, isComposeMode, offlineHashtags, offlineQuestion, offlineShorter, offlineTailor, offlineWrite, tailorPrompt } from "@/lib/social/compose";
import { isAccountPlatform, type AccountPlatform } from "@/lib/social/platforms";
import { isTimeZone, keepPosted } from "@/lib/social/schedule";
import { syncQueue } from "@/lib/social/queue";
import type { SocialPlan } from "@/lib/employees/social";
import {
  brandKit, mediaKit, checkIdeas, checkPiece, checkPlan, checkTrends, ideasPrompt, remixPrompt, templateIdeas, trendsPrompt,
  isSocialPlatform, type SocialPlatform, type SocialTrend, type TrendReport,
} from "@/lib/employees/social";

export const maxDuration = 300;

/** Each web search Claude runs costs about a cent on top of the words it reads and writes. */
const SEARCH_USD = 0.01;
const MAX_SEARCHES = 5;
const str = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const err = (status: number, error: string) => NextResponse.json({ error }, { status });

/**
 * Ziggy's social studio. Actions: "plan" (a week, or one post), "ideas", "trends" (searches the web,
 * only when the owner presses the button), "remix" (rewrite one piece) and "save" (keep the owner's edits, approvals and results).
 * Nothing is ever posted: the owner downloads, copies or shares it themselves and marks it as posted.
 */
export async function POST(req: Request) {
  if (!sameOrigin(req)) return err(403, "Bad origin");
  const ctx = await getContext();
  if (!canEdit(ctx.role)) return err(403, "You have view-only access.");
  if (!hasAiTeam(ctx.plan)) return err(402, `Ziggy comes with the ${AI_TEAM_PLAN} plan. Upgrade to put him to work.`);
  let b: Record<string, unknown>;
  try { b = (await req.json()) ?? {}; } catch { return err(400, "Invalid request"); }

  const site = await getCurrentSite();
  if (!site) return err(400, "Create a website first, so Ziggy knows your business.");
  const supabase = await createClient();
  const { data: row } = await supabase.from("sites").select("id,name,slug,status,draft").eq("id", site.id).eq("workspace_id", ctx.workspace.id).maybeSingle();
  if (!row) return err(404, "Website not found.");
  const href = row.status === "published" ? siteHref(row.slug) : "";
  const origin = new URL(req.url).origin;
  const url = href.startsWith("/") ? origin + href : href;
  const doc = normalizeDoc(row.draft);
  const f = factsFromDoc(doc, url);
  const extras = await loadSocialExtras(supabase, ctx.workspace.id, row.id);
  // The owner chose their own photos only, or Ziggy's designs (with the website's photos too).
  const media = b.media === "mine" || b.media === "ziggy" ? b.media : null;
  const kit = mediaKit(kitWithExtras(brandKit(doc, url), extras), media);
  const photos = kit.photos.length;
  const action = str(b.action, 20);
  const today = new Date();
  const platforms = (Array.isArray(b.platforms) ? b.platforms : []).filter(isSocialPlatform);
  const ps: SocialPlatform[] = platforms.length ? platforms : ["instagram", "facebook", "tiktok"];
  const topic = str(b.topic, 800);

  // Saving the owner's edits costs nothing and needs no AI.
  if (action === "save") {
    const workId = str(b.workId, 40);
    const checked = checkPlan(b.plan, photos, true);
    if (!UUID.test(workId) || !checked) return err(400, "There was nothing to save.");
    const { data: cur } = await supabase.from("employee_work").select("result,created_at,site_id").eq("id", workId).eq("workspace_id", ctx.workspace.id).eq("employee", "social").maybeSingle();
    if (!cur) return err(404, "That plan wasn't found.");
    // Whatever Ziggy already posted by himself stays posted, even when saved from an older copy.
    const plan = keepPosted(checkPlan(cur.result, Math.max(photos, 99), true) as SocialPlan | null, checked);
    const { error } = await supabase.from("employee_work").update({ result: plan, title: plan.title.slice(0, 200), updated_at: new Date().toISOString() })
      .eq("id", workId).eq("workspace_id", ctx.workspace.id).eq("employee", "social");
    if (error) return err(500, "Couldn't save your changes. Try again.");
    if (isTimeZone(b.tz) && cur.site_id) await syncQueue(supabase, { workspaceId: ctx.workspace.id, siteId: cur.site_id, workId, plan, base: cur.created_at, tz: b.tz });
    return NextResponse.json({ ok: true, plan });
  }

  // A post the owner wrote in the composer goes into the calendar (one post, on the day they chose).
  if (action === "add") {
    const plan = checkPlan({ title: str(b.title, 80) || "Your post", summary: "", pieces: [b.piece] }, Math.max(1, photos), true);
    if (!plan) return err(400, "Write something first.");
    const { data: saved, error } = await supabase.from("employee_work").insert({
      workspace_id: ctx.workspace.id, site_id: row.id, employee: "social", title: plan.title.slice(0, 200), result: plan, live: false, status: "ready",
    }).select("id,created_at").maybeSingle();
    if (error || !saved) return err(500, "Couldn't save your post. Try again.");
    if (isTimeZone(b.tz)) await syncQueue(supabase, { workspaceId: ctx.workspace.id, siteId: row.id, workId: saved.id, plan, base: saved.created_at, tz: b.tz });
    return NextResponse.json({ workId: saved.id, created_at: saved.created_at, plan });
  }

  if (!["plan", "ideas", "trends", "remix", "compose", "tailor"].includes(action)) return err(400, "Unknown action.");
  f.brain = await brainFor(supabase, ctx.workspace.id, site.id, `${topic} ${str(b.ask, 600)} social media`);
  try { await checkAiAllowed(supabase, ctx, { costOnly: true }); }
  catch (e) { if (e instanceof LimitError) return err(429, e.message); throw e; }

  const live = aiLive();
  const { model } = live ? await getAiSettings(supabase) : { model: "demo" };
  const usage = async (r: { model: string; input?: number; output?: number; success: boolean; error?: string; searches?: number }) =>
    recordUsage(supabase, ctx, { kind: "employee", siteId: row.id, demo: !live, model: r.model, input: r.input, output: r.output, success: r.success, error: r.error, extraUsd: (r.searches ?? 0) * SEARCH_USD });

  /* -------- trends: only on request, and only with live AI (no made-up trends) */
  if (action === "trends") {
    if (!live) return err(503, "Trend search needs live AI, which isn't switched on for Work Office App yet. Ziggy's ideas still work.");
    const p = trendsPrompt(f, ps, today);
    try {
      const r = await claudeResearch({ model, ...p, maxSearches: MAX_SEARCHES });
      const trends = checkTrends(r.json);
      await usage({ model: r.model, input: r.input, output: r.output, success: trends.length > 0, searches: r.searches });
      if (!trends.length) return err(502, "Ziggy couldn't find clear trends this time. Try again in a moment.");
      const report: TrendReport = { v: 2, kind: "trends", trends, sources: r.sources, searchedAt: today.toISOString() };
      const { data: saved } = await supabase.from("employee_work").insert({ workspace_id: ctx.workspace.id, site_id: row.id, employee: "social", title: `Trends for ${row.name}`.slice(0, 200), result: report, live: true, status: "ready" }).select("id").maybeSingle();
      return NextResponse.json({ report, workId: saved?.id ?? null, searches: r.searches });
    } catch (e) {
      await usage({ model, success: false, error: e instanceof Error ? e.message : "AI error" });
      return err(502, "The trend search didn't work this time. Try again in a moment.");
    }
  }

  /* -------- ideas */
  if (action === "ideas") {
    if (live) {
      try {
        const r = await claudeTask({ model, ...ideasPrompt(f, topic, today), maxTokens: 3000 });
        const ideas = checkIdeas(r.json);
        await usage({ model: r.model, input: r.input, output: r.output, success: ideas.length > 0 });
        if (ideas.length) return NextResponse.json({ ideas, live: true });
      } catch (e) { await usage({ model, success: false, error: e instanceof Error ? e.message : "AI error" }); }
    } else await usage({ model: "demo", success: true });
    return NextResponse.json({ ideas: templateIdeas(f), live: false, fallback: live });
  }

  /* -------- help in the composer */
  if (action === "compose") {
    const mode = isComposeMode(b.mode) ? b.mode : null;
    const text = str(b.text, 5000);
    const on = (Array.isArray(b.on) ? b.on : []).filter(isAccountPlatform);
    if (!mode) return err(400, "Unknown help.");
    if (mode !== "write" && !text) return err(400, "Write something first, then Ziggy can help.");
    if (live) {
      try {
        const r = await claudeTask({ model, ...composePrompt(f, mode, text, topic, on), maxTokens: 1500 });
        const out = checkCompose(r.json, mode);
        await usage({ model: r.model, input: r.input, output: r.output, success: !!out });
        if (out) return NextResponse.json({ ...out, live: true });
      } catch (e) { await usage({ model, success: false, error: e instanceof Error ? e.message : "AI error" }); }
    }
    if (NEEDS_AI.includes(mode)) return err(503, "Rewriting needs live AI, which isn't switched on yet. You can still edit the words yourself.");
    await usage({ model: "demo", success: true });
    if (mode === "hashtags") return NextResponse.json({ hashtags: offlineHashtags(f, text), live: false });
    return NextResponse.json({ text: mode === "write" ? offlineWrite(f, topic) : mode === "shorter" ? offlineShorter(text) : offlineQuestion(text), live: false });
  }

  /* -------- one version of the post for each platform */
  if (action === "tailor") {
    const text = str(b.text, 5000);
    const link = typeof b.link === "string" && /^https:\/\/[^\s"'<>]{3,2000}$/.test(b.link) ? b.link : "";
    const on = [...new Set((Array.isArray(b.on) ? b.on : []).filter(isAccountPlatform))];
    if (!text) return err(400, "Write something first, then Ziggy can help.");
    if (!on.length) return err(400, "Choose where it's going.");
    let versions: Partial<Record<AccountPlatform, string>> = {};
    let usedAi = false;
    if (live) {
      try {
        const r = await claudeTask({ model, ...tailorPrompt(f, text, link, on), maxTokens: 3000 });
        versions = checkTailor(r.json, on);
        usedAi = Object.keys(versions).length > 0;
        await usage({ model: r.model, input: r.input, output: r.output, success: usedAi });
      } catch (e) { await usage({ model, success: false, error: e instanceof Error ? e.message : "AI error" }); }
    } else await usage({ model: "demo", success: true });
    // Any platform the AI missed (or every one, without AI) gets the simple rewrite.
    for (const p of on) versions[p] ??= offlineTailor(text, p, link);
    return NextResponse.json({ versions, live: usedAi });
  }

  /* -------- remix one piece */
  if (action === "remix") {
    const piece = checkPiece(b.piece, photos);
    if (!piece) return err(400, "Choose a post to rewrite.");
    if (!live) return err(503, "Rewriting needs live AI, which isn't switched on yet. You can still edit the words yourself.");
    try {
      const r = await claudeTask({ model, ...remixPrompt(f, piece, str(b.ask, 400), photos), maxTokens: 3000 });
      const raw = (r.json as { pieces?: unknown[] } | null)?.pieces?.[0] ?? r.json;
      const out = checkPiece(raw, photos, piece.day);
      await usage({ model: r.model, input: r.input, output: r.output, success: !!out });
      if (out) return NextResponse.json({ piece: { ...out, id: piece.id, day: piece.day, photo: piece.photo >= photos - (kit.owned ?? 0) ? piece.photo : out.photo } });
    } catch (e) { await usage({ model, success: false, error: e instanceof Error ? e.message : "AI error" }); }
    return err(502, "Ziggy couldn't rewrite that one just now. Try again in a moment.");
  }

  /* -------- plan: a week, or one post */
  const days = Number(b.days) === 1 ? 1 : 7;
  const t = (b.trend ?? null) as Record<string, unknown> | null;
  const trend: SocialTrend | null = t && typeof t.title === "string" ? { title: str(t.title, 90), what: str(t.what, 280), idea: str(t.idea, 280), format: "reel", platforms: ps } : null;
  const photo = Number.isInteger(b.photo) && Number(b.photo) >= 0 && Number(b.photo) < photos ? Number(b.photo) : null;
  const review = Number.isInteger(b.review) ? extras.reviews[Number(b.review)] ?? null : null;
  const out = await makeSocialPlan(supabase, ctx, row, f, kit, { days: photo != null || review ? 1 : days, topic, platforms: ps, trend, photo, review, media }, extras);
  return NextResponse.json(out);
}
