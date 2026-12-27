import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { canEdit, getContext } from "@/lib/data";
import { getCurrentSite } from "@/lib/current-site";
import { createClient } from "@/lib/supabase/server";
import { hasAiTeam, type MemberId } from "@/lib/employees/roster";
import { staffById } from "@/lib/employees/staff";
import { loadChats } from "@/lib/employees/chat-run";
import { customIdOf, isCustomKey, type CustomEmployee } from "@/lib/employees/custom";
import { getCustom } from "@/lib/employees/custom-load";
import { asStaff } from "@/lib/employees/custom-chat";
import { TeamChat, type CustomFace } from "@/components/employees/chat/TeamChat";

async function who(member: string): Promise<{ id: string; name: string; job: string; custom: CustomEmployee | null } | null> {
  if (isCustomKey(member)) {
    const ctx = await getContext();
    const e = await getCustom(await createClient(), ctx.workspace.id, customIdOf(member));
    return e ? { id: member, name: e.name, job: e.job, custom: e } : null;
  }
  const s = staffById(member);
  return s ? { id: s.id, name: s.name, job: s.job, custom: null } : null;
}

export async function generateMetadata({ params }: { params: Promise<{ member: string }> }): Promise<Metadata> {
  const s = await who((await params).member);
  return { title: s ? `${s.name}, ${s.job}` : "Employees" };
}

/** Chatting with one AI employee (built in, or one the owner made), full width, the same way as Maxxe. Each website has its own chat with them. */
export default async function EmployeePage({ params }: { params: Promise<{ member: string }> }) {
  const s = await who((await params).member);
  if (!s) notFound();
  const ctx = await getContext();
  const site = await getCurrentSite();
  const chats = await loadChats(await createClient(), ctx, site?.id ?? null, s.id as MemberId);
  let custom: CustomFace | undefined;
  if (s.custom) {
    const f = asStaff(s.custom);
    custom = { key: s.id, name: f.name, job: f.job, look: s.custom.look, lead: f.lead, intro: f.intro, chips: f.chips, placeholder: f.placeholder, editHref: `/app/staff/new?edit=${s.custom.id}` };
  }
  return (
    <div className="h-[calc(100dvh-8rem-env(safe-area-inset-bottom))] w-full animate-fade-up lg:h-[calc(100dvh-4rem)]">
      <h1 className="sr-only">{`Chat with ${s.name}, ${s.job}`}</h1>
      <div className="h-full min-h-0 w-full">
        <TeamChat key={`${s.id}-${site?.id ?? "none"}`} member={s.id as MemberId} custom={custom} messages={chats} unlocked={hasAiTeam(ctx.plan)} canEdit={canEdit(ctx.role)} guest={ctx.isGuest} siteId={site?.id ?? null}
          className="h-full" />
      </div>
    </div>
  );
}
