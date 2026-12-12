import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { canEdit, getContext } from "@/lib/data";
import { aiLive } from "@/lib/config";
import { checkAiAllowed, LimitError, recordUsage } from "@/lib/ai/service";
import { claudeTask } from "@/lib/ai/claude";
import { normalizeDoc } from "@/lib/site/schema";
import { sameOrigin } from "@/lib/http/origin";

export const maxDuration = 120;
const MODEL = process.env.AI_BLOG_MODEL || "claude-sonnet-5-5";

const SYSTEM = `You help small business owners write blog posts for their own website.
Write in clear, warm, plain British English for ordinary customers. Short paragraphs, helpful subheadings, no jargon, no hype, no emoji.
Never invent facts about the business: no made-up prices, dates, awards, statistics, customer quotes, staff names or claims. If a detail is needed but unknown, leave it out or write in a general way.
Format the post body as simple Markdown: "## " for headings, "### " for smaller headings, "- " for bullet points, "1. " for numbered steps, "> " for a quote, **bold** and *italic*. No other Markdown, no HTML, no title line at the top.
Reply with only a JSON object.`;

const s = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");

export async function POST(req: Request) {
  if (!sameOrigin(req)) return NextResponse.json({ error: "Bad origin" }, { status: 403 });
  const ctx = await getContext();
  if (!canEdit(ctx.role)) return NextResponse.json({ error: "You have view-only access." }, { status: 403 });
  let b: Record<string, unknown>;
  try { b = await req.json(); } catch { return NextResponse.json({ error: "Invalid request" }, { status: 400 }); }
  const mode = b.mode === "draft" || b.mode === "improve" || b.mode === "seo" ? b.mode : null;
  if (!mode) return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  if (!aiLive()) return NextResponse.json({ error: "AI writing help isn't switched on for this account yet." }, { status: 503 });

  const supabase = await createClient();
  const { data: site } = await supabase.from("sites").select("id,name,draft,published").eq("id", s(b.siteId, 40)).eq("workspace_id", ctx.workspace.id).maybeSingle();
  if (!site) return NextResponse.json({ error: "Website not found." }, { status: 404 });
  try { await checkAiAllowed(supabase, ctx); }
  catch (e) { if (e instanceof LimitError) return NextResponse.json({ error: e.message }, { status: 429 }); throw e; }

  const doc = normalizeDoc(site.published ?? site.draft);
  const title = s(b.title, 140), notes = s(b.notes, 1000), body = s(b.body, 30000);
  if (mode === "draft" && !title && notes.length < 5) return NextResponse.json({ error: "Add a title or say what the post should cover." }, { status: 400 });
  if (mode !== "draft" && body.length < 40) return NextResponse.json({ error: "Write a little first." }, { status: 400 });
  const about = `The business: ${doc.brand.name || site.name}.${doc.brand.tagline ? ` ${doc.brand.tagline}.` : ""}`;
  const prompt = mode === "draft"
    ? `${about}\nWrite a blog post of about 500-800 words.\nTitle: ${title || "(suggest one)"}\nWhat it should cover: ${notes || "(use the title)"}\n\nReturn {"title": "...", "body": "...markdown...", "summary": "one or two sentences, under 200 characters"}.`
    : mode === "improve"
      ? `${about}\nImprove this blog post: clearer, friendlier and easier to read, fix spelling and grammar, add subheadings where they help. Keep the owner's meaning, facts, links and voice. Don't add new facts.\nTitle: ${title}\n\n${body}\n\nReturn {"body": "...markdown..."}.`
      : `${about}\nWrite search text for this blog post.\nTitle: ${title}\n\n${body}\n\nReturn {"summary": "one or two sentences for the blog list, under 200 characters", "seoTitle": "under 60 characters", "seoDescription": "under 155 characters, inviting people to read"}.`;

  try {
    const r = await claudeTask({ model: MODEL, system: SYSTEM, prompt, maxTokens: mode === "seo" ? 800 : 4000 });
    await recordUsage(supabase, ctx, { kind: "blog", siteId: site.id, demo: false, model: r.model, input: r.input, output: r.output });
    const j = (r.json && typeof r.json === "object" ? r.json : {}) as Record<string, unknown>;
    return NextResponse.json({ title: s(j.title, 140), body: s(j.body, 40000), summary: s(j.summary, 300), seoTitle: s(j.seoTitle, 70), seoDescription: s(j.seoDescription, 170) });
  } catch (e) {
    const msg = e instanceof Error ? e.message : "AI error";
    await recordUsage(supabase, ctx, { kind: "blog", siteId: site.id, demo: false, model: MODEL, success: false, error: msg });
    return NextResponse.json({ error: "The writing help couldn't finish that. Please try again." }, { status: 502 });
  }
}
