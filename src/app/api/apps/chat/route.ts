import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { sameOrigin } from "@/lib/http/origin";
import { appHref } from "@/lib/domains";
import { aiLive } from "@/lib/config";
import { deliverLead } from "@/lib/mail/deliver-lead";
import { loadPublicSite } from "@/lib/apps/public";
import { answerLocally, cleanHistory, contactFrom, knowledge, knowledgeText, pageLinks, type ChatAnswer } from "@/lib/apps/site-chat";

// The chat on a live website (Poppy). Two jobs:
// - "ask": answers a visitor's question from the website and the owner's notes, with live AI when
//   it's set up on the server, otherwise by matching words. It never makes things up.
// - "contact": a question it couldn't answer, with the visitor's details, sent to Enquiries.
const str = (v: unknown, n: number) => (typeof v === "string" ? v.trim().slice(0, n) : "");

export async function POST(req: Request) {
  if (!sameOrigin(req)) return NextResponse.json({ error: "Bad origin" }, { status: 403 });
  let b: Record<string, unknown>;
  try { b = await req.json(); } catch { return NextResponse.json({ error: "Invalid request" }, { status: 400 }); }
  const slug = str(b.slug, 48), path = str(b.path, 300);
  if (!/^[a-z0-9-]{3,48}$/.test(slug)) return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  const site = await loadPublicSite(slug);
  const chat = site?.popups?.chat;
  if (!site || !chat?.on) return NextResponse.json({ error: "The chat isn't open right now." }, { status: 404 });
  const supabase = await createClient();

  if (b.kind === "contact") {
    if (b.company_website) return NextResponse.json({ ok: true }); // honeypot
    const name = str(b.name, 200), email = str(b.email, 254), phone = str(b.phone, 50), question = str(b.message, 2000);
    const goodEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email), goodPhone = phone.replace(/\D/g, "").length >= 7;
    if (email && !goodEmail) return NextResponse.json({ error: "Please check your email." }, { status: 400 });
    if (!goodEmail && !goodPhone) return NextResponse.json({ error: "Please add your email or phone number so we can reply." }, { status: 400 });
    const message = question ? `Asked in the website chat: ${question}` : "Sent from the website chat.";
    const { data, error } = await supabase.rpc("submit_lead", {
      p_site: site.id, p_path: path, p_name: name, p_email: goodEmail ? email : "", p_phone: goodPhone ? phone : "", p_message: message,
      p_data: { source: "chat" },
    });
    if (error) return NextResponse.json({ error: error.message.includes("RATE_LIMIT") ? "Too many messages right now. Please try again shortly." : "Couldn't send that." }, { status: 429 });
    if (!data) return NextResponse.json({ error: "This website isn't accepting messages." }, { status: 404 });
    const inbox = appHref("/app/leads");
    try { await deliverLead(site.id, { name, email, phone, message, path }, inbox.startsWith("http") ? inbox : new URL(inbox, req.url).toString()); } catch { /* Enquiries still has it */ }
    await supabase.rpc("track_event", { p_site: site.id, p_path: path, p_referrer_host: null, p_device: null, p_visitor_hash: null, p_event: "form_submit" });
    return NextResponse.json({ ok: true });
  }

  const question = str(b.question, 500);
  if (!question) return NextResponse.json({ error: "Type a question first." }, { status: 400 });
  // Logging first also caps how many questions a website takes, before any AI is paid for.
  const { data: qid, error: logErr } = await supabase.rpc("log_site_chat", { p_site: site.id, p_question: question, p_path: path });
  if (logErr?.message.includes("RATE_LIMIT")) return NextResponse.json({ error: "Lots of people are asking right now. Please try again in a few minutes." }, { status: 429 });

  const chunks = knowledge(site.doc, chat);
  const contact = contactFrom(site.doc);
  let reply: ChatAnswer | null = null;
  if (aiLive()) {
    try {
      const { claudeSiteAnswer } = await import("@/lib/ai/claude");
      const r = await claudeSiteAnswer({
        model: "claude-haiku-5-5", business: site.doc.brand.name || site.name, knowledge: knowledgeText(chunks),
        links: pageLinks(site.doc), history: cleanHistory(b.history), question,
      });
      reply = { answer: r.answer, known: r.known, links: r.links };
    } catch { reply = null; }
  }
  reply ??= answerLocally(question, chunks, contact, chat);
  if (!reply.known && typeof qid === "string") await supabase.rpc("mark_site_chat_unanswered", { p_site: site.id, p_id: qid });
  return NextResponse.json(reply);
}
