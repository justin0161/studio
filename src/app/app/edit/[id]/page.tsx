import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import { canEdit, getContext } from "@/lib/data";
import { normalizeDoc } from "@/lib/site/schema";
import { aiLive } from "@/lib/config";
import { Editor } from "./Editor";

export const metadata: Metadata = { title: "Editor" };

export default async function EditorPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ new?: string; ask?: string; tab?: string }> }) {
  const [{ id }, sp] = await Promise.all([params, searchParams]);
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const ctx = await getContext();
  const supabase = await createClient();
  const { data: site } = await supabase.from("sites").select("id,name,slug,status,draft,workspace_id").eq("id", id).maybeSingle();
  if (!site) notFound();
  // Editing a site from another workspace you belong to: use your role there.
  const role = ctx.workspaces.find((w) => w.id === site.workspace_id)?.role ?? (ctx.profile.is_admin ? "viewer" : null);
  if (!role) notFound();
  const { data: ws } = await supabase.from("workspaces").select("plan_id, points_plan_until, plans(remove_branding)").eq("id", site.workspace_id).single();
  // Business bought with points that has run out no longer removes the branding (same rule as the published site).
  // eslint-disable-next-line react-hooks/purity -- server render, one timestamp per request
  const pointsExpired = ws?.points_plan_until ? Date.parse(ws.points_plan_until) <= Date.now() : false;
  const showBranding = pointsExpired || !(ws?.plans as unknown as { remove_branding: boolean } | null)?.remove_branding;
  return (
    <Editor
      site={{ id: site.id, name: site.name, slug: site.slug, status: site.status, workspaceId: site.workspace_id }}
      initialDoc={normalizeDoc(site.draft)}
      canEdit={canEdit(role as "owner")}
      live={aiLive()}
      isNew={sp.new === "1"}
      startTab={sp.tab === "design" || sp.tab === "edit" ? sp.tab : undefined}
      showBranding={showBranding}
      ask={typeof sp.ask === "string" ? sp.ask.slice(0, 2000) : undefined}
    />
  );
}
