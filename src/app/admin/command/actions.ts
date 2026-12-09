"use server";

import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { ADMIN_PAGE_COOKIE, ADMIN_PAGE_MAX_AGE, adminPageAccess, adminPagePassword, adminPageToken, sameSecret } from "@/lib/admin/page-access";
import type { MediaRow } from "./MediaVault";

const BUCKET = "admin-media";
type R<T = null> = { ok: true; data: T } | { ok: false; error: string };

export async function unlockAdminPage(form: FormData) {
  const password = adminPagePassword();
  const given = String(form.get("password") ?? "");
  if (!password || !sameSecret(given, password)) {
    await new Promise((r) => setTimeout(r, 900)); // slows down guessing
    redirect("/admin/command?wrong=1");
  }
  const h = await headers();
  const proto = h.get("x-forwarded-proto") ?? "https";
  (await cookies()).set(ADMIN_PAGE_COOKIE, await adminPageToken(password), {
    httpOnly: true, secure: proto === "https", sameSite: "strict", path: "/", maxAge: ADMIN_PAGE_MAX_AGE,
  });
  redirect("/admin/command");
}

export async function lockAdminPage() {
  (await cookies()).delete(ADMIN_PAGE_COOKIE);
  redirect("/admin/command");
}

async function db() {
  const a = await adminPageAccess();
  return a.ok ? a.db : null;
}

const safeName = (n: string) => n.normalize("NFKD").replace(/[^\w.\-]+/g, "-").replace(/-+/g, "-").slice(-120) || "file";

/** Private preview links (1 hour) for files in the vault. */
export async function mediaUrls(paths: string[]): Promise<R<Record<string, string>>> {
  const d = await db(); if (!d) return { ok: false, error: "Please unlock the admin page again." };
  const clean = paths.filter((p) => typeof p === "string" && /^[\w/.\-]{1,400}$/.test(p)).slice(0, 200);
  if (!clean.length) return { ok: true, data: {} };
  const { data, error } = await d.storage.from(BUCKET).createSignedUrls(clean, 3600);
  if (error || !data) return { ok: false, error: "Couldn't load previews." };
  return { ok: true, data: Object.fromEntries(data.filter((x) => x.signedUrl && x.path).map((x) => [x.path as string, x.signedUrl as string])) };
}

/** A one-time upload slot, so big files go straight from the browser to storage. */
export async function mediaUploadSlot(name: string): Promise<R<{ path: string; token: string }>> {
  const d = await db(); if (!d) return { ok: false, error: "Please unlock the admin page again." };
  const now = new Date();
  const path = `${now.getUTCFullYear()}/${String(now.getUTCMonth() + 1).padStart(2, "0")}/${crypto.randomUUID()}-${safeName(String(name))}`;
  const { data, error } = await d.storage.from(BUCKET).createSignedUploadUrl(path);
  if (error || !data) return { ok: false, error: "Couldn't start the upload." };
  return { ok: true, data: { path, token: data.token } };
}

export async function mediaSave(m: { path: string; name: string; mime: string; size: number; tags: string[]; width: number | null; height: number | null; duration: number | null }): Promise<R<MediaRow>> {
  const d = await db(); if (!d) return { ok: false, error: "Please unlock the admin page again." };
  if (!/^\d{4}\/\d{2}\/[\w.\-]{1,200}$/.test(m.path)) return { ok: false, error: "That upload couldn't be saved." };
  const row = {
    path: m.path, name: String(m.name).slice(0, 300) || "file", mime: String(m.mime).slice(0, 120) || "application/octet-stream",
    size: Math.max(0, Math.round(Number(m.size) || 0)), tags: (m.tags ?? []).map((t) => String(t).slice(0, 40)).slice(0, 12),
    width: m.width ? Math.round(m.width) : null, height: m.height ? Math.round(m.height) : null, duration: m.duration && isFinite(m.duration) ? m.duration : null,
  };
  const { data, error } = await d.from("admin_media").insert(row).select("id,path,name,mime,size,tags,width,height,duration,created_at").single();
  if (error || !data) { await d.storage.from(BUCKET).remove([m.path]); return { ok: false, error: "Couldn't save it to the library." }; }
  return { ok: true, data: data as MediaRow };
}

export async function mediaTags(id: string, tags: string[]): Promise<R> {
  const d = await db(); if (!d) return { ok: false, error: "Please unlock the admin page again." };
  const { error } = await d.from("admin_media").update({ tags: tags.map((t) => String(t).slice(0, 40)).slice(0, 12) }).eq("id", id);
  return error ? { ok: false, error: "Couldn't save the tags." } : { ok: true, data: null };
}

export async function mediaDelete(id: string): Promise<R> {
  const d = await db(); if (!d) return { ok: false, error: "Please unlock the admin page again." };
  const { data: row } = await d.from("admin_media").select("path").eq("id", id).maybeSingle();
  if (!row) return { ok: false, error: "That file is already gone." };
  const { error: e1 } = await d.storage.from(BUCKET).remove([row.path]);
  const { error: e2 } = await d.from("admin_media").delete().eq("id", id);
  return e1 || e2 ? { ok: false, error: "Couldn't delete it. Please try again." } : { ok: true, data: null };
}

/** A link to save the file under its original name (2 minutes), or a shareable private link (7 days). */
export async function mediaLink(id: string, kind: "download" | "share"): Promise<R<string>> {
  const d = await db(); if (!d) return { ok: false, error: "Please unlock the admin page again." };
  const { data: row } = await d.from("admin_media").select("path,name").eq("id", id).maybeSingle();
  if (!row) return { ok: false, error: "That file is gone." };
  const { data, error } = kind === "download"
    ? await d.storage.from(BUCKET).createSignedUrl(row.path, 120, { download: row.name })
    : await d.storage.from(BUCKET).createSignedUrl(row.path, 7 * 24 * 3600);
  return error || !data ? { ok: false, error: "Couldn't create the link." } : { ok: true, data: data.signedUrl };
}
