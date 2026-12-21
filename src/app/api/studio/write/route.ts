import { NextResponse } from "next/server";
import { canEdit, getContext } from "@/lib/data";
import { sameOrigin } from "@/lib/http/origin";
import { aiLive } from "@/lib/config";
import { claudeTask } from "@/lib/ai/claude";
import { checkAiAllowed, LimitError, recordUsage } from "@/lib/ai/service";
import { hasAiTeam } from "@/lib/employees/roster";
import { getCurrentSite } from "@/lib/current-site";
import { brainFor } from "@/lib/brain-load";
import { createClient } from "@/lib/supabase/server";
import { studioTool } from "@/lib/studio/tools";
import { STUDIO_PROMPTS } from "@/lib/studio/prompts";

export const maxDuration = 120;

const MODEL = process.env.AI_STUDIO_MODEL || "claude-sonnet-5-5";
const clean = (v: unknown, max: number) => (typeof v === "string" ? v.replace(/[\u0000-\u0008\u000b-\u001f<>]/g, " ").trim().slice(0, max) : "");

/** The AI Studio's writing tools: one finished piece of writing from a short form, using what the team knows about the business. */
export async function POST(req: Request) {
  if (!sameOrigin(req)) return NextResponse.json({ error: "Bad origin" }, { status: 403 });
  const ctx = await getContext();
  if (!canEdit(ctx.role)) return NextResponse.json({ error: "You have view-only access." }, { status: 403 });
  if (!hasAiTeam(ctx.plan)) return NextResponse.json({ error: "AI writing is part of the Business plan.", upgrade: true }, { status: 402 });
  if (!aiLive()) return NextResponse.json({ error: "AI writing isn't switched on yet. Please try again later." }, { status: 503 });

  let b: Record<string, unknown>;
  try { b = (await req.json()) ?? {}; } catch { return NextResponse.json({ error: "Invalid request" }, { status: 400 }); }
  const tool = typeof b.tool === "string" ? studioTool(b.tool) : undefined;
  if (!tool || tool.kind !== "write") return NextResponse.json({ error: "Unknown tool." }, { status: 400 });
  const values = (b.values && typeof b.values === "object" ? b.values : {}) as Record<string, unknown>;
  for (const f of tool.fields) if (f.required && clean(values[f.id], 10).length < 2) return NextResponse.json({ error: `Fill in "${f.label}" first.` }, { status: 400 });

  const supabase = await createClient();
  try { await checkAiAllowed(supabase, ctx, { costOnly: true }); }
  catch (e) { return NextResponse.json({ error: e instanceof LimitError ? e.message : "Please try again." }, { status: 429 }); }

  const site = await getCurrentSite();
  const lines = tool.fields.map((f) => `${f.label}: ${clean(values[f.id], f.long ? 3000 : 200) || "(not given)"}`);
  const query = lines.join(" ");
  const notes = await brainFor(supabase, ctx.workspace.id, site?.id ?? null, query).catch(() => "");
  const prompt = [`Business: ${site?.name ?? ctx.workspace.name}`, notes ? `What we know about the business:\n${notes}` : "", `The request:\n"""\n${lines.join("\n")}\n"""`].filter(Boolean).join("\n\n");

  try {
    const r = await claudeTask({ model: MODEL, system: STUDIO_PROMPTS[tool.id], prompt, maxTokens: 4000 });
    const j = (r.json ?? {}) as { title?: unknown; text?: unknown };
    const text = typeof j.text === "string" ? j.text.replace(/[<>]/g, "").replace(/\r/g, "").trim().slice(0, 12000) : "";
    await recordUsage(supabase, ctx, { kind: "employee", siteId: site?.id ?? null, demo: false, model: r.model, input: r.input, output: r.output, success: text.length > 20 });
    if (text.length <= 20) return NextResponse.json({ error: "That didn't come out right. Please try again." }, { status: 502 });
    return NextResponse.json({ title: clean(j.title, 120) || tool.name, text });
  } catch (e) {
    await recordUsage(supabase, ctx, { kind: "employee", siteId: site?.id ?? null, demo: false, model: MODEL, success: false, error: e instanceof Error ? e.message : "failed" });
    return NextResponse.json({ error: "The AI couldn't answer just now. Please try again in a minute." }, { status: 502 });
  }
}
