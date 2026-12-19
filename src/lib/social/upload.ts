// Uploading to Ziggy's content library from the browser: photos are shrunk to a sensible size,
// sizes and video lengths are measured, then the file goes to storage and the server keeps the item.
import { createClient } from "@/lib/supabase/client";
import { addSocialPhoto } from "@/app/actions/social";
import type { SocialPhoto } from "./library";

const PHOTO_TYPES = /^image\/(png|jpeg|webp|gif|avif|heic|heif)$/;
const KEEP_TYPES = /^image\/(png|jpeg|webp|gif|avif)$/;
const VIDEO_TYPES = /^video\/(mp4|quicktime|webm)$/;
const VIDEO_EXT: Record<string, string> = { "video/mp4": "mp4", "video/quicktime": "mov", "video/webm": "webm" };
export const MAX_PHOTO_BYTES = 5 * 1024 * 1024;
export const MAX_VIDEO_BYTES = 50 * 1024 * 1024;

export const isPhotoFile = (f: { type: string }) => PHOTO_TYPES.test(f.type);
export const isVideoFile = (f: { type: string }) => VIDEO_TYPES.test(f.type);

/** Phone photos are often huge: at most 2000px, as a JPEG. */
async function shrink(file: Blob): Promise<{ blob: Blob; width: number; height: number } | null> {
  try {
    const bmp = await createImageBitmap(file);
    const k = Math.min(1, 2000 / Math.max(bmp.width, bmp.height));
    const c = document.createElement("canvas");
    c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
    const x = c.getContext("2d")!;
    x.fillStyle = "#fff"; x.fillRect(0, 0, c.width, c.height);
    x.drawImage(bmp, 0, 0, c.width, c.height);
    bmp.close();
    const blob = await new Promise<Blob | null>((r) => c.toBlob((b) => r(b), "image/jpeg", 0.86));
    return blob ? { blob, width: c.width, height: c.height } : null;
  } catch { return null; }
}

async function measure(blob: Blob): Promise<{ width: number; height: number } | null> {
  try { const b = await createImageBitmap(blob); const out = { width: b.width, height: b.height }; b.close(); return out; } catch { return null; }
}

function videoInfo(file: Blob): Promise<{ width: number; height: number; duration: number } | null> {
  return new Promise((resolve) => {
    const v = document.createElement("video");
    const url = URL.createObjectURL(file);
    const done = (x: { width: number; height: number; duration: number } | null) => { URL.revokeObjectURL(url); resolve(x); };
    v.preload = "metadata"; v.muted = true;
    v.onloadedmetadata = () => done(v.videoWidth ? { width: v.videoWidth, height: v.videoHeight, duration: Number.isFinite(v.duration) ? v.duration : 0 } : null);
    v.onerror = () => done(null);
    setTimeout(() => done(null), 8000);
    v.src = url;
  });
}

/** Upload one file (or a picture made in the browser) and keep it in the library. Throws a friendly message on failure. */
export async function uploadToLibrary(file: Blob, o: { siteId: string; workspaceId: string; note?: string; source?: "upload" | "design" }): Promise<SocialPhoto> {
  const sb = createClient();
  if (isVideoFile(file)) {
    if (file.size > MAX_VIDEO_BYTES) throw new Error("That video is over 50 MB. Trim it to under a minute and try again.");
    const info = await videoInfo(file);
    const path = `${o.workspaceId}/${o.siteId}/social/${crypto.randomUUID()}.${VIDEO_EXT[file.type]}`;
    const { error } = await sb.storage.from("social-videos").upload(path, file, { contentType: file.type, cacheControl: "31536000" });
    if (error) throw new Error("The upload didn't work. Check your connection and try again.");
    const r = await addSocialPhoto(o.siteId, path, o.note ?? "", "video", { ...info, bytes: file.size });
    if (!r.ok) throw new Error(r.error);
    return r.photo;
  }
  if (!isPhotoFile(file)) throw new Error("That file can't be used. Choose a photo (JPG, PNG, WebP) or a video (MP4, MOV).");
  // Keep small JPEG-free files as they are; shrink everything else.
  let out: { blob: Blob; width: number; height: number } | null = null;
  if (KEEP_TYPES.test(file.type) && file.type !== "image/jpeg" && file.size <= MAX_PHOTO_BYTES / 2) {
    const m = await measure(file);
    if (m) out = { blob: file, ...m };
  }
  out ??= await shrink(file);
  if (!out || out.blob.size > MAX_PHOTO_BYTES) throw new Error("That photo couldn't be used. Try a JPG or PNG under 5 MB.");
  const ext = out.blob.type.split("/")[1]?.replace("jpeg", "jpg") ?? "jpg";
  const path = `${o.workspaceId}/${o.siteId}/social/${crypto.randomUUID()}.${ext}`;
  const { error } = await sb.storage.from("site-assets").upload(path, out.blob, { contentType: out.blob.type, cacheControl: "31536000" });
  if (error) throw new Error("The upload didn't work. Check your connection and try again.");
  const r = await addSocialPhoto(o.siteId, path, o.note ?? "", "photo", { width: out.width, height: out.height, bytes: out.blob.size, source: o.source ?? "upload" });
  if (!r.ok) throw new Error(r.error);
  return r.photo;
}
