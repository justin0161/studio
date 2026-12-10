import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { AppContext } from "@/lib/data";
import { aiLive } from "@/lib/config";
import { checkAiAllowed, getAiSettings, LimitError, recordUsage } from "@/lib/ai/service";
import { claudeTask } from "@/lib/ai/claude";
import { normalizeDoc } from "@/lib/site/schema";
import { siteHref } from "@/lib/domains";
import { EMAIL_GOALS, employeeById, type EmailGoal, type EmployeeId, type EmployeeResult, type Platform, type Tone } from "./roster";
import { checkIvy, checkJuno, checkMae, checkOllie, checkRex, draftIvy, draftJuno, draftMae, draftOllie, draftRex, factsFromDoc } from "./work";
import { ivyPrompt, junoPrompt, maePrompt, olliePrompt, rexPrompt } from "./prompts";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const str = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");

export type JobInput = {
  employee: string; siteId?: string; tone?: string; name?: string; message?: string; rating?: number;
  topic?: string; platforms?: string[]; count?: number; goal?: string; details?: string; leadId?: string; reviewId?: string;
};
export type JobOutcome =
  | { ok: true; result: EmployeeResult; live: boolean; fallback: boolean; workId: string | null }
  | { ok: false; status: number; error: string };

const fail = (status: number, error: string): JobOutcome => ({ ok: false, status, error });

/**
 * Runs one job for one AI employee and keeps the result in their work history.
 * Everything they read is loaded here, through Row Level Security, so they only ever see this workspace.
 */
export async function runEmployeeJob(supabase: SupabaseClient, ctx: AppContext, b: JobInput, origin: string): Promise<JobOutcome> {
  const emp = employeeById(String(b.employee ?? ""));
  if (!emp) return fail(400, "Unknown team member.");
  const id: EmployeeId = emp.id;
  const tone: Tone = b.tone === "professional" || b.tone === "brief" ? b.tone : "friendly";

  let siteId = str(b.siteId, 40);
  let ivyMsg = { name: str(b.name, 120), message: str(b.message, 4000) };
  let review = { name: str(b.name, 120), rating: Math.min(5, Math.max(1, Math.round(Number(b.rating) || 5))), body: str(b.message, 3000) };
  let source: { type: "lead" | "review"; id: string } | null = null;
  if (id === "ivy" && UUID.test(str(b.leadId, 40))) {
    const { data } = await supabase.from("leads").select("id,site_id,name,message").eq("id", str(b.leadId, 40)).eq("workspace_id", ctx.workspace.id).maybeSingle();
    if (!data) return fail(404, "That enquiry wasn't found.");
    siteId = data.site_id; ivyMsg = { name: data.name ?? "", message: String(data.message ?? "").slice(0, 4000) };
    source = { type: "lead", id: data.id };
  }
  if (id === "rex" && UUID.test(str(b.reviewId, 40))) {
    const { data } = await supabase.from("reviews").select("id,site_id,name,rating,body").eq("id", str(b.reviewId, 40)).eq("workspace_id", ctx.workspace.id).maybeSingle();
    if (!data) return fail(404, "That review wasn't found.");
    siteId = data.site_id; review = { name: data.name ?? "", rating: Number(data.rating) || 5, body: String(data.body ?? "").slice(0, 3000) };
    source = { type: "review", id: data.id };
  }
  if (id === "ivy" && ivyMsg.message.length < 3) return fail(400, "Choose an enquiry or paste a message first.");
  if (id === "rex" && !source && review.body.length < 3) return fail(400, "Choose a review or paste one first.");
  if (!UUID.test(siteId)) return fail(400, "Choose a website first.");

  const { data: site } = await supabase.from("sites").select("id,name,slug,status,draft").eq("id", siteId).eq("workspace_id", ctx.workspace.id).maybeSingle();
  if (!site) return fail(404, "Website not found.");
  const href = site.status === "published" ? siteHref(site.slug) : "";
  const url = href.startsWith("/") ? origin + href : href;
  const f = factsFromDoc(normalizeDoc(site.draft), url);

  const platforms = (Array.isArray(b.platforms) ? b.platforms : []).filter((p): p is Platform => p === "instagram" || p === "facebook" || p === "linkedin");
  const goal: EmailGoal = b.goal === "offer" || b.goal === "event" || b.goal === "announcement" ? b.goal : "newsletter";
  const count = Math.min(3, Math.max(1, Math.round(Number(b.count) || 2)));
  const topic = str(b.topic, 600), details = str(b.details, 1500);
  const ps: Platform[] = platforms.length ? platforms : ["instagram", "facebook"];

  type Job = { prompt: { system: string; prompt: string }; check: (raw: unknown) => EmployeeResult | null; draft: () => EmployeeResult; title: (r: EmployeeResult) => string };
  const wrap = (employee: EmployeeId, data: unknown) => (data ? ({ employee, data } as EmployeeResult) : null);
  const jobs: Record<EmployeeId, () => Job> = {
    ivy: () => ({ prompt: ivyPrompt(f, ivyMsg, tone), check: (r) => wrap("ivy", checkIvy(r)), draft: () => ({ employee: "ivy", data: draftIvy(f, ivyMsg, tone) }), title: () => `Reply to ${ivyMsg.name || "an enquiry"}` }),
    rex: () => ({ prompt: rexPrompt(f, review, tone), check: (r) => wrap("rex", checkRex(r)), draft: () => ({ employee: "rex", data: draftRex(f, review, tone) }), title: () => `Reply to ${review.name || "a customer"} (${review.rating} stars)` }),
    juno: () => ({ prompt: junoPrompt(f, topic, ps, count), check: (r) => wrap("juno", checkJuno(r)), draft: () => ({ employee: "juno", data: draftJuno(f, topic, ps, count) }), title: (r) => (topic ? `${r.employee === "juno" ? r.data.posts.length : 0} posts: ${topic}` : `${r.employee === "juno" ? r.data.posts.length : 0} posts for ${site.name}`) }),
    ollie: () => ({ prompt: olliePrompt(f), check: (r) => wrap("ollie", checkOllie(r, f)), draft: () => ({ employee: "ollie", data: draftOllie(f) }), title: () => `Search check for ${site.name}` }),
    mae: () => ({ prompt: maePrompt(f, goal, details, tone), check: (r) => wrap("mae", checkMae(r)), draft: () => ({ employee: "mae", data: draftMae(f, goal, details, tone) }), title: (r) => `${EMAIL_GOALS.find((g) => g.value === goal)?.label}: ${r.employee === "mae" ? r.data.subjects[0] : ""}` }),
  };
  const job = jobs[id]();

  try { await checkAiAllowed(supabase, ctx, { costOnly: true }); }
  catch (e) { if (e instanceof LimitError) return fail(429, e.message); throw e; }

  let result: EmployeeResult | null = null;
  let live = false, fallback = false;
  if (aiLive()) {
    const { model } = await getAiSettings(supabase);
    try {
      const r = await claudeTask({ model, ...job.prompt });
      result = job.check(r.json);
      live = !!result;
      await recordUsage(supabase, ctx, { kind: "employee", siteId, demo: false, model: r.model, input: r.input, output: r.output, success: !!result });
    } catch (e) {
      await recordUsage(supabase, ctx, { kind: "employee", siteId, demo: false, model, success: false, error: e instanceof Error ? e.message : "AI error" });
    }
    fallback = !result;
  } else {
    await recordUsage(supabase, ctx, { kind: "employee", siteId, demo: true, model: "demo" });
  }
  // When the AI can't help, hand back a template draft rather than nothing.
  result ??= job.draft();

  // Keep it in their work history (one draft per enquiry or review, replaced when redone).
  const row = { workspace_id: ctx.workspace.id, site_id: siteId, employee: id, title: job.title(result).slice(0, 200), result: result.data, live, status: "ready", updated_at: new Date().toISOString() };
  const saved = source
    ? await supabase.from("employee_work").upsert({ ...row, source: source.type, source_id: source.id }, { onConflict: "workspace_id,source,source_id" }).select("id").maybeSingle()
    : await supabase.from("employee_work").insert(row).select("id").maybeSingle();
  return { ok: true, result, live, fallback, workId: saved.data?.id ?? null };
}
