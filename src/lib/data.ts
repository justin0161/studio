import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export type Role = "owner" | "admin" | "editor" | "viewer";
export type Plan = {
  id: string; name: string; price_pennies: number; max_websites: number; ai_generations_per_month: number;
  ai_cost_cap_usd: number; custom_domains: boolean; remove_branding: boolean; team_members: number; features: string[]; sort: number; active: boolean; custom_pricing: boolean;
  monthly_visits: number; app_level: number; price_yearly_pennies: number | null; extra_site_pennies: number | null;
};

export type AppContext = {
  userId: string;
  email: string;
  isGuest: boolean;
  profile: { full_name: string | null; avatar_url: string | null; is_admin: boolean; current_workspace_id: string | null; intro_seen: boolean };
  workspace: { id: string; name: string; plan_id: string; owner_id: string; points_plan_until: string | null };
  role: Role;
  plan: Plan;
  workspaces: { id: string; name: string; role: Role }[];
};

/** Loads the signed-in user, their current workspace, role and plan. Redirects to /login if signed out. */
export const getContext = cache(async (): Promise<AppContext> => {
  const supabase = await createClient();
  // getClaims verifies the session JWT (same check as proxy.ts, so the two can
  // never disagree and loop). RLS still verifies the token on every query.
  const { data: auth } = await supabase.auth.getClaims();
  const claims = auth?.claims;
  if (!claims?.sub) redirect("/login");
  const user = { id: claims.sub, email: typeof claims.email === "string" ? claims.email : "", isGuest: claims.is_anonymous === true };

  const [{ data: profile }, { data: memberships }] = await Promise.all([
    supabase.from("profiles").select("full_name,avatar_url,is_admin,current_workspace_id,intro_seen_at").eq("id", user.id).single(),
    supabase.from("workspace_members").select("role, workspaces(id,name,plan_id,owner_id,points_plan_until)").eq("user_id", user.id),
  ]);

  type M = { role: Role; workspaces: { id: string; name: string; plan_id: string; owner_id: string; points_plan_until: string | null } | null };
  const list = ((memberships ?? []) as unknown as M[]).filter((m) => m.workspaces);
  if (list.length === 0) throw new Error("No workspace found for this account.");
  const current = list.find((m) => m.workspaces!.id === profile?.current_workspace_id) ?? list[0];

  // A plan bought with Work Office Points has run out: move the workspace back to Free before anything reads its plan.
  const until = current.workspaces!.points_plan_until;
  if (until && Date.parse(until) <= Date.now() && current.workspaces!.id === profile?.current_workspace_id) {
    const { data: planId } = await supabase.rpc("refresh_points_plan");
    if (typeof planId === "string") current.workspaces = { ...current.workspaces!, plan_id: planId, points_plan_until: null };
  }

  const [{ data: plan }, { data: slots }] = await Promise.all([
    supabase.from("plans").select("*").eq("id", current.workspaces!.plan_id).single(),
    // Extra website slots bought with Work Office Points (the database limit counts them too).
    supabase.from("workspace_rewards").select("amount").eq("workspace_id", current.workspaces!.id).eq("reward", "website_slot"),
  ]);
  const bonusSlots = (slots ?? []).reduce((n, r) => n + Number(r.amount || 0), 0);

  return {
    userId: user.id,
    email: user.email ?? "",
    isGuest: user.isGuest,
    profile: { full_name: profile?.full_name ?? null, avatar_url: profile?.avatar_url ?? null, is_admin: Boolean(profile?.is_admin), current_workspace_id: profile?.current_workspace_id ?? null, intro_seen: Boolean(profile?.intro_seen_at) },
    workspace: current.workspaces!,
    role: current.role,
    plan: { ...(plan as Plan), max_websites: (plan as Plan).max_websites + bonusSlots },
    workspaces: list.map((m) => ({ id: m.workspaces!.id, name: m.workspaces!.name, role: m.role })),
  };
});

export function canEdit(role: Role) {
  return role === "owner" || role === "admin" || role === "editor";
}
export function canManage(role: Role) {
  return role === "owner" || role === "admin";
}

export function monthStart(): string {
  const d = new Date();
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), 1)).toISOString();
}
