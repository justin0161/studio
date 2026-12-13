"use server";
// Adding to, changing and tidying the owner's business brain. The AI team reads it before every job.
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { canEdit, getContext } from "@/lib/data";
import { getWorkspaceSites } from "@/lib/current-site";
import { BRAIN_BODY_MAX, BRAIN_MAX_ENTRIES, BRAIN_TITLE_MAX, guessKind, isBrainKind, splitFile, titleFrom, type BrainEntry, type BrainKind } from "@/lib/brain";
import { BRAIN_COLS } from "@/lib/brain-load";
import type { ActionResult } from "./sites";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const str = (v: unknown, max: number) => (typeof v === "string" ? v.replace(/\u0000/g, "").trim().slice(0, max) : "");
/** Biggest file we read in one go (about 250 pages of text). */
const FILE_MAX = 1_000_000;

type NoteInput = { id?: string; kind: string; title: string; body: string; siteId: string | null };

async function start() {
  const ctx = await getContext();
  if (!canEdit(ctx.role)) return { error: "You have view-only access." } as const;
  return { ctx, supabase: await createClient() } as const;
}

/** Only this workspace's own websites can be picked (or none, for every website). */
async function siteOrNull(siteId: unknown): Promise<string | null | false> {
  if (!siteId) return null;
  const id = str(siteId, 40);
  if (!UUID.test(id)) return false;
  const sites = await getWorkspaceSites();
  return sites.some((s) => s.id === id) ? id : false;
}

async function room(supabase: Awaited<ReturnType<typeof createClient>>, workspaceId: string) {
  const { count } = await supabase.from("business_brain").select("id", { count: "exact", head: true }).eq("workspace_id", workspaceId);
  return BRAIN_MAX_ENTRIES - (count ?? 0);
}

export async function saveBrainNote(input: NoteInput): Promise<ActionResult<{ note: BrainEntry }>> {
  const s = await start();
  if ("error" in s) return { ok: false, error: s.error ?? "" };
  const { ctx, supabase } = s;
  const body = str(input?.body, BRAIN_BODY_MAX);
  if (!body) return { ok: false, error: "Write something first." };
  const kind: BrainKind = isBrainKind(input?.kind) ? input.kind : "other";
  const title = str(input?.title, BRAIN_TITLE_MAX) || titleFrom(body).slice(0, BRAIN_TITLE_MAX);
  const site = await siteOrNull(input?.siteId);
  if (site === false) return { ok: false, error: "Website not found." };
  const row = { kind, title, body, site_id: site, updated_at: new Date().toISOString() };

  const id = str(input?.id, 40);
  const res = UUID.test(id)
    ? await supabase.from("business_brain").update(row).eq("id", id).eq("workspace_id", ctx.workspace.id).select(BRAIN_COLS).maybeSingle()
    : (await room(supabase, ctx.workspace.id)) < 1
      ? null
      : await supabase.from("business_brain").insert({ ...row, workspace_id: ctx.workspace.id }).select(BRAIN_COLS).maybeSingle();
  if (!res) return { ok: false, error: `Your business brain holds up to ${BRAIN_MAX_ENTRIES} notes. Join or remove a few first.` };
  if (res.error || !res.data) return { ok: false, error: "Couldn't save that. Try again." };
  revalidatePath("/app/brain");
  return { ok: true, note: res.data as BrainEntry };
}

export async function deleteBrainNote(id: string): Promise<ActionResult> {
  const s = await start();
  if ("error" in s) return { ok: false, error: s.error ?? "" };
  if (!UUID.test(String(id))) return { ok: false, error: "Not found." };
  const { error } = await s.supabase.from("business_brain").delete().eq("id", id).eq("workspace_id", s.ctx.workspace.id);
  if (error) return { ok: false, error: "Couldn't delete that. Try again." };
  revalidatePath("/app/brain");
  return { ok: true };
}

/** A text file the owner uploaded (read in their browser). Big files become several notes. */
export async function importBrainFile(input: { name: string; text: string; kind: string; siteId: string | null }): Promise<ActionResult<{ notes: BrainEntry[] }>> {
  const s = await start();
  if ("error" in s) return { ok: false, error: s.error ?? "" };
  const { ctx, supabase } = s;
  const text = typeof input?.text === "string" ? input.text.slice(0, FILE_MAX) : "";
  const parts = splitFile(text);
  if (!parts.length) return { ok: false, error: "That file looks empty." };
  const site = await siteOrNull(input?.siteId);
  if (site === false) return { ok: false, error: "Website not found." };
  const left = await room(supabase, ctx.workspace.id);
  if (parts.length > left) return { ok: false, error: left < 1 ? `Your business brain holds up to ${BRAIN_MAX_ENTRIES} notes. Remove a few first.` : `That file needs ${parts.length} notes, but there's only room for ${left}.` };
  const name = str(input?.name, 90).replace(/\.(txt|md|markdown|csv|tsv|json|html?)$/i, "") || "Uploaded file";
  // No topic picked: guess one from what the file says.
  const kind: BrainKind = isBrainKind(input?.kind) ? input.kind : guessKind(text.slice(0, 4000));
  const rows = parts.map((body, i) => ({ workspace_id: ctx.workspace.id, site_id: site, kind, title: (parts.length > 1 ? `${name} (part ${i + 1})` : name).slice(0, BRAIN_TITLE_MAX), body }));
  const { data, error } = await supabase.from("business_brain").insert(rows).select(BRAIN_COLS);
  if (error) return { ok: false, error: "Couldn't add that file. Try again." };
  revalidatePath("/app/brain");
  return { ok: true, notes: (data ?? []) as BrainEntry[] };
}
