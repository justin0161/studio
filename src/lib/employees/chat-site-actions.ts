import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { AppContext } from "@/lib/data";
import { applyThemeLook, buildFromPrompt, buildFromTheme, undoChange } from "@/lib/site/chat-site";
import { templateById } from "@/lib/site/templates";
import { publishSite } from "@/app/actions/sites";
import { siteHref } from "@/lib/domains";
import type { ChatCard, ChatMessage } from "./chat";

/**
 * The buttons on Maxxe's cards in the chat: start a build, try a theme, undo a change, publish.
 * Each answers with the messages to add to the chat (and any message whose card changed).
 */

const COLS = "id,member,role,body,card,created_at";
type Out = { ok: true; message?: ChatMessage; replies: ChatMessage[] } | { ok: false; error: string; status: number };
type Thread = { site: { id: string } | null };

async function say(supabase: SupabaseClient, ctx: AppContext, siteId: string | null, rows: { role: "user" | "employee"; body: string; card: ChatCard | null }[]) {
  const { data } = await supabase.from("employee_chats").insert(rows.map((r) => ({ workspace_id: ctx.workspace.id, site_id: siteId, member: "maxxe", ...r, body: r.body.slice(0, 4000) }))).select(COLS);
  return ((data ?? []) as ChatMessage[]).sort((a, b) => a.created_at.localeCompare(b.created_at));
}

async function message(supabase: SupabaseClient, ctx: AppContext, id: unknown) {
  if (typeof id !== "string" || !/^[0-9a-f-]{36}$/i.test(id)) return null;
  const { data } = await supabase.from("employee_chats").select(`${COLS},site_id`).eq("id", id).eq("workspace_id", ctx.workspace.id).eq("member", "maxxe").maybeSingle();
  return data as (ChatMessage & { site_id: string | null }) | null;
}

/** Builds the website a build card asked for. Only the first call builds; later ones see it's already started. */
export async function runBuild(supabase: SupabaseClient, ctx: AppContext, id: unknown): Promise<Out> {
  const row = await message(supabase, ctx, id);
  if (!row || row.card?.type !== "build") return { ok: false, error: "I couldn't find that build.", status: 404 };
  const card = row.card;
  if (card.state !== "pending") return { ok: true, message: row, replies: [] };
  const { data: claimed } = await supabase.from("employee_chats").update({ card: { ...card, state: "building" } }).eq("id", row.id).eq("card->>state", "pending").select("id");
  if (!claimed?.length) return { ok: true, message: { ...row, card: { ...card, state: "building" } }, replies: [] };

  const r = card.theme ? await buildFromTheme(supabase, ctx, card.theme) : await buildFromPrompt(supabase, ctx, card.prompt);
  if (!r.ok) {
    const failed: ChatCard = { ...card, state: "failed", error: r.error };
    await supabase.from("employee_chats").update({ card: failed }).eq("id", row.id);
    return { ok: true, message: { ...row, card: failed }, replies: [] };
  }
  const done: ChatCard = { ...card, state: "done", siteId: r.siteId, name: r.name, slug: r.slug };
  // The chat that made the website carries on in the new website's thread.
  if (row.site_id === null) await supabase.from("employee_chats").update({ site_id: r.siteId }).eq("workspace_id", ctx.workspace.id).eq("member", "maxxe").is("site_id", null);
  await supabase.from("employee_chats").update({ card: done, ...(row.site_id === null ? { site_id: r.siteId } : {}) }).eq("id", row.id);
  // Made from another website's chat: the new website's own thread starts with how it was made.
  if (row.site_id !== null && row.site_id !== r.siteId) {
    const base = { workspace_id: ctx.workspace.id, site_id: r.siteId, member: "maxxe" };
    const ask = (card as { prompt?: string }).prompt;
    await supabase.from("employee_chats").insert([
      ...(ask ? [{ ...base, role: "user", body: `Make me a website: ${ask}`.slice(0, 4000) }] : []),
      { ...base, role: "employee", body: row.body ?? "", card: done },
    ]);
  }
  const pages = r.pages === 1 ? "a one-page website" : `${r.pages} pages`;
  const replies = await say(supabase, ctx, r.siteId, [{
    role: "employee",
    body: `Ta-da! ${r.name} is ready: ${pages}, set up for phones and Google.${r.note ? ` ${r.note}` : ""} Ask me for any change, like "make the headline bolder". When you're happy, open your Dashboard: there's a plan there to get you customers, and your employees set up each step for you.`,
    card: null,
  }]);
  return { ok: true, message: { ...row, card: done }, replies };
}

/** "Try it" on a theme: the look goes on the website, or a new website is built from the theme. */
export async function tryTheme(supabase: SupabaseClient, ctx: AppContext, thread: Thread, templateId: unknown): Promise<Out> {
  const tpl = typeof templateId === "string" ? templateById(templateId) : undefined;
  if (!tpl) return { ok: false, error: "I couldn't find that theme.", status: 404 };
  const site = thread.site;
  if (!site) {
    const replies = await say(supabase, ctx, null, [
      { role: "user", body: `Build my website from the ${tpl.name} theme`, card: null },
      { role: "employee", body: `Great choice! Building your website from ${tpl.name} now ✨`, card: { type: "build", prompt: "", theme: tpl.id, state: "pending" } },
    ]);
    return { ok: true, replies };
  }
  const r = await applyThemeLook(supabase, ctx, site.id, tpl.id);
  if (!r.ok) return { ok: false, error: r.error, status: 400 };
  const { data: s } = await supabase.from("sites").select("name,slug").eq("id", site.id).maybeSingle();
  const replies = await say(supabase, ctx, site.id, [
    { role: "user", body: `Try the ${tpl.name} look`, card: null },
    { role: "employee", body: `Here's your website in the ${tpl.name} look. All your words and photos are just as they were. Like it? Keep it, or tap Undo.`, card: { type: "site", siteId: site.id, name: s?.name ?? "", slug: s?.slug ?? "", changes: [`New colours, fonts and style from ${tpl.name}`], undo: r.undo, rev: Date.now() } },
  ]);
  return { ok: true, replies };
}

/** Undo on a change card: back to how the website was before it. */
export async function undoCard(supabase: SupabaseClient, ctx: AppContext, id: unknown): Promise<Out> {
  const row = await message(supabase, ctx, id);
  if (!row || row.card?.type !== "site" || !row.card.undo) return { ok: false, error: "There's nothing to undo there.", status: 404 };
  const card = row.card;
  if (card.undone) return { ok: true, message: row, replies: [] };
  const r = await undoChange(supabase, ctx, card.siteId, card.undo!);
  if (!r.ok) return { ok: false, error: r.error, status: 400 };
  const undone: ChatCard = { ...card, undone: true };
  await supabase.from("employee_chats").update({ card: undone }).eq("id", row.id);
  const replies = await say(supabase, ctx, row.site_id, [
    { role: "employee", body: "Undone! Your website is back how it was.", card: { type: "site", siteId: card.siteId, name: card.name, slug: card.slug, rev: Date.now() } },
  ]);
  return { ok: true, message: { ...row, card: undone }, replies };
}

/** Publish on a website card. */
export async function publishFromChat(supabase: SupabaseClient, ctx: AppContext, siteId: unknown): Promise<Out> {
  if (typeof siteId !== "string" || !/^[0-9a-f-]{36}$/i.test(siteId)) return { ok: false, error: "I couldn't find your website.", status: 404 };
  const { data: s } = await supabase.from("sites").select("id,slug").eq("id", siteId).eq("workspace_id", ctx.workspace.id).maybeSingle();
  if (!s) return { ok: false, error: "I couldn't find your website.", status: 404 };
  const r = await publishSite(siteId);
  if (!r.ok) return { ok: false, error: r.error, status: 400 };
  const url = siteHref(s.slug);
  const replies = await say(supabase, ctx, siteId, [
    { role: "user", body: "Publish my website", card: null },
    { role: "employee", body: "You're live! 🎉 Your website is online for everyone to see. Share the link with your customers.", card: { type: "links", links: [{ label: "Visit my website", href: url }, { label: "Get my own web address", href: `/app/hosting/${siteId}` }] } },
  ]);
  return { ok: true, replies };
}
