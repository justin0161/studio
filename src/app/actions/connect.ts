"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { canEdit, getContext } from "@/lib/data";
import { generateDemoSite } from "@/lib/site/demo-generator";
import { polishSite } from "@/lib/site/quality";
import { safeFetchHtml, ImportError } from "@/lib/import/safe-fetch";
import { analyseHtml } from "@/lib/import/extract";
import { hasSnippet, normaliseSiteUrl, siteHost } from "@/lib/connect";
import { rememberSite } from "@/lib/current-site";
import { insertSite, type ActionResult } from "./sites";
import { existingWebsite, ONE_WEBSITE_TAKEN } from "@/lib/one-website";

/**
 * Connects a website the business already has (built anywhere). We read its home page once to
 * learn the business's name, details and wording, so the dashboard, apps and AI team know it.
 * Nothing on the owner's website changes until they add the install code themselves.
 */
export async function connectWebsite(raw: string): Promise<ActionResult<{ siteId: string }>> {
  const ctx = await getContext();
  if (!canEdit(ctx.role)) return { ok: false, error: "You don't have permission to add websites in this workspace." };
  const url = normaliseSiteUrl(raw);
  if (!url) return { ok: false, error: "Please enter your website's address, like yourbusiness.com" };

  // One website per account: if it's already connected open it, otherwise stop before fetching anything.
  const db = await createClient();
  const taken = await existingWebsite(db, ctx.workspace.id);
  if (taken) {
    const { data: mine } = await db.from("sites").select("source_url").eq("id", taken).single();
    if (mine?.source_url && siteHost(mine.source_url) === siteHost(url)) { await rememberSite(taken); return { ok: true, siteId: taken }; }
    return { ok: false, error: ONE_WEBSITE_TAKEN };
  }

  let page;
  try { page = await safeFetchHtml(url); }
  catch (e) {
    const host = siteHost(url);
    return { ok: false, error: e instanceof ImportError ? e.message : `We couldn't open ${host}. Check the address is right and the website is online, then try again.` };
  }
  // Follow the website to where it really lives (for example from example.com to www.example.com).
  const home = normaliseSiteUrl(page.url) ?? url;
  const host = siteHost(home);

  // Already connected in this workspace: open that one instead of making a copy.
  const supabase = await createClient();
  const { data: existing } = await supabase.from("sites").select("id,source_url,status").eq("workspace_id", ctx.workspace.id).eq("source_type", "connected").neq("status", "archived");
  const same = (existing ?? []).find((s) => siteHost(s.source_url) === host);
  if (same) { await rememberSite(same.id); revalidatePath("/app", "layout"); return { ok: true, siteId: same.id }; }

  const { facts } = analyseHtml(page.html, page.url);
  const name = (facts.name || host).slice(0, 80);
  const { doc } = polishSite(generateDemoSite({ prompt: facts.description || `${name}, a local business`, facts, design: { name } }));
  // The owner's own website holds the pages; we only keep the business details.
  doc.pages = doc.pages.filter((p) => p.slug === "").slice(0, 1);
  return insertSite({ name, doc, source: "connected", sourceUrl: home, label: `Connected ${host}` });
}

/** Looks for the install code on the website's home page. Finding it proves the website is theirs, and switches everything on. */
export async function checkConnection(siteId: string): Promise<ActionResult<{ connectedAt: string }>> {
  const ctx = await getContext();
  if (!canEdit(ctx.role)) return { ok: false, error: "You have view-only access." };
  const supabase = await createClient();
  const { data: site } = await supabase.from("sites").select("id,workspace_id,slug,status,draft,source_type,source_url,connected_at").eq("id", siteId).single();
  if (!site || site.source_type !== "connected" || !site.source_url) return { ok: false, error: "Website not found." };
  if (site.status === "archived") return { ok: false, error: "This website is archived. Restore it from All websites first." };
  const host = siteHost(site.source_url);

  let html = "";
  try { html = (await safeFetchHtml(site.source_url)).html; }
  catch { return { ok: false, error: `We couldn't open ${host} just now. Check it's online and try again in a minute.` }; }
  if (!hasSnippet(html, site.id))
    return { ok: false, error: `We couldn't find the code on ${host} yet. Make sure it's saved and published on your home page, then check again. Some website builders take a few minutes to update.` };

  const now = new Date().toISOString();
  const connectedAt = site.connected_at ?? now;
  const { error } = await supabase.from("sites").update({ status: "published", published: site.draft, published_at: now, connected_at: connectedAt }).eq("id", siteId);
  if (error) return { ok: false, error: "Couldn't save the connection. Please try again." };
  if (!site.connected_at)
    await supabase.from("audit_log").insert({ actor_id: ctx.userId, workspace_id: site.workspace_id, action: "site.connect", target: siteId });
  revalidatePath("/app", "layout");
  revalidatePath(`/s/${site.slug}`, "layout");
  return { ok: true, connectedAt };
}
