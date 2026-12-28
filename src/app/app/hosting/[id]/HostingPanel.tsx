"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState, useTransition, type ReactNode } from "react";
import { AlertTriangle, ArrowLeft, ArrowUpRight, Check, CheckCircle2, Cloud, CloudOff, Copy, Download, ExternalLink, FileText, FolderOpen, Gauge, Globe, Handshake, History, ImageIcon, Loader2, Lock, PartyPopper, PenLine, Plus, RefreshCw, Rocket, RotateCcw, Settings2, Trash2, Upload, X, Zap } from "lucide-react";
import { cn, timeAgo, formatDateTime } from "@/lib/utils";
import { dnsRecordsFor, formatBytes } from "@/lib/hosting";
import { createClient } from "@/lib/supabase/client";
import { addDomain, deleteSite, publishSite, removeDomain, renameSite, restoreVersion, unpublishSite } from "@/app/actions/sites";
import { PublishAddressDialog, SiteNameField, useSiteNameCheck } from "@/components/app/SiteAddress";
import { HandoverPanel, type PendingHandover } from "./HandoverPanel";
import { changeSlug, checkDomainDns, checkHealth, deleteSiteFile, getBackup, listSiteFiles, type DnsRecordCheck, type HealthRow, type SiteFile } from "@/app/actions/hosting";
import { siteHref, siteUrl } from "@/lib/domains";

type Tab = "overview" | "domains" | "files" | "backups" | "handover" | "settings";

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
  isGuest: boolean;
  handover: PendingHandover | null;
  received: boolean;
  tab: Tab;
};

const TABS: { key: Tab; label: string; icon: typeof Gauge }[] = [
  { key: "overview", label: "Overview", icon: Gauge },
  { key: "domains", label: "Domain", icon: Globe },
  { key: "files", label: "Pages & photos", icon: FolderOpen },
  { key: "backups", label: "Backups", icon: History },
  { key: "handover", label: "Hand over", icon: Handshake },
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
const btnGhost = cn(btn, "border border-line-2 bg-panel text-ink hover:bg-soft");

// ---------------------------------------------------------------- main

export function HostingPanel({ data, preview }: { data: HostingData; preview: ReactNode }) {
  const router = useRouter();
  const [tab, setTabState] = useState<Tab>(data.tab);
  const [pending, start] = useTransition();
  const [error, setError] = useState("");
  const [status, setStatus] = useState(data.site.status);
  const online = status === "published";
  const liveUrl = siteUrl(data.site.slug, data.origin);

  const setTab = (t: Tab) => {
    setTabState(t);
    const url = new URL(window.location.href);
    if (t === "overview") url.searchParams.delete("tab"); else url.searchParams.set("tab", t);
    window.history.replaceState(null, "", url.pathname + url.search);
  };

  const [pickAddress, setPickAddress] = useState(false);
  const goLive = () => { setError(""); setPickAddress(true); };
  const publishNow = async () => {
    const r = await publishSite(data.site.id);
    if (r.ok) { setPickAddress(false); setStatus("published"); router.refresh(); }
    return r;
  };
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
    <div className="mx-auto max-w-4xl animate-fade-up">
      {pickAddress && <PublishAddressDialog siteId={data.site.id} slug={data.site.slug} onClose={() => setPickAddress(false)} publish={publishNow} />}
      <Link href="/app/sites" className="mb-5 inline-flex items-center gap-1.5 text-[13.5px] font-medium text-ink-3 hover:text-ink"><ArrowLeft className="size-4" />All websites</Link>

      {data.received && (
        <div className="mb-5 flex items-start gap-3 rounded-2xl bg-good-soft p-4 text-[14px] text-good">
          <PartyPopper className="mt-0.5 size-5 shrink-0" />
          <div><p className="font-semibold">{`${data.site.name} is now yours`}</p><p className="mt-0.5 text-ink-2">It&apos;s in your account and only you can change it. Click Edit website to make changes.</p></div>
        </div>
      )}

      {/* ---- the website, in one simple card */}
      <div className="rounded-2xl bg-panel p-5 shadow-card sm:p-6">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
          <a href={online ? siteHref(data.site.slug) : `/app/edit/${data.site.id}`} target={online ? "_blank" : undefined} rel="noopener" className="block w-full shrink-0 overflow-hidden rounded-xl ring-1 ring-line sm:w-44" aria-label={online ? "Visit site" : "Edit website"}>
            <div className={cn(!online && "opacity-70 grayscale")}>{preview}</div>
          </a>
          <div className="min-w-0 flex-1">
            <h1 className="truncate text-[1.6rem] font-semibold leading-tight tracking-[-0.03em]">{data.site.name}</h1>
            <p className="mt-1.5 flex items-center gap-2 text-[14px]">
              <Dot on={online} pulse />
              <span className={online ? "font-medium text-good" : "text-ink-3"}>{online ? "Online. Anyone can visit it." : "Offline. Only you can see it."}</span>
            </p>
            <div className="mt-3 flex max-w-md items-center gap-2 rounded-xl bg-soft p-1 ps-3">
              <Lock className="size-3.5 shrink-0 text-ink-3" />
              <span className="min-w-0 flex-1 truncate text-[13px] text-ink-2">{liveUrl.replace(/^https?:\/\//, "")}</span>
              <CopyButton text={liveUrl} className="bg-panel text-ink shadow-card hover:bg-soft" />
            </div>
          </div>
          <div className="flex shrink-0 flex-wrap gap-2 sm:flex-col">
            {online
              ? <a href={siteHref(data.site.slug)} target="_blank" rel="noopener" className={btnDark}><ExternalLink className="size-4" />Visit site</a>
              : data.canEdit && <button onClick={goLive} disabled={pending} className={cn(btn, "bg-good text-white hover:brightness-110")}>{pending ? <Loader2 className="size-4 animate-spin" /> : <Rocket className="size-4" />}Put it online</button>}
            <Link href={`/app/edit/${data.site.id}`} className={btnGhost}><PenLine className="size-4" />Edit website</Link>
          </div>
        </div>
        {online && data.unpublishedChanges && data.canEdit && (
          <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-warn-soft px-4 py-3 text-[13.5px] text-warn">
            <span>You&apos;ve made changes that visitors can&apos;t see yet.</span>
            <button onClick={goLive} disabled={pending} className={cn(btnDark, "h-9")}>{pending ? <Loader2 className="size-4 animate-spin" /> : <Rocket className="size-4" />}Publish changes</button>
          </div>
        )}
        {error && <p className="mt-3 text-[13px] text-bad">{error}</p>}
      </div>

      {/* ---- tabs */}
      <nav className="sticky top-[var(--app-top)] z-20 -mx-4 mt-6 overflow-x-auto border-b border-line bg-canvas/90 px-4 backdrop-blur-xl sm:mx-0 sm:px-0">
        <div className="flex gap-1">
          {TABS.map((t) => (
            <button key={t.key} onClick={() => setTab(t.key)} aria-current={tab === t.key ? "page" : undefined}
              className={cn("-mb-px whitespace-nowrap border-b-2 px-3.5 py-3 text-[14px] font-medium transition", tab === t.key ? "border-ink text-ink" : "border-transparent text-ink-3 hover:text-ink")}>
              {t.label}
            </button>
          ))}
        </div>
      </nav>

      <div className="mt-6">
        {tab === "overview" && <Overview data={data} online={online} goLive={goLive} pending={pending} setTab={setTab} trend={trend} />}
        {tab === "domains" && <Domains data={data} online={online} />}
        {tab === "files" && <Files data={data} />}
        {tab === "backups" && <Backups data={data} />}
        {tab === "handover" && <HandoverPanel siteId={data.site.id} siteName={data.site.name} pending={data.handover} canManage={data.canManage} isGuest={data.isGuest} />}
        {tab === "settings" && <SettingsTab data={data} online={online} goOffline={goOffline} pending={pending} />}
      </div>
    </div>
  );
}

function domainStatusText(s: string) {
  return s === "active" ? "Live" : s === "verified" ? "DNS verified" : s === "failed" ? "Failed" : "Waiting for DNS";
}

// ---------------------------------------------------------------- overview

function Overview({ data, online, goLive, pending, setTab, trend }: { data: HostingData; online: boolean; goLive: () => void; pending: boolean; setTab: (t: Tab) => void; trend: number | null }) {
  const todos = data.quality.todos.length;
  const steps = [
    { done: true, title: "Website made", text: `${data.pages.length} pages, ready to go.`, action: null },
    { done: online, title: "Put it online", text: "One click and anyone can visit it, on a free, secure address.", action: data.canEdit ? <button onClick={goLive} disabled={pending} className={cn(btnDark, "h-9")}>{pending ? <Loader2 className="size-4 animate-spin" /> : <Rocket className="size-4" />}Go live</button> : null },
    { done: data.hasContact, title: "Add your contact details", text: "Add an email or phone number so customers can reach you.", action: <Link href={`/app/edit/${data.site.id}`} className={cn(btnGhost, "h-9")}>Add details</Link> },
    { done: todos === 0, title: "Tidy up a few things", text: todos === 1 ? `One small thing to fix: ${data.quality.todos[0].label.toLowerCase()}.` : todos ? `${todos} small things to fix, like: ${data.quality.todos[0].label.toLowerCase()}.` : "", action: <Link href={`/app/edit/${data.site.id}`} className={cn(btnGhost, "h-9")}>Fix</Link> },
  ];
  const left = steps.filter((s) => !s.done);
  const done = steps.filter((s) => s.done);
  return (
    <div className="space-y-5">
      <Panel title={left.length ? "What to do next" : "You're all set"} description={left.length ? `${done.length} of ${steps.length} done` : "Your website is online and ready for customers."}>
        {left.length > 0 && (
          <ol className="space-y-2">
            {left.map((s) => (
              <li key={s.title} className="flex flex-wrap items-center gap-4 rounded-xl border border-line p-4">
                <span className="size-5 shrink-0 rounded-full border-2 border-line-2" />
                <div className="min-w-0 flex-1"><p className="text-[15px] font-semibold">{s.title}</p><p className="text-[13.5px] text-ink-3">{s.text}</p></div>
                {s.action}
              </li>
            ))}
          </ol>
        )}
        <p className={cn("flex flex-wrap items-center gap-x-4 gap-y-1 text-[13.5px] text-ink-3", left.length > 0 && "mt-4")}>
          {done.map((s) => <span key={s.title} className="inline-flex items-center gap-1.5"><Check className="size-4 text-good" strokeWidth={3} />{s.title}</span>)}
        </p>
      </Panel>

      <div className="grid grid-cols-3 gap-3">
        {[
          { label: "Visits", sub: "last 30 days", value: data.stats.views.toLocaleString("en-GB"), hint: trend === null ? "" : `${trend >= 0 ? `+${trend}` : trend}% on the month before` },
          { label: "Enquiries", sub: "last 30 days", value: String(data.stats.leads), hint: "" },
          { label: "Pages", sub: "on your website", value: String(data.pages.length), hint: "" },
        ].map((x) => (
          <div key={x.label} className="rounded-2xl bg-panel p-4 shadow-card sm:p-5">
            <p className="text-[13px] font-medium text-ink-2">{x.label}</p>
            <p className="mt-1 text-[1.6rem] font-semibold tabular-nums leading-none">{x.value}</p>
            <p className="mt-1.5 text-[12px] text-ink-3">{x.hint || x.sub}</p>
          </div>
        ))}
      </div>

      {online && <HealthCheck data={data} />}

      <Panel title="Protected by Maxxe" description="We look after your website's security, so you don't have to."
        action={<span className="inline-flex items-center gap-1.5 rounded-full bg-good-soft px-2.5 py-1 text-[12px] font-semibold text-good"><Lock className="size-3.5" strokeWidth={2.4} />Secure</span>}>
        <ul className="grid gap-x-8 gap-y-3 sm:grid-cols-2">
          {[
            ["Padlock on every page", "Served over a secure HTTPS connection."],
            ["No plugins to hack", "Nothing out of date for anyone to break in through."],
            ["Updates done for you", "We keep security up to date for every website."],
            ["Spam kept out", "Hidden bot traps and message limits on your forms."],
          ].map(([t, d]) => (
            <li key={t} className="flex gap-2.5"><Check className="mt-0.5 size-4 shrink-0 text-good" strokeWidth={3} /><span><span className="block text-[13.5px] font-semibold">{t}</span><span className="block text-[12.5px] text-ink-3">{d}</span></span></li>
          ))}
        </ul>
        <p className="mt-4 border-t border-line pt-3.5 text-[12.5px] text-ink-3">
          {`Every change is saved too, so you can go back to an earlier version any time. `}
          <button onClick={() => setTab("backups")} className="font-medium text-ink underline-offset-4 hover:underline">See backups</button>
        </p>
      </Panel>
    </div>
  );
}

function versionLabel(v: { kind: string; label: string | null }) {
  if (v.label) return v.label;
  return { save: "Saved changes", publish: "Published", ai: "AI changes", restore: "Restored a backup", generate: "Website created" }[v.kind] ?? v.kind;
}

function HealthCheck({ data }: { data: HostingData }) {
  const [rows, setRows] = useState<HealthRow[] | null>(null);
  const [checkedAt, setCheckedAt] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const [open, setOpen] = useState(false);
  const run = useCallback(async () => {
    setBusy(true); setErr("");
    const r = await checkHealth(data.site.id);
    setBusy(false);
    if (!r.ok) { setErr(r.error); setRows(null); return; }
    setRows(r.rows); setCheckedAt(r.checkedAt);
  }, [data.site.id]);
  const ran = useRef(false);
  useEffect(() => { if (!ran.current) { ran.current = true; const t = setTimeout(run, 0); return () => clearTimeout(t); } }, [run]);

  const broken = rows?.filter((r) => !r.ok).length ?? 0;
  const tone = err || broken ? "text-warn" : "text-good";
  return (
    <section className="rounded-2xl bg-panel p-5 shadow-card">
      <div className="flex flex-wrap items-center gap-3">
        {busy || !rows && !err ? <Loader2 className="size-5 animate-spin text-ink-3" /> : err || broken ? <AlertTriangle className={cn("size-5", tone)} /> : <CheckCircle2 className={cn("size-5", tone)} />}
        <div className="min-w-0 flex-1">
          <p className="text-[15px] font-semibold">{busy || (!rows && !err) ? "Checking your pages…" : err ? "We couldn't check your website" : broken === 1 ? "1 page isn't loading" : broken ? `${broken} pages aren't loading` : `All ${rows!.length} pages are working`}</p>
          <p className="text-[13px] text-ink-3">{err || (rows ? `We opened every page like a visitor would · ${timeAgo(checkedAt)}` : "We open every page like a visitor would.")}</p>
        </div>
        {rows && <button onClick={() => setOpen((o) => !o)} className="text-[13px] font-medium text-ink-2 hover:text-ink">{open ? "Hide details" : "Details"}</button>}
        <button onClick={run} disabled={busy} className={cn(btnGhost, "h-9")}><RefreshCw className={cn("size-4", busy && "animate-spin")} />Check again</button>
      </div>
      {open && rows && (
        <ul className="mt-4 divide-y divide-line rounded-xl border border-line">
          {rows.map((r) => (
            <li key={r.path} className="flex items-center gap-3 px-4 py-2.5 text-[13.5px]">
              <span className={cn("size-2 shrink-0 rounded-full", r.ok ? "bg-good" : "bg-bad")} />
              <span className="min-w-0 flex-1 truncate font-medium">{r.title}</span>
              <span className={cn("text-[12.5px]", r.ok ? "text-ink-3" : "font-semibold text-bad")}>{r.ok ? `Loads in ${r.ms} ms` : `Not loading (${r.status || "error"})`}</span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

// ---------------------------------------------------------------- domains

function Domains({ data, online }: { data: HostingData; online: boolean }) {
  const router = useRouter();
  const [host, setHost] = useState("");
  const [err, setErr] = useState("");
  const [pending, start] = useTransition();
  const liveUrl = siteUrl(data.site.slug, data.origin);
  return (
    <div className="space-y-5">
      <Panel title="Your free address" description={online ? "This is your website's address right now. Share it anywhere." : "Your website will be at this address once you put it online."}>
        <div className="flex flex-wrap items-center gap-3 rounded-xl border border-line p-3 ps-4">
          <Lock className="size-4 shrink-0 text-good" />
          <p className="min-w-0 flex-1 truncate text-[14.5px] font-semibold">{liveUrl.replace(/^https?:\/\//, "")}</p>
          <CopyButton text={liveUrl} />
          {online && <a href={siteHref(data.site.slug)} target="_blank" rel="noopener" className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-soft px-2.5 text-[12.5px] font-medium text-ink-2 hover:bg-line"><ExternalLink className="size-3.5" />Open</a>}
        </div>
      </Panel>

      {!data.plan.customDomains ? (
        <section className="rounded-2xl bg-panel p-6 shadow-card">
          <div className="flex flex-wrap items-start gap-4">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-soft"><Globe className="size-5 text-ink-2" /></span>
            <div className="min-w-0 flex-1">
              <p className="flex flex-wrap items-center gap-2 text-[16px] font-semibold">Use your own domain<span className="rounded-full bg-soft px-2 py-0.5 text-[11.5px] font-semibold text-ink-3">Coming soon</span></p>
              <p className="mt-1 max-w-xl text-[14px] leading-relaxed text-ink-3">{`Soon you'll be able to use an address like www.yourbusiness.co.uk on a paid plan. Until then, your free address above works and is secure.`}</p>
            </div>
            <Link href="/app/billing" className={btnGhost}>See plans<ArrowUpRight className="size-4" /></Link>
          </div>
        </section>
      ) : (
        <>
          {data.domains.map((d) => <DomainCard key={d.id} d={d} canManage={data.canManage} />)}
          <Panel title={data.domains.length ? "Add another domain" : "Use your own domain"} description="Type the domain you own. We'll show you exactly what to change where you bought it.">
            {!data.canManage ? (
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
            <p className="mt-4 text-[13px] leading-relaxed text-ink-3">{`We can check your domain's settings for you. Showing your website on your own domain isn't switched on yet, so for now your free address stays the live one.`}</p>
          </Panel>
        </>
      )}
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
              <Link href={`/app/edit/${data.site.id}`} className="rounded-lg px-2.5 py-1.5 text-[12.5px] font-medium text-ink-2 hover:bg-soft hover:text-ink">Edit</Link>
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
        <p className="mt-4 flex items-center gap-2 text-[12.5px] text-ink-3"><Cloud className="size-3.5" />Stock photos chosen by Maxxe aren&apos;t stored here. They&apos;re served by Unsplash and don&apos;t count towards your storage.</p>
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
      {msg && <div className={cn("mb-4 flex items-center justify-between gap-3 rounded-2xl p-4 text-[13.5px]", msg.tone === "good" ? "bg-good-soft text-good" : "bg-bad-soft text-bad")}><span>{msg.text}</span>{msg.tone === "good" && <Link href={`/app/edit/${data.site.id}`} className="font-semibold underline">Open editor</Link>}</div>}
      {data.versions.length === 0 ? <p className="text-[13.5px] text-ink-3">No versions saved yet.</p> : (
        <ul className="divide-y divide-line rounded-2xl border border-line">
          {data.versions.map((v, i) => (
            <li key={v.id} className="flex flex-wrap items-center gap-3 px-4 py-3">
              <span className={cn("flex size-9 items-center justify-center rounded-xl", v.kind === "publish" ? "bg-good-soft text-good" : v.kind === "ai" || v.kind === "generate" ? "ic-tile" : "bg-soft text-ink-2")}>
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
  const slugCheck = useSiteNameCheck(slug, data.site.id);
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
      <Panel title="Free web address" description="Pick any free name. Changing it breaks links you've already shared.">
        <form onSubmit={(e) => { e.preventDefault(); if (!slugCheck.usable) return; start(async () => { const r = await changeSlug(data.site.id, slugCheck.name); say("slug", r as { ok: boolean; error?: string }, "Address updated."); if (r.ok) router.refresh(); }); }}>
          <SiteNameField value={slug} onChange={(v) => { setSlug(v); setMsg(null); }} check={slugCheck} disabled={!data.canEdit || busy} />
          <button disabled={busy || !data.canEdit || slugCheck.name === data.site.slug || !slugCheck.usable} className={cn(btnDark, "mt-3")}>Save address</button>
        </form>
        {msgFor("slug")}
      </Panel>
      <Panel title="Server details" description="For reference." className="lg:col-span-2">
        <dl className="grid gap-x-8 gap-y-3 text-[13.5px] sm:grid-cols-2">
          {[
            ["Status", online ? "Online" : "Offline"],
            ["Created", formatDateTime(data.site.createdAt)],
            ["Last published", data.site.publishedAt ? formatDateTime(data.site.publishedAt) : "Never"],
            ["Last edited", formatDateTime(data.site.updatedAt)],
            ["Security", "HTTPS on your caspa.website address"],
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
                <button disabled={confirmName !== data.site.name || busy} onClick={() => start(async () => { const r = await deleteSite(data.site.id); if (!r.ok) say("del", r as { ok: boolean; error?: string }, ""); else router.push("/app"); })}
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
