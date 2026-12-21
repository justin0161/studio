"use server";
import { getCurrentSite } from "@/lib/current-site";

// Things the AI employees do for you once you've said yes: Ace's search titles go into the website's draft
// (saved as a version you can restore), drafts are marked done or dismissed, and Pip and Millie go on or off duty.
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { canEdit, getContext } from "@/lib/data";
import { normalizeDoc } from "@/lib/site/schema";
import { AI_TEAM_PLAN, cleanText, hasAiTeam, memberById } from "@/lib/employees/roster";
import { isHireable } from "@/lib/employees/hires";
import { saveDraft, type ActionResult } from "./sites";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function applySeoChanges(siteId: string, changes: { pageId: string; title: string; description: string }[], workId?: string): Promise<ActionResult<{ applied: number }>> {
  if (!UUID.test(siteId) || !Array.isArray(changes)) return { ok: false, error: "Website not found." };
  const supabase = await createClient();
  const { data: site } = await supabase.from("sites").select("draft").eq("id", siteId).maybeSingle();
  if (!site) return { ok: false, error: "Website not found." };
  const doc = normalizeDoc(site.draft);
  let applied = 0;
  for (const c of changes.slice(0, 50)) {
    const page = doc.pages.find((p) => p.id === String(c?.pageId ?? ""));
    const title = cleanText(c?.title, 70), description = cleanText(c?.description, 170);
    if (!page || !title || !description) continue;
    page.seo = { title, description };
    // The home page's details are also the website's own.
    if (page === doc.pages[0]) doc.seo = { title, description };
    applied++;
  }
  if (!applied) return { ok: false, error: "There was nothing to apply." };
  const r = await saveDraft(siteId, doc, "Search titles by Ace");
  if (!r.ok) return r;
  if (workId) await setWorkStatus(workId, "done");
  revalidatePath("/app/employees", "layout");
  return { ok: true, applied };
}

/** Marks a piece of work as used ("done") or cleared away ("dismissed"). Pip's sent replies also mark the enquiry as read. */
export async function setWorkStatus(workId: string, status: "ready" | "done" | "dismissed"): Promise<ActionResult> {
  if (!UUID.test(workId) || !["ready", "done", "dismissed"].includes(status)) return { ok: false, error: "Not found." };
  const ctx = await getContext();
  if (!canEdit(ctx.role)) return { ok: false, error: "You have view-only access." };
  const supabase = await createClient();
  const { data, error } = await supabase.from("employee_work").update({ status, updated_at: new Date().toISOString() })
    .eq("id", workId).eq("workspace_id", ctx.workspace.id).select("source,source_id").maybeSingle();
  if (error || !data) return { ok: false, error: "Couldn't save that." };
  if (status === "done" && data.source === "lead" && data.source_id) {
    await supabase.from("leads").update({ read_at: new Date().toISOString() }).eq("id", data.source_id).eq("workspace_id", ctx.workspace.id).is("read_at", null);
  }
  revalidatePath("/app/employees", "layout");
  return { ok: true };
}

export async function setOnDuty(employee: "enquiry" | "review", onDuty: boolean): Promise<ActionResult> {
  if (employee !== "enquiry" && employee !== "review") return { ok: false, error: "Unknown team member." };
  const ctx = await getContext();
  if (!canEdit(ctx.role)) return { ok: false, error: "You have view-only access." };
  const site = await getCurrentSite();
  if (!site) return { ok: false, error: "Create a website first." };
  const supabase = await createClient();
  const { error } = await supabase.from("employee_duty").upsert({ workspace_id: ctx.workspace.id, site_id: site.id, employee, on_duty: !!onDuty, updated_at: new Date().toISOString() });
  if (error) return { ok: false, error: "Couldn't save that." };
  revalidatePath("/app/employees", "layout");
  return { ok: true };
}

/** Hire or fire a teammate for the whole workspace. Work Office App stays whatever happens. */
export async function setHired(member: string, hired: boolean): Promise<ActionResult> {
  if (!isHireable(member)) return { ok: false, error: "Unknown team member." };
  const ctx = await getContext();
  if (!canEdit(ctx.role)) return { ok: false, error: "You have view-only access." };
  if (!hasAiTeam(ctx.plan)) return { ok: false, error: `The AI team comes with the ${AI_TEAM_PLAN} plan.` };
  const supabase = await createClient();
  const { error } = await supabase.from("team_hires").upsert({ workspace_id: ctx.workspace.id, member, hired: !!hired, updated_at: new Date().toISOString() });
  if (error) return { ok: false, error: `Couldn't update ${memberById(member)?.name ?? "the team"}. Please try again.` };
  revalidatePath("/app", "layout");
  return { ok: true };
}
