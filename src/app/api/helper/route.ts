import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getContext } from "@/lib/data";
import { aiLive } from "@/lib/config";
import { checkAiAllowed, getAiSettings, LimitError, recordUsage } from "@/lib/ai/service";
import { claudeHelp } from "@/lib/ai/claude";
import { guideText, HELP_PATHS, pageHelp } from "@/lib/help/guide";
import { sameOrigin } from "@/lib/http/origin";

export const maxDuration = 60;

/** Work Office App's AI answers. Only used when a Claude API key is configured; otherwise the helper answers from its built-in guide. */
export async function POST(req: Request) {
  if (!sameOrigin(req)) return NextResponse.json({ error: "Bad origin" }, { status: 403 });
  if (!aiLive()) return NextResponse.json({ error: "AI answers aren't switched on." }, { status: 503 });
  const ctx = await getContext();
  const supabase = await createClient();
  let body: { question?: unknown; path?: unknown; history?: unknown };
  try { body = await req.json(); } catch { return NextResponse.json({ error: "Invalid request" }, { status: 400 }); }
  const question = String(body.question ?? "").trim().slice(0, 600);
  if (question.length < 2) return NextResponse.json({ error: "Ask me something first." }, { status: 400 });
  const path = String(body.path ?? "/app").slice(0, 200);
  const history = (Array.isArray(body.history) ? body.history : [])
    .filter((m): m is { role: "user" | "assistant"; text: string } => !!m && (m.role === "user" || m.role === "assistant") && typeof m.text === "string")
    .slice(-6);

  try { await checkAiAllowed(supabase, ctx); }
  catch (e) { if (e instanceof LimitError) return NextResponse.json({ error: e.message }, { status: 429 }); throw e; }

  const { model } = await getAiSettings(supabase);
  // Morgan knows what this person wrote in My notes (their own notes in this workspace only).
  const { data: mine } = await supabase.from("personal_notes").select("body")
    .eq("workspace_id", ctx.workspace.id).eq("user_id", ctx.userId).neq("body", "").order("updated_at", { ascending: false }).limit(60);
  try {
    const r = await claudeHelp({ model, guide: guideText(), paths: [...HELP_PATHS, "/app/notes"], where: pageHelp(path).where, history, question, notes: (mine ?? []).map((n) => n.body as string) });
    await recordUsage(supabase, ctx, { kind: "help", demo: false, model: r.model, input: r.input, output: r.output });
    return NextResponse.json({ answer: r.answer, links: r.links });
  } catch (e) {
    const message = e instanceof Error ? e.message : "Something went wrong.";
    await recordUsage(supabase, ctx, { kind: "help", demo: false, model, success: false, error: message });
    return NextResponse.json({ error: "I couldn't reach my brain just now. Here's what my guide says instead." }, { status: 502 });
  }
}
