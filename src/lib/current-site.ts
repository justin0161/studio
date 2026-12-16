import "server-only";
import { cache } from "react";
import { cookies } from "next/headers";
import { getContext } from "@/lib/data";
import { createClient } from "@/lib/supabase/server";
import { SITE_COOKIE } from "@/lib/site-switch";

/**
 * The website the dashboard is looking at. Like switching stores in Shopify: every page under
 * /app (enquiries, analytics, apps, workflows, AI employees, server) shows this one website only.
 *
 * The choice is remembered in a cookie, but the cookie is only a hint: it is checked against the
 * websites in the current workspace on every request, so it can never show someone else's data
 * (row-level security checks every query as well). When it's missing, stale or points at an
 * archived website, the most recently edited website is used.
 */
export type WorkspaceSite = {
  id: string; name: string; slug: string; status: string; updated_at: string;
  /** Set for a connected website (built elsewhere): the address of its own home page. */
  external: string | null;
  /** When the install code was first found on that connected website. */
  connected_at: string | null;
  /** How the website looks, for its little picture in the switcher: brand colour, logo and main photo. */
  look: SiteLook;
};
export type SiteLook = { color: string | null; logo: string | null; photo: string | null };

const hex = (v: unknown) => (typeof v === "string" && /^#[0-9a-f]{6}$/i.test(v) ? v : null);
const https = (v: unknown) => (typeof v === "string" && v.startsWith("https://") && v.length < 1000 ? v : null);

/** Every website in the current workspace that isn't archived, most recently edited first. */
export const getWorkspaceSites = cache(async (): Promise<WorkspaceSite[]> => {
  const ctx = await getContext();
  const supabase = await createClient();
  const { data } = await supabase.from("sites").select("id,name,slug,status,updated_at,source_type,source_url,connected_at,color:draft->theme->>primary,logo:draft->brand->>logoUrl,photo:draft->pages->0->sections->0->props->>image").eq("workspace_id", ctx.workspace.id).neq("status", "archived").order("updated_at", { ascending: false });
  return (data ?? []).map(({ source_type, source_url, color, logo, photo, ...s }) => ({
    ...s, external: source_type === "connected" ? source_url : null,
    look: { color: hex(color), logo: https(logo), photo: https(photo) },
  })) as WorkspaceSite[];
});

/** The website the dashboard is showing, or null when the workspace has none yet. */
export const getCurrentSite = cache(async (): Promise<WorkspaceSite | null> => {
  const [sites, jar] = await Promise.all([getWorkspaceSites(), cookies()]);
  const want = jar.get(SITE_COOKIE)?.value;
  return sites.find((s) => s.id === want) ?? sites[0] ?? null;
});

/** Is this the website the browser has chosen? (For pages that open a website by its id.) */
export async function isRemembered(siteId: string) {
  const jar = await cookies();
  return jar.get(SITE_COOKIE)?.value === siteId;
}

/** Remembers a website as the current one. Only callable from server actions and route handlers. */
export async function rememberSite(siteId: string) {
  const jar = await cookies();
  jar.set(SITE_COOKIE, siteId, { path: "/", maxAge: 60 * 60 * 24 * 365, sameSite: "lax", httpOnly: true, secure: process.env.NODE_ENV === "production" });
}

/** A workspace in the switcher: its name and the website that stands for it (the most recently edited). */
export type WorkspaceCard = {
  id: string; name: string; role: string; current: boolean; sites: number;
  site: { id: string; name: string; slug: string; status: string; external: string | null; look: SiteLook } | null;
};

/** Every workspace this person belongs to, each with the website that stands for it. */
export const getWorkspaceCards = cache(async (): Promise<WorkspaceCard[]> => {
  const ctx = await getContext();
  const supabase = await createClient();
  const ids = ctx.workspaces.map((w) => w.id);
  const { data } = await supabase.from("sites").select("id,workspace_id,name,slug,status,updated_at,source_type,source_url,color:draft->theme->>primary,logo:draft->brand->>logoUrl,photo:draft->pages->0->sections->0->props->>image").in("workspace_id", ids).neq("status", "archived").order("updated_at", { ascending: false });
  const rows = data ?? [];
  return ctx.workspaces.map((w) => {
    const mine = rows.filter((r) => r.workspace_id === w.id);
    const top = mine[0];
    return {
      id: w.id, name: w.name, role: w.role, current: w.id === ctx.workspace.id, sites: mine.length,
      site: top ? { id: top.id, name: top.name, slug: top.slug, status: top.status, external: top.source_type === "connected" ? top.source_url : null, look: { color: hex(top.color), logo: https(top.logo), photo: https(top.photo) } } : null,
    };
  });
});

/** Forgets the chosen website, so a newly opened workspace starts on its own latest website. */
export async function forgetSite() {
  const jar = await cookies();
  jar.delete(SITE_COOKIE);
}
