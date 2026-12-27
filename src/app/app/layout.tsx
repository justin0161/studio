import { BRAIN_ON } from "@/lib/features";
import { siteHost } from "@/lib/connect";
import { cookies } from "next/headers";
import { AppShell } from "@/components/app/AppShell";
import { canEdit, getContext } from "@/lib/data";
import { getCurrentSite, getWorkspaceCards, getWorkspaceSites } from "@/lib/current-site";
import { createClient } from "@/lib/supabase/server";
import { aiLive } from "@/lib/config";
import { TEMPLATES, industryOf } from "@/lib/site/templates";
import { loadFired } from "@/lib/employees/hires";
import { hasAiTeam } from "@/lib/employees/roster";
import { cleanPortraits } from "@/lib/employees/portraits";
import { PortraitsProvider } from "@/components/employees/PortraitsProvider";
import { CustomStaffProvider } from "@/components/employees/CustomStaffProvider";
import { listCustom } from "@/lib/employees/custom-load";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const ctx = await getContext();
  const supabase = await createClient();
  // The whole dashboard is about one website at a time, chosen with the switcher in the sidebar.
  const [sites, current, cards] = await Promise.all([getWorkspaceSites(), getCurrentSite(), getWorkspaceCards()]);
  const currentId = current?.id ?? "00000000-0000-0000-0000-000000000000";
  const [{ count }, jar, { data: points }, { data: installs }, { count: brainCount }, fired, { data: portraitData }, customStaff] = await Promise.all([
    supabase.from("leads").select("id", { count: "exact", head: true }).eq("workspace_id", ctx.workspace.id).eq("site_id", currentId).is("read_at", null),
    cookies(),
    supabase.from("point_events").select("id,points,note").eq("user_id", ctx.userId).order("created_at", { ascending: false }).limit(500),
    supabase.from("site_apps").select("app_id,site_id,enabled").eq("workspace_id", ctx.workspace.id).eq("site_id", currentId).order("installed_at"),
    BRAIN_ON ? supabase.from("business_brain").select("id", { count: "exact", head: true }).eq("workspace_id", ctx.workspace.id) : Promise.resolve({ count: 0 }),
    loadFired(supabase, ctx.workspace.id),
    supabase.rpc("team_portraits"),
    listCustom(supabase, ctx.workspace.id),
  ]);
  const portraits = cleanPortraits(portraitData);
  const balance = (points ?? []).reduce((n, e) => n + Number(e.points), 0);
  const latest = (points ?? []).find((e) => Number(e.points) > 0) ?? null;
  // Every workspace you belong to, each pictured by its own website, for the switcher.
  const workspaces = cards.map((w) => ({ id: w.id, name: w.name, sites: w.sites, site: w.site && { id: w.site.id, name: w.site.name, slug: w.site.slug, status: w.site.status, host: w.site.external ? siteHost(w.site.external) : null, look: w.site.look } }));
  const siteList = sites.map((s) => ({ id: s.id, name: s.name, slug: s.slug, status: s.status, host: s.external ? siteHost(s.external) : null, look: s.look }));
  // App installs on the current website; the sidebar lists every app and shows which are on.
  const appInstalls = (installs ?? []).map((r) => ({ id: r.app_id as string, siteId: r.site_id as string, on: Boolean(r.enabled) }));
  return (
    <PortraitsProvider portraits={portraits}>
    <CustomStaffProvider staff={customStaff}>
    <AppShell
      collapsed={jar.get("sidebar")?.value === "rail"}
      user={{ name: ctx.profile.full_name ?? "", photo: ctx.profile.avatar_url, email: ctx.email, isAdmin: ctx.profile.is_admin, isGuest: ctx.isGuest }}
      workspace={{ id: ctx.workspace.id, name: ctx.workspace.name, plan: ctx.plan.name, planId: ctx.plan.id, maxWebsites: ctx.plan.max_websites }}
      unreadLeads={count ?? 0}
      brainCount={brainCount ?? 0}
      firedTeam={hasAiTeam(ctx.plan) ? fired : []}
      demo={!aiLive()}
      points={{ balance, latest: latest && { id: latest.id as string, points: Number(latest.points), note: latest.note as string | null } }}
      sites={siteList}
      currentSiteId={current?.id ?? null}
      workspaces={workspaces}
      // A new workspace copies this one's plan when you own it (database: create_workspace).
      newWorkspacePlan={ctx.role === "owner" ? ctx.plan.name : "Free"}
      canCreate={canEdit(ctx.role)}
      apps={appInstalls}
      // Of the thousands of themes, the palette names the hand-made ones and top picks.
      templates={TEMPLATES.filter((t) => t.topPick || !t.styleKey).map((t) => ({ id: t.id, name: t.name, kind: industryOf(t).label }))}
      templateTotal={TEMPLATES.length}
      firstVisit={!ctx.profile.intro_seen && !ctx.isGuest}
    >
      {children}
    </AppShell>
    </CustomStaffProvider>
    </PortraitsProvider>
  );
}
