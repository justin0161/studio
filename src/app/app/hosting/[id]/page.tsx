import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { headers } from "next/headers";
import { canEdit, canManage, getContext } from "@/lib/data";
import { createClient } from "@/lib/supabase/server";
import { normalizeDoc } from "@/lib/site/schema";
import { assessSite } from "@/lib/site/quality";
import { daysAgo } from "@/lib/utils";
import { Thumbnail } from "@/components/site/Thumbnail";
import { SiteRenderer } from "@/components/site/SiteRenderer";
import { HostingPanel, type HostingData } from "./HostingPanel";

export const metadata: Metadata = { title: "Hosting" };

const TABS = ["overview", "domains", "files", "backups", "settings"] as const;

export default async function SiteHostingPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ tab?: string }> }) {
  const [{ id }, { tab }] = await Promise.all([params, searchParams]);
  const ctx = await getContext();
  const supabase = await createClient();
  const { data: site } = await supabase.from("sites").select("id,workspace_id,name,slug,status,draft,published,published_at,updated_at,created_at").eq("id", id).eq("workspace_id", ctx.workspace.id).maybeSingle();
  if (!site || site.status === "archived") notFound();

  const since = daysAgo(30).toISOString();
  const before = daysAgo(60).toISOString();
  const [{ data: domains }, { data: versions }, views, prevViews, leads] = await Promise.all([
    supabase.from("domains").select("id,hostname,status,verification_token,last_checked_at,created_at").eq("site_id", id).order("created_at"),
    supabase.from("site_versions").select("id,kind,label,created_at").eq("site_id", id).order("created_at", { ascending: false }).limit(50),
    supabase.from("page_views").select("id", { count: "exact", head: true }).eq("site_id", id).eq("event", "pageview").gte("created_at", since).then((r) => r.count ?? 0),
    supabase.from("page_views").select("id", { count: "exact", head: true }).eq("site_id", id).eq("event", "pageview").gte("created_at", before).lt("created_at", since).then((r) => r.count ?? 0),
    supabase.from("leads").select("id", { count: "exact", head: true }).eq("site_id", id).gte("created_at", since).then((r) => r.count ?? 0),
  ]);

  const draft = normalizeDoc(site.draft);
  const live = site.published ? normalizeDoc(site.published) : null;
  const report = assessSite(live ?? draft);
  const h = await headers();
  const origin = `${h.get("x-forwarded-proto") ?? "https"}://${h.get("x-forwarded-host") ?? h.get("host")}`;
  const doc = live ?? draft;

  const data: HostingData = {
    site: { id: site.id, workspaceId: site.workspace_id, name: site.name, slug: site.slug, status: site.status, publishedAt: site.published_at, updatedAt: site.updated_at, createdAt: site.created_at },
    origin,
    pages: draft.pages.map((p) => ({ id: p.id, slug: p.slug, title: p.title, sections: p.sections.length, live: !!live?.pages.some((q) => q.slug === p.slug) })),
    unpublishedChanges: !!live && JSON.stringify(live) !== JSON.stringify(draft),
    domains: domains ?? [],
    versions: versions ?? [],
    stats: { views, prevViews, leads },
    quality: { score: report.score, passed: report.passed, total: report.total, todos: report.checks.filter((c) => c.status !== "pass").map((c) => ({ label: c.label, detail: c.detail ?? "", group: c.group })) },
    hasContact: !!(doc.footer.email || doc.footer.phone || doc.pages.some((p) => p.sections.some((s) => s.type === "contact" && ((s.props as { email?: string }).email || (s.props as { phone?: string }).phone)))),
    plan: { name: ctx.plan.name, customDomains: ctx.plan.custom_domains, maxWebsites: ctx.plan.max_websites },
    canEdit: canEdit(ctx.role),
    canManage: canManage(ctx.role),
    tab: (TABS as readonly string[]).includes(tab ?? "") ? (tab as HostingData["tab"]) : "overview",
  };

  return (
    <HostingPanel data={data} preview={<Thumbnail aspect={0.62}><SiteRenderer doc={doc} page={doc.pages[0]} basePath="#" mode="thumb" /></Thumbnail>} />
  );
}
