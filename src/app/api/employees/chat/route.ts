import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { canEdit, getContext } from "@/lib/data";
import { sameOrigin } from "@/lib/http/origin";
import { getCurrentSite, rememberSite } from "@/lib/current-site";
import { isChatMember } from "@/lib/employees/chat";
import { chatTurn, loadChats } from "@/lib/employees/chat-run";
import { publishFromChat, runBuild, tryTheme, undoCard } from "@/lib/employees/chat-site-actions";
import { customIdOf, isCustomKey } from "@/lib/employees/custom";
import { getCustom } from "@/lib/employees/custom-load";
import { customChatTurn } from "@/lib/employees/custom-chat";
import type { MemberId } from "@/lib/employees/roster";

export const maxDuration = 300;

/** The current website's Maxxe conversation, for the chat panel that slides in from the side. */
export async function GET(req: Request) {
  const member = new URL(req.url).searchParams.get("member");
  if (!isChatMember(member) && !isCustomKey(member)) return NextResponse.json({ error: "Unknown team member." }, { status: 400 });
  const ctx = await getContext();
  const supabase = await createClient();
  // The editor asks for the website it has open, which may not be the one the dashboard shows.
  const asked = new URL(req.url).searchParams.get("site");
  const site = asked ? await ownSite(supabase, ctx.workspace.id, asked) : await getCurrentSite();
  if (asked && !site) return NextResponse.json({ error: "Website not found." }, { status: 404 });
  const messages = await loadChats(supabase, ctx, site?.id ?? null, member as MemberId);
  return NextResponse.json({ messages }, { headers: { "cache-control": "no-store" } });
}

/** Chatting with the AI team: send a message to one of them ("send"), or clear a chat ("clear"). */
export async function POST(req: Request) {
  if (!sameOrigin(req)) return NextResponse.json({ error: "Bad origin" }, { status: 403 });
  const ctx = await getContext();
  if (!canEdit(ctx.role)) return NextResponse.json({ error: "You have view-only access." }, { status: 403 });
  let b: Record<string, unknown>;
  try { b = (await req.json()) ?? {}; } catch { return NextResponse.json({ error: "Invalid request" }, { status: 400 }); }
  const custom = isCustomKey(b.member);
  if (!isChatMember(b.member) && !custom) return NextResponse.json({ error: "Unknown team member." }, { status: 400 });
  const supabase = await createClient();
  // An employee the owner made: they must be one of this workspace's.
  const mine = custom ? await getCustom(supabase, ctx.workspace.id, customIdOf(b.member as string)) : null;
  if (custom && !mine) return NextResponse.json({ error: "That employee has left." }, { status: 404 });
  // "draft": the chat that makes a new website, kept apart from every website's own chat.
  const site = b.draft === true ? null : await getCurrentSite();

  if (b.action === "clear") {
    let q = supabase.from("employee_chats").delete().eq("workspace_id", ctx.workspace.id).eq("member", b.member);
    q = site ? q.eq("site_id", site.id) : q.is("site_id", null);
    const { error } = await q;
    if (error) return NextResponse.json({ error: "Couldn't clear the chat. Try again." }, { status: 500 });
    return NextResponse.json({ ok: true });
  }

  // Maxxe's cards: build a website, try a theme, undo a change, publish.
  if (b.member === "maxxe" && (b.action === "build" || b.action === "theme" || b.action === "undo" || b.action === "publish")) {
    const out = b.action === "build" ? await runBuild(supabase, ctx, b.id)
      : b.action === "theme" ? await tryTheme(supabase, ctx, { site: site ? { id: site.id } : null }, b.theme)
      : b.action === "undo" ? await undoCard(supabase, ctx, b.id)
      : await publishFromChat(supabase, ctx, b.siteId);
    if (!out.ok) return NextResponse.json({ error: out.error }, { status: out.status });
    // A website just built: it becomes the one the dashboard shows, and its chat carries on there.
    const built = b.action === "build" && out.message?.card?.type === "build" && out.message.card.state === "done" ? out.message.card.siteId : undefined;
    if (built) await rememberSite(built);
    return NextResponse.json({ message: out.message ?? null, replies: out.replies });
  }

  // A chat with Maxxe in the editor: kept in that website's Maxxe conversation, so it's all one thread.
  if (b.member === "maxxe" && b.action === "log") {
    const own = typeof b.site === "string" ? await ownSite(supabase, ctx.workspace.id, b.site) : null;
    const user = typeof b.user === "string" ? b.user.trim().slice(0, 4000) : "";
    const reply = typeof b.reply === "string" ? b.reply.trim().slice(0, 4000) : "";
    if (!own || !user || !reply) return NextResponse.json({ error: "Invalid request" }, { status: 400 });
    const base = { workspace_id: ctx.workspace.id, site_id: own.id, member: "maxxe" };
    const { error } = await supabase.from("employee_chats").insert([{ ...base, role: "user", body: user }, { ...base, role: "employee", body: reply }]);
    if (error) return NextResponse.json({ error: "Couldn't save the chat." }, { status: 500 });
    return NextResponse.json({ ok: true });
  }

  const text = typeof b.text === "string" ? b.text.trim().slice(0, 4000) : "";
  if (!text) return NextResponse.json({ error: "Write a message first." }, { status: 400 });
  const where = site ? { id: site.id, name: site.name } : null;
  if (mine) return NextResponse.json(await customChatTurn(supabase, ctx, where, mine, text));
  const out = await chatTurn(supabase, ctx, where, b.member as MemberId, text, new URL(req.url).origin);
  return NextResponse.json(out);
}

/** A website in this workspace, by id; null when it isn't theirs. */
async function ownSite(supabase: Awaited<ReturnType<typeof createClient>>, workspaceId: string, id: string) {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  const { data } = await supabase.from("sites").select("id,name").eq("id", id).eq("workspace_id", workspaceId).maybeSingle();
  return data as { id: string; name: string } | null;
}
