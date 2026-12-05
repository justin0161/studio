import type { Metadata } from "next";
import Link from "next/link";
import { BarChart3, Eye, MousePointerClick, Send, Users } from "lucide-react";
import { Card, CardHeader, EmptyState, PageHeader, Stat } from "@/components/ui";
import { getContext } from "@/lib/data";
import { createClient } from "@/lib/supabase/server";
import { cn, daysAgo } from "@/lib/utils";

export const metadata: Metadata = { title: "Analytics" };

function TopList({ title, rows, total, empty }: { title: string; rows: [string, number][]; total: number; empty: string }) {
  return (
    <Card>
      <CardHeader title={title} />
      {rows.length === 0 ? <p className="px-5 py-8 text-center text-sm text-ink-3">{empty}</p> : (
        <ul className="space-y-1 p-3">
          {rows.map(([k, v]) => (
            <li key={k} className="relative flex items-center justify-between overflow-hidden rounded-lg px-3 py-2 text-sm">
              <span className="absolute inset-y-0 start-0 rounded-lg bg-accent-soft" style={{ width: `${Math.max(4, (v / total) * 100)}%` }} />
              <span className="relative truncate">{k}</span><span className="relative tabular-nums text-ink-2">{v.toLocaleString("en-GB")}</span>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}

export default async function AnalyticsPage({ searchParams }: { searchParams: Promise<{ site?: string; days?: string }> }) {
  const sp = await searchParams;
  const days = [7, 30, 90].includes(Number(sp.days)) ? Number(sp.days) : 30;
  const ctx = await getContext();
  const supabase = await createClient();
  const { data: sites } = await supabase.from("sites").select("id,name").eq("workspace_id", ctx.workspace.id).order("name");
  const siteId = (sites ?? []).some((s) => s.id === sp.site) ? sp.site! : null;
  const since = daysAgo(days);
  let q = supabase.from("page_views").select("site_id,path,referrer_host,device,visitor_hash,event,created_at").eq("workspace_id", ctx.workspace.id).gte("created_at", since.toISOString()).order("created_at", { ascending: false }).limit(50000);
  if (siteId) q = q.eq("site_id", siteId);
  const { data: rows } = await q;
  const all = rows ?? [];
  const views = all.filter((r) => r.event === "pageview");
  const visitors = new Set(views.map((v) => v.visitor_hash)).size;
  const forms = all.filter((r) => r.event === "form_submit").length;
  const ctas = all.filter((r) => r.event === "cta_click").length;
  const count = (arr: string[]) => [...arr.reduce((m, k) => m.set(k, (m.get(k) ?? 0) + 1), new Map<string, number>())].sort((a, b) => b[1] - a[1]).slice(0, 8);
  const siteName = new Map((sites ?? []).map((s) => [s.id, s.name]));
  const pages = count(views.map((v) => (siteId ? "" : (siteName.get(v.site_id) ?? "") + " ") + v.path));
  const refs = count(views.map((v) => v.referrer_host || "Direct / none"));
  const devices = count(views.map((v) => v.device ?? "unknown"));
  const byDay = new Map<string, number>();
  for (let i = days - 1; i >= 0; i--) byDay.set(daysAgo(i).toISOString().slice(0, 10), 0);
  views.forEach((v) => { const d = v.created_at.slice(0, 10); if (byDay.has(d)) byDay.set(d, byDay.get(d)! + 1); });
  const series = [...byDay];
  const maxDay = Math.max(1, ...series.map(([, n]) => n));
  const link = (o: Record<string, string | number | null>) => "/app/analytics?" + new URLSearchParams(Object.entries({ site: siteId, days, ...o }).filter(([, v]) => v !== null && v !== "") as [string, string][]).toString();

  return (
    <div className="animate-fade-up">
      <PageHeader icon={<BarChart3 />} title="Analytics" description="How many people visit your websites. Cookie-free, so no banner needed." />
      <div className="mb-6 flex flex-wrap items-center gap-2">
        <div className="flex flex-wrap gap-1 rounded-full bg-soft p-1 text-[13px]">
          <Link href={link({ site: null })} className={cn("rounded-full px-3.5 py-1.5", !siteId ? "bg-panel font-medium shadow-sm" : "text-ink-2")}>All websites</Link>
          {(sites ?? []).map((s) => <Link key={s.id} href={link({ site: s.id })} className={cn("rounded-full px-3.5 py-1.5", siteId === s.id ? "bg-panel font-medium shadow-sm" : "text-ink-2")}>{s.name}</Link>)}
        </div>
        <div className="ms-auto flex gap-1 rounded-full bg-soft p-1 text-[13px]">
          {[7, 30, 90].map((d) => <Link key={d} href={link({ days: d })} className={cn("rounded-full px-3.5 py-1.5", days === d ? "bg-panel font-medium shadow-sm" : "text-ink-2")}>{d} days</Link>)}
        </div>
      </div>
      {all.length === 0 ? (
        <Card><EmptyState icon={<BarChart3 className="size-5" />} title="No visits recorded yet" description="Analytics start once a website is published and people visit it. Share your link to get your first visitors." /></Card>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            <Stat label="Page views" value={views.length.toLocaleString("en-GB")} icon={<Eye className="size-4" />} />
            <Stat label="Unique visitors" value={visitors.toLocaleString("en-GB")} hint="Counted per day, no cookies" icon={<Users className="size-4" />} />
            <Stat label="Button clicks" value={ctas.toLocaleString("en-GB")} icon={<MousePointerClick className="size-4" />} />
            <Stat label="Form submissions" value={forms.toLocaleString("en-GB")} hint={views.length ? `${((forms / Math.max(1, visitors)) * 100).toFixed(1)}% of visitors` : undefined} icon={<Send className="size-4" />} />
          </div>
          <Card className="mt-6 p-5">
            <p className="text-[15px] font-semibold">Page views per day</p>
            <div className="mt-5 flex h-40 items-end gap-[3px]">
              {series.map(([d, n]) => (
                <div key={d} className="group relative flex-1">
                  <div className="w-full rounded-t bg-accent/80 transition group-hover:bg-accent" style={{ height: `${Math.max(n ? 4 : 1, (n / maxDay) * 150)}px`, opacity: n ? 1 : 0.25 }} />
                  <span className="pointer-events-none absolute -top-8 left-1/2 hidden -translate-x-1/2 whitespace-nowrap rounded bg-ink px-2 py-1 text-[11px] text-on-ink group-hover:block">{d.slice(5)}: {n}</span>
                </div>
              ))}
            </div>
            <div className="mt-2 flex justify-between text-[11px] text-ink-3"><span>{series[0][0]}</span><span>Today</span></div>
          </Card>
          <div className="mt-6 grid gap-6 lg:grid-cols-3">
            <TopList title="Popular pages" rows={pages} total={views.length} empty="No page views yet" />
            <TopList title="Traffic sources" rows={refs} total={views.length} empty="No referrers yet" />
            <TopList title="Devices" rows={devices} total={views.length} empty="No data yet" />
          </div>
        </>
      )}
    </div>
  );
}
