import Link from "next/link";
import type { Metadata } from "next";
import { ArrowRight, ExternalLink, Pencil, Eye, Inbox, PanelsTopLeft, Rocket, Sparkles, FileEdit, Globe, ImageIcon } from "lucide-react";
import { Badge, ButtonLink, Card, CardHeader, EmptyState, Meter, PageHeader, Stat } from "@/components/ui";
import { StatusBadge } from "@/components/app/StatusBadge";
import { getContext } from "@/lib/data";
import { createClient } from "@/lib/supabase/server";
import { getUsage } from "@/lib/ai/service";
import { aiLive } from "@/lib/config";
import { daysAgo, timeAgo } from "@/lib/utils";
import { normalizeDoc } from "@/lib/site/schema";
import { SiteRenderer } from "@/components/site/SiteRenderer";
import { Thumbnail } from "@/components/site/Thumbnail";

export const metadata: Metadata = { title: "Overview" };

const KIND_LABEL: Record<string, string> = { save: "Saved changes", publish: "Published", ai: "AI edit applied", restore: "Restored a version", generate: "Created" };

export default async function Overview() {
  const ctx = await getContext();
  const supabase = await createClient();
  const since = daysAgo(30).toISOString();
  const [sitesQ, viewsQ, visitorsQ, leadsQ, activityQ, usage] = await Promise.all([
    supabase.from("sites").select("id,name,slug,status,updated_at,draft").eq("workspace_id", ctx.workspace.id).order("updated_at", { ascending: false }),
    supabase.from("page_views").select("id", { count: "exact", head: true }).eq("workspace_id", ctx.workspace.id).eq("event", "pageview").gte("created_at", since),
    supabase.from("page_views").select("visitor_hash").eq("workspace_id", ctx.workspace.id).eq("event", "pageview").gte("created_at", since).limit(20000),
    supabase.from("leads").select("id,name,email,message,created_at,read_at,sites(name)").eq("workspace_id", ctx.workspace.id).order("created_at", { ascending: false }).limit(5),
    supabase.from("site_versions").select("id,kind,label,created_at,site_id,sites(name)").eq("workspace_id", ctx.workspace.id).order("created_at", { ascending: false }).limit(7),
    getUsage(supabase, ctx),
  ]);
  const sites = sitesQ.data ?? [];
  const active = sites.filter((s) => s.status !== "archived");
  const published = sites.filter((s) => s.status === "published").length;
  const drafts = sites.filter((s) => s.status === "draft").length;
  const visitors = new Set((visitorsQ.data ?? []).map((v) => v.visitor_hash)).size;
  const live = aiLive();
  const firstName = (ctx.profile.full_name ?? "").split(" ")[0];

  return (
    <div className="animate-fade-up">
      <PageHeader title={firstName ? `Welcome back, ${firstName}` : "Overview"} description={`Here's what's happening in ${ctx.workspace.name}.`}
        actions={<ButtonLink href="/app/create"><Sparkles className="size-4" /> Create with AI</ButtonLink>} />

      {sites.length === 0 && (
        <Card className="mb-8 overflow-hidden">
          <div className="grid gap-0 md:grid-cols-[1.2fr_1fr]">
            <div className="p-8">
              <Badge tone="accent">Get started</Badge>
              <h2 className="mt-4 text-2xl font-semibold tracking-tight">Create your first website</h2>
              <p className="mt-2 text-ink-2">Describe your business, paste your current website address, or upload a screenshot of a design you like.</p>
              <div className="mt-6 flex flex-wrap gap-2">
                <ButtonLink href="/app/create">Describe my business <ArrowRight className="size-4" /></ButtonLink>
                <ButtonLink href="/app/create?mode=url" variant="secondary"><Globe className="size-4" />Redesign my site</ButtonLink>
                <ButtonLink href="/app/create?mode=image" variant="secondary"><ImageIcon className="size-4" />From a screenshot</ButtonLink>
              </div>
            </div>
            <div className="hidden bg-[radial-gradient(100%_100%_at_100%_0%,#e7e3ff,#f7f6ff_60%,#fff)] md:block" />
          </div>
        </Card>
      )}

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Stat label="Websites" value={active.length} hint={`${ctx.plan.max_websites} on ${ctx.plan.name} plan`} icon={<PanelsTopLeft className="size-4" />} />
        <Stat label="Published" value={published} hint={`${drafts} draft${drafts === 1 ? "" : "s"}`} icon={<Rocket className="size-4" />} />
        <Stat label="Visitors (30 days)" value={visitors.toLocaleString("en-GB")} hint={`${(viewsQ.count ?? 0).toLocaleString("en-GB")} page views`} icon={<Eye className="size-4" />} />
        <Stat label="Enquiries" value={(leadsQ.data ?? []).filter((l) => !l.read_at).length} hint="unread, latest 5" icon={<Inbox className="size-4" />} />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        <Card className="overflow-hidden">
          <CardHeader title="Your websites" action={<Link href="/app/sites" className="text-[13px] text-accent hover:underline">View all</Link>} />
          {active.length === 0 ? (
            <EmptyState icon={<PanelsTopLeft className="size-5" />} title="No websites yet" description="Your websites will appear here." />
          ) : (
            <>
            {(() => {
              const f = active[0];
              const doc = normalizeDoc(f.draft);
              return (
                <div className="grid gap-0 border-b border-line md:grid-cols-[1.35fr_1fr]">
                  <Link href={`/editor/${f.id}`} className="group relative block overflow-hidden bg-soft p-4 pb-0">
                    <div className="overflow-hidden rounded-t-xl shadow-[0_10px_40px_-15px_rgba(0,0,0,.35)] ring-1 ring-black/5 transition group-hover:-translate-y-0.5">
                      <Thumbnail aspect={0.56}><SiteRenderer doc={doc} page={doc.pages[0]} basePath="#" mode="thumb" /></Thumbnail>
                    </div>
                  </Link>
                  <div className="flex flex-col p-5">
                    <StatusBadge status={f.status} />
                    <p className="mt-3 text-lg font-semibold tracking-tight">{f.name}</p>
                    <p className="mt-0.5 truncate text-[13px] text-ink-3">/s/{f.slug} · edited {timeAgo(f.updated_at)}</p>
                    <p className="mt-1 text-[13px] text-ink-3">{doc.pages.length} page{doc.pages.length === 1 ? "" : "s"}</p>
                    <div className="mt-auto flex flex-wrap gap-2 pt-5">
                      <ButtonLink href={`/editor/${f.id}`} size="sm"><Pencil className="size-3.5" />Edit site</ButtonLink>
                      {f.status === "published"
                        ? <ButtonLink href={`/s/${f.slug}`} size="sm" variant="secondary" target="_blank"><ExternalLink className="size-3.5" />View live</ButtonLink>
                        : <ButtonLink href={`/preview/${f.id}`} size="sm" variant="secondary" target="_blank"><Eye className="size-3.5" />Preview</ButtonLink>}
                    </div>
                  </div>
                </div>
              );
            })()}
            <ul className="divide-y divide-line">
              {active.slice(1, 6).map((s) => (
                <li key={s.id} className="flex items-center gap-3 px-5 py-3.5">
                  <div className="min-w-0 flex-1">
                    <Link href={`/editor/${s.id}`} className="block truncate font-medium hover:text-accent">{s.name}</Link>
                    <p className="truncate text-xs text-ink-3">/s/{s.slug} · edited {timeAgo(s.updated_at)}</p>
                  </div>
                  <StatusBadge status={s.status} />
                </li>
              ))}
            </ul>
            </>
          )}
        </Card>

        <div className="space-y-6">
          <Card className="p-5">
            <div className="flex items-center justify-between">
              <p className="text-[15px] font-semibold">Plan & usage</p>
              <Link href="/app/billing" className="text-[13px] text-accent hover:underline">Manage</Link>
            </div>
            <div className="mt-4 space-y-4 text-sm">
              <div>
                <div className="mb-1.5 flex justify-between"><span className="text-ink-2">Websites</span><span className="tabular-nums">{active.length} / {ctx.plan.max_websites}</span></div>
                <Meter value={active.length} max={ctx.plan.max_websites} />
              </div>
              <div>
                <div className="mb-1.5 flex justify-between"><span className="text-ink-2">AI generations this month</span><span className="tabular-nums">{usage.liveUsed} / {usage.limit}</span></div>
                <Meter value={usage.liveUsed} max={usage.limit} />
                {!live && <p className="mt-1.5 text-xs text-ink-3">{usage.demoUsed} demo generation{usage.demoUsed === 1 ? "" : "s"} used (free, not counted).</p>}
              </div>
              <div className="flex items-center justify-between border-t border-line pt-3">
                <span className="text-ink-2">Hosting</span>
                {published > 0 ? <Badge tone="good" dot>{published} site{published === 1 ? "" : "s"} live</Badge> : <Badge>Nothing published</Badge>}
              </div>
              <div className="flex items-center justify-between">
                <span className="text-ink-2">Subscription</span>
                <Badge tone={ctx.plan.price_pennies ? "accent" : "neutral"}>{ctx.plan.name}</Badge>
              </div>
            </div>
          </Card>
        </div>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader title="Recent enquiries" action={<Link href="/app/leads" className="text-[13px] text-accent hover:underline">Open inbox</Link>} />
          {(leadsQ.data ?? []).length === 0 ? (
            <EmptyState icon={<Inbox className="size-5" />} title="No enquiries yet" description="When visitors use the contact form on a published website, their messages appear here." />
          ) : (
            <ul className="divide-y divide-line">
              {(leadsQ.data ?? []).map((l) => (
                <li key={l.id} className="px-5 py-3.5">
                  <div className="flex items-center justify-between gap-3">
                    <p className="truncate text-sm font-medium">{!l.read_at && <span className="mr-2 inline-block size-2 rounded-full bg-accent" />}{l.name} <span className="font-normal text-ink-3">· {(l.sites as unknown as { name: string } | null)?.name}</span></p>
                    <span className="shrink-0 text-xs text-ink-3">{timeAgo(l.created_at)}</span>
                  </div>
                  <p className="mt-0.5 truncate text-[13px] text-ink-2">{l.message}</p>
                </li>
              ))}
            </ul>
          )}
        </Card>
        <Card>
          <CardHeader title="Recent activity" />
          {(activityQ.data ?? []).length === 0 ? (
            <EmptyState icon={<FileEdit className="size-5" />} title="No activity yet" description="Saves, AI edits and publishes will show up here." />
          ) : (
            <ul className="divide-y divide-line">
              {(activityQ.data ?? []).map((a) => (
                <li key={a.id} className="flex items-center gap-3 px-5 py-3 text-sm">
                  <span className="flex size-7 items-center justify-center rounded-full bg-soft text-ink-3">
                    {a.kind === "publish" ? <Rocket className="size-3.5" /> : a.kind === "ai" || a.kind === "generate" ? <Sparkles className="size-3.5" /> : <FileEdit className="size-3.5" />}
                  </span>
                  <p className="min-w-0 flex-1 truncate"><span className="font-medium">{(a.sites as unknown as { name: string } | null)?.name}</span> <span className="text-ink-2">· {KIND_LABEL[a.kind] ?? a.kind}</span></p>
                  <span className="shrink-0 text-xs text-ink-3">{timeAgo(a.created_at)}</span>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </div>
  );
}
