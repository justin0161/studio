"use server";

import { revalidatePath } from "next/cache";
import { canEdit, getContext } from "@/lib/data";
import { getWorkspaceSites } from "@/lib/current-site";
import { createClient } from "@/lib/supabase/server";
import { placeLibraryPhoto } from "@/lib/site/chat-site";
import { MEDIA_SPOTS, type MediaSpot } from "@/lib/site/media-place";
import { restoreVersion, type ActionResult } from "./sites";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Put a photo from the Media suite on the website: the banner, the about photo, the gallery or the logo. */
export async function placeMediaOnSite(siteId: string, mediaId: string, spot: MediaSpot): Promise<ActionResult<{ change: string; undo: string }>> {
  const ctx = await getContext();
  if (!canEdit(ctx.role)) return { ok: false, error: "You have view-only access." };
  if (!MEDIA_SPOTS.some((s) => s.id === spot) || typeof mediaId !== "string" || !UUID.test(mediaId)) return { ok: false, error: "That didn't work. Try again." };
  const sites = await getWorkspaceSites();
  const site = sites.find((s) => s.id === siteId);
  if (!site) return { ok: false, error: "Choose a website first." };
  if (site.external) return { ok: false, error: "This website was made somewhere else, so photos are changed there." };
  const supabase = await createClient();
  const { data: item } = await supabase.from("social_photos").select("url,note,kind").eq("id", mediaId).eq("site_id", siteId).maybeSingle();
  if (!item) return { ok: false, error: "That photo wasn't found." };
  if (item.kind !== "photo") return { ok: false, error: "Videos can't go there yet. Choose a photo." };
  const r = await placeLibraryPhoto(supabase, ctx, siteId, item.url as string, spot, (item.note as string) ?? "");
  if (!r.ok) return r;
  revalidatePath("/app", "layout");
  return { ok: true, change: r.change, undo: r.undo };
}

/** Put the website back to how it was before a photo was placed. */
export async function undoMediaOnSite(siteId: string, versionId: string): Promise<ActionResult> {
  const r = await restoreVersion(siteId, versionId);
  if (!r.ok) return r;
  revalidatePath("/app", "layout");
  return { ok: true };
}
