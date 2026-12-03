import { cookies } from "next/headers";
import { AppShell } from "@/components/app/AppShell";
import { getContext } from "@/lib/data";
import { createClient } from "@/lib/supabase/server";
import { aiLive } from "@/lib/config";
import { TEMPLATES, industryOf } from "@/lib/site/templates";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const ctx = await getContext();
  const supabase = await createClient();
  const [{ count }, { data: sites }, jar] = await Promise.all([
    supabase.from("leads").select("id", { count: "exact", head: true }).eq("workspace_id", ctx.workspace.id).is("read_at", null),
    supabase.from("sites").select("id,name,slug,status").eq("workspace_id", ctx.workspace.id).neq("status", "archived").order("updated_at", { ascending: false }),
    cookies(),
  ]);
  const siteList = (sites ?? []).map((s) => ({ id: s.id as string, name: s.name as string, slug: s.slug as string, status: s.status as string }));
  return (
    <AppShell
      collapsed={jar.get("sidebar")?.value === "rail"}
      user={{ name: ctx.profile.full_name ?? "", email: ctx.email, isAdmin: ctx.profile.is_admin, isGuest: ctx.isGuest }}
      workspace={{ id: ctx.workspace.id, name: ctx.workspace.name, plan: ctx.plan.name, maxWebsites: ctx.plan.max_websites }}
      workspaces={ctx.workspaces}
      unreadLeads={count ?? 0}
      demo={!aiLive()}
      sites={siteList}
      templates={TEMPLATES.map((t) => ({ id: t.id, name: t.name, kind: industryOf(t).label }))}
    >
      {children}
    </AppShell>
  );
}
