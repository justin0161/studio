"use server";
// Ziggy's photo library: photos the owner takes on their phone, with a one-line description.
// The browser uploads the file to storage; these actions keep the list. Row Level Security limits
// every change to the user's own workspace and to editors and above.
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { canEdit, getContext } from "@/lib/data";
import { getWorkspaceSites } from "@/lib/current-site";
import { AI_TEAM_PLAN, hasAiTeam } from "@/lib/employees/roster";
import { MAX_OWNER_PHOTOS, MAX_OWNER_VIDEOS, MAX_SAVED_DESIGNS, SOCIAL_PLATFORMS, type SocialSettings } from "@/lib/employees/social";
import { MEDIA_COLS, cleanMediaTags, type SocialPhoto } from "@/lib/social/library";
import type { ActionResult } from "./sites";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const FILE = /^[0-9a-f-]{36}\.(png|jpg|webp|gif|avif)$/;
const VIDEO_FILE = /^[0-9a-f-]{36}\.(mp4|mov|webm)$/;
const bucketOf = (kind: string) => (kind === "video" ? "social-videos" : "site-assets");
const note = (v: unknown) => (typeof v === "string" ? v.replace(/\s+/g, " ").trim().slice(0, 200) : "");

export type { SocialPhoto };
/** What the browser measured about a file it uploaded. */
export type MediaMeta = { width?: number; height?: number; duration?: number; bytes?: number; source?: "upload" | "design" };
const int = (v: unknown, max: number) => (typeof v === "number" && Number.isFinite(v) && v > 0 && v <= max ? Math.round(v) : null);

async function editorFor(siteId: string) {
  const ctx = await getContext();
  if (!canEdit(ctx.role)) return { error: "You have view-only access." } as const;
  if (!hasAiTeam(ctx.plan)) return { error: `Ziggy comes with the ${AI_TEAM_PLAN} plan.` } as const;
  const sites = await getWorkspaceSites();
  if (typeof siteId !== "string" || !sites.some((s) => s.id === siteId)) return { error: "Choose a website first." } as const;
  return { ctx, supabase: await createClient() } as const;
}

/** The Media suite works on every plan: anyone who can edit the website keeps their photos and videos there. */
async function libraryEditor(siteId: string) {
  const ctx = await getContext();
  if (!canEdit(ctx.role)) return { error: "You have view-only access." } as const;
  const sites = await getWorkspaceSites();
  if (typeof siteId !== "string" || !sites.some((s) => s.id === siteId)) return { error: "Choose a website first." } as const;
  return { ctx, supabase: await createClient() } as const;
}

const done = () => { revalidatePath("/app/employees/social"); revalidatePath("/app/media"); };

/** Keep a photo or video the browser has just uploaded to <workspace>/<site>/social/. */
export async function addSocialPhoto(siteId: string, path: string, text: string, kind: "photo" | "video" = "photo", meta: MediaMeta = {}): Promise<ActionResult<{ photo: SocialPhoto }>> {
  const e = await libraryEditor(siteId);
  if ("error" in e) return { ok: false, error: e.error! };
  const video = kind === "video";
  const bucket = bucketOf(kind);
  const prefix = `${e.ctx.workspace.id}/${siteId}/social/`;
  if (typeof path !== "string" || !path.startsWith(prefix) || !(video ? VIDEO_FILE : FILE).test(path.slice(prefix.length))) return { ok: false, error: "That upload didn't work. Try again." };
  const design = !video && meta?.source === "design";
  const max = video ? MAX_OWNER_VIDEOS : design ? MAX_SAVED_DESIGNS : MAX_OWNER_PHOTOS;
  const { count } = await e.supabase.from("social_photos").select("id", { count: "exact", head: true }).eq("site_id", siteId).eq("kind", video ? "video" : "photo").eq("source", design ? "design" : "upload");
  if ((count ?? 0) >= max) {
    await e.supabase.storage.from(bucket).remove([path]);
    return { ok: false, error: video ? `You can keep up to ${max} videos. Remove one first.` : design ? `You can keep up to ${max} saved designs. Remove one first.` : `You can keep up to ${max} photos. Remove one first.` };
  }
  const url = e.supabase.storage.from(bucket).getPublicUrl(path).data.publicUrl;
  const { data, error } = await e.supabase.from("social_photos")
    .insert({
      site_id: siteId, workspace_id: e.ctx.workspace.id, path, url, note: note(text), kind: video ? "video" : "photo",
      width: int(meta?.width, 20000), height: int(meta?.height, 20000), duration: video && typeof meta?.duration === "number" && meta.duration > 0 && meta.duration <= 3600 ? meta.duration : null,
      bytes: int(meta?.bytes, 2_000_000_000), source: design ? "design" : "upload",
    })
    .select(MEDIA_COLS).single();
  if (error || !data) return { ok: false, error: "Couldn't keep that photo. Try again." };
  done();
  return { ok: true, photo: data as SocialPhoto };
}

/** Change what the photo shows, in the owner's words. */
export async function setSocialPhotoNote(siteId: string, id: string, text: string): Promise<ActionResult> {
  const e = await libraryEditor(siteId);
  if ("error" in e) return { ok: false, error: e.error! };
  if (!UUID.test(id)) return { ok: false, error: "Photo not found." };
  const { error } = await e.supabase.from("social_photos").update({ note: note(text) }).eq("id", id).eq("site_id", siteId);
  if (error) return { ok: false, error: "Couldn't save that. Try again." };
  done();
  return { ok: true };
}

/** Change an item in the content library: what's in it, its tags, or whether it's a favourite. */
export async function updateSocialMedia(siteId: string, id: string, patch: { note?: string; tags?: string[]; favourite?: boolean }): Promise<ActionResult> {
  const e = await libraryEditor(siteId);
  if ("error" in e) return { ok: false, error: e.error! };
  if (!UUID.test(id)) return { ok: false, error: "That item wasn't found." };
  const row: Record<string, unknown> = {};
  if (typeof patch?.note === "string") row.note = note(patch.note);
  if (Array.isArray(patch?.tags)) row.tags = cleanMediaTags(patch.tags);
  if (typeof patch?.favourite === "boolean") row.favourite = patch.favourite;
  if (!Object.keys(row).length) return { ok: true };
  const { error } = await e.supabase.from("social_photos").update(row).eq("id", id).eq("site_id", siteId);
  if (error) return { ok: false, error: "Couldn't save that. Try again." };
  done();
  return { ok: true };
}

/** Remove several items from the content library, and their files. */
export async function deleteSocialMedia(siteId: string, ids: string[]): Promise<ActionResult<{ removed: string[] }>> {
  const e = await libraryEditor(siteId);
  if ("error" in e) return { ok: false, error: e.error! };
  const list = (Array.isArray(ids) ? ids : []).filter((x) => typeof x === "string" && UUID.test(x)).slice(0, 200);
  if (!list.length) return { ok: false, error: "Choose something to remove." };
  const { data, error } = await e.supabase.from("social_photos").delete().in("id", list).eq("site_id", siteId).select("id,path,kind");
  if (error) return { ok: false, error: "Couldn't remove that. Try again." };
  const rows = (data ?? []) as { id: string; path: string; kind: string }[];
  for (const kind of ["photo", "video"]) {
    const paths = rows.filter((r) => (r.kind === "video") === (kind === "video")).map((r) => r.path);
    if (paths.length) await e.supabase.storage.from(bucketOf(kind)).remove(paths);
  }
  done();
  return { ok: true, removed: rows.map((r) => r.id) };
}

/** Remove a photo from Ziggy's library and from storage. */
export async function deleteSocialPhoto(siteId: string, id: string): Promise<ActionResult> {
  const e = await libraryEditor(siteId);
  if ("error" in e) return { ok: false, error: e.error! };
  if (!UUID.test(id)) return { ok: false, error: "Photo not found." };
  const { data, error } = await e.supabase.from("social_photos").delete().eq("id", id).eq("site_id", siteId).select("path,kind").maybeSingle();
  if (error) return { ok: false, error: "Couldn't remove that. Try again." };
  if (data?.path) await e.supabase.storage.from(bucketOf(data.kind)).remove([data.path]);
  done();
  return { ok: true };
}


/** Whether Ziggy plans each week on his own, and which platforms he plans for. */
export async function saveSocialSettings(siteId: string, s: SocialSettings): Promise<ActionResult> {
  const e = await editorFor(siteId);
  if ("error" in e) return { ok: false, error: e.error! };
  const platforms = [...new Set((Array.isArray(s?.platforms) ? s.platforms : []).filter((p) => SOCIAL_PLATFORMS.some((x) => x.value === p)))];
  if (!platforms.length) return { ok: false, error: "Pick at least one platform." };
  const { error } = await e.supabase.from("social_settings")
    .upsert({ site_id: siteId, workspace_id: e.ctx.workspace.id, autopilot: s.autopilot !== false, platforms, media: s.media === "mine" || s.media === "ziggy" ? s.media : null, updated_at: new Date().toISOString() }, { onConflict: "site_id" });
  if (error) return { ok: false, error: "Couldn't save that. Try again." };
  return { ok: true };
}

/** The platforms the owner posts on. Saved on its own, so the other settings stay as they are. */
export async function saveSocialPlatforms(siteId: string, list: string[]): Promise<ActionResult> {
  const e = await editorFor(siteId);
  if ("error" in e) return { ok: false, error: e.error! };
  const platforms = [...new Set((Array.isArray(list) ? list : []).filter((p) => SOCIAL_PLATFORMS.some((x) => x.value === p)))];
  if (!platforms.length) return { ok: false, error: "Pick at least one platform." };
  const { error } = await e.supabase.from("social_settings")
    .upsert({ site_id: siteId, workspace_id: e.ctx.workspace.id, platforms, updated_at: new Date().toISOString() }, { onConflict: "site_id" });
  if (error) return { ok: false, error: "Couldn't save that. Try again." };
  return { ok: true };
}
