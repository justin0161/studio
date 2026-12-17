import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { AppContext } from "@/lib/data";
import { aiLive } from "@/lib/config";
import { addDays, dateIn } from "@/lib/apps/bookings";
import { calendarForDot, overrideMap } from "@/lib/calendar";
import { cleanSettings, checkReception, draftReception, type ReceptionInput } from "./reception";
import { readCompetitors, type CompetitorPage } from "./competitors";
import { checkAds, cleanAdsInput, draftAds } from "./ads";
import { checkAiAllowed, getAiSettings, LimitError, recordUsage } from "@/lib/ai/service";
import { claudeTask } from "@/lib/ai/claude";
import { brainFor } from "@/lib/brain-load";
import { normalizeDoc } from "@/lib/site/schema";
import { siteHref } from "@/lib/domains";
import { checkEmailFor } from "./email";
import { AI_TEAM_PLAN, EMAIL_GOALS, employeeById, hasAiTeam, isEmailGoal, type EmailGoal, type EmployeeId, type EmployeeResult, type Platform, type Tone } from "./roster";
import { checkCompetitors, draftCompetitors, checkEnquiry, checkSocial, checkSeo, checkReview, draftEnquiry, draftSocial, draftEmail, draftSeo, draftReview, factsFromDoc } from "./work";
import { adsPrompt, receptionPrompt, competitorsPrompt, enquiryPrompt, socialPrompt, emailPrompt, seoPrompt, reviewPrompt } from "./prompts";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const str = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");

export type JobInput = {
  employee: string; siteId?: string; tone?: string; name?: string; message?: string; rating?: number;
  topic?: string; platforms?: string[]; count?: number; goal?: string; details?: string; leadId?: string; reviewId?: string; urls?: string[]; afterHours?: boolean;
  promote?: string; area?: string; budget?: number; currency?: string; channels?: string[];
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
  if (!hasAiTeam(ctx.plan)) return fail(402, `Your AI team comes with the ${AI_TEAM_PLAN} plan. Upgrade to put them to work.`);
  const id: EmployeeId = emp.id;
  const tone: Tone = b.tone === "professional" || b.tone === "brief" ? b.tone : "friendly";

  let siteId = str(b.siteId, 40);
  let enquiryMsg = { name: str(b.name, 120), message: str(b.message, 4000) };
  let review = { name: str(b.name, 120), rating: Math.min(5, Math.max(1, Math.round(Number(b.rating) || 5))), body: str(b.message, 3000) };
  let source: { type: "lead" | "review"; id: string } | null = null;
  if (id === "enquiry" && UUID.test(str(b.leadId, 40))) {
    const { data } = await supabase.from("leads").select("id,site_id,name,message").eq("id", str(b.leadId, 40)).eq("workspace_id", ctx.workspace.id).maybeSingle();
    if (!data) return fail(404, "That enquiry wasn't found.");
    siteId = data.site_id; enquiryMsg = { name: data.name ?? "", message: String(data.message ?? "").slice(0, 4000) };
    source = { type: "lead", id: data.id };
  }
  if (id === "review" && UUID.test(str(b.reviewId, 40))) {
    const { data } = await supabase.from("reviews").select("id,site_id,name,rating,body").eq("id", str(b.reviewId, 40)).eq("workspace_id", ctx.workspace.id).maybeSingle();
    if (!data) return fail(404, "That review wasn't found.");
    siteId = data.site_id; review = { name: data.name ?? "", rating: Number(data.rating) || 5, body: String(data.body ?? "").slice(0, 3000) };
    source = { type: "review", id: data.id };
  }
  if (id === "enquiry" && enquiryMsg.message.length < 3) return fail(400, "Choose an enquiry or paste a message first.");
  if (id === "review" && !source && review.body.length < 3) return fail(400, "Choose a review or paste one first.");
  if (!UUID.test(siteId)) return fail(400, "Choose a website first.");

  const { data: site } = await supabase.from("sites").select("id,name,slug,status,draft").eq("id", siteId).eq("workspace_id", ctx.workspace.id).maybeSingle();
  if (!site) return fail(404, "Website not found.");
  const href = site.status === "published" ? siteHref(site.slug) : "";
  const url = href.startsWith("/") ? origin + href : href;
  const f = factsFromDoc(normalizeDoc(site.draft), url);

  // Scout reads the competitors' websites first (public addresses only, see competitors.ts).
  let pages: CompetitorPage[] = [];
  if (id === "competitors") {
    const urls = (Array.isArray(b.urls) ? b.urls : []).filter((u): u is string => typeof u === "string").map((u) => u.trim().slice(0, 300)).filter(Boolean);
    if (!urls.length) return fail(400, "Add at least one competitor's website first.");
    const read = await readCompetitors(urls);
    if (!read.pages.length) return fail(422, "I couldn't open those websites. Check the addresses and try again.");
    pages = read.pages;
  }

  // Dot works from the owner's hours and questions for this website.
  let call: ReceptionInput = { name: "", message: "", afterHours: false };
  let desk = cleanSettings(null);
  let calendar = "";
  if (id === "reception") {
    call = { name: str(b.name, 120), message: str(b.message, 1600), afterHours: b.afterHours === true };
    const { data } = await supabase.from("reception_settings").select("settings").eq("site_id", siteId).eq("workspace_id", ctx.workspace.id).maybeSingle();
    desk = cleanSettings(data?.settings);
    // Days the owner closed, marked busy or gave special hours, so Dot never offers them.
    const today = dateIn(Date.now(), "Europe/London");
    const { data: days } = await supabase.from("calendar_days").select("day, status, from_time, to_time, note")
      .eq("site_id", siteId).eq("workspace_id", ctx.workspace.id).gte("day", today).lte("day", addDays(today, 28));
    const changed = overrideMap(days);
    calendar = calendarForDot(today, desk.hours, changed);
    // Closed today in the calendar: reply with the out-of-hours message.
    if (changed[today]?.status === "closed") call = { ...call, afterHours: true };
  }

  // Ace works from the owner's goal, budget and channels.
  const adsIn = cleanAdsInput(b as unknown as Record<string, unknown>);

  const platforms = (Array.isArray(b.platforms) ? b.platforms : []).filter((p): p is Platform => p === "instagram" || p === "facebook" || p === "linkedin");
  const goal: EmailGoal = isEmailGoal(b.goal) ? b.goal : "newsletter";
  const count = Math.min(3, Math.max(1, Math.round(Number(b.count) || 2)));
  const topic = str(b.topic, 600), details = str(b.details, 1500);
  const ps: Platform[] = platforms.length ? platforms : ["instagram", "facebook"];

  // What the owner has taught the team in their business brain, picked for this job.
  const ask: Record<EmployeeId, string> = {
    enquiry: enquiryMsg.message, review: review.body, social: `${topic} social media posts`, email: `${goal} email ${details}`,
    seo: `${f.name} services pages search`, competitors: `competitors ${details} prices services`,
    reception: call.message || "opening hours parking prices services area",
    ads: `advertising ${adsIn.promote} offers prices customers area`,
  };
  f.brain = await brainFor(supabase, ctx.workspace.id, siteId, ask[id]);

  type Job = { prompt: { system: string; prompt: string }; check: (raw: unknown) => EmployeeResult | null; draft: () => EmployeeResult; title: (r: EmployeeResult) => string };
  const wrap = (employee: EmployeeId, data: unknown) => (data ? ({ employee, data } as EmployeeResult) : null);
  const jobs: Record<EmployeeId, () => Job> = {
    enquiry: () => ({ prompt: enquiryPrompt(f, enquiryMsg, tone), check: (r) => wrap("enquiry", checkEnquiry(r)), draft: () => ({ employee: "enquiry", data: draftEnquiry(f, enquiryMsg, tone) }), title: () => `Reply to ${enquiryMsg.name || "an enquiry"}` }),
    review: () => ({ prompt: reviewPrompt(f, review, tone), check: (r) => wrap("review", checkReview(r)), draft: () => ({ employee: "review", data: draftReview(f, review, tone) }), title: () => `Reply to ${review.name || "a customer"} (${review.rating} stars)` }),
    social: () => ({ prompt: socialPrompt(f, topic, ps, count), check: (r) => wrap("social", checkSocial(r)), draft: () => ({ employee: "social", data: draftSocial(f, topic, ps, count) }), title: (r) => (topic ? `${r.employee === "social" ? r.data.posts.length : 0} posts: ${topic}` : `${r.employee === "social" ? r.data.posts.length : 0} posts for ${site.name}`) }),
    seo: () => ({ prompt: seoPrompt(f), check: (r) => wrap("seo", checkSeo(r, f)), draft: () => ({ employee: "seo", data: draftSeo(f) }), title: () => `Search check for ${site.name}` }),
    email: () => ({ prompt: emailPrompt(f, goal, details, tone), check: (r) => { const d = checkEmailFor(r, goal); return wrap("email", d && { ...d, from: f.name }); }, draft: () => ({ employee: "email", data: { ...draftEmail(f, goal, details, tone), from: f.name } }), title: (r) => `${EMAIL_GOALS.find((g) => g.value === goal)?.label}: ${r.employee === "email" ? r.data.subjects[0] : ""}` }),
    competitors: () => ({ prompt: competitorsPrompt(f, pages, details), check: (r) => wrap("competitors", checkCompetitors(r, pages)), draft: () => ({ employee: "competitors", data: draftCompetitors(f, pages) }), title: () => `Competitor check: ${pages.map((p) => p.name).join(", ")}` }),
    ads: () => ({ prompt: adsPrompt(f, adsIn), check: (r) => wrap("ads", checkAds(r, adsIn, f)), draft: () => ({ employee: "ads", data: draftAds(f, adsIn) }), title: () => `${adsIn.channels.map((c) => (c === "meta" ? "Facebook" : "Google")).join(" and ")} ads${adsIn.promote ? `: ${adsIn.promote}` : ` for ${site.name}`}` }),
    reception: () => ({ prompt: receptionPrompt(f, call, desk, calendar), check: (r) => wrap("reception", checkReception(r)), draft: () => ({ employee: "reception", data: draftReception(f, call, desk) }), title: (r) => (call.message ? `Text back to ${(r.employee === "reception" && r.data.lead.name) || call.name || "a customer"}` : "Missed call text-back") }),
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
