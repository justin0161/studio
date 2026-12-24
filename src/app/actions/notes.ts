"use server";

import { revalidatePath } from "next/cache";
import { getContext } from "@/lib/data";
import { createClient } from "@/lib/supabase/server";
import { NOTE_COLS, NOTE_MAX, cleanNote, isNoteColor, searchNotes, type NoteColor, type PersonalNote } from "@/lib/notes";

type Result<T = object> = ({ ok: true } & T) | { ok: false; error: string };
const isId = (v: unknown): v is string => typeof v === "string" && /^[0-9a-f-]{36}$/i.test(v);

/** Sticks a new note at the start of the board. */
/** The browser picks the new note's id, so the note can appear (and be written on) straight away. */
export async function addNote(id: string, color: NoteColor = "yellow", body = ""): Promise<Result<{ note: PersonalNote }>> {
  if (!isId(id)) return { ok: false, error: "Couldn't add a note. Please try again." };
  const ctx = await getContext();
  const supabase = await createClient();
  const { data: first } = await supabase.from("personal_notes").select("sort").eq("workspace_id", ctx.workspace.id).eq("user_id", ctx.userId).order("sort").limit(1).maybeSingle();
  const { data, error } = await supabase.from("personal_notes")
    .insert({ id, workspace_id: ctx.workspace.id, user_id: ctx.userId, color: isNoteColor(color) ? color : "yellow", body: cleanNote(body), sort: (first?.sort ?? 1) - 1 })
    .select(NOTE_COLS).single();
  if (error || !data) return { ok: false, error: error?.message.includes("NOTE_LIMIT") ? `You can keep up to ${NOTE_MAX} notes here.` : "Couldn't add a note. Please try again." };
  revalidatePath("/app/notes", "layout");
  return { ok: true, note: data as PersonalNote };
}

/** Saves what's written on a note, or its colour. */
export async function updateNote(id: string, patch: { body?: string; color?: NoteColor }): Promise<Result> {
  if (!isId(id)) return { ok: false, error: "That note couldn't be found." };
  await getContext();
  const change: { body?: string; color?: NoteColor } = {};
  if (patch.body !== undefined) change.body = cleanNote(patch.body);
  if (patch.color !== undefined && isNoteColor(patch.color)) change.color = patch.color;
  if (!Object.keys(change).length) return { ok: true };
  const supabase = await createClient();
  const { error } = await supabase.from("personal_notes").update(change).eq("id", id);
  if (!error) revalidatePath("/app/notes", "layout");
  return error ? { ok: false, error: "Couldn't save your note. Please try again." } : { ok: true };
}

export async function deleteNote(id: string): Promise<Result> {
  if (!isId(id)) return { ok: false, error: "That note couldn't be found." };
  await getContext();
  const supabase = await createClient();
  const { error } = await supabase.from("personal_notes").delete().eq("id", id);
  if (!error) revalidatePath("/app/notes", "layout");
  return error ? { ok: false, error: "Couldn't remove that note. Please try again." } : { ok: true };
}

/** Saves the order of the notes on the board, after one has been moved. */
export async function orderNotes(ids: string[]): Promise<Result> {
  if (!Array.isArray(ids) || ids.length > NOTE_MAX || !ids.every(isId)) return { ok: false, error: "Couldn't move that note." };
  await getContext();
  const supabase = await createClient();
  const results = await Promise.all(ids.map((id, i) => supabase.from("personal_notes").update({ sort: i }).eq("id", id)));
  revalidatePath("/app/notes", "layout");
  return results.some((r) => r.error) ? { ok: false, error: "Couldn't move that note. Please try again." } : { ok: true };
}

/**
 * Morgan's look through your own notes (this workspace only), for his chat on any page.
 * Only clear matches come back, since the question may be about something else entirely.
 */
export async function askMyNotes(question: string): Promise<{ id: string; body: string; color: NoteColor; updated_at: string }[]> {
  const q = typeof question === "string" ? question.slice(0, 600) : "";
  if (q.trim().length < 2) return [];
  const ctx = await getContext();
  const supabase = await createClient();
  const { data } = await supabase.from("personal_notes").select(NOTE_COLS)
    .eq("workspace_id", ctx.workspace.id).eq("user_id", ctx.userId).limit(NOTE_MAX);
  return searchNotes((data ?? []) as PersonalNote[], q, { strict: true, limit: 2 })
    .map(({ note }) => ({ id: note.id, body: note.body, color: note.color, updated_at: note.updated_at }));
}
