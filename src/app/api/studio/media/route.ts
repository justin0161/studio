import { NextResponse } from "next/server";
import type { SupabaseClient } from "@supabase/supabase-js";
import { canEdit, getContext, type AppContext } from "@/lib/data";
import { sameOrigin } from "@/lib/http/origin";
import { hasAiTeam } from "@/lib/employees/roster";
import { getCurrentSite } from "@/lib/current-site";
import { createClient } from "@/lib/supabase/server";
import { checkAiAllowed, LimitError, recordUsage } from "@/lib/ai/service";
import { MEDIA_COLS, type SocialPhoto } from "@/lib/social/library";
import {
  downloadOutput, failedMessage, getPrediction, IMAGE_MODEL, IMAGE_USD, imageInput, outputUrl, ReplicateError, replicateReady,
  startPrediction, VIDEO_MODEL, VIDEO_USD, videoInput, type Prediction, type Shape,
} from "@/lib/ai/replicate";

export const maxDuration = 120;
export const dynamic = "force-dynamic";

const SHAPES: Shape[] = ["square", "portrait", "landscape", "tall"];
/** How many AI pictures and videos one website keeps in its library. */
const MAX_AI_ITEMS = 200;

type Job = { id: string; workspace_id: string; site_id: string; kind: "image" | "video"; prompt: string; prediction_id: string | null; status: "running" | "done" | "failed"; photo_id: string | null; error: string | null };

const bad = (error: string, status = 400) => NextResponse.json({ error }, { status });

/** Keep the finished file in the content library. Only one request wins the job, so nothing is kept twice. */
async function finish(supabase: SupabaseClient, ctx: AppContext, job: Job, p: Prediction): Promise<Job> {
  const { data: claimed } = await supabase.from("studio_jobs").update({ status: "done", updated_at: new Date().toISOString() }).eq("id", job.id).eq("status", "running").select("id");
  if (!claimed?.length) return (await supabase.from("studio_jobs").select("*").eq("id", job.id).single()).data as Job;
  const fail = async (error: string) => {
    await supabase.from("studio_jobs").update({ status: "failed", error, updated_at: new Date().toISOString() }).eq("id", job.id);
    return { ...job, status: "failed" as const, error };
  };
  try {
    const url = outputUrl(p);
    if (!url) return await fail("That one didn't work. Try describing it differently.");
    const file = await downloadOutput(url, job.kind);
    const video = job.kind === "video";
    const bucket = video ? "social-videos" : "site-assets";
    const path = `${job.workspace_id}/${job.site_id}/social/ai-${crypto.randomUUID()}.${file.ext}`;
    const up = await supabase.storage.from(bucket).upload(path, file.bytes, { contentType: file.type, cacheControl: "31536000" });
    if (up.error) return await fail("Couldn't keep it in your library. Please try again.");
    const publicUrl = supabase.storage.from(bucket).getPublicUrl(path).data.publicUrl;
    const { data, error } = await supabase.from("social_photos").insert({
      site_id: job.site_id, workspace_id: job.workspace_id, path, url: publicUrl, note: job.prompt.slice(0, 200), kind: video ? "video" : "photo",
      bytes: file.bytes.byteLength, source: "ai", tags: ["ai"],
    }).select("id").single();
    if (error || !data) { await supabase.storage.from(bucket).remove([path]); return await fail("Couldn't keep it in your library. Please try again."); }
    await supabase.from("studio_jobs").update({ photo_id: data.id, updated_at: new Date().toISOString() }).eq("id", job.id);
    await recordUsage(supabase, ctx, { kind: "employee", siteId: job.site_id, demo: false, model: video ? VIDEO_MODEL : IMAGE_MODEL, extraUsd: video ? VIDEO_USD : IMAGE_USD });
    return { ...job, status: "done", photo_id: data.id };
  } catch (e) {
    return await fail(e instanceof ReplicateError ? e.message : "Couldn't keep it in your library. Please try again.");
  }
}

async function answer(supabase: SupabaseClient, job: Job) {
  let photo: SocialPhoto | null = null;
  if (job.status === "done" && job.photo_id) photo = ((await supabase.from("social_photos").select(MEDIA_COLS).eq("id", job.photo_id).maybeSingle()).data as SocialPhoto | null);
  return NextResponse.json({ job: { id: job.id, kind: job.kind, status: job.status, error: job.error }, photo });
}

async function guard() {
  const ctx = await getContext();
  if (!canEdit(ctx.role)) return { error: bad("You have view-only access.", 403) };
  if (!hasAiTeam(ctx.plan)) return { error: NextResponse.json({ error: "Pictures and videos are part of the Business plan.", upgrade: true }, { status: 402 }) };
  if (!replicateReady()) return { error: bad("Pictures and videos aren't switched on yet.", 503) };
  return { ctx };
}

/** Make a picture (usually ready in under a minute) or start a video (a few minutes; the browser checks back). */
export async function POST(req: Request) {
  if (!sameOrigin(req)) return bad("Bad origin", 403);
  const g = await guard();
  if ("error" in g) return g.error;
  const ctx = g.ctx;
  let b: Record<string, unknown>;
  try { b = (await req.json()) ?? {}; } catch { return bad("Invalid request"); }
  const kind = b.kind === "video" ? "video" : b.kind === "image" ? "image" : null;
  const prompt = typeof b.prompt === "string" ? b.prompt.replace(/[\u0000-\u001f<>]/g, " ").replace(/\s+/g, " ").trim().slice(0, 1000) : "";
  const shape = SHAPES.includes(b.shape as Shape) ? (b.shape as Shape) : "square";
  if (!kind) return bad("Invalid request");
  if (prompt.length < 3) return bad("Describe what you'd like first.");
  const site = await getCurrentSite();
  if (!site) return bad("Make or connect a website first, so there's a library to keep it in.");

  const supabase = await createClient();
  try { await checkAiAllowed(supabase, ctx, { costOnly: true }); }
  catch (e) { return bad(e instanceof LimitError ? e.message : "Please try again.", 429); }
  const { count } = await supabase.from("social_photos").select("id", { count: "exact", head: true }).eq("site_id", site.id).eq("source", "ai");
  if ((count ?? 0) >= MAX_AI_ITEMS) return bad(`Your library holds up to ${MAX_AI_ITEMS} AI pictures and videos. Remove some first.`, 409);

  const { data: job, error } = await supabase.from("studio_jobs").insert({ workspace_id: ctx.workspace.id, site_id: site.id, kind, prompt, shape }).select("*").single();
  if (error || !job) return bad("Couldn't start that. Please try again.", 500);

  try {
    const p = kind === "image" ? await startPrediction(IMAGE_MODEL, imageInput(prompt, shape), true) : await startPrediction(VIDEO_MODEL, videoInput(prompt));
    await supabase.from("studio_jobs").update({ prediction_id: p.id, updated_at: new Date().toISOString() }).eq("id", job.id);
    const j = { ...(job as Job), prediction_id: p.id };
    if (p.status === "succeeded") return answer(supabase, await finish(supabase, ctx, j, p));
    if (p.status === "failed" || p.status === "canceled") {
      const msg = failedMessage(p);
      await supabase.from("studio_jobs").update({ status: "failed", error: msg }).eq("id", job.id);
      return answer(supabase, { ...j, status: "failed", error: msg });
    }
    return answer(supabase, j);
  } catch (e) {
    const msg = e instanceof ReplicateError ? e.message : "Couldn't start that. Please try again.";
    await supabase.from("studio_jobs").update({ status: "failed", error: msg }).eq("id", job.id);
    return answer(supabase, { ...(job as Job), status: "failed", error: msg });
  }
}

/** Check on a picture or video that's still being made. */
export async function GET(req: Request) {
  const g = await guard();
  if ("error" in g) return g.error;
  const id = new URL(req.url).searchParams.get("job") ?? "";
  if (!/^[0-9a-f-]{36}$/i.test(id)) return bad("Unknown job.");
  const supabase = await createClient();
  const { data } = await supabase.from("studio_jobs").select("*").eq("id", id).eq("workspace_id", g.ctx.workspace.id).maybeSingle();
  const job = data as Job | null;
  if (!job) return bad("Unknown job.", 404);
  if (job.status !== "running" || !job.prediction_id) return answer(supabase, job);
  try {
    const p = await getPrediction(job.prediction_id);
    if (p.status === "succeeded") return answer(supabase, await finish(supabase, g.ctx, job, p));
    if (p.status === "failed" || p.status === "canceled") {
      const msg = failedMessage(p);
      await supabase.from("studio_jobs").update({ status: "failed", error: msg, updated_at: new Date().toISOString() }).eq("id", job.id).eq("status", "running");
      return answer(supabase, { ...job, status: "failed", error: msg });
    }
    return answer(supabase, job);
  } catch (e) {
    return bad(e instanceof ReplicateError ? e.message : "Couldn't check on it. Please try again.", 502);
  }
}
