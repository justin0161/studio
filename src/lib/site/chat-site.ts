import "server-only";
import { mediaAsk, placeMedia, type MediaSpot } from "./media-place";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { AppContext } from "@/lib/data";
import { aiLive } from "@/lib/config";
import { checkAiAllowed, getAiSettings, LimitError, recordUsage } from "@/lib/ai/service";
import { claudeEdit, claudeGenerate } from "@/lib/ai/claude";
import { generateDemoSite } from "@/lib/site/demo-generator";
import { applyDemoEdit } from "@/lib/site/demo-editor";
import { polishSite } from "@/lib/site/quality";
import { normalizeDoc, type SiteDoc } from "@/lib/site/schema";
import { buildTemplate, templateById, TEMPLATES, type Template } from "@/lib/site/templates";
import { searchTemplates } from "@/lib/site/template-search";
import { applyBrand } from "@/lib/site/brand";
import { insertSite } from "@/app/actions/sites";
import { existingWebsite, ONE_WEBSITE_TAKEN } from "@/lib/one-website";
import { WEBSITE_LIMIT_ENABLED, websiteLimitReached } from "@/lib/limits";

/**
 * Maxxe's website work done right inside the chat: build a website from a sentence, make a change
 * (kept straight away, with one tap to undo), and try a theme's look on the website.
 */

export type ThemePick = { id: string; name: string; style: string };
type Ok<T> = ({ ok: true } & T) | { ok: false; error: string };

/** Up to six themes that suit what the owner asked for (or the best ones when nothing matches). */
export function themePicks(ask: string, limit = 6): ThemePick[] {
  const q = ask.toLowerCase().replace(/\b(show|me|some|the|a|an|new|different|fresh|themes?|templates?|looks?|designs?|styles?|for|my|website|site|please|can|you|i|want|try|see|of|other)\b/g, " ").replace(/\s+/g, " ").trim();
  const hits = q.length >= 3 ? searchTemplates({ q }) : [];
  const top = TEMPLATES.filter((t) => t.topPick);
  const out: Template[] = [];
  for (const t of [...hits, ...top, ...TEMPLATES]) {
    if (out.length >= limit) break;
    if (!out.some((o) => o.id === t.id)) out.push(t);
  }
  return out.map((t) => ({ id: t.id, name: t.name, style: t.style }));
}

async function canMakeWebsite(supabase: SupabaseClient, ctx: AppContext): Promise<string | null> {
  if (await existingWebsite(supabase, ctx.workspace.id)) return ONE_WEBSITE_TAKEN;
  const { count } = WEBSITE_LIMIT_ENABLED
    ? await supabase.from("sites").select("id", { count: "exact", head: true }).eq("workspace_id", ctx.workspace.id).neq("status", "archived")
    : { count: 0 };
  if (websiteLimitReached(count ?? 0, ctx.plan.max_websites))
    return `Your ${ctx.plan.name} plan allows ${ctx.plan.max_websites} website${ctx.plan.max_websites === 1 ? "" : "s"}. Archive or delete one, or upgrade your plan.`;
  return null;
}

/** A brand new website from the owner's description, built and saved. */
export async function buildFromPrompt(supabase: SupabaseClient, ctx: AppContext, prompt: string): Promise<Ok<{ siteId: string; name: string; slug: string; pages: number; note: string | null }>> {
  const blocked = await canMakeWebsite(supabase, ctx);
  if (blocked) return { ok: false, error: blocked };
  try { await checkAiAllowed(supabase, ctx); }
  catch (e) { if (e instanceof LimitError) return { ok: false, error: e.message }; throw e; }
  let doc: SiteDoc;
  let note: string | null = null;
  if (aiLive()) {
    const settings = await getAiSettings(supabase);
    try {
      const r = await claudeGenerate({ model: settings.model, effort: settings.effort, prompt });
      doc = r.doc;
      await recordUsage(supabase, ctx, { kind: "generate_prompt", demo: false, model: r.model, input: r.inputTokens, output: r.outputTokens });
    } catch (e) {
      const msg = e instanceof Error ? e.message : "AI error";
      await recordUsage(supabase, ctx, { kind: "generate_prompt", demo: false, model: settings.model, success: false, error: msg });
      doc = generateDemoSite({ prompt });
      note = "The AI service had a hiccup, so I used my built-in designer instead.";
    }
  } else {
    doc = generateDemoSite({ prompt });
    await recordUsage(supabase, ctx, { kind: "generate_prompt", demo: true, model: "demo" });
  }
  doc = polishSite(doc).doc;
  return save(supabase, doc, "prompt", "Made with Maxxe in the chat", note);
}

/** A brand new website from one of the themes. */
export async function buildFromTheme(supabase: SupabaseClient, ctx: AppContext, templateId: string, name?: string): Promise<Ok<{ siteId: string; name: string; slug: string; pages: number; note: string | null }>> {
  const tpl = templateById(templateId);
  if (!tpl) return { ok: false, error: "I couldn't find that theme." };
  const blocked = await canMakeWebsite(supabase, ctx);
  if (blocked) return { ok: false, error: blocked };
  let doc = buildTemplate(tpl);
  if (name) doc = applyBrand(doc, { name });
  return save(supabase, doc, "template", `Made from the ${tpl.name} theme in the chat`, null);
}

async function save(supabase: SupabaseClient, doc: SiteDoc, source: string, label: string, note: string | null) {
  const created = await insertSite({ name: doc.brand.name, doc, source, label });
  if (!created.ok) return { ok: false as const, error: created.error };
  const { data } = await supabase.from("sites").select("slug").eq("id", created.siteId).maybeSingle();
  return { ok: true as const, siteId: created.siteId, name: doc.brand.name, slug: data?.slug ?? "", pages: doc.pages.length, note };
}

/** The draft as it is now, for a site in this workspace (RLS checks access). */
async function loadDraft(supabase: SupabaseClient, ctx: AppContext, siteId: string) {
  const { data } = await supabase.from("sites").select("id,draft,source_type").eq("id", siteId).eq("workspace_id", ctx.workspace.id).maybeSingle();
  return data;
}

/** Saves a new draft, keeping the one before as a version the owner can go back to. */
async function replaceDraft(supabase: SupabaseClient, ctx: AppContext, siteId: string, before: SiteDoc, after: SiteDoc, label: string): Promise<Ok<{ undo: string }>> {
  const { data: v, error: ve } = await supabase.from("site_versions")
    .insert({ site_id: siteId, workspace_id: ctx.workspace.id, document: before, kind: "save", label: "Before Maxxe's change", created_by: ctx.userId })
    .select("id").single();
  if (ve || !v) return { ok: false, error: "I couldn't save a copy to undo to, so I didn't change anything." };
  const { error } = await supabase.from("sites").update({ draft: after }).eq("id", siteId);
  if (error) return { ok: false, error: "I couldn't save that change. Please try again." };
  await supabase.from("site_versions").insert({ site_id: siteId, workspace_id: ctx.workspace.id, document: after, kind: "ai", label: label.slice(0, 200), created_by: ctx.userId });
  return { ok: true, undo: v.id };
}

/** Makes the change the owner asked for on the website's draft. */
export async function editInChat(supabase: SupabaseClient, ctx: AppContext, siteId: string, instruction: string): Promise<Ok<{ changes: string[]; undo: string | null }>> {
  const row = await loadDraft(supabase, ctx, siteId);
  if (!row) return { ok: false, error: "I couldn't find your website." };
  // "Use this photo from my Media suite as the banner": placed straight away, no AI needed.
  const media = mediaAsk(instruction);
  if (media) {
    const before = normalizeDoc(row.draft);
    const placed = placeMedia(before, media.url, media.spot);
    if (!placed) return { ok: false, error: media.spot === "about" ? "Your website doesn't have an about section with a photo yet. Add one in the editor, then ask me again." : "I couldn't find a place for that photo on your website." };
    const saved = await replaceDraft(supabase, ctx, siteId, before, placed.doc, `Maxxe: ${placed.change}`);
    if (!saved.ok) return saved;
    return { ok: true, changes: [placed.change], undo: saved.undo };
  }
  try { await checkAiAllowed(supabase, ctx); }
  catch (e) { if (e instanceof LimitError) return { ok: false, error: e.message }; throw e; }
  const doc = normalizeDoc(row.draft);
  const pageId = doc.pages[0].id;
  let next: SiteDoc;
  let changes: string[];
  if (aiLive()) {
    const settings = await getAiSettings(supabase);
    try {
      const r = await claudeEdit({ model: settings.model, effort: settings.effort, doc, instruction, pageId, history: [] });
      await recordUsage(supabase, ctx, { kind: "edit", siteId, demo: false, model: r.model, input: r.inputTokens, output: r.outputTokens });
      next = polishSite(r.doc, { structural: false }).doc;
      changes = r.summary;
    } catch (e) {
      const msg = e instanceof Error ? e.message : "AI error";
      await recordUsage(supabase, ctx, { kind: "edit", siteId, demo: false, model: settings.model, success: false, error: msg });
      return { ok: false, error: "I couldn't make that change just now. Try again, or open the editor." };
    }
  } else {
    const r = applyDemoEdit(doc, instruction, pageId);
    await recordUsage(supabase, ctx, { kind: "edit", siteId, demo: true, model: "demo" });
    next = r.doc; changes = r.changes;
  }
  if (!changes.length) return { ok: true, changes: [], undo: null };
  const saved = await replaceDraft(supabase, ctx, siteId, doc, next, `AI: ${instruction}`);
  if (!saved.ok) return saved;
  return { ok: true, changes, undo: saved.undo };
}

/** Puts a photo from the Media suite in a spot on the website, kept straight away with one tap to undo. */
export async function placeLibraryPhoto(supabase: SupabaseClient, ctx: AppContext, siteId: string, url: string, spot: MediaSpot, caption = ""): Promise<Ok<{ change: string; undo: string }>> {
  const row = await loadDraft(supabase, ctx, siteId);
  if (!row) return { ok: false, error: "I couldn't find your website." };
  const before = normalizeDoc(row.draft);
  const placed = placeMedia(before, url, spot, caption);
  if (!placed) return { ok: false, error: spot === "about" ? "Your website doesn't have an about section with a photo yet. Add one in the editor first." : spot === "banner" ? "Your home page doesn't have a banner yet." : "There's nowhere to put that photo yet." };
  const saved = await replaceDraft(supabase, ctx, siteId, before, placed.doc, `Media suite: ${placed.change}`);
  if (!saved.ok) return saved;
  return { ok: true, change: placed.change, undo: saved.undo };
}

/** Puts a theme's colours, fonts, corners and motion on the website, keeping every word and photo. */
export async function applyThemeLook(supabase: SupabaseClient, ctx: AppContext, siteId: string, templateId: string): Promise<Ok<{ name: string; undo: string }>> {
  const tpl = templateById(templateId);
  if (!tpl) return { ok: false, error: "I couldn't find that theme." };
  const row = await loadDraft(supabase, ctx, siteId);
  if (!row) return { ok: false, error: "I couldn't find your website." };
  if (row.source_type === "connected") return { ok: false, error: "Your website was built somewhere else, so its look is changed there." };
  const doc = normalizeDoc(row.draft);
  const look = buildTemplate(tpl).theme;
  const next = polishSite({ ...doc, theme: { ...look } }, { structural: false }).doc;
  const saved = await replaceDraft(supabase, ctx, siteId, doc, next, `AI: the ${tpl.name} look`);
  if (!saved.ok) return saved;
  return { ok: true, name: tpl.name, undo: saved.undo };
}

/** Goes back to the copy saved before a change. */
export async function undoChange(supabase: SupabaseClient, ctx: AppContext, siteId: string, versionId: string): Promise<Ok<object>> {
  const { data: v } = await supabase.from("site_versions").select("document").eq("id", versionId).eq("site_id", siteId).eq("workspace_id", ctx.workspace.id).maybeSingle();
  if (!v) return { ok: false, error: "I couldn't find the copy from before that change." };
  const doc = normalizeDoc(v.document);
  const { error } = await supabase.from("sites").update({ draft: doc }).eq("id", siteId);
  if (error) return { ok: false, error: "I couldn't undo that. Please try again." };
  await supabase.from("site_versions").insert({ site_id: siteId, workspace_id: ctx.workspace.id, document: doc, kind: "restore", label: "Undid Maxxe's change", created_by: ctx.userId });
  return { ok: true };
}
