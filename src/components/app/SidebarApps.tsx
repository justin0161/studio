"use client";

import Link from "next/link";
import { Store } from "lucide-react";
import { APPS, type AppDef } from "@/lib/apps/catalog";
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
    return { app, on: onFor.length > 0, sites: onFor.length, href };
  });
}


/**
 * The apps listed under Apps in the sidebar. Switched-on apps come first and always show,
 * with an "Active" label; the rest of the catalogue is one click away under "Show all".
 */
export function SidebarAppList({ apps, path, onNavigate }: { apps: SidebarApp[]; path: string; onNavigate?: () => void }) {
  const viewing = (a: SidebarApp) => path.startsWith(`/app/apps/${a.app.id}`);
  // Installed apps, plus one that's open but not switched on yet, while it's open.
  const mine = [...apps.filter((a) => a.on), ...apps.filter((a) => !a.on && viewing(a))];
  const store = path === "/app/apps";
  return (
    <div className="relative ms-[17px] mt-0.5 border-s border-line ps-2 animate-fade-in">
      <Link href="/app/apps" onClick={onNavigate} aria-current={store ? "page" : undefined}
        className={cn("group relative flex h-8 items-center gap-2.5 rounded-lg ps-2 pe-2 text-[13px] transition-all",
          store ? "bg-soft font-semibold text-ink before:absolute before:-start-[9px] before:top-2 before:h-4 before:w-px before:bg-ink" : "text-ink-2 hover:bg-soft hover:text-ink")}>
        <span className="grid size-5 place-items-center rounded-md bg-accent-soft text-accent"><Store className="size-3" strokeWidth={2.4} /></span>
        <span className="flex-1 truncate">App Store</span>
        <span className="text-[11px] tabular-nums text-ink-3">{apps.length}</span>
      </Link>
      <p className="mt-2 flex items-center justify-between px-2 pb-1 text-[10.5px] font-semibold uppercase tracking-[.08em] text-ink-3">Installed<span className="font-medium tabular-nums tracking-normal">{apps.filter((a) => a.on).length}</span></p>
      {mine.length ? (
        <ul aria-label="Installed apps" className="space-y-0.5">
          {mine.map((a) => <AppRow key={a.app.id} a={a} active={viewing(a)} onNavigate={onNavigate} />)}
        </ul>
      ) : (
        <p className="px-2 pb-1 text-[12px] leading-snug text-ink-3">No apps yet. Add one from the App Store.</p>
      )}
    </div>
  );
}

function AppRow({ a, active, onNavigate }: { a: SidebarApp; active: boolean; onNavigate?: () => void }) {
  return (
    <li>
      <Link href={a.href} onClick={onNavigate} aria-current={active ? "page" : undefined}
        title={a.on ? (a.sites > 1 ? `${a.app.name} · active on ${a.sites} websites` : `${a.app.name} · active`) : `${a.app.name} · ${a.app.tagline}`}
        className={cn("group relative flex h-8 items-center gap-2.5 rounded-lg ps-2 pe-2 text-[13px] transition-all",
          active ? "bg-soft font-semibold text-ink before:absolute before:-start-[9px] before:top-2 before:h-4 before:w-px before:bg-ink"
            : "text-ink-2 hover:bg-soft hover:text-ink")}>
        <AppIcon app={a.app} size={20} className="transition group-hover:scale-105" />
        <span className="flex-1 truncate">{a.app.name}</span>
        {a.on && (
          <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#ecfdf5] px-1.5 py-px text-[10.5px] font-semibold text-[#047857] dark:bg-[#064e3b]/60 dark:text-[#6ee7b7]">
            <span aria-hidden className="size-1.5 rounded-full bg-[#10b981]" />Active{a.sites > 1 && <span className="tabular-nums"> · {a.sites}</span>}
          </span>
        )}
      </Link>
    </li>
  );
}
