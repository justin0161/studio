import { Sidebar } from "@/components/app/Sidebar";
import { getContext } from "@/lib/data";
import { createClient } from "@/lib/supabase/server";
import { aiLive } from "@/lib/config";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const ctx = await getContext();
  const supabase = await createClient();
  const { count } = await supabase.from("leads").select("id", { count: "exact", head: true }).eq("workspace_id", ctx.workspace.id).is("read_at", null);
  return (
    <div className="min-h-dvh">
      <Sidebar
        user={{ name: ctx.profile.full_name ?? "", email: ctx.email, isAdmin: ctx.profile.is_admin, isGuest: ctx.isGuest }}
        workspace={{ id: ctx.workspace.id, name: ctx.workspace.name, plan: ctx.plan.name }}
        workspaces={ctx.workspaces}
        unreadLeads={count ?? 0}
        demo={!aiLive()}
      />
      <main className="lg:pl-[248px]">
        <div className="mx-auto max-w-6xl px-4 py-8 sm:px-8 sm:py-10">{children}</div>
      </main>
    </div>
  );
}
