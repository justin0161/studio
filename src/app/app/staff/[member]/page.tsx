import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { canEdit, getContext } from "@/lib/data";
import { getCurrentSite } from "@/lib/current-site";
import { createClient } from "@/lib/supabase/server";
import { hasAiTeam } from "@/lib/employees/roster";
import { staffById } from "@/lib/employees/staff";
import { loadChats } from "@/lib/employees/chat-run";
import { TeamChat } from "@/components/employees/chat/TeamChat";

export async function generateMetadata({ params }: { params: Promise<{ member: string }> }): Promise<Metadata> {
  const s = staffById((await params).member);
  return { title: s ? `${s.name}, ${s.job}` : "Employees" };
}

/** Chatting with one AI employee, full width, the same way as Maxxe. Each website has its own chat with them. */
export default async function EmployeePage({ params }: { params: Promise<{ member: string }> }) {
  const s = staffById((await params).member);
  if (!s) notFound();
  const ctx = await getContext();
  const site = await getCurrentSite();
  const chats = await loadChats(await createClient(), ctx, site?.id ?? null, s.id);
  return (
    <div className="-mb-24 w-full animate-fade-up lg:mb-0 lg:h-[calc(100dvh-4rem-2.25rem)]">
      <h1 className="sr-only">{`Chat with ${s.name}, ${s.job}`}</h1>
      <div className="w-full lg:h-full lg:min-h-0">
        <TeamChat key={`${s.id}-${site?.id ?? "none"}`} member={s.id} messages={chats} unlocked={hasAiTeam(ctx.plan)} canEdit={canEdit(ctx.role)} guest={ctx.isGuest} siteId={site?.id ?? null}
          className="h-[calc(100dvh-9rem-2*env(safe-area-inset-bottom))] min-h-[360px] lg:h-full" />
      </div>
    </div>
  );
}
