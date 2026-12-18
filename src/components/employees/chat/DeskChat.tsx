import { canEdit, getContext } from "@/lib/data";
import { createClient } from "@/lib/supabase/server";
import { getCurrentSite } from "@/lib/current-site";
import { hasAiTeam, type MemberId } from "@/lib/employees/roster";
import { loadChats } from "@/lib/employees/chat-run";
import { TeamChat } from "./TeamChat";

/** The chat with one teammate, at the top of their own page, above everything else. */
export async function DeskChat({ member }: { member: MemberId }) {
  const ctx = await getContext();
  const supabase = await createClient();
  const site = await getCurrentSite();
  const sid = site?.id ?? null;
  const chats = await loadChats(supabase, ctx, sid, member);
  return <TeamChat variant="desk" member={member} messages={chats} unlocked={hasAiTeam(ctx.plan)} canEdit={canEdit(ctx.role)} guest={ctx.isGuest} siteId={sid} />;
}
