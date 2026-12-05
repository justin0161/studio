"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Loader2 } from "lucide-react";
import { APPS, type AppDef } from "@/lib/apps/catalog";
import { installApp, setAppEnabled } from "@/app/actions/apps";
import { cn } from "@/lib/utils";
import { AppIcon } from "./AppIcon";

/** One app install on one website, as the sidebar gets it from the layout. */
export type SidebarInstall = { id: string; siteId: string; on: boolean };

export type SidebarApp = {
  app: AppDef;
  /** Switched on for at least one website. */
  on: boolean;
  /** How many websites it's switched on for. */
  sites: number;
  href: string;
  /** Set when one click can switch it on: the workspace has exactly one website. */
  quick: { siteId: string; installed: boolean } | null;
};

/** Every app in the catalogue, with where it stands in this workspace. */
export function sidebarApps(installs: SidebarInstall[], siteIds: string[]): SidebarApp[] {
  return APPS.map((app) => {
    const mine = installs.filter((i) => i.id === app.id);
    const onFor = mine.filter((i) => i.on);
    const only = siteIds.length === 1 ? siteIds[0] : null;
    const href = onFor.length === 1 ? `/app/apps/${app.id}/${onFor[0].siteId}`
      : onFor.length === 0 && only && mine.length ? `/app/apps/${app.id}/${only}`
      : `/app/apps/${app.id}`;
    return { app, on: onFor.length > 0, sites: onFor.length, href, quick: !onFor.length && only ? { siteId: only, installed: mine.length > 0 } : null };
  });
}

/** The apps listed under Apps in the sidebar. Apps that are off have a switch to turn them on. */
export function SidebarAppList({ apps, path, onNavigate }: { apps: SidebarApp[]; path: string; onNavigate?: () => void }) {
  return (
    <ul aria-label="Your apps" className="relative ms-[21px] mt-0.5 space-y-0.5 border-s border-line ps-2 animate-fade-in">
      {apps.map((a) => <AppRow key={a.app.id} a={a} active={path.startsWith(`/app/apps/${a.app.id}`)} onNavigate={onNavigate} />)}
    </ul>
  );
}

function AppRow({ a, active, onNavigate }: { a: SidebarApp; active: boolean; onNavigate?: () => void }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const turnOn = () => {
    // With several websites (or none yet), the app's page lets people choose where it goes.
    if (!a.quick) { onNavigate?.(); router.push(`/app/apps/${a.app.id}`); return; }
    const { siteId, installed } = a.quick;
    start(async () => {
      setError(null);
      const r = installed ? await setAppEnabled(a.app.id, siteId, true) : await installApp(a.app.id, siteId);
      if (!r.ok) { setError(r.error); return; }
      onNavigate?.();
      router.push(`/app/apps/${a.app.id}/${siteId}`);
    });
  };

  return (
    <li>
      <div className="relative flex items-center">
        <Link href={a.href} onClick={onNavigate} aria-current={active ? "page" : undefined}
          title={a.on ? (a.sites > 1 ? `${a.app.name} · on ${a.sites} websites` : a.app.name) : `${a.app.name} · ${a.app.tagline}`}
          className={cn("group relative flex h-8 flex-1 items-center gap-2.5 rounded-lg ps-2 pe-11 text-[13px] transition-all",
            active ? "bg-accent-soft font-semibold text-accent-ink before:absolute before:-start-[9px] before:top-2 before:h-4 before:w-px before:bg-accent"
              : a.on ? "text-ink-2 hover:translate-x-0.5 hover:bg-soft hover:text-ink" : "text-ink-3 hover:bg-soft hover:text-ink-2")}>
          <AppIcon app={a.app} size={18} className={cn("shadow-none transition", !a.on && "opacity-45 grayscale group-hover:opacity-80 group-hover:grayscale-0")} />
          <span className="flex-1 truncate">{a.app.name}</span>
          {a.on && a.sites > 1 && <span className="text-[11px] tabular-nums text-ink-3">{a.sites}</span>}
        </Link>
        {!a.on && (
          <button type="button" role="switch" aria-checked={false} disabled={pending} onClick={turnOn}
            aria-label={a.quick ? `Turn on ${a.app.name}` : `Choose where to turn on ${a.app.name}`}
            title={a.quick ? "Turn on" : "Choose a website"}
            className="absolute end-1.5 flex h-[18px] w-[30px] items-center rounded-full bg-line-2 p-0.5 transition hover:bg-ink-3/40 dark:bg-white/15 dark:hover:bg-white/25 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/40 disabled:cursor-wait">
            <span className={cn("flex size-[14px] items-center justify-center rounded-full bg-white shadow-sm transition-transform duration-300", pending && "translate-x-3 rtl:-translate-x-3")}>
              {pending && <Loader2 className="size-2.5 animate-spin text-accent" />}
            </span>
          </button>
        )}
        {a.on && <span aria-hidden className="pointer-events-none absolute end-3 size-1.5 rounded-full bg-[#34d399]" />}
      </div>
      {error && <p role="alert" className="px-2 pb-1 pt-0.5 text-[11.5px] leading-snug text-bad">{error}</p>}
    </li>
  );
}
