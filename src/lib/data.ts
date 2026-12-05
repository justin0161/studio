import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export type Role = "owner" | "admin" | "editor" | "viewer";
export type Plan = {
  id: string; name: string; price_pennies: number; max_websites: number; ai_generations_per_month: number;
  ai_cost_cap_usd: number; custom_domains: boolean; remove_branding: boolean; team_members: number; features: string[]; sort: number; active: boolean; custom_pricing: boolean;
};

export type AppContext = {
  userId: string;
  email: string;
  isGuest: boolean;
  profile: { full_name: string | null; is_admin: boolean; current_workspace_id: string | null };
  workspace: { id: string; name: string; plan_id: string; owner_id: string };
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
    supabase.from("profiles").select("full_name,is_admin,current_workspace_id").eq("id", user.id).single(),
    supabase.from("workspace_members").select("role, workspaces(id,name,plan_id,owner_id)").eq("user_id", user.id),
  ]);

  type M = { role: Role; workspaces: { id: string; name: string; plan_id: string; owner_id: string } | null };
  const list = ((memberships ?? []) as unknown as M[]).filter((m) => m.workspaces);
  if (list.length === 0) throw new Error("No workspace found for this account.");
  const current = list.find((m) => m.workspaces!.id === profile?.current_workspace_id) ?? list[0];

  const [{ data: plan }, { data: slots }] = await Promise.all([
    supabase.from("plans").select("*").eq("id", current.workspaces!.plan_id).single(),
    // Extra website slots bought with Caspa Points (the database limit counts them too).
    supabase.from("workspace_rewards").select("amount").eq("workspace_id", current.workspaces!.id).eq("reward", "website_slot"),
  ]);
  const bonusSlots = (slots ?? []).reduce((n, r) => n + Number(r.amount || 0), 0);

  return {
    userId: user.id,
    email: user.email ?? "",
    isGuest: user.isGuest,
    profile: { full_name: profile?.full_name ?? null, is_admin: Boolean(profile?.is_admin), current_workspace_id: profile?.current_workspace_id ?? null },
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
