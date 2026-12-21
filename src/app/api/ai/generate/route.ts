import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { canEdit, getContext } from "@/lib/data";
import { aiLive, SUPABASE_URL } from "@/lib/config";
import { applyBrand, isWorkspaceLogo } from "@/lib/site/brand";
import { checkAiAllowed, getAiSettings, LimitError, recordUsage, type AiKind } from "@/lib/ai/service";
import { claudeGenerate } from "@/lib/ai/claude";
import { generateDemoSite } from "@/lib/site/demo-generator";
import { assessSite, polishSite } from "@/lib/site/quality";
import { safeFetchHtml, ImportError } from "@/lib/import/safe-fetch";
import { analyseHtml, type SiteAnalysis } from "@/lib/import/extract";
import { insertSite } from "@/app/actions/sites";
import { existingWebsite, ONE_WEBSITE_TAKEN } from "@/lib/one-website";
import { sameOrigin } from "@/lib/http/origin";
import { WEBSITE_LIMIT_ENABLED, websiteLimitReached } from "@/lib/limits";

export const maxDuration = 300;

type Body = { mode: "prompt" | "url" | "image"; prompt?: string; url?: string; image?: string; palette?: string[]; name?: string; logoUrl?: string };

export async function POST(req: Request) {
  if (!sameOrigin(req)) return NextResponse.json({ error: "Bad origin" }, { status: 403 });
  const ctx = await getContext();
  if (!canEdit(ctx.role)) return NextResponse.json({ error: "You have view-only access to this workspace." }, { status: 403 });
  const supabase = await createClient();

  let body: Body;
  try { body = await req.json(); } catch { return NextResponse.json({ error: "Invalid request" }, { status: 400 }); }
  const prompt = String(body.prompt ?? "").slice(0, 4000);
  const kind: AiKind = body.mode === "url" ? "generate_url" : body.mode === "image" ? "generate_image" : "generate_prompt";
  if (body.mode === "prompt" && prompt.trim().length < 8) return NextResponse.json({ error: "Please describe the website you want in a little more detail." }, { status: 400 });

  // One website per account: say so before any AI is spent.
  if (await existingWebsite(supabase, ctx.workspace.id)) return NextResponse.json({ error: ONE_WEBSITE_TAKEN }, { status: 409 });

  // Check the plan's website limit up front so we don't spend AI credits on a site that can't be saved.
  const { count } = WEBSITE_LIMIT_ENABLED
    ? await supabase.from("sites").select("id", { count: "exact", head: true }).eq("workspace_id", ctx.workspace.id).neq("status", "archived")
    : { count: 0 };
  if (websiteLimitReached(count ?? 0, ctx.plan.max_websites))
    return NextResponse.json({ error: `Your ${ctx.plan.name} plan allows ${ctx.plan.max_websites} website${ctx.plan.max_websites === 1 ? "" : "s"}. Archive or delete one, or upgrade your plan.` }, { status: 402 });

  try { await checkAiAllowed(supabase, ctx); }
  catch (e) { if (e instanceof LimitError) return NextResponse.json({ error: e.message }, { status: 429 }); throw e; }

  let analysis: SiteAnalysis | null = null;
  let sourceUrl: string | null = null;
  if (body.mode === "url") {
    try {
      const page = await safeFetchHtml(String(body.url ?? ""));
      sourceUrl = page.url;
      analysis = analyseHtml(page.html, page.url);
    } catch (e) {
      const msg = e instanceof ImportError ? e.message : "We couldn't read that website.";
      return NextResponse.json({ error: msg }, { status: 400 });
    }
  }

  let image: { mediaType: string; base64: string } | undefined;
  if (body.mode === "image") {
    const m = String(body.image ?? "").match(/^data:(image\/(?:png|jpeg|webp|gif));base64,([A-Za-z0-9+/=]+)$/);
    if (!m) return NextResponse.json({ error: "Please upload a PNG, JPG, WebP or GIF image." }, { status: 400 });
    if (m[2].length > 7_000_000) return NextResponse.json({ error: "Image is too large (max 5 MB)." }, { status: 400 });
    image = { mediaType: m[1], base64: m[2] };
  }
  // The customer's own brand. A logo must be one they uploaded to this workspace's storage.
  const brandName = String(body.name ?? "").replace(/\s+/g, " ").trim().slice(0, 80);
  const logoUrl = typeof body.logoUrl === "string" && body.logoUrl ? body.logoUrl : "";
  if (logoUrl && !isWorkspaceLogo(logoUrl, SUPABASE_URL, ctx.workspace.id))
    return NextResponse.json({ error: "Please upload your logo again." }, { status: 400 });

  const palette = Array.isArray(body.palette) ? body.palette.filter((c) => /^#[0-9a-f]{6}$/i.test(String(c))).slice(0, 8) : undefined;

  const live = aiLive();
  let doc;
  let note: string | null = null;
  if (live) {
    const settings = await getAiSettings(supabase);
    try {
      const r = await claudeGenerate({ model: settings.model, effort: settings.effort, prompt: brandName ? `${prompt}\n\nThe business is called "${brandName}". Use exactly that name.` : prompt, facts: analysis?.facts, issues: analysis?.issues.map((i) => i.text), image });
      doc = r.doc;
      await recordUsage(supabase, ctx, { kind, demo: false, model: r.model, input: r.inputTokens, output: r.outputTokens });
    } catch (e) {
      const msg = e instanceof Error ? e.message : "AI error";
      await recordUsage(supabase, ctx, { kind, demo: false, model: settings.model, success: false, error: msg });
      doc = generateDemoSite({ prompt, facts: analysis?.facts, palette, design: brandName ? { name: brandName } : undefined });
      note = `The AI service had a problem (${msg.slice(0, 120)}), so we used the built-in designer instead. You weren't charged a generation.`;
    }
  } else {
    doc = generateDemoSite({ prompt, facts: analysis?.facts, palette, design: brandName ? { name: brandName } : undefined });
    await recordUsage(supabase, ctx, { kind, demo: true, model: "demo" });
  }

  if (brandName || logoUrl) doc = applyBrand(doc, { name: brandName || undefined, logoUrl: logoUrl || undefined });

  // Every site goes through the same automatic polish and inspection before anyone sees it.
  const polished = polishSite(doc);
  doc = polished.doc;
  const quality = assessSite(doc);

  const name = (brandName || doc.brand.name).slice(0, 120);
  const created = await insertSite({
    name, doc, source: body.mode, sourceUrl,
    label: body.mode === "url" ? `Redesigned from ${sourceUrl}` : body.mode === "image" ? "Generated from reference image" : "Generated from description",
  });
  if (!created.ok) return NextResponse.json({ error: created.error }, { status: 400 });

  return NextResponse.json({ siteId: created.siteId, demo: !live, note, quality: { score: quality.score, passed: quality.passed, total: quality.total, fixes: polished.fixes }, issues: analysis?.issues ?? [], imported: analysis ? { name: analysis.facts.name, email: analysis.facts.email, phone: analysis.facts.phone } : null });
}
