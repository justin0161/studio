import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Globe, Lock, Server, Sparkles, Zap } from "lucide-react";
import { ButtonLink, Card, EmptyState } from "@/components/ui";
import { Thumbnail } from "@/components/site/Thumbnail";
import { SiteRenderer } from "@/components/site/SiteRenderer";
import { getContext } from "@/lib/data";
import { createClient } from "@/lib/supabase/server";
import { normalizeDoc } from "@/lib/site/schema";
import { daysAgo, timeAgo } from "@/lib/utils";

export const metadata: Metadata = { title: "Hosting" };

export default async function HostingPage() {
  const ctx = await getContext();
  const supabase = await createClient();
  const [{ data: sites }, { data: domains }] = await Promise.all([
    supabase.from("sites").select("id,name,slug,status,draft,published,published_at,updated_at").eq("workspace_id", ctx.workspace.id).neq("status", "archived").order("updated_at", { ascending: false }),
    supabase.from("domains").select("site_id,hostname,status").eq("workspace_id", ctx.workspace.id),
  ]);
  const since = daysAgo(30).toISOString();
  const views = await Promise.all((sites ?? []).map((s) =>
    supabase.from("page_views").select("id", { count: "exact", head: true }).eq("site_id", s.id).eq("event", "pageview").gte("created_at", since).then((r) => r.count ?? 0)));
  const live = (sites ?? []).filter((s) => s.status === "published").length;

  return (
    <div className="animate-fade-up">
      <div className="relative mb-8 overflow-hidden rounded-[28px] bg-[#14120e] px-6 py-9 text-white sm:px-10 sm:py-11">
        <div className="pointer-events-none absolute -right-20 -top-24 size-[420px] rounded-full bg-[radial-gradient(circle,rgba(108,92,240,.55),transparent_65%)]" />
        <div className="pointer-events-none absolute -bottom-32 left-1/3 size-[360px] rounded-full bg-[radial-gradient(circle,rgba(125,211,252,.25),transparent_65%)]" />
        <div className="relative max-w-2xl">
          <p className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-[12.5px] font-medium text-white/80"><Server className="size-3.5" />Hosting</p>
          <h1 className="mt-4 text-[2.1rem] font-semibold leading-[1.1] tracking-[-0.03em] sm:text-[2.6rem]">Your websites, online and looked after</h1>
          <p className="mt-3 text-[15.5px] leading-relaxed text-white/70">Put a site online, connect your own domain, manage its files and backups, and check it&apos;s healthy. All in one place, with nothing technical to set up.</p>
          <div className="mt-6 flex flex-wrap gap-2 text-[13px]">
            {[{ icon: Zap, t: "Fast global hosting" }, { icon: Lock, t: "HTTPS on every address" }, { icon: Globe, t: `${live} of ${(sites ?? []).length} site${(sites ?? []).length === 1 ? "" : "s"} online` }].map((x) => (
              <span key={x.t} className="inline-flex items-center gap-1.5 rounded-full border border-white/15 px-3 py-1.5 text-white/85"><x.icon className="size-3.5" />{x.t}</span>
            ))}
          </div>
        </div>
      </div>

      {(sites ?? []).length === 0 ? (
        <Card><EmptyState icon={<Globe className="size-5" />} title="Nothing to host yet" description="Create a website first. It gets its own hosting the moment you make it." action={<ButtonLink href="/app/create">Create a website</ButtonLink>} /></Card>
      ) : (
        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {(sites ?? []).map((s, i) => {
            const doc = normalizeDoc(s.published ?? s.draft);
            const online = s.status === "published";
            const siteDomains = (domains ?? []).filter((d) => d.site_id === s.id);
            return (
              <Link key={s.id} href={`/app/hosting/${s.id}`} className="group overflow-hidden rounded-[22px] border border-line bg-panel transition hover:-translate-y-0.5 hover:border-line-2 hover:shadow-[0_22px_50px_-24px_rgba(22,20,15,.35)]">
                <div className="relative border-b border-line bg-soft p-3">
                  <div className="overflow-hidden rounded-xl border border-line bg-white shadow-sm">
                    <div className="flex items-center gap-1.5 border-b border-line px-3 py-2"><span className="size-2 rounded-full bg-[#ff5f57]" /><span className="size-2 rounded-full bg-[#febc2e]" /><span className="size-2 rounded-full bg-[#28c840]" /><span className="ml-2 truncate text-[11px] text-ink-3">/s/{s.slug}</span></div>
                    <Thumbnail aspect={0.5} scroll><SiteRenderer doc={doc} page={doc.pages[0]} basePath="#" mode="thumb" /></Thumbnail>
                  </div>
                </div>
                <div className="p-5">
                  <div className="flex items-center justify-between gap-3">
                    <p className="truncate text-[16px] font-semibold">{s.name}</p>
                    <span className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-[12px] font-semibold ${online ? "bg-good-soft text-good" : "bg-soft text-ink-3"}`}>
                      <span className="relative flex size-2">{online && <span className="absolute inline-flex size-full animate-ping rounded-full bg-good opacity-60" />}<span className={`relative inline-flex size-2 rounded-full ${online ? "bg-good" : "bg-ink-3"}`} /></span>
                      {online ? "Online" : "Offline"}
                    </span>
                  </div>
                  <p className="mt-1 truncate text-[13px] text-ink-3">{siteDomains[0]?.hostname ?? `Free address · /s/${s.slug}`}</p>
                  <div className="mt-4 grid grid-cols-3 gap-2 text-center">
                    {[{ v: views[i].toLocaleString("en-GB"), l: "Visits (30d)" }, { v: doc.pages.length, l: "Pages" }, { v: siteDomains.length, l: siteDomains.length === 1 ? "Domain" : "Domains" }].map((x) => (
                      <div key={x.l} className="rounded-xl bg-soft px-2 py-2.5"><p className="text-[17px] font-semibold tabular-nums">{x.v}</p><p className="text-[11.5px] text-ink-3">{x.l}</p></div>
                    ))}
                  </div>
                  <div className="mt-4 flex items-center justify-between text-[13px]">
                    <span className="text-ink-3">{online && s.published_at ? `Published ${timeAgo(s.published_at)}` : `Edited ${timeAgo(s.updated_at)}`}</span>
                    <span className="inline-flex items-center gap-1 font-semibold text-accent">Manage<ArrowRight className="size-3.5 transition group-hover:translate-x-0.5" /></span>
                  </div>
                </div>
              </Link>
            );
          })}
          <Link href="/app/create" className="flex min-h-[260px] flex-col items-center justify-center gap-3 rounded-[22px] border-2 border-dashed border-line-2 p-6 text-center text-ink-3 transition hover:border-accent/50 hover:text-accent">
            <span className="flex size-12 items-center justify-center rounded-2xl bg-soft"><Sparkles className="size-5" /></span>
            <span className="text-[15px] font-semibold">Host another website</span>
            <span className="text-[13px]">Create one with AI in under a minute</span>
          </Link>
        </div>
      )}
    </div>
  );
}
