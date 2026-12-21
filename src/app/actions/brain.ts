"use server";
// Adding to, changing and tidying the owner's business brain. The AI team reads it before every job.
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { canEdit, getContext } from "@/lib/data";
import { getWorkspaceSites } from "@/lib/current-site";
import { BRAIN_BODY_MAX, BRAIN_MAX_ENTRIES, BRAIN_TITLE_MAX, guessKind, isBrainKind, splitFile, titleFrom, type BrainEntry, type BrainKind } from "@/lib/brain";
import { BRAIN_COLS } from "@/lib/brain-load";
import { findings, normaliseScanUrl, pickPages, scanNotes, type Block, type Finding, type PageRead } from "@/lib/brain-scan";
import { readPage } from "@/lib/import/read-page";
import { ImportError, safeFetchHtml } from "@/lib/import/safe-fetch";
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
  revalidatePath("/app/morgan");
  return { ok: true, note: res.data as BrainEntry };
}

export async function deleteBrainNote(id: string): Promise<ActionResult> {
  const s = await start();
  if ("error" in s) return { ok: false, error: s.error ?? "" };
  if (!UUID.test(String(id))) return { ok: false, error: "Not found." };
  const { error } = await s.supabase.from("business_brain").delete().eq("id", id).eq("workspace_id", s.ctx.workspace.id);
  if (error) return { ok: false, error: "Couldn't delete that. Try again." };
  revalidatePath("/app/morgan");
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
  revalidatePath("/app/morgan");
  return { ok: true, notes: (data ?? []) as BrainEntry[] };
}

export type ScanPreview = { url: string; title: string; image: string; blocks: Block[] };

/**
 * Morgan reads the owner's website: the home page and up to four key pages (about, services and
 * prices, questions, contact). Every fetch goes through the SSRF-safe fetcher. What he learns goes
 * into "From your website", replacing what he learned last time for this website.
 */
export async function scanWebsite(input: { url: string; siteId: string | null }): Promise<ActionResult<{ pages: ScanPreview[]; findings: Finding[]; notes: BrainEntry[]; replaced: string[] }>> {
  const s = await start();
  if ("error" in s) return { ok: false, error: s.error ?? "" };
  const { ctx, supabase } = s;
  const url = normaliseScanUrl(input?.url ?? "");
  if (!url) return { ok: false, error: "Type your web address, like yourbusiness.co.uk" };
  const site = await siteOrNull(input?.siteId);
  if (site === false) return { ok: false, error: "Website not found." };

  let home: PageRead;
  try {
    const page = await safeFetchHtml(url, { maxBytes: 1_500_000 });
    home = readPage(page.html, page.url);
  } catch (e) {
    return { ok: false, error: e instanceof ImportError ? e.message : "Work Office App couldn't open that website. Check the address and that it's online, then try again." };
  }
  if (home.locked) return { ok: false, error: "That website asks for a password, so Morgan can't read it. Try again once it's public, or add a few notes yourself." };
  const more = await Promise.allSettled(pickPages(home.url, home.links).map(async (u) => {
    const page = await safeFetchHtml(u, { maxBytes: 1_000_000, maxRedirects: 3 });
    return readPage(page.html, page.url);
  }));
  const pages = [home, ...more.flatMap((r) => (r.status === "fulfilled" && r.value.blocks.length && !r.value.locked ? [r.value] : []))];
  const notes = scanNotes(pages);
  if (!notes.length || pages.every((p) => p.blocks.length < 2)) {
    return { ok: false, error: "Work Office App opened your website but found almost no words to read. It may be built in a way that only shows text after it loads. Add a few notes yourself instead." };
  }

  // Replace last time's notes for this website.
  const old = supabase.from("business_brain").select("id").eq("workspace_id", ctx.workspace.id).eq("kind", "website");
  const { data: prev } = await (site ? old.eq("site_id", site) : old.is("site_id", null));
  const replaced = (prev ?? []).map((r) => r.id as string);
  const left = (await room(supabase, ctx.workspace.id)) + replaced.length;
  if (notes.length > left) return { ok: false, error: `Your business brain holds up to ${BRAIN_MAX_ENTRIES} notes. Remove a few first.` };
  const rows = notes.map((n) => ({ workspace_id: ctx.workspace.id, site_id: site, kind: "website" as const, title: n.title.slice(0, BRAIN_TITLE_MAX), body: n.body.slice(0, BRAIN_BODY_MAX) }));
  const { data, error } = await supabase.from("business_brain").insert(rows).select(BRAIN_COLS);
  if (error) return { ok: false, error: "Couldn't save what Work Office App found. Try again." };
  if (replaced.length) await supabase.from("business_brain").delete().in("id", replaced).eq("workspace_id", ctx.workspace.id);
  revalidatePath("/app/morgan");
  revalidatePath("/app");

  return {
    ok: true,
    pages: pages.map((p) => ({ url: p.url, title: p.title, image: p.image, blocks: p.blocks })),
    findings: findings(pages),
    notes: (data ?? []) as BrainEntry[],
    replaced,
  };
}
