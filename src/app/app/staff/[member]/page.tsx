import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { canEdit, getContext } from "@/lib/data";
import { getCurrentSite } from "@/lib/current-site";
import { createClient } from "@/lib/supabase/server";
import { hasAiTeam, type MemberId } from "@/lib/employees/roster";
import { staffById } from "@/lib/employees/staff";
import { loadChats } from "@/lib/employees/chat-run";
import { TeamChat } from "@/components/employees/chat/TeamChat";
import { normalizeDoc } from "@/lib/site/schema";
import { brandKit, type BrandKit } from "@/lib/employees/social";
import { kitWithExtras, loadSocialExtras } from "@/lib/employees/social-run";

function who(member: string): { id: string; name: string; job: string } | null {
  const s = staffById(member);
  return s ? { id: s.id, name: s.name, job: s.job } : null;
}

export async function generateMetadata({ params }: { params: Promise<{ member: string }> }): Promise<Metadata> {
  const s = who((await params).member);
  return { title: s ? `${s.name}, ${s.job}` : "Employees" };
}

/** Chatting with one AI employee, full width, the same way as Maxxe. Each website has its own chat with them. */
export default async function EmployeePage({ params }: { params: Promise<{ member: string }> }) {
  const s = who((await params).member);
  if (!s) notFound();
  const ctx = await getContext();
  const site = await getCurrentSite();
  const supabase = await createClient();
  const chats = await loadChats(supabase, ctx, site?.id ?? null, s.id as MemberId);
  // Ziggy designs posts in the business's own colours, fonts and photos.
  let kit: BrandKit | null = null;
  if (s.id === "ziggy" && site) {
    const { data } = await supabase.from("sites").select("draft").eq("id", site.id).eq("workspace_id", ctx.workspace.id).maybeSingle();
    if (data) kit = kitWithExtras(brandKit(normalizeDoc(data.draft)), await loadSocialExtras(supabase, ctx.workspace.id, site.id));
  }
  return (
    <div className="h-[calc(100dvh-8rem-env(safe-area-inset-bottom))] w-full animate-fade-up lg:h-[calc(100dvh-4rem)]">
      <h1 className="sr-only">{`Chat with ${s.name}, ${s.job}`}</h1>
      <div className="h-full min-h-0 w-full">
        <TeamChat key={`${s.id}-${site?.id ?? "none"}`} member={s.id as MemberId} messages={chats} unlocked={hasAiTeam(ctx.plan)} canEdit={canEdit(ctx.role)} guest={ctx.isGuest} siteId={site?.id ?? null} kit={kit}
          className="h-full" />
      </div>
    </div>
  );
}
