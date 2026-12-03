import { TopBar } from "@/components/app/TopBar";
import { getContext } from "@/lib/data";
import { createClient } from "@/lib/supabase/server";
import { aiLive } from "@/lib/config";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const ctx = await getContext();
  const supabase = await createClient();
  const { count } = await supabase.from("leads").select("id", { count: "exact", head: true }).eq("workspace_id", ctx.workspace.id).is("read_at", null);
  return (
    <div className="relative isolate min-h-dvh bg-[#fafafc]">
      <div aria-hidden className="pointer-events-none fixed inset-0 -z-20 bg-[radial-gradient(50%_40%_at_10%_0%,rgba(139,92,246,.10),transparent),radial-gradient(40%_35%_at_95%_15%,rgba(236,72,153,.07),transparent),radial-gradient(45%_40%_at_60%_100%,rgba(34,197,148,.07),transparent)]" />
      <TopBar
        user={{ name: ctx.profile.full_name ?? "", email: ctx.email, isAdmin: ctx.profile.is_admin, isGuest: ctx.isGuest }}
        workspace={{ id: ctx.workspace.id, name: ctx.workspace.name, plan: ctx.plan.name }}
        workspaces={ctx.workspaces}
        unreadLeads={count ?? 0}
        demo={!aiLive()}
      />
      <main className="relative mx-auto max-w-7xl px-4 pb-20 pt-8 sm:px-8 sm:pt-12">{children}</main>
    </div>
  );
}
