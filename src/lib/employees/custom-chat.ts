import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { AppContext } from "@/lib/data";
import type { ChatCard, ChatLink, ChatMessage } from "./chat";
import { appSkills, cantIn, customKey, introFor, skillName, type CustomEmployee } from "./custom";
import { appsIn, staffTurn, type StaffReply } from "./staff-chat";
import { marketingTurn } from "./marketing-chat";

type Site = { id: string; name: string } | null;
const COLS = "id,member,role,body,card,created_at";

/** The employee as the chat sees them: their apps, and words written from their skills. */
export function asStaff(e: CustomEmployee) {
  const i = introFor(e.name, e.skills);
  return { id: customKey(e.id), name: e.name, job: e.job, apps: appSkills(e.skills), short: i.short, lead: i.lead, intro: i.intro, chips: i.chips, placeholder: i.placeholder, personality: e.personality };
}

/** One message to an employee the owner made, and their replies. */
async function reply(supabase: SupabaseClient, ctx: AppContext, site: Site, e: CustomEmployee, text: string, history: { role: "user" | "assistant"; text: string }[]): Promise<StaffReply[]> {
  const s = asStaff(e);
  // Asked for something no one here can do: say so, why, and what to use instead.
  const no = cantIn(text);
  if (no) {
    // What they can do instead themselves comes first; the rest of the team after.
    const own = no.alternatives.filter((a) => a.skill && e.skills.includes(a.skill));
    const others = no.alternatives.filter((a) => !own.includes(a));
    const lines = [
      ...(own.length ? ["What I can do instead:", ...own.map((a) => `**${skillName(a.skill!)}**: ${a.why}`)] : []),
      ...(others.length ? [own.length ? "\nOr ask:" : "Best alternatives:", ...others.map((a) => `**${a.label}**: ${a.why}`)] : []),
    ];
    const links: ChatLink[] = others.filter((a) => a.href).map((a) => ({ label: a.label.split(",")[0], href: a.href! }));
    return [{ body: `${no.reason}\n\n${lines.join("\n")}`, card: links.length ? { type: "links", links } : null }];
  }
  const t = text.toLowerCase();
  if (/\b(what can you do|what do you do|who are you|help)\b/.test(t)) {
    return [{ body: `${s.intro}\n\n${e.skills.map((k) => `• ${skillName(k)}`).join("\n")}`, card: { type: "links", links: [{ label: `Change what ${e.name} does`, href: `/app/staff/new?edit=${e.id}` }] } }];
  }
  // Marketing questions go to the advice skill; jobs for their apps go to the apps.
  const advice = e.skills.includes("advice");
  const forApps = appsIn(t).some((a) => s.apps.includes(a));
  if (advice && (!s.apps.length || !forApps) && site) return marketingTurn(supabase, ctx, site, text, history);
  return staffTurn(supabase, ctx, site, s, text, history);
}

export async function customChatTurn(supabase: SupabaseClient, ctx: AppContext, site: Site, e: CustomEmployee, text: string): Promise<{ user: ChatMessage | null; replies: ChatMessage[] }> {
  const member = customKey(e.id);
  const base = { workspace_id: ctx.workspace.id, site_id: site?.id ?? null, member };
  let hq = supabase.from("employee_chats").select("role,body").eq("workspace_id", ctx.workspace.id).eq("member", member).order("created_at", { ascending: false }).limit(16);
  hq = site ? hq.eq("site_id", site.id) : hq.is("site_id", null);
  const { data: past } = await hq;
  const history = ((past ?? []) as { role: string; body: string }[]).reverse().map((r) => ({ role: r.role === "user" ? ("user" as const) : ("assistant" as const), text: r.body }));
  const { data: user } = await supabase.from("employee_chats").insert({ ...base, role: "user", body: text }).select(COLS).maybeSingle();
  let replies = await reply(supabase, ctx, site, e, text, history);
  if (!replies.length) replies = [{ body: `Sorry, I didn't catch that. ${asStaff(e).intro}`, card: null }];
  const { data: saved } = await supabase.from("employee_chats").insert(replies.map((r) => ({ ...base, role: "employee", body: r.body.slice(0, 4000), card: r.card as ChatCard | null }))).select(COLS);
  return { user: (user as ChatMessage) ?? null, replies: ((saved ?? []) as ChatMessage[]).sort((a, b) => a.created_at.localeCompare(b.created_at)) };
}
