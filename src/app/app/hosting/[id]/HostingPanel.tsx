"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState, useTransition, type ReactNode } from "react";
import { WEBSITE_LIMIT_ENABLED } from "@/lib/limits";
import {
  Activity, AlertTriangle, ArrowLeft, ArrowUpRight, Check, CheckCircle2, CloudOff, Copy, Download, ExternalLink, FileText,
  FolderOpen, Gauge, Globe, HardDrive, History, ImageIcon, Inbox, Loader2, Lock, MousePointerClick, PenLine, Plus, RefreshCw, Rocket,
  RotateCcw, Server, Settings2, ShieldCheck, Trash2, Upload, X, Zap,
} from "lucide-react";
import { cn, timeAgo, formatDateTime } from "@/lib/utils";
import { dnsRecordsFor, formatBytes } from "@/lib/hosting";
import { createClient } from "@/lib/supabase/client";
import { addDomain, deleteSite, publishSite, removeDomain, renameSite, restoreVersion, unpublishSite } from "@/app/actions/sites";
import { changeSlug, checkDomainDns, checkHealth, deleteSiteFile, getBackup, listSiteFiles, type DnsRecordCheck, type HealthRow, type SiteFile } from "@/app/actions/hosting";

type Tab = "overview" | "domains" | "files" | "backups" | "settings";

export type HostingData = {
  site: { id: string; workspaceId: string; name: string; slug: string; status: string; publishedAt: string | null; updatedAt: string; createdAt: string };
  origin: string;
  pages: { id: string; slug: string; title: string; sections: number; live: boolean }[];
  unpublishedChanges: boolean;
  domains: { id: string; hostname: string; status: string; verification_token: string; last_checked_at: string | null; created_at: string }[];
  versions: { id: string; kind: string; label: string | null; created_at: string }[];
  stats: { views: number; prevViews: number; leads: number };
  quality: { score: number; passed: number; total: number; todos: { label: string; detail: string; group: string }[] };
  hasContact: boolean;
  plan: { name: string; customDomains: boolean; maxWebsites: number };
  canEdit: boolean;
  canManage: boolean;
  tab: Tab;
};

const TABS: { key: Tab; label: string; icon: typeof Gauge }[] = [
  { key: "overview", label: "Overview", icon: Gauge },
  { key: "domains", label: "Domains", icon: Globe },
  { key: "files", label: "Files", icon: FolderOpen },
  { key: "backups", label: "Backups", icon: History },
  { key: "settings", label: "Settings", icon: Settings2 },
];

// ---------------------------------------------------------------- small pieces

function useCopy() {
  const [copied, setCopied] = useState<string | null>(null);
  const copy = async (text: string) => {
    try { await navigator.clipboard.writeText(text); setCopied(text); setTimeout(() => setCopied((c) => (c === text ? null : c)), 1600); } catch { setCopied(null); }
  };
  return { copied, copy };
}

function CopyButton({ text, label = "Copy", className }: { text: string; label?: string; className?: string }) {
  const { copied, copy } = useCopy();
  return (
    <button type="button" onClick={() => copy(text)} className={cn("inline-flex h-8 shrink-0 items-center gap-1.5 rounded-lg px-2.5 text-[12.5px] font-medium transition", className ?? "bg-soft text-ink-2 hover:bg-line")}>
      {copied === text ? <><Check className="size-3.5 text-good" />Copied</> : <><Copy className="size-3.5" />{label}</>}
    </button>
  );
}

function Panel({ title, description, action, children, className }: { title: ReactNode; description?: ReactNode; action?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={cn("rounded-[18px] bg-panel shadow-card", className)}>
      <div className="flex flex-wrap items-start justify-between gap-3 px-6 pb-1 pt-5">
        <div><h2 className="text-[16px] font-semibold tracking-[-0.01em]">{title}</h2>{description && <p className="mt-0.5 text-[13.5px] text-ink-3">{description}</p>}</div>
        {action}
      </div>
      <div className="p-6 pt-4">{children}</div>
    </section>
  );
}

function Dot({ on, pulse }: { on: boolean; pulse?: boolean }) {
  return (
    <span className="relative flex size-2.5">
      {on && pulse && <span className="absolute inline-flex size-full animate-ping rounded-full bg-good opacity-60" />}
      <span className={cn("relative inline-flex size-2.5 rounded-full", on ? "bg-good" : "bg-ink-3")} />
    </span>
  );
}

const btn = "inline-flex h-10 items-center justify-center gap-2 rounded-xl px-4 text-[13.5px] font-semibold transition disabled:opacity-50";
const btnDark = cn(btn, "bg-ink text-on-ink hover:bg-ink-hover");
const btnAccent = cn(btn, "bg-accent text-white shadow-[0_6px_18px_-6px_rgba(90,72,224,.7)] hover:bg-accent-strong");
const btnGhost = cn(btn, "border border-line-2 bg-panel text-ink hover:bg-soft");

// ---------------------------------------------------------------- main

export function HostingPanel({ data, preview }: { data: HostingData; preview: ReactNode }) {
  const router = useRouter();
  const [tab, setTabState] = useState<Tab>(data.tab);
  const [pending, start] = useTransition();
  const [error, setError] = useState("");
  const [status, setStatus] = useState(data.site.status);
  const online = status === "published";
  const liveUrl = `${data.origin}/s/${data.site.slug}`;

  const setTab = (t: Tab) => {
    setTabState(t);
    const url = new URL(window.location.href);
    if (t === "overview") url.searchParams.delete("tab"); else url.searchParams.set("tab", t);
    window.history.replaceState(null, "", url.pathname + url.search);
  };

  const goLive = () => start(async () => {
    setError("");
    const r = await publishSite(data.site.id);
    if (!r.ok) return setError(r.error);
    setStatus("published"); router.refresh();
  });
  const goOffline = () => {
    if (!confirm("Take this website offline? Visitors will see a 'not found' page until you put it back online.")) return;
    start(async () => {
      setError("");
      const r = await unpublishSite(data.site.id);
      if (!r.ok) return setError(r.error);
      setStatus("draft"); router.refresh();
    });
  };

  const trend = data.stats.prevViews ? Math.round(((data.stats.views - data.stats.prevViews) / data.stats.prevViews) * 100) : null;

  return (
    <div className="animate-fade-up">
      <Link href="/app/hosting" className="mb-4 inline-flex items-center gap-1.5 text-[13.5px] font-medium text-ink-3 hover:text-ink"><ArrowLeft className="size-4" />All hosting</Link>

      {/* ---- server hero */}
      <div className="relative overflow-hidden rounded-2xl bg-panel shadow-card">
        <div className="pointer-events-none absolute -end-24 -top-32 size-[460px] rounded-full bg-[radial-gradient(circle,rgba(130,121,210,.14),transparent_65%)]" />
        <div className={cn("pointer-events-none absolute -bottom-40 start-10 size-[380px] rounded-full", online ? "bg-[radial-gradient(circle,rgba(52,211,153,.12),transparent_65%)]" : "bg-transparent")} />
        <div className="relative grid gap-8 p-6 sm:p-9 lg:grid-cols-[1fr_400px] lg:items-center">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className={cn("inline-flex items-center gap-2 rounded-full px-3 py-1 text-[12.5px] font-semibold", online ? "bg-good-soft text-good" : "bg-soft text-ink-3")}>
                <Dot on={online} pulse />{online ? "Online · serving visitors" : "Offline · only you can see it"}
              </span>
              {online && data.unpublishedChanges && <span className="rounded-full bg-warn-soft px-3 py-1 text-[12.5px] font-semibold text-warn">Unpublished changes</span>}
            </div>
            <h1 className="mt-4 truncate text-[2rem] font-semibold leading-tight tracking-[-0.03em] sm:text-[2.5rem]">{data.site.name}</h1>
            <div className="mt-4 flex max-w-xl items-center gap-2 rounded-xl bg-soft p-1.5 ps-4 ring-1 ring-inset ring-ink/[.05]">
              <Lock className="size-3.5 shrink-0 text-good" />
              <span className="min-w-0 flex-1 truncate text-[13.5px] text-ink-2">{liveUrl.replace(/^https?:\/\//, "")}</span>
              <CopyButton text={liveUrl} className="bg-panel text-ink shadow-card hover:bg-soft" />
            </div>
            {data.domains[0] && <p className="mt-2 text-[13px] text-ink-3">Custom domain: <span className="text-ink-2">{data.domains[0].hostname}</span> · {domainStatusText(data.domains[0].status)}</p>}
            <div className="mt-6 flex flex-wrap gap-2">
              {online ? (
                <>
                  <a href={`/s/${data.site.slug}`} target="_blank" rel="noopener" className={cn(btn, "bg-ink text-on-ink hover:bg-ink-hover")}><ExternalLink className="size-4" />Visit site</a>
                  {data.unpublishedChanges && data.canEdit && <button onClick={goLive} disabled={pending} className={btnAccent}>{pending ? <Loader2 className="size-4 animate-spin" /> : <Rocket className="size-4" />}Publish changes</button>}
                </>
              ) : (
                data.canEdit && <button onClick={goLive} disabled={pending} className={cn(btn, "h-11 bg-good px-5 text-white shadow-[0_10px_30px_-10px_rgba(16,185,129,.8)] hover:brightness-110")}>{pending ? <Loader2 className="size-4 animate-spin" /> : <Rocket className="size-4" />}Put it online</button>
              )}
              <Link href={`/editor/${data.site.id}`} className={cn(btn, "bg-panel text-ink shadow-card hover:bg-soft")}><PenLine className="size-4" />Edit website</Link>
            </div>
            {error && <p className="mt-3 text-[13px] text-bad">{error}</p>}
          </div>
          <a href={online ? `/s/${data.site.slug}` : `/editor/${data.site.id}`} target={online ? "_blank" : undefined} rel="noopener" className="group block">
            <div className="overflow-hidden rounded-2xl bg-white shadow-[0_0_0_1px_rgba(9,9,11,.07),0_24px_60px_-24px_rgba(9,9,11,.3)] transition group-hover:-translate-y-1">
              <div className="flex items-center gap-1.5 border-b border-line px-3 py-2"><span className="size-2 rounded-full bg-[#ff5f57]" /><span className="size-2 rounded-full bg-[#febc2e]" /><span className="size-2 rounded-full bg-[#28c840]" /><span className="ms-2 truncate text-[11px] text-ink-3">{data.domains.find((d) => d.status === "active")?.hostname ?? `/s/${data.site.slug}`}</span></div>
              <div className={cn(!online && "opacity-60 grayscale")}>{preview}</div>
            </div>
          </a>
        </div>
        <div className="relative grid grid-cols-2 border-t border-line sm:grid-cols-4">
          {[
            { icon: MousePointerClick, label: "Visits · 30 days", value: data.stats.views.toLocaleString("en-GB"), hint: trend === null ? undefined : `${trend >= 0 ? "+" : ""}${trend}% vs previous` },
            { icon: Inbox, label: "Enquiries · 30 days", value: String(data.stats.leads) },
            { icon: FileText, label: "Pages", value: String(data.pages.length) },
            { icon: ShieldCheck, label: "Site check", value: `${data.quality.passed}/${data.quality.total}` },
          ].map((s, i) => (
            <div key={s.label} className={cn("px-6 py-4 sm:px-9", i % 2 === 1 && "border-s border-line", i >= 2 && "border-t border-line sm:border-t-0", i === 2 && "sm:border-s")}>
              <p className="flex items-center gap-1.5 text-[12px] text-ink-3"><s.icon className="size-3.5" />{s.label}</p>
              <p className="mt-1 text-[22px] font-semibold tabular-nums">{s.value}</p>
              {s.hint && <p className="text-[11.5px] text-ink-3">{s.hint}</p>}
            </div>
          ))}
        </div>
      </div>

      {/* ---- tabs */}
      <nav className="sticky top-[var(--app-top)] z-20 -mx-4 mt-6 overflow-x-auto bg-canvas/85 px-4 py-2 backdrop-blur-xl sm:mx-0 sm:px-0">
        <div className="inline-flex gap-1 rounded-2xl bg-panel shadow-card p-1">
          {TABS.map((t) => (
            <button key={t.key} onClick={() => setTab(t.key)}
              className={cn("inline-flex items-center gap-2 whitespace-nowrap rounded-xl px-4 py-2 text-[13.5px] font-medium transition", tab === t.key ? "bg-ink text-on-ink shadow-sm" : "text-ink-2 hover:bg-soft hover:text-ink")}>
              <t.icon className="size-4" />{t.label}
              {t.key === "domains" && data.domains.length > 0 && <span className={cn("rounded-full px-1.5 text-[11px]", tab === t.key ? "bg-white/20" : "bg-soft")}>{data.domains.length}</span>}
            </button>
          ))}
        </div>
      </nav>

      <div className="mt-4">
        {tab === "overview" && <Overview data={data} online={online} goLive={goLive} pending={pending} setTab={setTab} />}
        {tab === "domains" && <Domains data={data} online={online} />}
        {tab === "files" && <Files data={data} />}
        {tab === "backups" && <Backups data={data} />}
        {tab === "settings" && <SettingsTab data={data} online={online} goOffline={goOffline} pending={pending} />}
      </div>
    </div>
  );
}

function domainStatusText(s: string) {
  return s === "active" ? "Live" : s === "verified" ? "DNS verified" : s === "failed" ? "Failed" : "Waiting for DNS";
}

// ---------------------------------------------------------------- overview

function Overview({ data, online, goLive, pending, setTab }: { data: HostingData; online: boolean; goLive: () => void; pending: boolean; setTab: (t: Tab) => void }) {
  const steps = [
    { done: true, title: "Website built", text: `${data.pages.length} pages, ready to go.`, action: null },
    { done: online, title: "Put it online", text: online ? "Your free HTTPS address is live." : "One click and it's live on a free, secure address.", action: !online && data.canEdit ? <button onClick={goLive} disabled={pending} className={cn(btnAccent, "h-9")}>{pending ? <Loader2 className="size-4 animate-spin" /> : <Rocket className="size-4" />}Go live</button> : null },
    { done: data.hasContact, title: "Add your contact details", text: data.hasContact ? "Visitors can reach you directly." : "Add an email or phone number so customers can reach you.", action: !data.hasContact ? <Link href={`/editor/${data.site.id}`} className={cn(btnGhost, "h-9")}>Add details</Link> : null },
    { done: data.domains.some((d) => d.status === "verified" || d.status === "active"), title: "Connect your own domain", text: data.domains.length ? `${data.domains[0].hostname}: ${domainStatusText(data.domains[0].status).toLowerCase()}.` : data.plan.customDomains ? "Use an address like www.yourbusiness.co.uk." : `Available on paid plans (you're on ${data.plan.name}).`, action: <button onClick={() => setTab("domains")} className={cn(btnGhost, "h-9")}>{data.domains.length ? "View" : "Connect"}</button> },
    { done: data.quality.todos.length === 0, title: "Pass the site check", text: data.quality.todos.length ? `${data.quality.todos.length} thing${data.quality.todos.length === 1 ? "" : "s"} to tidy up, e.g. ${data.quality.todos[0].label.toLowerCase()}.` : "Design, photos, links and wording all check out.", action: data.quality.todos.length ? <Link href={`/editor/${data.site.id}`} className={cn(btnGhost, "h-9")}>Review</Link> : null },
  ];
  const doneCount = steps.filter((s) => s.done).length;
  return (
    <div className="grid gap-4 lg:grid-cols-[1.25fr_1fr]">
      <div className="space-y-4">
        <Panel title="Go-online checklist" description={doneCount === steps.length ? "Everything's done. Your website is fully set up." : `${doneCount} of ${steps.length} done`}
          action={<div className="flex h-2 w-28 overflow-hidden rounded-full bg-soft"><div className="h-full rounded-full bg-gradient-to-r from-accent to-good transition-all" style={{ width: `${(doneCount / steps.length) * 100}%` }} /></div>}>
          <ol className="space-y-1">
            {steps.map((s, i) => (
              <li key={s.title} className={cn("flex items-center gap-4 rounded-2xl p-3", !s.done && "bg-soft/60")}>
                {s.done
                  ? <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-good text-white"><Check className="size-4" strokeWidth={3} /></span>
                  : <span className="flex size-8 shrink-0 items-center justify-center rounded-full border-2 border-line-2 text-[13px] font-semibold text-ink-3">{i + 1}</span>}
                <div className="min-w-0 flex-1"><p className={cn("text-[14.5px] font-semibold", s.done && "text-ink-2")}>{s.title}</p><p className="text-[13px] text-ink-3">{s.text}</p></div>
                {s.action}
              </li>
            ))}
          </ol>
        </Panel>
        <HealthCheck data={data} online={online} />
      </div>
      <div className="space-y-4">
        <Panel title="Your server" description="Where this website lives. We look after it, so there's nothing to install or update.">
          <ul className="space-y-3 text-[14px]">
            {[
              { icon: Zap, t: "Fast, global delivery", d: "Pages are served from a worldwide edge network." },
              { icon: Lock, t: "HTTPS included", d: "Every Caspa Studio address is encrypted automatically." },
              { icon: History, t: "Version history", d: `${data.versions.length} saved version${data.versions.length === 1 ? "" : "s"} you can restore any time.` },
              { icon: Server, t: `${data.plan.name} plan`, d: `${WEBSITE_LIMIT_ENABLED ? `${data.plan.maxWebsites} website${data.plan.maxWebsites === 1 ? "" : "s"}` : "No website limit for now"} · ${data.plan.customDomains ? "custom domains included" : "free Caspa Studio address"}` },
            ].map((x) => (
              <li key={x.t} className="flex gap-3"><span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-accent-soft text-accent"><x.icon className="size-4" /></span><span><span className="block font-semibold">{x.t}</span><span className="block text-[13px] text-ink-3">{x.d}</span></span></li>
            ))}
          </ul>
          {!data.plan.customDomains && <Link href="/app/billing" className="mt-4 flex items-center justify-between rounded-2xl bg-gradient-to-r from-accent to-[#8478ea] p-4 text-white"><span><span className="block text-[14px] font-semibold">Use your own domain</span><span className="block text-[12.5px] text-white/75">Upgrade to connect www.yourbusiness.co.uk</span></span><ArrowUpRight className="size-5" /></Link>}
        </Panel>
        <Panel title="Recent activity" action={data.versions.length > 0 ? <button onClick={() => setTab("backups")} className="text-[13px] font-medium text-accent hover:underline">See all</button> : undefined}>
          {data.versions.length === 0 ? <p className="text-[13.5px] text-ink-3">Nothing yet.</p> : (
            <ul className="relative space-y-4 before:absolute before:bottom-2 before:start-[7px] before:top-2 before:w-px before:bg-line">
              {data.versions.slice(0, 6).map((v) => (
                <li key={v.id} className="relative flex gap-3 ps-6">
                  <span className={cn("absolute start-0 top-1 size-[15px] rounded-full border-[3px] border-panel", v.kind === "publish" ? "bg-good" : v.kind === "ai" || v.kind === "generate" ? "bg-accent" : "bg-line-2")} />
                  <div className="min-w-0"><p className="truncate text-[13.5px] font-medium">{versionLabel(v)}</p><p className="text-[12px] text-ink-3">{timeAgo(v.created_at)}</p></div>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>
    </div>
  );
}

function versionLabel(v: { kind: string; label: string | null }) {
  if (v.label) return v.label;
  return { save: "Saved changes", publish: "Published", ai: "AI changes", restore: "Restored a backup", generate: "Website created" }[v.kind] ?? v.kind;
}

function HealthCheck({ data, online }: { data: HostingData; online: boolean }) {
  const [rows, setRows] = useState<HealthRow[] | null>(null);
  const [meta, setMeta] = useState<{ https: boolean; checkedAt: string } | null>(null);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const run = useCallback(async () => {
    setBusy(true); setErr("");
    const r = await checkHealth(data.site.id);
    setBusy(false);
    if (!r.ok) { setErr(r.error); setRows(null); return; }
    setRows(r.rows); setMeta({ https: r.https, checkedAt: r.checkedAt });
  }, [data.site.id]);
  const ran = useRef(false);
  useEffect(() => { if (online && !ran.current) { ran.current = true; const t = setTimeout(run, 0); return () => clearTimeout(t); } }, [online, run]);

  const allOk = rows?.every((r) => r.ok);
  const avg = rows?.length ? Math.round(rows.reduce((a, r) => a + r.ms, 0) / rows.length) : 0;
  return (
    <Panel title={<span className="inline-flex items-center gap-2"><Activity className="size-4 text-accent" />Live health check</span>}
      description={online ? "We load every page of your live site, just like a visitor would." : "Available once your website is online."}
      action={online ? <button onClick={run} disabled={busy} className={cn(btnGhost, "h-9")}>{busy ? <Loader2 className="size-4 animate-spin" /> : <RefreshCw className="size-4" />}{busy ? "Checking…" : "Run again"}</button> : undefined}>
      {!online ? (
        <div className="flex items-center gap-3 rounded-2xl bg-soft p-4 text-[13.5px] text-ink-2"><CloudOff className="size-5 text-ink-3" />Your website is offline, so there&apos;s nothing to check yet.</div>
      ) : err ? (
        <p className="rounded-2xl bg-bad-soft p-4 text-[13.5px] text-bad">{err}</p>
      ) : !rows ? (
        <div className="space-y-2">{data.pages.slice(0, 4).map((p) => <div key={p.id} className="h-11 rounded-xl shimmer" />)}</div>
      ) : (
        <>
          <div className={cn("mb-4 flex items-center gap-3 rounded-2xl p-4", allOk ? "bg-good-soft text-good" : "bg-warn-soft text-warn")}>
            {allOk ? <CheckCircle2 className="size-6" /> : <AlertTriangle className="size-6" />}
            <div className="text-[13.5px]"><p className="font-semibold">{allOk ? `All ${rows.length} pages are up` : `${rows.filter((r) => !r.ok).length} page(s) need attention`}</p>
              <p className="opacity-80">Average response {avg} ms{meta?.https ? " · HTTPS secured" : ""} · checked {meta ? timeAgo(meta.checkedAt) : ""}</p></div>
          </div>
          <ul className="divide-y divide-line rounded-2xl border border-line">
            {rows.map((r) => (
              <li key={r.path} className="flex items-center gap-3 px-4 py-2.5 text-[13.5px]">
                <span className={cn("size-2 shrink-0 rounded-full", r.ok ? "bg-good" : "bg-bad")} />
                <span className="w-28 shrink-0 truncate font-medium">{r.title}</span>
                <span className="min-w-0 flex-1 truncate text-ink-3">{r.path.replace(`/s/${data.site.slug}`, "") || "/"}</span>
                <span className={cn("rounded-md px-1.5 py-0.5 text-[11.5px] font-semibold tabular-nums", r.ok ? "bg-good-soft text-good" : "bg-bad-soft text-bad")}>{r.status || "ERR"}</span>
                <span className="hidden w-16 text-end tabular-nums text-ink-3 sm:block">{r.ms} ms</span>
                <span className="hidden w-16 text-end tabular-nums text-ink-3 sm:block">{r.kb} KB</span>
              </li>
            ))}
          </ul>
        </>
      )}
    </Panel>
  );
}

// ---------------------------------------------------------------- domains

function Domains({ data, online }: { data: HostingData; online: boolean }) {
  const router = useRouter();
  const [host, setHost] = useState("");
  const [err, setErr] = useState("");
  const [pending, start] = useTransition();
  const liveUrl = `${data.origin}/s/${data.site.slug}`;
  return (
    <div className="grid gap-4 lg:grid-cols-[1.4fr_1fr]">
      <div className="space-y-4">
        <Panel title="Free Caspa Studio address" description="Always on, always secure. Share it anywhere.">
          <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-line p-4">
            <span className="flex size-10 items-center justify-center rounded-xl bg-good-soft text-good"><Lock className="size-4" /></span>
            <div className="min-w-0 flex-1"><p className="truncate font-semibold">{liveUrl.replace(/^https?:\/\//, "")}</p><p className="text-[13px] text-ink-3">{online ? "Live with HTTPS" : "Goes live when you put the website online"}</p></div>
            <CopyButton text={liveUrl} />
            {online && <a href={`/s/${data.site.slug}`} target="_blank" rel="noopener" className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-soft px-2.5 text-[12.5px] font-medium text-ink-2 hover:bg-line"><ExternalLink className="size-3.5" />Open</a>}
          </div>
        </Panel>

        {data.domains.map((d) => <DomainCard key={d.id} d={d} canManage={data.canManage} />)}

        <Panel title={data.domains.length ? "Connect another domain" : "Connect your own domain"} description="Already own a domain? Point it here in three steps. Don't have one yet? Buy one from any registrar (for example 123-reg, GoDaddy, Namecheap or Cloudflare), then come back.">
          {!data.plan.customDomains ? (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-soft p-4 text-[13.5px]"><span>Custom domains aren&apos;t included in the {data.plan.name} plan.</span><Link href="/app/billing" className={cn(btnAccent, "h-9")}>Upgrade</Link></div>
          ) : !data.canManage ? (
            <p className="text-[13.5px] text-ink-3">Ask a workspace owner or admin to connect a domain.</p>
          ) : (
            <form className="flex flex-col gap-2 sm:flex-row" onSubmit={(e) => { e.preventDefault(); start(async () => { const r = await addDomain(data.site.id, host); if (!r.ok) setErr(r.error); else { setHost(""); setErr(""); router.refresh(); } }); }}>
              <div className="flex h-11 flex-1 items-center gap-2 rounded-xl border border-line-2 bg-panel px-3 focus-within:border-accent focus-within:ring-4 focus-within:ring-accent/10">
                <Globe className="size-4 text-ink-3" />
                <input value={host} onChange={(e) => setHost(e.target.value)} placeholder="www.yourbusiness.co.uk" className="h-full flex-1 bg-transparent text-[14px] outline-none" aria-label="Domain name" />
              </div>
              <button disabled={pending || host.trim().length < 4} className={cn(btnDark, "h-11")}>{pending ? <Loader2 className="size-4 animate-spin" /> : <Plus className="size-4" />}Connect</button>
            </form>
          )}
          {err && <p className="mt-2 text-[13px] text-bad">{err}</p>}
        </Panel>
      </div>
      <div className="space-y-4">
        <Panel title="How it works">
          <ol className="space-y-4">
            {[
              { t: "Add your domain", d: "Type it in on the left. We'll show you exactly what to change." },
              { t: "Update your DNS", d: "Log in where you bought the domain, open its DNS settings and add the records we give you. Copy and paste, nothing else." },
              { t: "We check it for you", d: "Press \"Check DNS\". Changes can take from a few minutes to 48 hours to spread across the internet." },
            ].map((s, i) => (
              <li key={s.t} className="flex gap-3"><span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-accent text-[13px] font-semibold text-white">{i + 1}</span><span><span className="block text-[14px] font-semibold">{s.t}</span><span className="block text-[13px] leading-relaxed text-ink-3">{s.d}</span></span></li>
            ))}
          </ol>
        </Panel>
        <div className="rounded-[18px] border border-warn/30 bg-warn-soft p-5 text-[13px] leading-relaxed text-warn">
          <p className="flex items-center gap-2 font-semibold"><AlertTriangle className="size-4" />Final step not switched on yet</p>
          <p className="mt-1.5">We can check that your DNS is set up correctly. Serving your site on your own domain (with its own SSL certificate) also needs the platform owner to connect Caspa Studio&apos;s hosting account. Until then, a domain shows &ldquo;DNS verified&rdquo; at most, and your free Caspa Studio address is the live one.</p>
        </div>
      </div>
    </div>
  );
}

function DomainCard({ d, canManage }: { d: HostingData["domains"][number]; canManage: boolean }) {
  const router = useRouter();
  const [checks, setChecks] = useState<DnsRecordCheck[] | null>(null);
  const [status, setStatus] = useState(d.status);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [removing, startRemove] = useTransition();
  const records = dnsRecordsFor(d.hostname, d.verification_token);
  const check = async () => {
    setBusy(true); setNote("");
    const r = await checkDomainDns(d.id);
    setBusy(false);
    if (!r.ok) { setNote(r.error); return; }
    setChecks(r.records); setStatus(r.status); if (r.error) setNote(r.error);
  };
  const tone = status === "active" ? "bg-good-soft text-good" : status === "verified" ? "bg-accent-soft text-accent-ink" : "bg-warn-soft text-warn";
  return (
    <section className="rounded-[18px] bg-panel shadow-card p-6">
      <div className="flex flex-wrap items-center gap-3">
        <span className="flex size-10 items-center justify-center rounded-xl bg-soft"><Globe className="size-4" /></span>
        <div className="min-w-0 flex-1"><p className="truncate text-[16px] font-semibold">{d.hostname}</p><p className="text-[12.5px] text-ink-3">Added {timeAgo(d.created_at)}{d.last_checked_at ? ` · last checked ${timeAgo(d.last_checked_at)}` : ""}</p></div>
        <span className={cn("rounded-full px-2.5 py-1 text-[12px] font-semibold", tone)}>{domainStatusText(status)}</span>
      </div>
      <p className="mt-5 text-[13px] font-medium text-ink-2">Add these records at your domain provider:</p>
      <div className="mt-2 overflow-hidden rounded-2xl border border-line">
        <div className="hidden grid-cols-[80px_1fr_1.6fr_auto] gap-3 bg-soft px-4 py-2 text-[11.5px] font-semibold uppercase tracking-wider text-ink-3 sm:grid"><span>Type</span><span>Name / Host</span><span>Value / Points to</span><span className="w-16" /></div>
        {records.map((rec) => {
          const c = checks?.find((x) => x.type === rec.type);
          return (
            <div key={rec.type} className="grid gap-1 border-t border-line px-4 py-3 text-[13px] first:border-t-0 sm:grid-cols-[80px_1fr_1.6fr_auto] sm:items-center sm:gap-3 sm:first:border-t">
              <span className="font-mono font-semibold">{rec.type}</span>
              <span className="flex items-center gap-2 font-mono text-ink-2"><span className="truncate">{rec.name}</span><CopyButton text={rec.name} label="" className="h-7 bg-soft px-1.5 text-ink-3 hover:bg-line" /></span>
              <span className="flex min-w-0 items-center gap-2 font-mono text-ink-2"><span className="truncate">{rec.value}</span><CopyButton text={rec.value} label="" className="h-7 bg-soft px-1.5 text-ink-3 hover:bg-line" /></span>
              <span className="w-16 text-[12px] font-semibold sm:text-end">
                {c ? (c.ok ? <span className="inline-flex items-center gap-1 text-good"><Check className="size-3.5" />Found</span> : <span className="inline-flex items-center gap-1 text-bad"><X className="size-3.5" />Missing</span>) : <span className="text-ink-3">Not checked</span>}
              </span>
              {c && !c.ok && c.found.length > 0 && <span className="text-[12px] text-ink-3 sm:col-span-4">Currently points to: <span className="font-mono">{c.found.join(", ")}</span></span>}
            </div>
          );
        })}
      </div>
      {note && <p className="mt-3 text-[13px] text-warn">{note}</p>}
      {checks && checks.every((c) => c.ok) && <p className="mt-3 flex items-center gap-2 text-[13px] font-medium text-good"><CheckCircle2 className="size-4" />DNS is set up correctly.</p>}
      {canManage && (
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <button onClick={check} disabled={busy} className={btnDark}>{busy ? <Loader2 className="size-4 animate-spin" /> : <RefreshCw className="size-4" />}{busy ? "Checking DNS…" : "Check DNS"}</button>
          <button disabled={removing} onClick={() => { if (confirm(`Disconnect ${d.hostname}?`)) startRemove(async () => { await removeDomain(d.id); router.refresh(); }); }} className={cn(btn, "text-ink-3 hover:bg-bad-soft hover:text-bad")}><Trash2 className="size-4" />Disconnect</button>
        </div>
      )}
    </section>
  );
}

// ---------------------------------------------------------------- files

function Files({ data }: { data: HostingData }) {
  const [files, setFiles] = useState<SiteFile[] | null>(null);
  const [err, setErr] = useState("");
  const [uploading, setUploading] = useState(0);
  const [drag, setDrag] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const load = useCallback(async () => {
    const r = await listSiteFiles(data.site.id);
    if (r.ok) setFiles(r.files); else setErr(r.error);
  }, [data.site.id]);
  useEffect(() => { const t = setTimeout(load, 0); return () => clearTimeout(t); }, [load]);

  const upload = async (list: FileList | null) => {
    if (!list?.length) return;
    setErr("");
    const supabase = createClient();
    const items = [...list];
    setUploading(items.length);
    for (const file of items) {
      if (!/^image\/(png|jpeg|webp|gif|avif)$/.test(file.type)) { setErr(`${file.name}: use PNG, JPG, WebP, GIF or AVIF.`); continue; }
      if (file.size > 5 * 1024 * 1024) { setErr(`${file.name} is over 5 MB.`); continue; }
      const ext = file.type.split("/")[1].replace("jpeg", "jpg");
      const path = `${data.site.workspaceId}/${data.site.id}/${crypto.randomUUID()}.${ext}`;
      const { error } = await supabase.storage.from("site-assets").upload(path, file, { contentType: file.type, cacheControl: "31536000" });
      if (error) setErr(error.message);
      setUploading((n) => n - 1);
    }
    setUploading(0);
    load();
  };
  const remove = async (f: SiteFile) => {
    if (!confirm(f.inUse ? `${f.name} is used on your website. Deleting it will leave an empty image there. Delete anyway?` : `Delete ${f.name}?`)) return;
    const r = await deleteSiteFile(data.site.id, f.name);
    if (!r.ok) setErr(r.error); else setFiles((fs) => fs?.filter((x) => x.name !== f.name) ?? null);
  };
  const total = files?.reduce((a, f) => a + f.size, 0) ?? 0;

  return (
    <div className="grid gap-4 lg:grid-cols-[1fr_1.5fr]">
      <Panel title="Pages" description="Every page on your website. Open one to edit it.">
        <ul className="divide-y divide-line rounded-2xl border border-line">
          {data.pages.map((p) => (
            <li key={p.id} className="flex items-center gap-3 px-4 py-3">
              <span className="flex size-9 items-center justify-center rounded-xl bg-soft"><FileText className="size-4 text-ink-2" /></span>
              <div className="min-w-0 flex-1"><p className="truncate text-[14px] font-semibold">{p.title}</p><p className="truncate font-mono text-[12px] text-ink-3">/{p.slug} · {p.sections} section{p.sections === 1 ? "" : "s"}</p></div>
              {!p.live && <span className="rounded-full bg-warn-soft px-2 py-0.5 text-[11px] font-semibold text-warn">Not live</span>}
              <Link href={`/editor/${data.site.id}`} className="rounded-lg px-2.5 py-1.5 text-[12.5px] font-medium text-accent hover:bg-accent-soft">Edit</Link>
            </li>
          ))}
        </ul>
      </Panel>
      <Panel title="Media" description={files ? `${files.length} file${files.length === 1 ? "" : "s"} · ${formatBytes(total)} used · up to 5 MB each` : "Images you've uploaded for this website."}
        action={data.canEdit ? <button onClick={() => inputRef.current?.click()} disabled={uploading > 0} className={cn(btnDark, "h-9")}>{uploading ? <Loader2 className="size-4 animate-spin" /> : <Upload className="size-4" />}{uploading ? `Uploading ${uploading}…` : "Upload"}</button> : undefined}>
        <input ref={inputRef} type="file" accept="image/png,image/jpeg,image/webp,image/gif,image/avif" multiple hidden onChange={(e) => { upload(e.target.files); e.target.value = ""; }} />
        {err && <p className="mb-3 rounded-xl bg-bad-soft px-3 py-2 text-[13px] text-bad">{err}</p>}
        {!files ? (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">{[0, 1, 2].map((i) => <div key={i} className="aspect-[4/3] rounded-2xl shimmer" />)}</div>
        ) : (
          <div onDragOver={(e) => { e.preventDefault(); if (data.canEdit) setDrag(true); }} onDragLeave={() => setDrag(false)} onDrop={(e) => { e.preventDefault(); setDrag(false); if (data.canEdit) upload(e.dataTransfer.files); }}
            className={cn("rounded-2xl transition", drag && "bg-accent-soft ring-2 ring-accent")}>
            {files.length === 0 ? (
              <button disabled={!data.canEdit} onClick={() => inputRef.current?.click()} className="flex w-full flex-col items-center gap-2 rounded-2xl border border-dashed border-line-2 px-6 py-12 text-center text-ink-3 hover:border-accent/50 hover:text-accent">
                <ImageIcon className="size-7" /><span className="text-[14px] font-semibold">Drop images here or click to upload</span>
                <span className="text-[12.5px]">Your logo, team photos, product shots… Then use them anywhere in the editor.</span>
              </button>
            ) : (
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                {files.map((f) => (
                  <div key={f.name} className="group overflow-hidden rounded-2xl border border-line">
                    <div className="relative aspect-[4/3] bg-soft">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={f.url} alt={f.name} loading="lazy" className="size-full object-cover" />
                      <span className={cn("absolute start-2 top-2 rounded-full px-2 py-0.5 text-[11px] font-semibold", f.inUse ? "bg-good text-white" : "bg-white/90 text-ink-2")}>{f.inUse ? "In use" : "Not used"}</span>
                    </div>
                    <div className="flex items-center gap-1 p-2">
                      <div className="min-w-0 flex-1 px-1"><p className="truncate text-[12px] font-medium">{f.name}</p><p className="text-[11px] text-ink-3">{formatBytes(f.size)}{f.createdAt ? ` · ${timeAgo(f.createdAt)}` : ""}</p></div>
                      <CopyButton text={f.url} label="" className="h-7 px-1.5 text-ink-3 hover:bg-soft" />
                      {data.canEdit && <button onClick={() => remove(f)} className="inline-flex h-7 items-center rounded-lg px-1.5 text-ink-3 hover:bg-bad-soft hover:text-bad" aria-label={`Delete ${f.name}`}><Trash2 className="size-3.5" /></button>}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
        <p className="mt-4 flex items-center gap-2 text-[12.5px] text-ink-3"><HardDrive className="size-3.5" />Stock photos chosen by Caspa Studio aren&apos;t stored here. They&apos;re served by Unsplash and don&apos;t count towards your storage.</p>
      </Panel>
    </div>
  );
}

// ---------------------------------------------------------------- backups

function download(name: string, doc: unknown) {
  const blob = new Blob([JSON.stringify(doc, null, 2)], { type: "application/json" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob); a.download = name; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

function Backups({ data }: { data: HostingData }) {
  const router = useRouter();
  const [busy, setBusy] = useState<string | null>(null);
  const [msg, setMsg] = useState<{ tone: "good" | "bad"; text: string } | null>(null);
  const slug = data.site.slug;
  const dl = async (versionId?: string) => {
    setBusy("dl" + (versionId ?? "")); setMsg(null);
    const r = await getBackup(data.site.id, versionId);
    setBusy(null);
    if (!r.ok) return setMsg({ tone: "bad", text: r.error });
    download(`${slug}-backup-${r.createdAt.slice(0, 10)}.json`, r.doc);
  };
  const restore = async (v: HostingData["versions"][number]) => {
    if (!confirm(`Restore the version from ${formatDateTime(v.created_at)}? It replaces your current draft (your live site doesn't change until you publish). Your current draft stays in this list.`)) return;
    setBusy("r" + v.id); setMsg(null);
    const r = await restoreVersion(data.site.id, v.id);
    setBusy(null);
    if (!r.ok) return setMsg({ tone: "bad", text: r.error });
    setMsg({ tone: "good", text: "Restored. Open the editor to review it, then publish when you're ready." });
    router.refresh();
  };
  return (
    <Panel title="Backups & version history" description="Every save, AI change and publish is kept automatically. Restore any of them, or download a copy to keep."
      action={<button onClick={() => dl()} disabled={!!busy} className={cn(btnDark, "h-9")}>{busy === "dl" ? <Loader2 className="size-4 animate-spin" /> : <Download className="size-4" />}Download current site</button>}>
      {msg && <div className={cn("mb-4 flex items-center justify-between gap-3 rounded-2xl p-4 text-[13.5px]", msg.tone === "good" ? "bg-good-soft text-good" : "bg-bad-soft text-bad")}><span>{msg.text}</span>{msg.tone === "good" && <Link href={`/editor/${data.site.id}`} className="font-semibold underline">Open editor</Link>}</div>}
      {data.versions.length === 0 ? <p className="text-[13.5px] text-ink-3">No versions saved yet.</p> : (
        <ul className="divide-y divide-line rounded-2xl border border-line">
          {data.versions.map((v, i) => (
            <li key={v.id} className="flex flex-wrap items-center gap-3 px-4 py-3">
              <span className={cn("flex size-9 items-center justify-center rounded-xl", v.kind === "publish" ? "bg-good-soft text-good" : v.kind === "ai" || v.kind === "generate" ? "bg-accent-soft text-accent" : "bg-soft text-ink-2")}>
                {v.kind === "publish" ? <Rocket className="size-4" /> : v.kind === "restore" ? <RotateCcw className="size-4" /> : v.kind === "ai" || v.kind === "generate" ? <Zap className="size-4" /> : <History className="size-4" />}
              </span>
              <div className="min-w-0 flex-1"><p className="truncate text-[14px] font-medium">{versionLabel(v)}{i === 0 && <span className="ms-2 rounded-full bg-soft px-2 py-0.5 text-[11px] font-semibold text-ink-3">Latest</span>}</p><p className="text-[12.5px] text-ink-3">{formatDateTime(v.created_at)} · {timeAgo(v.created_at)}</p></div>
              <button onClick={() => dl(v.id)} disabled={!!busy} className="inline-flex h-8 items-center gap-1.5 rounded-lg px-2.5 text-[12.5px] font-medium text-ink-2 hover:bg-soft">{busy === "dl" + v.id ? <Loader2 className="size-3.5 animate-spin" /> : <Download className="size-3.5" />}Download</button>
              {data.canEdit && <button onClick={() => restore(v)} disabled={!!busy} className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-soft px-2.5 text-[12.5px] font-medium hover:bg-line">{busy === "r" + v.id ? <Loader2 className="size-3.5 animate-spin" /> : <RotateCcw className="size-3.5" />}Restore</button>}
            </li>
          ))}
        </ul>
      )}
    </Panel>
  );
}

// ---------------------------------------------------------------- settings

function SettingsTab({ data, online, goOffline, pending }: { data: HostingData; online: boolean; goOffline: () => void; pending: boolean }) {
  const router = useRouter();
  const [name, setName] = useState(data.site.name);
  const [slug, setSlug] = useState(data.site.slug);
  const [msg, setMsg] = useState<{ key: string; tone: "good" | "bad"; text: string } | null>(null);
  const [busy, start] = useTransition();
  const [confirmName, setConfirmName] = useState("");
  const field = "h-11 w-full rounded-xl border border-line-2 bg-panel px-3 text-[14px] outline-none focus:border-accent focus:ring-4 focus:ring-accent/10";
  const say = (key: string, r: { ok: boolean; error?: string }, ok: string) => setMsg(r.ok ? { key, tone: "good", text: ok } : { key, tone: "bad", text: r.error ?? "Something went wrong" });
  const msgFor = (k: string) => msg?.key === k ? <p className={cn("mt-2 text-[13px]", msg.tone === "good" ? "text-good" : "text-bad")}>{msg.text}</p> : null;

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Panel title="Website name" description="Shown in your dashboard. It doesn't change the name on the site itself.">
        <form onSubmit={(e) => { e.preventDefault(); start(async () => { const r = await renameSite(data.site.id, name); say("name", r as { ok: boolean; error?: string }, "Saved."); if (r.ok) router.refresh(); }); }} className="flex gap-2">
          <input value={name} onChange={(e) => setName(e.target.value)} className={field} disabled={!data.canEdit} aria-label="Website name" />
          <button disabled={busy || !data.canEdit || name.trim() === data.site.name} className={btnDark}>Save</button>
        </form>
        {msgFor("name")}
      </Panel>
      <Panel title="Free web address" description="Changing it breaks any links you've already shared.">
        <form onSubmit={(e) => { e.preventDefault(); start(async () => { const r = await changeSlug(data.site.id, slug); say("slug", r as { ok: boolean; error?: string }, "Address updated."); if (r.ok) router.refresh(); }); }}>
          <div className="flex gap-2">
            <div className="flex h-11 min-w-0 flex-1 items-center rounded-xl border border-line-2 bg-panel ps-3 focus-within:border-accent focus-within:ring-4 focus-within:ring-accent/10">
              <span className="shrink-0 text-[13px] text-ink-3">/s/</span>
              <input value={slug} onChange={(e) => setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ""))} className="h-full min-w-0 flex-1 bg-transparent px-1 text-[14px] outline-none" disabled={!data.canEdit} aria-label="Web address" maxLength={48} />
            </div>
            <button disabled={busy || !data.canEdit || slug === data.site.slug} className={btnDark}>Save</button>
          </div>
        </form>
        <p className="mt-2 truncate text-[12.5px] text-ink-3">{data.origin.replace(/^https?:\/\//, "")}/s/{slug || "…"}</p>
        {msgFor("slug")}
      </Panel>
      <Panel title="Server details" description="For reference." className="lg:col-span-2">
        <dl className="grid gap-x-8 gap-y-3 text-[13.5px] sm:grid-cols-2">
          {[
            ["Status", online ? "Online" : "Offline"],
            ["Created", formatDateTime(data.site.createdAt)],
            ["Last published", data.site.publishedAt ? formatDateTime(data.site.publishedAt) : "Never"],
            ["Last edited", formatDateTime(data.site.updatedAt)],
            ["Security", "HTTPS on the Caspa Studio address"],
            ["Website ID", data.site.id],
          ].map(([k, v]) => <div key={k} className="flex justify-between gap-4 border-b border-line pb-2"><dt className="text-ink-3">{k}</dt><dd className="truncate text-end font-medium">{v}</dd></div>)}
        </dl>
      </Panel>
      <section className="rounded-[18px] border border-bad/25 bg-panel p-6 lg:col-span-2">
        <h2 className="text-[16px] font-semibold text-bad">Danger zone</h2>
        <div className="mt-4 divide-y divide-line">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-4">
            <div><p className="text-[14px] font-semibold">Take website offline</p><p className="text-[13px] text-ink-3">Visitors see a &lsquo;not found&rsquo; page. Your work is kept and you can go live again any time.</p></div>
            <button onClick={goOffline} disabled={!online || pending || !data.canEdit} className={cn(btnGhost, "text-bad")}><CloudOff className="size-4" />{online ? "Take offline" : "Already offline"}</button>
          </div>
          {data.canManage && (
            <div className="pt-4">
              <p className="text-[14px] font-semibold">Delete website</p>
              <p className="text-[13px] text-ink-3">Permanently deletes the website, its pages, backups, enquiries and domains. This can&apos;t be undone. Type <span className="font-semibold text-ink">{data.site.name}</span> to confirm.</p>
              <div className="mt-3 flex flex-wrap gap-2">
                <input value={confirmName} onChange={(e) => setConfirmName(e.target.value)} placeholder={data.site.name} className={cn(field, "max-w-xs")} aria-label="Type the website name to confirm" />
                <button disabled={confirmName !== data.site.name || busy} onClick={() => start(async () => { const r = await deleteSite(data.site.id); if (!r.ok) say("del", r as { ok: boolean; error?: string }, ""); else router.push("/app/hosting"); })}
                  className={cn(btn, "bg-bad text-white hover:brightness-110")}><Trash2 className="size-4" />Delete forever</button>
              </div>
              {msgFor("del")}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
