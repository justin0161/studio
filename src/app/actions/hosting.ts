"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { resolve4, resolveCname, resolveTxt } from "node:dns/promises";
import { createClient } from "@/lib/supabase/server";
import { canEdit, canManage, getContext } from "@/lib/data";
import { normalizeDoc, type SiteDoc } from "@/lib/site/schema";
import type { ActionResult } from "./sites";
import { DNS_TARGET_A, DNS_TARGET_CNAME } from "@/lib/hosting";
import { isAllowedSiteName, siteUrl } from "@/lib/domains";
import { cleanSiteName, siteNameIdeas, siteNameProblem, type SiteNameStatus } from "@/lib/site-names";

async function origin() {
  const h = await headers();
  return `${h.get("x-forwarded-proto") ?? "https"}://${h.get("x-forwarded-host") ?? h.get("host")}`;
}

async function loadSite(siteId: string) {
  const supabase = await createClient();
  const { data } = await supabase.from("sites").select("id,workspace_id,slug,status,draft,published").eq("id", siteId).single();
  return { supabase, site: data };
}

// ------------------------------------------------------------ health check

export type HealthRow = { path: string; title: string; status: number; ms: number; kb: number; ok: boolean };

/** Requests every published page right now and reports what visitors would get. */
export async function checkHealth(siteId: string): Promise<ActionResult<{ rows: HealthRow[]; https: boolean; checkedAt: string }>> {
  await getContext();
  const { site } = await loadSite(siteId);
  if (!site) return { ok: false, error: "Website not found." };
  if (site.status !== "published" || !site.published) return { ok: false, error: "This website is offline. Put it online to run a health check." };
  const doc = normalizeDoc(site.published);
  const base = await origin();
  const pages = doc.pages.slice(0, 12);
  const rows = await Promise.all(pages.map(async (p): Promise<HealthRow> => {
    const path = "/" + p.slug;
    const t0 = Date.now();
    try {
      const r = await fetch(siteUrl(site.slug, base, path), { cache: "no-store", redirect: "manual", signal: AbortSignal.timeout(10000) });
      const body = await r.arrayBuffer();
      return { path, title: p.title, status: r.status, ms: Date.now() - t0, kb: Math.round(body.byteLength / 102.4) / 10, ok: r.status === 200 };
    } catch {
      return { path, title: p.title, status: 0, ms: Date.now() - t0, kb: 0, ok: false };
    }
  }));
  return { ok: true, rows, https: siteUrl(site.slug, base).startsWith("https://"), checkedAt: new Date().toISOString() };
}

// ------------------------------------------------------------ DNS

export type DnsRecordCheck = { type: "A" | "CNAME" | "TXT"; name: string; expected: string; found: string[]; ok: boolean };

const withTimeout = <T,>(p: Promise<T>, ms = 5000) => Promise.race([p, new Promise<T>((_, rej) => setTimeout(() => rej(new Error("timeout")), ms))]);

export async function checkDomainDns(domainId: string): Promise<ActionResult<{ records: DnsRecordCheck[]; status: string; error?: string }>> {
  const ctx = await getContext();
  if (!canManage(ctx.role)) return { ok: false, error: "Only owners and admins can manage domains." };
  const supabase = await createClient();
  const { data: d } = await supabase.from("domains").select("id,hostname,verification_token").eq("id", domainId).single();
  if (!d) return { ok: false, error: "Domain not found." };

  const sub = d.hostname.split(".").length > 2;
  const records: DnsRecordCheck[] = [];
  let lookupError: string | undefined;
  const look = async <T,>(fn: () => Promise<T>, fallback: T) => {
    try { return await withTimeout(fn()); }
    catch (e) {
      const code = (e as { code?: string }).code;
      if (code !== "ENOTFOUND" && code !== "ENODATA") lookupError = "We couldn't reach the internet's DNS from here, so the check may be incomplete. Try again in a minute.";
      return fallback;
    }
  };
  if (sub) {
    const found = await look(() => resolveCname(d.hostname), [] as string[]);
    records.push({ type: "CNAME", name: d.hostname.split(".")[0], expected: DNS_TARGET_CNAME, found, ok: found.some((v) => v.replace(/\.$/, "").toLowerCase() === DNS_TARGET_CNAME) });
  } else {
    const found = await look(() => resolve4(d.hostname), [] as string[]);
    records.push({ type: "A", name: "@", expected: DNS_TARGET_A, found, ok: found.includes(DNS_TARGET_A) });
  }
  const txt = await look(() => resolveTxt(`_studio-verify.${d.hostname}`), [] as string[][]);
  const txtFlat = txt.map((parts) => parts.join(""));
  records.push({ type: "TXT", name: "_studio-verify", expected: d.verification_token, found: txtFlat, ok: txtFlat.includes(d.verification_token) });

  const allOk = records.every((r) => r.ok);
  const { data: status, error } = await supabase.rpc("record_domain_check", { p_domain: d.id, p_dns_ok: allOk });
  if (error) return { ok: false, error: "Couldn't save the result of the check." };
  revalidatePath(`/app/hosting`, "layout");
  return { ok: true, records, status: String(status), error: lookupError };
}

// ------------------------------------------------------------ files

export type SiteFile = { name: string; url: string; size: number; createdAt: string; type: string; inUse: boolean };

export async function listSiteFiles(siteId: string): Promise<ActionResult<{ files: SiteFile[] }>> {
  await getContext();
  const { supabase, site } = await loadSite(siteId);
  if (!site) return { ok: false, error: "Website not found." };
  const folder = `${site.workspace_id}/${site.id}`;
  const { data, error } = await supabase.storage.from("site-assets").list(folder, { limit: 500, sortBy: { column: "created_at", order: "desc" } });
  if (error) return { ok: false, error: error.message };
  const used = JSON.stringify([site.draft, site.published]);
  const files = (data ?? []).filter((f) => f.id).map((f) => {
    const url = supabase.storage.from("site-assets").getPublicUrl(`${folder}/${f.name}`).data.publicUrl;
    return {
      name: f.name, url,
      size: Number((f.metadata as { size?: number } | null)?.size ?? 0),
      createdAt: f.created_at ?? "",
      type: String((f.metadata as { mimetype?: string } | null)?.mimetype ?? ""),
      inUse: used.includes(f.name),
    };
  });
  return { ok: true, files };
}

export async function deleteSiteFile(siteId: string, name: string): Promise<ActionResult> {
  const ctx = await getContext();
  if (!canEdit(ctx.role)) return { ok: false, error: "You have view-only access." };
  if (!/^[\w.-]+$/.test(name)) return { ok: false, error: "Invalid file name." };
  const { supabase, site } = await loadSite(siteId);
  if (!site) return { ok: false, error: "Website not found." };
  const { data, error } = await supabase.storage.from("site-assets").remove([`${site.workspace_id}/${site.id}/${name}`]);
  if (error) return { ok: false, error: error.message };
  if (!data?.length) return { ok: false, error: "The file couldn't be deleted (it may already be gone, or you don't have permission)." };
  return { ok: true };
}

// ------------------------------------------------------------ settings & backups

export type SiteNameCheck = { name: string; status: SiteNameStatus; message: string; ideas: string[] };

/** Live check for the address picker: is this name free for this website? Offers free alternatives when it isn't. */
export async function checkSiteName(raw: string, siteId?: string): Promise<SiteNameCheck> {
  await getContext();
  const name = cleanSiteName(String(raw ?? ""));
  const problem = siteNameProblem(name);
  if (problem?.status === "invalid") return { name, ...problem, ideas: [] };
  const ideas = siteNameIdeas(name);
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("site_name_status", { p_names: [name, ...ideas], p_site: siteId ?? null });
  if (error || !Array.isArray(data)) return { name, status: "invalid", message: "Couldn't check that address right now. Please try again.", ideas: [] };
  const status = new Map((data as { name: string; status: string }[]).map((r) => [r.name, r.status]));
  const free = ideas.filter((n) => status.get(n) === "available").slice(0, 4);
  if (problem) return { name, ...problem, ideas: free };
  const s = status.get(name);
  if (s === "yours") return { name, status: "yours", message: "This is your website's current address.", ideas: [] };
  if (s === "available") return { name, status: "available", message: "Available. It's yours if you want it.", ideas: [] };
  return { name, status: "taken", message: "Sorry, that address is already taken.", ideas: free };
}

export async function changeSlug(siteId: string, slug: string): Promise<ActionResult<{ slug: string }>> {
  const ctx = await getContext();
  if (!canEdit(ctx.role)) return { ok: false, error: "You have view-only access." };
  const clean = cleanSiteName(String(slug ?? ""));
  const problem = siteNameProblem(clean);
  if (problem || !isAllowedSiteName(clean)) return { ok: false, error: problem?.message ?? "Use only letters, numbers and hyphens." };
  const { supabase, site } = await loadSite(siteId);
  if (!site) return { ok: false, error: "Website not found." };
  if (clean === site.slug) return { ok: true, slug: clean };
  const { error } = await supabase.from("sites").update({ slug: clean }).eq("id", siteId);
  if (error) return { ok: false, error: error.code === "23505" ? "That address is already taken. Try another." : error.message };
  await supabase.from("audit_log").insert({ actor_id: ctx.userId, workspace_id: site.workspace_id, action: "site.slug", target: siteId });
  revalidatePath("/app", "layout");
  revalidatePath(`/s/${site.slug}`, "layout");
  return { ok: true, slug: clean };
}

/** A full copy of one saved version (or the current draft), for downloading as a backup file. */
export async function getBackup(siteId: string, versionId?: string): Promise<ActionResult<{ doc: SiteDoc; createdAt: string }>> {
  await getContext();
  const supabase = await createClient();
  if (versionId) {
    const { data } = await supabase.from("site_versions").select("document,created_at").eq("id", versionId).eq("site_id", siteId).single();
    if (!data) return { ok: false, error: "Backup not found." };
    return { ok: true, doc: normalizeDoc(data.document), createdAt: data.created_at };
  }
  const { data } = await supabase.from("sites").select("draft,updated_at").eq("id", siteId).single();
  if (!data) return { ok: false, error: "Website not found." };
  return { ok: true, doc: normalizeDoc(data.draft), createdAt: data.updated_at };
}
