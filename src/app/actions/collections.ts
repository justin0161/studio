"use server";

// Owners' changes to products, listings, properties, roadmap, changelog, events and jobs, and to
// what visitors send in (orders, RSVPs, waitlist). Row Level Security limits every change to the
// user's own workspace and to editors and above; everything is cleaned again here.
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { canEdit, getContext } from "@/lib/data";
import { slugify } from "@/lib/utils";
import { cleanItem, isKind, KINDS, missing, normalizeDirectory, normalizeEvents, type Item, type ItemStatus, type Kind } from "@/lib/apps/collections";
import type { ActionResult } from "./sites";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const STATUSES: ItemStatus[] = ["draft", "published", "pending", "hidden"];
const COLUMNS = "id,kind,slug,status,featured,sort,data,stock,capacity,taken,votes,created_at,updated_at,submitter_email";

async function editor(siteId: string) {
  if (!UUID.test(siteId)) return { error: "Website not found." } as const;
  const ctx = await getContext();
  if (!canEdit(ctx.role)) return { error: "You don't have permission to change this." } as const;
  const supabase = await createClient();
  const { data: site } = await supabase.from("sites").select("id,slug").eq("id", siteId).eq("workspace_id", ctx.workspace.id).maybeSingle();
  if (!site) return { error: "Website not found." } as const;
  return { ctx, supabase, site } as const;
}

function refresh(app: string, siteId: string, slug: string) {
  revalidatePath(`/app/apps/${app}/${siteId}`);
  revalidatePath(`/s/${slug}`, "layout");
}

/** A web address for the item that no other item of the same kind on this website uses. */
async function freeSlug(supabase: Awaited<ReturnType<typeof createClient>>, siteId: string, kind: Kind, title: string, except?: string) {
  const base = slugify(title, 60) || KINDS[kind].noun.replace(/\s+/g, "-");
  const { data } = await supabase.from("app_items").select("id,slug").eq("site_id", siteId).eq("kind", kind).like("slug", `${base}%`).limit(500);
  const taken = new Set((data ?? []).filter((r) => r.id !== except).map((r) => r.slug as string));
  if (!taken.has(base)) return base;
  for (let i = 2; i < 1000; i++) if (!taken.has(`${base}-${i}`)) return `${base}-${i}`;
  return `${base}-${crypto.randomUUID().slice(0, 6)}`;
}

/** Context some kinds need to clean their details: event time zone, directory categories. */
async function cleaningContext(supabase: Awaited<ReturnType<typeof createClient>>, siteId: string, kind: Kind) {
  if (kind !== "event" && kind !== "listing") return {};
  const { data } = await supabase.from("site_apps").select("settings").eq("site_id", siteId).eq("app_id", KINDS[kind].app).maybeSingle();
  return kind === "event" ? { timezone: normalizeEvents(data?.settings).timezone } : { categories: normalizeDirectory(data?.settings).categories };
}

export async function saveItem(siteId: string, input: { id?: string; kind: string; status: string; featured?: boolean; data: unknown; slug?: string }): Promise<ActionResult<{ item: Item }>> {
  if (!isKind(input.kind)) return { ok: false, error: "Unknown item." };
  const kind = input.kind;
  const status = STATUSES.includes(input.status as ItemStatus) ? (input.status as ItemStatus) : "draft";
  const e = await editor(siteId);
  if ("error" in e) return { ok: false, error: e.error! };
  const { ctx, supabase, site } = e;
  const def = KINDS[kind];
  const { data, stock, capacity } = cleanItem(kind, input.data, await cleaningContext(supabase, siteId, kind));
  const gaps = missing(kind, data);
  if (gaps.length && status === "published") return { ok: false, error: `Add ${gaps.join(", ").toLowerCase()} before publishing this ${def.noun}.` };
  if (!data.title) return { ok: false, error: `Give the ${def.noun} a name.` };
  // A blog post is dated the day it first goes live, unless the owner picked a date.
  if (kind === "post" && status === "published" && !data.date) data.date = new Date().toISOString().slice(0, 10);
  // Blog posts can have a web address the owner chooses.
  const wanted = kind === "post" && typeof input.slug === "string" ? slugify(input.slug, 80) : "";
  if (wanted) {
    const { data: clash } = await supabase.from("app_items").select("id").eq("site_id", siteId).eq("kind", kind).eq("slug", wanted).neq("id", input.id ?? "00000000-0000-0000-0000-000000000000").limit(1);
    if (clash?.length) return { ok: false, error: `Another ${def.noun} already uses the address /${def.path}/${wanted}. Choose a different one.` };
  }
  const values = { data, status, featured: input.featured === true, ...(def.fields.some((f) => f.column === "stock") ? { stock: stock ?? null } : {}), ...(def.fields.some((f) => f.column === "capacity") ? { capacity: capacity ?? null } : {}) };

  let row;
  if (input.id) {
    if (!UUID.test(input.id)) return { ok: false, error: "Not found." };
    const { data: before } = await supabase.from("app_items").select("slug,data,status,taken").eq("id", input.id).eq("site_id", siteId).maybeSingle();
    if (!before) return { ok: false, error: "Not found. It may have been deleted." };
    if (typeof capacity === "number" && capacity < (before.taken as number)) return { ok: false, error: `${before.taken} people are already going, so there must be at least ${before.taken} places.` };
    // The web address follows the name until the item has been live, then stays put so links keep working.
    const renamed = (before.data as Record<string, unknown>)?.title !== data.title && before.status !== "published";
    const slug = wanted || (renamed ? await freeSlug(supabase, siteId, kind, String(data.title), input.id) : before.slug);
    const res = await supabase.from("app_items").update({ ...values, slug }).eq("id", input.id).eq("site_id", siteId).select(COLUMNS).single();
    if (res.error) return { ok: false, error: "Couldn't save. Please try again." };
    row = res.data;
  } else {
    const { count } = await supabase.from("app_items").select("id", { count: "exact", head: true }).eq("site_id", siteId).eq("kind", kind);
    if ((count ?? 0) >= 2000) return { ok: false, error: `This website already has the most ${def.plural} (2,000).` };
    const res = await supabase.from("app_items").insert({
      ...values, site_id: siteId, workspace_id: ctx.workspace.id, app_id: def.app, kind, slug: wanted || await freeSlug(supabase, siteId, kind, String(data.title)),
    }).select(COLUMNS).single();
    if (res.error) return { ok: false, error: res.error.code === "42501" ? "You don't have permission to do that." : "Couldn't save. Please try again." };
    row = res.data;
  }
  refresh(def.app, siteId, site.slug);
  return { ok: true, item: row as unknown as Item };
}

export async function setItemStatus(siteId: string, id: string, status: string): Promise<ActionResult> {
  if (!UUID.test(id) || !STATUSES.includes(status as ItemStatus)) return { ok: false, error: "Not found." };
  const e = await editor(siteId);
  if ("error" in e) return { ok: false, error: e.error! };
  const { data: row } = await e.supabase.from("app_items").select("kind,data").eq("id", id).eq("site_id", siteId).maybeSingle();
  if (!row || !isKind(row.kind)) return { ok: false, error: "Not found." };
  const gaps = missing(row.kind, row.data as Record<string, unknown>);
  if (status === "published" && gaps.length) return { ok: false, error: `Add ${gaps.join(", ").toLowerCase()} before publishing.` };
  const { error } = await e.supabase.from("app_items").update({ status }).eq("id", id).eq("site_id", siteId);
  if (error) return { ok: false, error: "Couldn't update it." };
  refresh(KINDS[row.kind].app, siteId, e.site.slug);
  return { ok: true };
}

export async function setItemFeatured(siteId: string, id: string, featured: boolean): Promise<ActionResult> {
  if (!UUID.test(id)) return { ok: false, error: "Not found." };
  const e = await editor(siteId);
  if ("error" in e) return { ok: false, error: e.error! };
  const { data, error } = await e.supabase.from("app_items").update({ featured }).eq("id", id).eq("site_id", siteId).select("kind").single();
  if (error || !data) return { ok: false, error: "Couldn't update it." };
  refresh(KINDS[data.kind as Kind].app, siteId, e.site.slug);
  return { ok: true };
}

export async function duplicateItem(siteId: string, id: string): Promise<ActionResult<{ item: Item }>> {
  if (!UUID.test(id)) return { ok: false, error: "Not found." };
  const e = await editor(siteId);
  if ("error" in e) return { ok: false, error: e.error! };
  const { data: row } = await e.supabase.from("app_items").select("app_id,kind,data,stock,capacity").eq("id", id).eq("site_id", siteId).maybeSingle();
  if (!row || !isKind(row.kind)) return { ok: false, error: "Not found." };
  const data = { ...(row.data as Record<string, unknown>), title: `${String((row.data as Record<string, unknown>).title ?? "")} (copy)`.slice(0, 120) };
  const { data: copy, error } = await e.supabase.from("app_items").insert({
    site_id: siteId, workspace_id: e.ctx.workspace.id, app_id: row.app_id, kind: row.kind, status: "draft", data, stock: row.stock, capacity: row.capacity,
    slug: await freeSlug(e.supabase, siteId, row.kind, String(data.title)),
  }).select(COLUMNS).single();
  if (error || !copy) return { ok: false, error: "Couldn't duplicate it." };
  refresh(KINDS[row.kind].app, siteId, e.site.slug);
  return { ok: true, item: copy as unknown as Item };
}

export async function deleteItem(siteId: string, id: string): Promise<ActionResult> {
  if (!UUID.test(id)) return { ok: false, error: "Not found." };
  const e = await editor(siteId);
  if ("error" in e) return { ok: false, error: e.error! };
  const { data, error } = await e.supabase.from("app_items").delete().eq("id", id).eq("site_id", siteId).select("kind");
  if (error || !data?.length) return { ok: false, error: "Couldn't delete it." };
  refresh(KINDS[data[0].kind as Kind].app, siteId, e.site.slug);
  return { ok: true };
}

/** Moves an item up or down the list the website shows (featured items always come first). */
export async function moveItem(siteId: string, ids: string[]): Promise<ActionResult> {
  if (!ids.length || ids.length > 2000 || !ids.every((x) => UUID.test(x))) return { ok: false, error: "Not found." };
  const e = await editor(siteId);
  if ("error" in e) return { ok: false, error: e.error! };
  const results = await Promise.all(ids.map((id, i) => e.supabase.from("app_items").update({ sort: i }).eq("id", id).eq("site_id", siteId).select("app_id")));
  if (results.some((r) => r.error)) return { ok: false, error: "Couldn't save the new order." };
  const app = results.find((r) => r.data?.length)?.data?.[0]?.app_id;
  if (app) refresh(app as string, siteId, e.site.slug);
  return { ok: true };
}

export async function setOrderStatus(siteId: string, id: string, status: string): Promise<ActionResult> {
  if (!UUID.test(id)) return { ok: false, error: "Not found." };
  const e = await editor(siteId);
  if ("error" in e) return { ok: false, error: e.error! };
  const { data, error } = await e.supabase.rpc("set_order_status", { p_order: id, p_status: status });
  if (error) return { ok: false, error: "Couldn't update the order." };
  if (data === "cancelled") return { ok: false, error: "This order was cancelled, so it can't be changed. Ask the customer to order again." };
  if (data !== "ok") return { ok: false, error: "Unknown status." };
  refresh("store", siteId, e.site.slug);
  return { ok: true };
}

export async function cancelRsvp(siteId: string, id: string): Promise<ActionResult> {
  if (!UUID.test(id)) return { ok: false, error: "Not found." };
  const e = await editor(siteId);
  if ("error" in e) return { ok: false, error: e.error! };
  const { error } = await e.supabase.rpc("cancel_rsvp", { p_rsvp: id });
  if (error) return { ok: false, error: "Couldn't cancel the RSVP." };
  refresh("events", siteId, e.site.slug);
  return { ok: true };
}

export async function removeFromWaitlist(siteId: string, id: string): Promise<ActionResult> {
  if (!UUID.test(id)) return { ok: false, error: "Not found." };
  const e = await editor(siteId);
  if ("error" in e) return { ok: false, error: e.error! };
  const { data, error } = await e.supabase.from("waitlist").delete().eq("id", id).eq("site_id", siteId).select("id");
  if (error || !data?.length) return { ok: false, error: "Couldn't remove them." };
  refresh("saas", siteId, e.site.slug);
  return { ok: true };
}
