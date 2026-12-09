"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { createClient } from "@/lib/supabase/server";
import { canManage, getContext } from "@/lib/data";
import { SUPABASE_URL } from "@/lib/config";
import { appHref, requestOrigin } from "@/lib/domains";
import { HANDOVER_TOKEN_RE, safeAssetPath, type HandoverSummary } from "@/lib/handover";

export type ActionResult<T = object> = ({ ok: true } & T) | { ok: false; error: string };

function friendly(e: { message?: string } | null | undefined): string {
  const m = e?.message ?? "Something went wrong. Please try again.";
  const known = m.match(/(?:HANDOVER|PLAN_LIMIT):\s*(.*)$/);
  if (known) return known[1];
  return "Something went wrong. Please try again.";
}

async function linkFor(token: string) {
  const h = await headers();
  const origin = requestOrigin(h.get("x-forwarded-host") ?? h.get("host"), "");
  const path = `/handover/${token}`;
  const abs = appHref(path);
  return abs.startsWith("http") ? abs : `${origin || ""}${path}`;
}

export type HandoverInput = { email: string; name?: string; message?: string; keepCopy?: boolean };

/** Starts a handover and returns the private link to send to the client. */
export async function startHandover(siteId: string, input: HandoverInput): Promise<ActionResult<{ link: string }>> {
  const ctx = await getContext();
  if (ctx.isGuest) return { ok: false, error: "Create a free account before handing a website over." };
  if (!canManage(ctx.role)) return { ok: false, error: "Only the owner or an admin can hand this website over." };
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("create_site_handover", {
    p_site: siteId, p_email: String(input.email ?? "").trim(), p_name: String(input.name ?? "").trim() || null,
    p_message: String(input.message ?? "").trim() || null, p_keep_copy: Boolean(input.keepCopy),
  });
  if (error || typeof data !== "string") return { ok: false, error: friendly(error) };
  revalidatePath(`/app/hosting/${siteId}`);
  return { ok: true, link: await linkFor(data) };
}

/** Makes a new link (the old one stops working). */
export async function renewHandover(id: string, siteId: string): Promise<ActionResult<{ link: string }>> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("renew_site_handover", { p_id: id });
  if (error || typeof data !== "string") return { ok: false, error: friendly(error) };
  revalidatePath(`/app/hosting/${siteId}`);
  return { ok: true, link: await linkFor(data) };
}

export async function cancelHandover(id: string, siteId: string): Promise<ActionResult> {
  const supabase = await createClient();
  const { error } = await supabase.rpc("cancel_site_handover", { p_id: id });
  if (error) return { ok: false, error: friendly(error) };
  revalidatePath(`/app/hosting/${siteId}`);
  return { ok: true };
}

/**
 * The client accepts. Their copies of the website's photos are made first (in their own folder,
 * with their own permissions), then the database moves the website across in one step.
 */
export async function acceptHandover(token: string): Promise<ActionResult<{ siteId: string }>> {
  if (!HANDOVER_TOKEN_RE.test(token)) return { ok: false, error: "This handover link is no longer valid." };
  const ctx = await getContext();
  if (ctx.isGuest) return { ok: false, error: "Create a free account to take over this website." };
  if (!canManage(ctx.role)) return { ok: false, error: "Switch to a workspace you own, then try again." };
  const supabase = await createClient();
  const { data: summary } = await supabase.rpc("get_site_handover", { p_token: token });
  const h = summary as HandoverSummary | null;
  if (!h || h.status !== "pending") return { ok: false, error: "This handover link is no longer valid." };
  if (!h.emailMatches) return { ok: false, error: `This website is being handed over to ${h.clientEmail}. Log in with that email address.` };

  const files = (h.files ?? []).map(safeAssetPath).filter((p): p is string => !!p);
  const target = ctx.workspace.id;
  const bucket = supabase.storage.from("site-assets");
  let failed = 0;
  for (let i = 0; i < files.length; i += 4) {
    await Promise.all(files.slice(i, i + 4).map(async (path) => {
      const src = `${SUPABASE_URL}/storage/v1/object/public/site-assets/${h.fromWorkspaceId}/${path.split("/").map(encodeURIComponent).join("/")}`;
      try {
        const res = await fetch(src, { cache: "no-store", redirect: "error" });
        if (res.status === 404 || res.status === 400) return; // only named in an old backup
        if (!res.ok) { failed++; return; }
        const body = await res.arrayBuffer();
        const { error } = await bucket.upload(`${target}/${path}`, body, { contentType: res.headers.get("content-type") ?? undefined, cacheControl: "31536000", upsert: false });
        if (error && !/exists|duplicate/i.test(error.message)) failed++;
      } catch { failed++; }
    }));
  }
  if (failed) return { ok: false, error: `Some photos couldn't be copied (${failed}), so nothing has moved yet. Please try again.` };

  const { data: siteId, error } = await supabase.rpc("accept_site_handover", { p_token: token, p_workspace: target });
  if (error || typeof siteId !== "string") return { ok: false, error: friendly(error) };
  revalidatePath("/app", "layout");
  return { ok: true, siteId };
}
