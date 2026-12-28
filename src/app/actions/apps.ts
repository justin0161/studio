"use server";
import { defaultWhatsApp, normalizeWhatsApp } from "@/lib/apps/whatsapp";
import { defaultAnnouncement, normalizeAnnouncement } from "@/lib/apps/announcement";
import { defaultQuoteSettings, normalizeQuoteSettings } from "@/lib/apps/quotes";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { canEdit, getContext } from "@/lib/data";
import { normalizeDoc } from "@/lib/site/schema";
import { appById, appIncluded, appPlanName } from "@/lib/apps/catalog";
import { emptySeo, normalizeSeo, optimiseSeo, type SeoSettings } from "@/lib/apps/seo";
import { defaultBookings, normalizeBookings } from "@/lib/apps/bookings";
import { defaultReviews, normalizeReviews } from "@/lib/apps/reviews";
import { defaultSignups, normalizeSignups } from "@/lib/apps/signups";
import { defaultPopups, normalizePopups } from "@/lib/apps/popups";
import { normalizeAutomations } from "@/lib/apps/automations";
import { normalizeQr } from "@/lib/apps/qr";
import { defaultBlog, defaultDirectory, normalizeBlog, defaultEvents, defaultJobs, defaultProperties, defaultSaas, defaultStore, normalizeDirectory, normalizeEvents, normalizeJobs, normalizeProperties, normalizeSaas, normalizeStore } from "@/lib/apps/collections";
import type { ActionResult } from "./sites";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Loads a site in the current workspace that the user may edit. RLS enforces the same. */
async function editableSite(siteId: string) {
  if (!UUID.test(siteId)) return { error: "Website not found." } as const;
  const ctx = await getContext();
  if (!canEdit(ctx.role)) return { error: "You don't have permission to change apps in this workspace." } as const;
  const supabase = await createClient();
  const { data: site } = await supabase.from("sites").select("id,workspace_id,slug,draft,published,status").eq("id", siteId).eq("workspace_id", ctx.workspace.id).maybeSingle();
  if (!site) return { error: "Website not found." } as const;
  return { ctx, supabase, site } as const;
}

function refresh(appId: string, siteId: string, slug?: string) {
  revalidatePath("/app", "layout"); // the sidebar lists installed apps
  revalidatePath(`/app/apps/${appId}/${siteId}`);
  if (slug) revalidatePath(`/s/${slug}`, "layout");
}

export async function installApp(appId: string, siteId: string): Promise<ActionResult> {
  const app = appById(appId);
  if (!app) return { ok: false, error: "App not found." };
  const r = await editableSite(siteId);
  if ("error" in r) return { ok: false, error: r.error! };
  const { ctx, supabase, site } = r;
  // Already installed (perhaps on an earlier plan): nothing to do, and it stays installed.
  const { data: existing } = await supabase.from("site_apps").select("app_id").eq("site_id", siteId).eq("app_id", appId).maybeSingle();
  if (existing) { refresh(appId, siteId, site.slug); return { ok: true }; }
  // The database checks this too; checking here gives a clearer message.
  if (!appIncluded(ctx.plan, appId)) return { ok: false, error: `${app.name} is included from the ${appPlanName(appId)} plan up. Upgrade in Plan & billing to add it.` };
  // Every app starts set up from the site's own content, so installing it already helps.
  const doc = normalizeDoc(site.published ?? site.draft);
  const settings =
    appId === "seo" ? optimiseSeo(doc)
    : appId === "bookings" ? defaultBookings(doc)
    : appId === "reviews" ? defaultReviews()
    : appId === "signups" ? defaultSignups(doc.brand.name)
    : appId === "automations" ? { rules: [] }
    : appId === "qr" ? { codes: [] }
    : appId === "store" ? defaultStore()
    : appId === "directory" ? defaultDirectory(doc.brand.name)
    : appId === "properties" ? defaultProperties()
    : appId === "saas" ? defaultSaas()
    : appId === "events" ? defaultEvents()
    : appId === "jobs" ? defaultJobs()
    : appId === "blog" ? defaultBlog(doc.brand.name)
    : appId === "whatsapp" ? defaultWhatsApp(doc.brand.name)
    : appId === "announcement" ? defaultAnnouncement()
    : appId === "popups" ? defaultPopups(doc.brand.name || "us")
    : appId === "quotes" ? normalizeQuoteSettings({ ...defaultQuoteSettings(), phone: doc.footer.phone, email: doc.footer.email })
    : {};
  const { error } = await supabase.from("site_apps").upsert(
    { site_id: siteId, workspace_id: ctx.workspace.id, app_id: appId, enabled: true, settings, installed_by: ctx.userId, updated_at: new Date().toISOString() },
    { onConflict: "site_id,app_id", ignoreDuplicates: true },
  );
  if (error) return { ok: false, error: error.code === "42501" ? "You don't have permission to do that." : error.code === "P0001" ? `${app.name} isn't included in your plan.` : "Couldn't install the app. Please try again." };
  // Contacts brings in everyone who has already been in touch through this website.
  if (appId === "contacts") await supabase.rpc("backfill_contacts", { p_site: siteId });
  await supabase.from("audit_log").insert({ actor_id: ctx.userId, workspace_id: ctx.workspace.id, action: "app.install", target: siteId, meta: { appId } });
  refresh(appId, siteId, site.slug);
  return { ok: true };
}

export async function uninstallApp(appId: string, siteId: string): Promise<ActionResult> {
  if (!appById(appId)) return { ok: false, error: "App not found." };
  const r = await editableSite(siteId);
  if ("error" in r) return { ok: false, error: r.error! };
  const { ctx, supabase, site } = r;
  const { error } = await supabase.from("site_apps").delete().eq("site_id", siteId).eq("app_id", appId);
  if (error) return { ok: false, error: "Couldn't remove the app. Please try again." };
  await supabase.from("audit_log").insert({ actor_id: ctx.userId, workspace_id: ctx.workspace.id, action: "app.uninstall", target: siteId, meta: { appId } });
  refresh(appId, siteId, site.slug);
  return { ok: true };
}

export async function setAppEnabled(appId: string, siteId: string, enabled: boolean): Promise<ActionResult> {
  const r = await editableSite(siteId);
  if ("error" in r) return { ok: false, error: r.error! };
  const { error } = await r.supabase.from("site_apps").update({ enabled, updated_at: new Date().toISOString() }).eq("site_id", siteId).eq("app_id", appId);
  if (error) return { ok: false, error: "Couldn't update the app." };
  refresh(appId, siteId, r.site.slug);
  return { ok: true };
}

export async function saveSeoSettings(siteId: string, raw: unknown): Promise<ActionResult<{ settings: SeoSettings }>> {
  const r = await editableSite(siteId);
  if ("error" in r) return { ok: false, error: r.error! };
  const settings = normalizeSeo(raw);
  const { data, error } = await r.supabase.from("site_apps").update({ settings, updated_at: new Date().toISOString() }).eq("site_id", siteId).eq("app_id", "seo").select("id");
  if (error || !data?.length) return { ok: false, error: "Couldn't save. Is SEO Booster still installed on this website?" };
  refresh("seo", siteId, r.site.slug);
  return { ok: true, settings };
}

/** Re-runs the one-click optimiser against the latest content, keeping codes and hidden pages. */
export async function optimiseSiteSeo(siteId: string): Promise<ActionResult<{ settings: SeoSettings }>> {
  const r = await editableSite(siteId);
  if ("error" in r) return { ok: false, error: r.error! };
  const { data: row } = await r.supabase.from("site_apps").select("settings").eq("site_id", siteId).eq("app_id", "seo").maybeSingle();
  if (!row) return { ok: false, error: "Install SEO Booster on this website first." };
  const settings = optimiseSeo(normalizeDoc(r.site.published ?? r.site.draft), row.settings ? normalizeSeo(row.settings) : emptySeo());
  const { error } = await r.supabase.from("site_apps").update({ settings, updated_at: new Date().toISOString() }).eq("site_id", siteId).eq("app_id", "seo");
  if (error) return { ok: false, error: "Couldn't save the optimised settings." };
  refresh("seo", siteId, r.site.slug);
  return { ok: true, settings };
}

const NORMALIZE: Record<string, (raw: unknown) => object> = {
  bookings: normalizeBookings,
  reviews: normalizeReviews,
  signups: normalizeSignups,
  automations: normalizeAutomations,
  qr: normalizeQr,
  store: normalizeStore,
  directory: normalizeDirectory,
  properties: normalizeProperties,
  saas: normalizeSaas,
  events: normalizeEvents,
  jobs: normalizeJobs,
  blog: normalizeBlog,
  whatsapp: normalizeWhatsApp,
  announcement: normalizeAnnouncement,
  popups: normalizePopups,
  quotes: normalizeQuoteSettings,
};

/** Saves the settings of Bookings, Reviews, Email Signups, Automations or QR Codes, cleaned on the server. */
export async function saveAppSettings(appId: string, siteId: string, raw: unknown): Promise<ActionResult<{ settings: unknown }>> {
  const normalize = NORMALIZE[appId];
  if (!normalize) return { ok: false, error: "App not found." };
  const r = await editableSite(siteId);
  if ("error" in r) return { ok: false, error: r.error! };
  const settings = normalize(raw);
  const { data, error } = await r.supabase.from("site_apps").update({ settings, updated_at: new Date().toISOString() }).eq("site_id", siteId).eq("app_id", appId).select("id");
  if (error || !data?.length) return { ok: false, error: `Couldn't save. Is ${appById(appId)?.name ?? "the app"} still installed on this website?` };
  refresh(appId, siteId, r.site.slug);
  return { ok: true, settings };
}
