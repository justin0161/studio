"use server";

import { revalidatePath } from "next/cache";
import { buildTemplate, templateById } from "@/lib/site/templates";
import { createClient } from "@/lib/supabase/server";
import { canEdit, canManage, getContext } from "@/lib/data";
import { normalizeDoc, type SiteDoc } from "@/lib/site/schema";
import { generateDemoSite } from "@/lib/site/demo-generator";
import { polishSite } from "@/lib/site/quality";
import { randomId, slugify } from "@/lib/utils";
import { applyBrand, isWorkspaceLogo } from "@/lib/site/brand";
import { SUPABASE_URL } from "@/lib/config";
import { WEBSITE_LIMIT_ENABLED, websiteLimitReached } from "@/lib/limits";
import { isAllowedSiteName, siteHref } from "@/lib/domains";
import { rememberSite } from "@/lib/current-site";
import { existingWebsite, ONE_WEBSITE_TAKEN } from "@/lib/one-website";

export type ActionResult<T = object> = ({ ok: true } & T) | { ok: false; error: string };

function friendly(e: { message?: string; code?: string } | null | undefined): string {
  const m = e?.message ?? "Something went wrong";
  if (m.includes("PLAN_LIMIT")) return m.replace(/^.*PLAN_LIMIT:\s*/, "");
  if (e?.code === "42501" || /row-level security|permission/i.test(m)) return "You don't have permission to do that.";
  return m;
}

function baseSlug(name: string) {
  let s = slugify(name, 36);
  if (s.length < 3) s = (s + "-site").replace(/^-/, "");
  if (!isAllowedSiteName(s)) s = `${s.replace(/^xn--/, "")}-site`.slice(0, 48).replace(/^-+/, "");
  return s;
}

/** Creates a site with a unique public slug and records the first version. */
export async function insertSite(opts: { name: string; doc: SiteDoc; source: string; sourceUrl?: string | null; label?: string }): Promise<ActionResult<{ siteId: string }>> {
  const ctx = await getContext();
  if (!canEdit(ctx.role)) return { ok: false, error: "You don't have permission to create websites in this workspace." };
  const supabase = await createClient();
  // One website per account: a second one can't be made until the first is deleted.
  if (await existingWebsite(supabase, ctx.workspace.id)) return { ok: false, error: ONE_WEBSITE_TAKEN };
  const doc = normalizeDoc(opts.doc);
  const name = opts.name.trim().slice(0, 120) || doc.brand.name;
  let slug = baseSlug(name);
  for (let attempt = 0; attempt < 5; attempt++) {
    const { data, error } = await supabase
      .from("sites")
      .insert({ workspace_id: ctx.workspace.id, name, slug, draft: doc, source_type: opts.source, source_url: opts.sourceUrl ?? null, created_by: ctx.userId })
      .select("id")
      .single();
    if (!error && data) {
      await supabase.from("site_versions").insert({ site_id: data.id, workspace_id: ctx.workspace.id, document: doc, kind: "generate", label: opts.label ?? "Created", created_by: ctx.userId });
      // A new website becomes the one the dashboard shows.
      await rememberSite(data.id);
      revalidatePath("/app", "layout");
      return { ok: true, siteId: data.id };
    }
    if (error?.code === "23505") { slug = `${baseSlug(name).slice(0, 40)}-${randomId(4)}`; continue; }
    return { ok: false, error: friendly(error) };
  }
  return { ok: false, error: "Couldn't create a unique address for this website." };
}

export async function createFromTemplate(templateId: string, brand?: { name?: string; logoUrl?: string }): Promise<ActionResult<{ siteId: string }>> {
  const tpl = templateById(templateId);
  if (!tpl) return { ok: false, error: "Template not found" };
  let doc = buildTemplate(tpl);
  const name = typeof brand?.name === "string" ? brand.name.replace(/\s+/g, " ").trim().slice(0, 80) : "";
  const logoUrl = typeof brand?.logoUrl === "string" ? brand.logoUrl : "";
  if (logoUrl) {
    const ctx = await getContext();
    if (!isWorkspaceLogo(logoUrl, SUPABASE_URL, ctx.workspace.id)) return { ok: false, error: "Please upload your logo again." };
  }
  if (name || logoUrl) doc = applyBrand(doc, { name: name || undefined, logoUrl: logoUrl || undefined });
  return insertSite({ name: doc.brand.name, doc, source: "template", label: `Created from the ${tpl.name} template` });
}

export async function createBlankSite(name: string): Promise<ActionResult<{ siteId: string }>> {
  const { doc } = polishSite(generateDemoSite({ prompt: "A simple business website with home, about and contact pages" }));
  doc.brand.name = name.trim() || "My Website";
  return insertSite({ name: doc.brand.name, doc, source: "blank" });
}

async function loadSite(siteId: string) {
  const supabase = await createClient();
  const { data } = await supabase.from("sites").select("id,workspace_id,name,slug,status,draft,published,source_type").eq("id", siteId).single();
  return { supabase, site: data };
}

export async function saveDraft(siteId: string, raw: unknown, label?: string, createVersion = true): Promise<ActionResult<{ savedAt: string }>> {
  const ctx = await getContext();
  if (!canEdit(ctx.role)) return { ok: false, error: "You have view-only access." };
  const { supabase, site } = await loadSite(siteId);
  if (!site) return { ok: false, error: "Website not found." };
  const doc = normalizeDoc(raw);
  const { error } = await supabase.from("sites").update({ draft: doc }).eq("id", siteId);
  if (error) return { ok: false, error: friendly(error) };
  if (createVersion)
    await supabase.from("site_versions").insert({ site_id: siteId, workspace_id: site.workspace_id, document: doc, kind: label?.startsWith("AI") ? "ai" : "save", label: label ?? "Saved", created_by: ctx.userId });
  return { ok: true, savedAt: new Date().toISOString() };
}

export async function publishSite(siteId: string, raw?: unknown): Promise<ActionResult<{ url: string }>> {
  const ctx = await getContext();
  if (!canEdit(ctx.role)) return { ok: false, error: "You have view-only access." };
  const { supabase, site } = await loadSite(siteId);
  if (!site) return { ok: false, error: "Website not found." };
  // A connected website goes live only once its install code is found (actions/connect.ts).
  if (site.source_type === "connected") return { ok: false, error: "This website lives on its own address. Add the install code to connect it." };
  const doc = normalizeDoc(raw ?? site.draft);
  const { error } = await supabase.from("sites").update({ draft: doc, published: doc, status: "published", published_at: new Date().toISOString() }).eq("id", siteId);
  if (error) return { ok: false, error: friendly(error) };
  await supabase.from("site_versions").insert({ site_id: siteId, workspace_id: site.workspace_id, document: doc, kind: "publish", label: "Published", created_by: ctx.userId });
  await supabase.from("audit_log").insert({ actor_id: ctx.userId, workspace_id: site.workspace_id, action: "site.publish", target: siteId });
  // Verify it is genuinely reachable through the public lookup before reporting success.
  const { data: check } = await supabase.rpc("get_published_site", { p_slug: site.slug });
  if (!check || (Array.isArray(check) && check.length === 0)) return { ok: false, error: "Publishing could not be verified. Please try again." };
  revalidatePath("/app", "layout");
  revalidatePath(`/s/${site.slug}`, "layout");
  return { ok: true, url: siteHref(site.slug) };
}

export async function unpublishSite(siteId: string): Promise<ActionResult> {
  const ctx = await getContext();
  if (!canEdit(ctx.role)) return { ok: false, error: "You have view-only access." };
  const { supabase, site } = await loadSite(siteId);
  if (!site) return { ok: false, error: "Website not found." };
  const { error } = await supabase.from("sites").update({ status: "draft", published: null, published_at: null }).eq("id", siteId);
  if (error) return { ok: false, error: friendly(error) };
  await supabase.from("audit_log").insert({ actor_id: ctx.userId, workspace_id: site.workspace_id, action: "site.unpublish", target: siteId });
  revalidatePath("/app", "layout");
  revalidatePath(`/s/${site.slug}`, "layout");
  return { ok: true };
}

export async function renameSite(siteId: string, name: string): Promise<ActionResult> {
  const ctx = await getContext();
  if (!canEdit(ctx.role)) return { ok: false, error: "You have view-only access." };
  const clean = name.trim().slice(0, 120);
  if (!clean) return { ok: false, error: "Please enter a name." };
  const supabase = await createClient();
  const { error } = await supabase.from("sites").update({ name: clean }).eq("id", siteId);
  if (error) return { ok: false, error: friendly(error) };
  revalidatePath("/app", "layout");
  return { ok: true };
}

export async function duplicateSite(siteId: string): Promise<ActionResult<{ siteId: string }>> {
  const { site } = await loadSite(siteId);
  if (!site) return { ok: false, error: "Website not found." };
  return insertSite({ name: `${site.name} (copy)`, doc: site.draft as SiteDoc, source: "duplicate", label: `Duplicated from ${site.name}` });
}

export async function archiveSite(siteId: string, archived: boolean): Promise<ActionResult> {
  const ctx = await getContext();
  if (!canEdit(ctx.role)) return { ok: false, error: "You have view-only access." };
  const supabase = await createClient();
  // Bringing an archived website back can't make a second one.
  if (!archived && (await existingWebsite(supabase, ctx.workspace.id))) return { ok: false, error: ONE_WEBSITE_TAKEN };
  if (!archived && WEBSITE_LIMIT_ENABLED) {
    // Unarchiving counts towards the plan limit again.
    const { count } = await supabase.from("sites").select("id", { count: "exact", head: true }).eq("workspace_id", ctx.workspace.id).neq("status", "archived");
    if (websiteLimitReached(count ?? 0, ctx.plan.max_websites)) return { ok: false, error: `Your plan allows ${ctx.plan.max_websites} active website(s). Archive another one first or upgrade.` };
  }
  const { error } = await supabase.from("sites").update(archived ? { status: "archived", published: null, published_at: null } : { status: "draft" }).eq("id", siteId);
  if (error) return { ok: false, error: friendly(error) };
  revalidatePath("/app", "layout");
  return { ok: true };
}

export async function deleteSite(siteId: string): Promise<ActionResult> {
  const ctx = await getContext();
  if (!canManage(ctx.role)) return { ok: false, error: "Only workspace owners and admins can delete websites." };
  const supabase = await createClient();
  const { data, error } = await supabase.from("sites").delete().eq("id", siteId).select("id");
  if (error) return { ok: false, error: friendly(error) };
  if (!data?.length) return { ok: false, error: "Website not found or you don't have permission." };
  await supabase.from("audit_log").insert({ actor_id: ctx.userId, workspace_id: ctx.workspace.id, action: "site.delete", target: siteId });
  revalidatePath("/app", "layout");
  return { ok: true };
}

export async function restoreVersion(siteId: string, versionId: string): Promise<ActionResult<{ doc: SiteDoc }>> {
  const ctx = await getContext();
  if (!canEdit(ctx.role)) return { ok: false, error: "You have view-only access." };
  const supabase = await createClient();
  const { data: v } = await supabase.from("site_versions").select("document,site_id,workspace_id,created_at").eq("id", versionId).eq("site_id", siteId).single();
  if (!v) return { ok: false, error: "Version not found." };
  const doc = normalizeDoc(v.document);
  const { error } = await supabase.from("sites").update({ draft: doc }).eq("id", siteId);
  if (error) return { ok: false, error: friendly(error) };
  await supabase.from("site_versions").insert({ site_id: siteId, workspace_id: v.workspace_id, document: doc, kind: "restore", label: `Restored version from ${new Date(v.created_at).toLocaleString("en-GB")}`, created_by: ctx.userId });
  return { ok: true, doc };
}

export async function listVersions(siteId: string) {
  await getContext();
  const supabase = await createClient();
  const { data } = await supabase.from("site_versions").select("id,kind,label,created_at").eq("site_id", siteId).order("created_at", { ascending: false }).limit(40);
  return data ?? [];
}

// ------------------------------------------------------------ domains

export async function addDomain(siteId: string, hostname: string): Promise<ActionResult> {
  const ctx = await getContext();
  if (!canManage(ctx.role)) return { ok: false, error: "Only owners and admins can manage domains." };
  if (!ctx.plan.custom_domains) return { ok: false, error: `Custom domains aren't included in the ${ctx.plan.name} plan. Upgrade to Starter or above.` };
  const host = hostname.trim().toLowerCase().replace(/^https?:\/\//, "").replace(/\/.*$/, "");
  if (!/^([a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,}$/.test(host)) return { ok: false, error: "Enter a domain like www.example.com" };
  const supabase = await createClient();
  const { error } = await supabase.from("domains").insert({ site_id: siteId, workspace_id: ctx.workspace.id, hostname: host });
  if (error) return { ok: false, error: error.code === "23505" ? "That domain is already connected to a website." : friendly(error) };
  revalidatePath("/app/hosting", "layout");
  return { ok: true };
}

export async function removeDomain(domainId: string): Promise<ActionResult> {
  const ctx = await getContext();
  if (!canManage(ctx.role)) return { ok: false, error: "Only owners and admins can manage domains." };
  const supabase = await createClient();
  const { error } = await supabase.from("domains").delete().eq("id", domainId);
  if (error) return { ok: false, error: friendly(error) };
  revalidatePath("/app/hosting", "layout");
  return { ok: true };
}

// ------------------------------------------------------------ leads

export async function setLeadRead(leadId: string, read: boolean): Promise<ActionResult> {
  await getContext();
  const supabase = await createClient();
  const { error } = await supabase.from("leads").update({ read_at: read ? new Date().toISOString() : null }).eq("id", leadId);
  if (error) return { ok: false, error: friendly(error) };
  revalidatePath("/app", "layout");
  return { ok: true };
}

export async function deleteLead(leadId: string): Promise<ActionResult> {
  const ctx = await getContext();
  if (!canManage(ctx.role)) return { ok: false, error: "Only owners and admins can delete enquiries." };
  const supabase = await createClient();
  const { error } = await supabase.from("leads").delete().eq("id", leadId);
  if (error) return { ok: false, error: friendly(error) };
  revalidatePath("/app", "layout");
  return { ok: true };
}
