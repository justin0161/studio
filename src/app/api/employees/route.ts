import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { canEdit, getContext } from "@/lib/data";
import { aiLive } from "@/lib/config";
import { checkAiAllowed, getAiSettings, LimitError, recordUsage } from "@/lib/ai/service";
import { claudeTask } from "@/lib/ai/claude";
import { normalizeDoc } from "@/lib/site/schema";
import { siteHref } from "@/lib/domains";
import { sameOrigin } from "@/lib/http/origin";
import { employeeById, type EmailGoal, type EmployeeId, type EmployeeResult, type Platform, type Tone } from "@/lib/employees/roster";
import {
  checkIvy, checkJuno, checkMae, checkOllie, checkRex, draftIvy, draftJuno, draftMae, draftOllie, draftRex, factsFromDoc, type BusinessFacts,
} from "@/lib/employees/work";
import { ivyPrompt, junoPrompt, maePrompt, olliePrompt, rexPrompt } from "@/lib/employees/prompts";

export const maxDuration = 120;

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const str = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");
const tone = (v: unknown): Tone => (v === "professional" || v === "brief" ? v : "friendly");

type Job = { prompt: { system: string; prompt: string }; check: (raw: unknown) => EmployeeResult | null; draft: () => EmployeeResult };

/** Runs one job for one of the AI employees. Everything they read is loaded here, on the server, through Row Level Security. */
export async function POST(req: Request) {
  if (!sameOrigin(req)) return NextResponse.json({ error: "Bad origin" }, { status: 403 });
  const ctx = await getContext();
  if (!canEdit(ctx.role)) return NextResponse.json({ error: "You have view-only access." }, { status: 403 });
  const supabase = await createClient();
  let b: Record<string, unknown>;
  try { b = await req.json(); } catch { return NextResponse.json({ error: "Invalid request" }, { status: 400 }); }
  const emp = employeeById(String(b.employee ?? ""));
  if (!emp) return NextResponse.json({ error: "Unknown team member." }, { status: 400 });
  const id: EmployeeId = emp.id;
  const t = tone(b.tone);

  // The enquiry or review being answered (it decides which website's details to use).
  let siteId = str(b.siteId, 40);
  let ivyMsg = { name: str(b.name, 120), message: str(b.message, 4000) };
  let review = { name: str(b.name, 120), rating: Math.min(5, Math.max(1, Math.round(Number(b.rating) || 5))), body: str(b.message, 3000) };
  if (id === "ivy" && UUID.test(str(b.leadId, 40))) {
    const { data } = await supabase.from("leads").select("site_id,name,message").eq("id", str(b.leadId, 40)).eq("workspace_id", ctx.workspace.id).maybeSingle();
    if (!data) return NextResponse.json({ error: "That enquiry wasn't found." }, { status: 404 });
    siteId = data.site_id; ivyMsg = { name: data.name ?? "", message: String(data.message ?? "").slice(0, 4000) };
  }
  if (id === "rex" && UUID.test(str(b.reviewId, 40))) {
    const { data } = await supabase.from("reviews").select("site_id,name,rating,body").eq("id", str(b.reviewId, 40)).eq("workspace_id", ctx.workspace.id).maybeSingle();
    if (!data) return NextResponse.json({ error: "That review wasn't found." }, { status: 404 });
    siteId = data.site_id; review = { name: data.name ?? "", rating: Number(data.rating) || 5, body: String(data.body ?? "").slice(0, 3000) };
  }
  if (id === "ivy" && ivyMsg.message.length < 3) return NextResponse.json({ error: "Choose an enquiry or paste a message first." }, { status: 400 });
  if (id === "rex" && !UUID.test(str(b.reviewId, 40)) && review.body.length < 3) return NextResponse.json({ error: "Choose a review or paste one first." }, { status: 400 });

  if (!UUID.test(siteId)) return NextResponse.json({ error: "Choose a website first." }, { status: 400 });
  const { data: site } = await supabase.from("sites").select("id,slug,status,draft").eq("id", siteId).eq("workspace_id", ctx.workspace.id).maybeSingle();
  if (!site) return NextResponse.json({ error: "Website not found." }, { status: 404 });
  const href = site.status === "published" ? siteHref(site.slug) : "";
  const url = href.startsWith("/") ? new URL(href, req.url).toString() : href;
  const f: BusinessFacts = factsFromDoc(normalizeDoc(site.draft), url);

  const platforms = (Array.isArray(b.platforms) ? b.platforms : []).filter((p): p is Platform => p === "instagram" || p === "facebook" || p === "linkedin");
  const goal: EmailGoal = b.goal === "offer" || b.goal === "event" || b.goal === "announcement" ? b.goal : "newsletter";
  const count = Math.min(3, Math.max(1, Math.round(Number(b.count) || 2)));
  const topic = str(b.topic, 600), details = str(b.details, 1500);

  const jobs: Record<EmployeeId, () => Job> = {
    ivy: () => ({ prompt: ivyPrompt(f, ivyMsg, t), check: (r) => wrap("ivy", checkIvy(r)), draft: () => ({ employee: "ivy", data: draftIvy(f, ivyMsg, t) }) }),
    rex: () => ({ prompt: rexPrompt(f, review, t), check: (r) => wrap("rex", checkRex(r)), draft: () => ({ employee: "rex", data: draftRex(f, review, t) }) }),
    juno: () => {
      const ps = platforms.length ? platforms : (["instagram", "facebook"] as Platform[]);
      return { prompt: junoPrompt(f, topic, ps, count), check: (r) => wrap("juno", checkJuno(r)), draft: () => ({ employee: "juno", data: draftJuno(f, topic, ps, count) }) };
    },
    ollie: () => ({ prompt: olliePrompt(f), check: (r) => wrap("ollie", checkOllie(r, f)), draft: () => ({ employee: "ollie", data: draftOllie(f) }) }),
    mae: () => ({ prompt: maePrompt(f, goal, details, t), check: (r) => wrap("mae", checkMae(r)), draft: () => ({ employee: "mae", data: draftMae(f, goal, details, t) }) }),
  };
  const job = jobs[id]();

  try { await checkAiAllowed(supabase, ctx, { costOnly: true }); }
  catch (e) { if (e instanceof LimitError) return NextResponse.json({ error: e.message }, { status: 429 }); throw e; }

  if (aiLive()) {
    const { model } = await getAiSettings(supabase);
    try {
      const r = await claudeTask({ model, ...job.prompt });
      const result = job.check(r.json);
      await recordUsage(supabase, ctx, { kind: "employee", siteId, demo: false, model: r.model, input: r.input, output: r.output, success: !!result });
      if (result) return NextResponse.json({ result, live: true });
    } catch (e) {
      await recordUsage(supabase, ctx, { kind: "employee", siteId, demo: false, model, success: false, error: e instanceof Error ? e.message : "AI error" });
    }
    // The AI couldn't help this time: hand back a template draft rather than nothing.
    return NextResponse.json({ result: job.draft(), live: false, fallback: true });
  }
  await recordUsage(supabase, ctx, { kind: "employee", siteId, demo: true, model: "demo" });
  return NextResponse.json({ result: job.draft(), live: false });
}

function wrap<K extends EmployeeId>(employee: K, data: unknown): EmployeeResult | null {
  return data ? ({ employee, data } as EmployeeResult) : null;
}
