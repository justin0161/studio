import Link from "next/link";
import type { Metadata } from "next";
import { Plus, PanelsTopLeft, Eye } from "lucide-react";
import { ButtonLink, Card, EmptyState, PageHeader } from "@/components/ui";
import { StatusBadge } from "@/components/app/StatusBadge";
import { SiteActions, type SiteRow } from "@/components/app/SiteActions";
import { Thumbnail } from "@/components/site/Thumbnail";
import { SiteRenderer } from "@/components/site/SiteRenderer";
import { canManage, getContext } from "@/lib/data";
import { createClient } from "@/lib/supabase/server";
import { normalizeDoc } from "@/lib/site/schema";
import { daysAgo, formatDate } from "@/lib/utils";

export const metadata: Metadata = { title: "My websites" };

export default async function SitesPage({ searchParams }: { searchParams: Promise<{ view?: string }> }) {
  const { view } = await searchParams;
  const ctx = await getContext();
  const supabase = await createClient();
  const since = daysAgo(30).toISOString();
  const [{ data: sites }, { data: views }, { data: domains }] = await Promise.all([
    supabase.from("sites").select("id,name,slug,status,draft,updated_at,published_at").eq("workspace_id", ctx.workspace.id).order("updated_at", { ascending: false }),
    supabase.from("page_views").select("site_id").eq("workspace_id", ctx.workspace.id).eq("event", "pageview").gte("created_at", since).limit(50000),
    supabase.from("domains").select("site_id,hostname,status").eq("workspace_id", ctx.workspace.id),
  ]);
  const viewCount = new Map<string, number>();
  (views ?? []).forEach((v) => viewCount.set(v.site_id, (viewCount.get(v.site_id) ?? 0) + 1));
  const archived = view === "archived";
  const list = (sites ?? []).filter((s) => (archived ? s.status === "archived" : s.status !== "archived"));
  const archivedCount = (sites ?? []).filter((s) => s.status === "archived").length;
  const activeCount = (sites ?? []).length - archivedCount;

  return (
    <div className="animate-fade-up">
      <PageHeader title="My websites" description={`${activeCount} of ${ctx.plan.max_websites} website${ctx.plan.max_websites === 1 ? "" : "s"} used on the ${ctx.plan.name} plan.`}
        actions={<ButtonLink href="/app/create"><Plus className="size-4" />New website</ButtonLink>} />
      <div className="mb-5 flex gap-1 text-sm">
        <Link href="/app/sites" className={`rounded-lg px-3 py-1.5 ${!archived ? "bg-panel font-medium shadow-sm ring-1 ring-line" : "text-ink-2 hover:text-ink"}`}>Active ({activeCount})</Link>
        <Link href="/app/sites?view=archived" className={`rounded-lg px-3 py-1.5 ${archived ? "bg-panel font-medium shadow-sm ring-1 ring-line" : "text-ink-2 hover:text-ink"}`}>Archived ({archivedCount})</Link>
      </div>
      {list.length === 0 ? (
        <Card><EmptyState icon={<PanelsTopLeft className="size-5" />} title={archived ? "No archived websites" : "No websites yet"} description={archived ? "Archived websites appear here." : "Create your first website with AI in under a minute."}
          action={!archived && <ButtonLink href="/app/create">Create a website</ButtonLink>} /></Card>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {list.map((s) => {
            const doc = normalizeDoc(s.draft);
            const domain = (domains ?? []).find((d) => d.site_id === s.id);
            return (
              <Card key={s.id} className="group overflow-hidden">
                <Link href={s.status === "archived" ? "#" : `/editor/${s.id}`} className="block border-b border-line bg-soft">
                  <Thumbnail aspect={0.62} className="transition group-hover:opacity-95">
                    <SiteRenderer doc={doc} page={doc.pages[0]} basePath="#" mode="thumb" />
                  </Thumbnail>
                </Link>
                <div className="p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="truncate font-semibold">{s.name}</p>
                      {s.status === "published"
                        ? <a href={`/s/${s.slug}`} target="_blank" rel="noopener" className="block truncate text-[13px] text-accent hover:underline">{domain?.status === "active" ? domain.hostname : `/s/${s.slug}`}</a>
                        : <p className="truncate text-[13px] text-ink-3">/s/{s.slug}</p>}
                    </div>
                    <StatusBadge status={s.status} />
                  </div>
                  <div className="mt-3 flex items-center justify-between">
                    <p className="flex items-center gap-3 text-xs text-ink-3">
                      <span>Edited {formatDate(s.updated_at)}</span>
                      <span className="flex items-center gap-1"><Eye className="size-3.5" />{(viewCount.get(s.id) ?? 0).toLocaleString("en-GB")}</span>
                    </p>
                    <SiteActions site={s as SiteRow} canManage={canManage(ctx.role)} />
                  </div>
                  {domain && <p className="mt-2 truncate text-xs text-ink-3">Domain: {domain.hostname} ({domain.status})</p>}
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
