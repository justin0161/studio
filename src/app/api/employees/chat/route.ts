import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { canEdit, getContext } from "@/lib/data";
import { sameOrigin } from "@/lib/http/origin";
import { getCurrentSite } from "@/lib/current-site";
import { isChatMember } from "@/lib/employees/chat";
import { chatTurn, loadChats } from "@/lib/employees/chat-run";
import { publishFromChat, runBuild, tryTheme, undoCard } from "@/lib/employees/chat-site-actions";

export const maxDuration = 300;

/** The Maxxe conversation, for the chat panel that slides in from the side. */
export async function GET(req: Request) {
  const member = new URL(req.url).searchParams.get("member");
  if (member !== "maxxe") return NextResponse.json({ error: "Unknown team member." }, { status: 400 });
  const ctx = await getContext();
  const supabase = await createClient();
  const messages = await loadChats(supabase, ctx, null, "maxxe");
  return NextResponse.json({ messages }, { headers: { "cache-control": "no-store" } });
}

/** Chatting with the AI team: send a message to one of them ("send"), or clear a chat ("clear"). */
export async function POST(req: Request) {
  if (!sameOrigin(req)) return NextResponse.json({ error: "Bad origin" }, { status: 403 });
  const ctx = await getContext();
  if (!canEdit(ctx.role)) return NextResponse.json({ error: "You have view-only access." }, { status: 403 });
  let b: Record<string, unknown>;
  try { b = (await req.json()) ?? {}; } catch { return NextResponse.json({ error: "Invalid request" }, { status: 400 }); }
  if (!isChatMember(b.member)) return NextResponse.json({ error: "Unknown team member." }, { status: 400 });
  const supabase = await createClient();
  const site = await getCurrentSite();

  if (b.action === "clear") {
    let q = supabase.from("employee_chats").delete().eq("workspace_id", ctx.workspace.id).eq("member", b.member);
    // Maxxe has one conversation for the whole account; the others have one per website.
    if (b.member !== "maxxe") q = site ? q.eq("site_id", site.id) : q.is("site_id", null);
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
    return NextResponse.json({ message: out.message ?? null, replies: out.replies });
  }

  const text = typeof b.text === "string" ? b.text.trim().slice(0, 4000) : "";
  if (!text) return NextResponse.json({ error: "Write a message first." }, { status: 400 });
  const out = await chatTurn(supabase, ctx, site ? { id: site.id, name: site.name } : null, b.member, text, new URL(req.url).origin);
  return NextResponse.json(out);
}
