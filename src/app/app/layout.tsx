import { cookies } from "next/headers";
import { AppShell } from "@/components/app/AppShell";
import { getContext } from "@/lib/data";
import { createClient } from "@/lib/supabase/server";
import { aiLive } from "@/lib/config";
import { TEMPLATES, industryOf } from "@/lib/site/templates";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const ctx = await getContext();
  const supabase = await createClient();
  const [{ count }, { data: sites }, jar, { data: points }, { data: installs }] = await Promise.all([
    supabase.from("leads").select("id", { count: "exact", head: true }).eq("workspace_id", ctx.workspace.id).is("read_at", null),
    supabase.from("sites").select("id,name,slug,status").eq("workspace_id", ctx.workspace.id).neq("status", "archived").order("updated_at", { ascending: false }),
    cookies(),
    supabase.from("point_events").select("id,points,note").eq("user_id", ctx.userId).order("created_at", { ascending: false }).limit(500),
    supabase.from("site_apps").select("app_id,site_id,enabled").eq("workspace_id", ctx.workspace.id).order("installed_at"),
  ]);
  const balance = (points ?? []).reduce((n, e) => n + Number(e.points), 0);
  const latest = (points ?? []).find((e) => Number(e.points) > 0) ?? null;
  const siteList = (sites ?? []).map((s) => ({ id: s.id as string, name: s.name as string, slug: s.slug as string, status: s.status as string }));
  // One sidebar entry per installed app, however many websites it's on.
  const live = new Set(siteList.map((x) => x.id));
  const installed = new Map<string, { id: string; siteIds: string[]; on: boolean }>();
  for (const r of installs ?? []) {
    if (!live.has(r.site_id as string)) continue;
    const e = installed.get(r.app_id as string) ?? { id: r.app_id as string, siteIds: [], on: false };
    e.siteIds.push(r.site_id as string); e.on ||= Boolean(r.enabled);
    installed.set(e.id, e);
  }
  return (
    <AppShell
      collapsed={jar.get("sidebar")?.value === "rail"}
      user={{ name: ctx.profile.full_name ?? "", email: ctx.email, isAdmin: ctx.profile.is_admin, isGuest: ctx.isGuest }}
      workspace={{ id: ctx.workspace.id, name: ctx.workspace.name, plan: ctx.plan.name, maxWebsites: ctx.plan.max_websites }}
      workspaces={ctx.workspaces}
      unreadLeads={count ?? 0}
      demo={!aiLive()}
      points={{ balance, latest: latest && { id: latest.id as string, points: Number(latest.points), note: latest.note as string | null } }}
      sites={siteList}
      apps={[...installed.values()]}
      templates={TEMPLATES.map((t) => ({ id: t.id, name: t.name, kind: industryOf(t).label }))}
    >
      {children}
    </AppShell>
  );
}
