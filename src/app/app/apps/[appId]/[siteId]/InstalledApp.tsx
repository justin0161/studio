"use client";

import { useLiftHelper } from "@/components/helper/CaspaHelper";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition, type ReactNode } from "react";
import { ArrowRight, Check, ExternalLink, Loader2, Plus, Save, Trash2, type LucideIcon } from "lucide-react";
import { Alert, Button } from "@/components/ui";
import { AppIcon } from "@/components/app/AppIcon";
import { appById } from "@/lib/apps/catalog";
import { saveAppSettings, setAppEnabled, uninstallApp } from "@/app/actions/apps";
import { cn } from "@/lib/utils";

export type Notice = { tone: "good" | "bad"; text: string } | null;

export function Switch({ checked, onChange, disabled, label }: { checked: boolean; onChange: () => void; disabled?: boolean; label: string }) {
  return (
    <button type="button" role="switch" aria-checked={checked} aria-label={label} disabled={disabled} onClick={onChange}
      className={cn("relative inline-flex h-6 w-10 shrink-0 items-center rounded-full transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:opacity-50",
        checked ? "bg-accent" : "bg-ink/15")}>
      <span className={cn("inline-block size-5 rounded-full bg-white shadow-[0_1px_3px_rgba(0,0,0,.25)] transition-transform", checked ? "translate-x-[18px] rtl:-translate-x-[18px]" : "translate-x-0.5")} />
    </button>
  );
}

/** Settings that are edited locally and saved with one button, cleaned again on the server. */
export function useAppSettings<T>(appId: string, siteId: string, initial: T) {
  const [settings, setSettings] = useState(initial);
  const [saved, setSaved] = useState(() => JSON.stringify(initial));
  const [saving, start] = useTransition();
  const [notice, setNotice] = useState<Notice>(null);
  const dirty = JSON.stringify(settings) !== saved;
  const save = (next?: T) => start(async () => {
    setNotice(null);
    const r = await saveAppSettings(appId, siteId, next ?? settings);
    if (!r.ok) return setNotice({ tone: "bad", text: r.error });
    setSettings(r.settings as T); setSaved(JSON.stringify(r.settings));
    setNotice({ tone: "good", text: "Saved. Your website is already using the changes." });
  });
  const patch = (p: Partial<T>) => setSettings((s) => ({ ...s, ...p }));
  const reset = () => setSettings(JSON.parse(saved) as T);
  return { settings, setSettings, patch, dirty, save, saving, notice, setNotice, reset };
}

export function SaveBar({ dirty, saving, onSave, onReset }: { dirty: boolean; saving: boolean; onSave: () => void; onReset: () => void }) {
  useLiftHelper(dirty || saving);
  if (!dirty && !saving) return null;
  return (
    <div className="sticky bottom-4 z-20 mt-6 flex items-center justify-between gap-3 rounded-2xl bg-ink px-4 py-3 text-on-ink shadow-pop animate-fade-up sm:px-5">
      <p className="text-[13.5px] text-white/80">You have unsaved changes</p>
      <div className="flex gap-2">
        <button onClick={onReset} disabled={saving} className="h-9 rounded-[9px] px-3 text-[13px] font-medium text-white/70 hover:text-white">Discard</button>
        <button onClick={onSave} disabled={saving} className="inline-flex h-9 items-center gap-1.5 rounded-[9px] bg-white px-3.5 text-[13px] font-semibold text-zinc-950">
          {saving ? <Loader2 className="size-4 animate-spin" /> : <Save className="size-4" />}Save
        </button>
      </div>
    </div>
  );
}

export type TabDef<T extends string> = { id: T; label: string; icon: LucideIcon; count?: number };

/** The frame every installed app shares: header, on/off switch, connections, tabs and removal. */
export function InstalledApp<T extends string>({
  appId, siteId, siteName, enabled: initialEnabled, editable, published, liveUrl, installed, tabs, tab, onTab, notice, actions, removeText, children,
}: {
  appId: string; siteId: string; siteName: string; enabled: boolean; editable: boolean; published: boolean; liveUrl?: string;
  installed: string[]; tabs: TabDef<T>[]; tab: T; onTab: (t: T) => void; notice?: Notice; actions?: ReactNode; removeText: string; children: ReactNode;
}) {
  const app = appById(appId)!;
  const router = useRouter();
  const [enabled, setEnabled] = useState(initialEnabled);
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const toggle = () => start(async () => {
    const r = await setAppEnabled(appId, siteId, !enabled);
    if (!r.ok) return setError(r.error);
    setEnabled(!enabled); router.refresh();
  });
  const remove = () => {
    if (!confirm(`Remove ${app.name} from ${siteName}? ${removeText}`)) return;
    start(async () => {
      const r = await uninstallApp(appId, siteId);
      if (!r.ok) return setError(r.error);
      router.push(`/app/apps/${appId}`);
    });
  };

  return (
    <div className="animate-fade-up pb-6">
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-4">
          <AppIcon app={app} size={48} />
          <div className="min-w-0">
            <h1 className="text-[1.5rem] font-semibold leading-tight tracking-[-0.03em]">{app.name}</h1>
            <p className="truncate text-[13.5px] text-ink-3">for <span className="font-medium text-ink-2">{siteName}</span></p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {liveUrl && published && (
            <a href={liveUrl} target="_blank" rel="noreferrer" className="inline-flex h-10 items-center gap-1.5 rounded-[10px] bg-panel px-3 text-[13px] font-medium text-ink-2 shadow-card hover:text-ink">
              <ExternalLink className="size-4" />See it live
            </a>
          )}
          <label className={cn("inline-flex h-10 items-center gap-2.5 rounded-[10px] bg-panel px-3 text-[13px] font-medium shadow-card", !editable && "opacity-60")}>
            <Switch checked={enabled} disabled={!editable || pending} onChange={toggle} label="App switched on" />
            {enabled ? "On" : "Off"}
          </label>
          {actions}
        </div>
      </div>

      {!enabled && <Alert tone="warn" className="mb-5"><strong>{app.name} is switched off.</strong> It isn&apos;t doing anything on your website until you switch it back on.</Alert>}
      {!published && app.permissions[0]?.startsWith("Adds") && <Alert className="mb-5"><strong>{siteName} isn&apos;t published yet.</strong> {app.name} is ready and appears the moment you publish.</Alert>}
      {(error || notice) && <Alert tone={error ? "bad" : notice!.tone} className="mb-5">{error ?? notice!.text}</Alert>}

      {app.connects && app.connects.length > 0 && (
        <div className="mb-6 flex flex-wrap items-center gap-2">
          <span className="me-1 text-[12px] font-semibold uppercase tracking-[0.1em] text-ink-3">Works with</span>
          {app.connects.map((c) => {
            const other = appById(c.app);
            if (!other) return null;
            const on = installed.includes(c.app);
            return (
              <Link key={c.app} href={on ? `/app/apps/${c.app}/${siteId}` : `/app/apps/${c.app}`} title={c.text}
                className={cn("group inline-flex h-8 items-center gap-2 rounded-full py-1 ps-1 pe-3 text-[12.5px] font-medium transition",
                  on ? "bg-panel text-ink ring-1 ring-inset ring-line hover:ring-line-2" : "border border-dashed border-line-2 text-ink-3 hover:border-ink-3 hover:text-ink")}>
                <AppIcon app={other} size={24} />
                {other.name}
                {on ? <Check className="size-3.5 text-good" /> : <Plus className="size-3.5" />}
              </Link>
            );
          })}
        </div>
      )}

      <div className="-mx-4 mb-6 overflow-x-auto px-4 sm:mx-0 sm:px-0">
        <div role="tablist" className="inline-flex gap-1 rounded-xl bg-soft p-1">
          {tabs.map((t) => (
            <button key={t.id} role="tab" aria-selected={tab === t.id} onClick={() => onTab(t.id)}
              className={cn("inline-flex h-9 items-center gap-2 whitespace-nowrap rounded-[9px] px-3 text-[13px] font-medium transition",
                tab === t.id ? "bg-panel text-ink shadow-card" : "text-ink-3 hover:text-ink")}>
              <t.icon className="size-4" />{t.label}
              {t.count !== undefined && t.count > 0 && <span className={cn("rounded-full px-1.5 text-[11px] font-semibold tabular-nums", tab === t.id ? "bg-accent text-white" : "bg-ink/[.07] text-ink-2")}>{t.count}</span>}
            </button>
          ))}
        </div>
      </div>

      {children}

      {editable && (
        <div className="mt-12 flex flex-col gap-3 border-t border-line pt-6 sm:flex-row sm:items-center sm:justify-between">
          <div><p className="text-[14px] font-semibold">Remove {app.name}</p><p className="mt-0.5 text-[13px] text-ink-3">{removeText}</p></div>
          <Button variant="secondary" size="sm" className="text-bad" disabled={pending} onClick={remove}>{pending ? <Loader2 className="size-4 animate-spin" /> : <Trash2 className="size-4" />}Remove app</Button>
        </div>
      )}
    </div>
  );
}

export function Empty({ icon: Icon, title, text, action }: { icon: LucideIcon; title: string; text: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center rounded-2xl border border-dashed border-line-2 px-6 py-14 text-center">
      <span className="flex size-12 items-center justify-center rounded-2xl bg-soft text-ink-3"><Icon className="size-5" /></span>
      <p className="mt-4 text-[15.5px] font-semibold">{title}</p>
      <p className="mt-1 max-w-md text-[13.5px] leading-relaxed text-ink-3">{text}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function Hint({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link href={href} className="group flex items-center gap-3 rounded-2xl bg-accent-soft/60 px-4 py-3 text-[13.5px] text-accent-ink ring-1 ring-inset ring-accent/10 transition hover:ring-accent/30">
      <span className="flex-1">{children}</span><ArrowRight className="size-4 shrink-0 transition group-hover:translate-x-0.5" />
    </Link>
  );
}

export const fmtDate = (d: string | number, o: Intl.DateTimeFormatOptions = { day: "numeric", month: "short", year: "numeric" }, timeZone?: string) =>
  new Intl.DateTimeFormat("en-GB", { ...o, timeZone }).format(new Date(d));

export function downloadCsv(name: string, csv: string) {
  const url = URL.createObjectURL(new Blob(["﻿" + csv], { type: "text/csv;charset=utf-8" }));
  const a = document.createElement("a");
  a.href = url; a.download = name; a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
