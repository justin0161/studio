import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { canEdit, getContext } from "@/lib/data";
import { aiLive } from "@/lib/config";
import { checkAiAllowed, getAiSettings, LimitError, recordUsage } from "@/lib/ai/service";
import { claudeEdit } from "@/lib/ai/claude";
import { applyDemoEdit } from "@/lib/site/demo-editor";
import { polishSite } from "@/lib/site/quality";
import { normalizeDoc } from "@/lib/site/schema";
import { sameOrigin } from "@/lib/http/origin";

export const maxDuration = 300;

export async function POST(req: Request) {
  if (!sameOrigin(req)) return NextResponse.json({ error: "Bad origin" }, { status: 403 });
  const ctx = await getContext();
  if (!canEdit(ctx.role)) return NextResponse.json({ error: "You have view-only access." }, { status: 403 });
  const supabase = await createClient();
  let body: { siteId?: string; doc?: unknown; instruction?: string; pageId?: string; sectionId?: string; history?: unknown };
  try { body = await req.json(); } catch { return NextResponse.json({ error: "Invalid request" }, { status: 400 }); }
  const instruction = String(body.instruction ?? "").trim().slice(0, 2000);
  if (instruction.length < 3) return NextResponse.json({ error: "Tell the AI what you'd like to change." }, { status: 400 });

  // The site must belong to a workspace the user can access (RLS enforces this).
  const { data: site } = await supabase.from("sites").select("id").eq("id", String(body.siteId ?? "")).maybeSingle();
  if (!site) return NextResponse.json({ error: "Website not found." }, { status: 404 });

  try { await checkAiAllowed(supabase, ctx); }
  catch (e) { if (e instanceof LimitError) return NextResponse.json({ error: e.message }, { status: 429 }); throw e; }

  const doc = normalizeDoc(body.doc);
  const pageId = String(body.pageId ?? doc.pages[0].id);
  // The section the owner has selected, if any, and the last few turns of the conversation, so follow-ups like "a bit darker" make sense.
  const page = doc.pages.find((p) => p.id === pageId) ?? doc.pages[0];
  const section = typeof body.sectionId === "string" ? page.sections.find((s) => s.id === body.sectionId) : undefined;
  const history = (Array.isArray(body.history) ? body.history : []).slice(-6).flatMap((h) => {
    const o = h && typeof h === "object" ? (h as Record<string, unknown>) : {};
    const role: "user" | "ai" | null = o.role === "user" ? "user" : o.role === "ai" ? "ai" : null;
    return role && typeof o.text === "string" && o.text.trim() ? [{ role, text: o.text.trim().slice(0, 500) }] : [];
  });

  if (aiLive()) {
    const settings = await getAiSettings(supabase);
    try {
      const r = await claudeEdit({ model: settings.model, effort: settings.effort, doc, instruction, pageId, section: section ? { id: section.id, type: section.type } : undefined, history });
      await recordUsage(supabase, ctx, { kind: "edit", siteId: site.id, demo: false, model: r.model, input: r.inputTokens, output: r.outputTokens });
      // Light polish only (contrast, images, links, wording): the layout stays exactly as the owner asked.
      const p = polishSite(r.doc, { structural: false });
      return NextResponse.json({ doc: p.doc, changes: r.summary.length ? r.summary : ["Applied your changes"], demo: false });
    } catch (e) {
      const msg = e instanceof Error ? e.message : "AI error";
      await recordUsage(supabase, ctx, { kind: "edit", siteId: site.id, demo: false, model: settings.model, success: false, error: msg });
      return NextResponse.json({ error: `The AI couldn't complete that edit: ${msg}` }, { status: 502 });
    }
  }

  const r = applyDemoEdit(doc, instruction, pageId, section?.id);
  await recordUsage(supabase, ctx, { kind: "edit", siteId: site.id, demo: true, model: "demo" });
  return NextResponse.json({ doc: r.doc, changes: r.changes, demo: true });
}
