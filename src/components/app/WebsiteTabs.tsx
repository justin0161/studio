"use client";

import Link from "next/link";
import type { ComponentType } from "react";
import { BarChart3, Blocks, Globe, LayoutList, LayoutTemplate, Link2, Plus, Server } from "lucide-react";
import { EmployeeAvatar } from "@/components/employees/EmployeeAvatar";
import { cn } from "@/lib/utils";

type Tab = { label: string; href: string; icon: ComponentType<{ className?: string }>; /** Also on pages under it. */ under?: boolean };

/** Every part of Maxxe's work on your website, as tabs along the top of each of those pages. */
export function WebsiteTabs({ path, edit }: { path: string; edit: { label: string; href: string; icon: ComponentType<{ className?: string }> } | null }) {
  const tabs: Tab[] = [
    { label: "My website", href: "/app/website", icon: Globe },
    ...(edit && edit.href !== "/app/create" ? [{ label: edit.label, href: edit.href, icon: edit.icon }] : []),
    { label: "Visitors", href: "/app/analytics", icon: BarChart3 },
    { label: "Apps", href: "/app/apps", icon: Blocks, under: true },
    { label: "Themes", href: "/app/templates", icon: LayoutTemplate, under: true },
    { label: "Web address", href: "/app/hosting", icon: Server, under: true },
    { label: "All websites", href: "/app/sites", icon: LayoutList, under: true },
    { label: "New website", href: "/app/create", icon: Plus, under: true },
    { label: "Connect a website", href: "/app/connect", icon: Link2, under: true },
  ];
  const on = (t: Tab) => path === t.href || (!!t.under && path.startsWith(t.href + "/"));
  return (
    <nav aria-label="Your website" className="mb-6 flex items-center gap-2">
      <Link href="/app/website" aria-label="Maxxe, your web designer" className="hidden shrink-0 sm:block"><EmployeeAvatar id="maxxe" still className="size-9" /></Link>
      <div className="-mx-1 flex min-w-0 flex-1 gap-1 overflow-x-auto px-1 py-0.5 [scrollbar-width:none]">
        {tabs.map((t) => {
          const active = on(t);
          return (
            <Link key={t.href} href={t.href} aria-current={active ? "page" : undefined}
              className={cn("inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full px-3.5 text-[13px] font-semibold transition", active ? "bg-ink text-on-ink" : "text-ink-2 ring-1 ring-line hover:bg-soft hover:text-ink")}>
              <t.icon className="size-4" />{t.label}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
