"use client";

import { CONNECT_ON, NO_WORKSPACES } from "@/lib/features";
import Link from "next/link";
import { useEffect, useRef, useState, type ComponentType } from "react";
import { BarChart3, Blocks, ChevronDown, Globe, LayoutList, LayoutTemplate, Link2, Plus, Server } from "lucide-react";
import { EmployeeAvatar } from "@/components/employees/EmployeeAvatar";
import { cn } from "@/lib/utils";

type Tab = { label: string; href: string; icon: ComponentType<{ className?: string }>; /** Also on pages under it. */ under?: boolean };

/** Every part of Maxxe's work on your website, as tabs along the top of each of those pages. */
export function WebsiteTabs({ path, edit }: { path: string; edit: { label: string; href: string; icon: ComponentType<{ className?: string }> } | null }) {
  const tabs: Tab[] = [
    { label: "My website", href: "/app/website", icon: Globe },
    ...(edit && edit.href !== "/app/create" ? [{ label: edit.label, href: edit.href, icon: edit.icon }] : []),
    { label: "Visitors", href: "/app/analytics", icon: BarChart3 },
    { label: "Employees", href: "/app/staff", icon: Blocks, under: true },
    // Kept simple for now: no themes library (Maxxe designs each website for you).
    ...(NO_WORKSPACES ? [] : [{ label: "Themes", href: "/app/templates", icon: LayoutTemplate, under: true }]),
    { label: "Web address", href: "/app/hosting", icon: Server, under: true },
  ];
  const more: Tab[] = NO_WORKSPACES ? [] : [
    { label: "All websites", href: "/app/sites", icon: LayoutList, under: true },
    { label: "New website", href: "/app/website/new", icon: Plus, under: true },
    ...(CONNECT_ON ? [{ label: "Connect a website", href: "/app/connect", icon: Link2, under: true }] : []),
  ];
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent | KeyboardEvent) => { if (e instanceof KeyboardEvent ? e.key === "Escape" : !box.current?.contains(e.target as Node)) setOpen(false); };
    document.addEventListener("mousedown", close); document.addEventListener("keydown", close);
    return () => { document.removeEventListener("mousedown", close); document.removeEventListener("keydown", close); };
  }, [open]);
  const on = (t: Tab) => path === t.href || (!!t.under && path.startsWith(t.href + "/"));
  return (
    <nav aria-label="Your website" className="mb-6 flex items-center gap-2 rounded-full bg-panel p-1.5 shadow-card ring-1 ring-line">
      <Link href="/app/website" aria-label="Maxxe, your web designer" className="hidden shrink-0 ps-1 sm:block"><EmployeeAvatar id="maxxe" still className="size-11" /></Link>
      <div className="flex min-w-0 flex-1 gap-1 overflow-x-auto [mask-image:linear-gradient(to_right,#000_88%,transparent)] [scrollbar-width:none] sm:[mask-image:none]">
        {tabs.map((t) => {
          const active = on(t);
          return (
            <Link key={t.href} href={t.href} aria-current={active ? "page" : undefined}
              className={cn("inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full px-3.5 text-[13px] font-semibold transition", active ? "bg-ink text-on-ink shadow-sm" : "text-ink-2 hover:bg-soft hover:text-ink")}>
              <t.icon className="size-4" />{t.label}
            </Link>
          );
        })}
      </div>
      {more.length > 0 && <div ref={box} className="relative shrink-0">
        <button type="button" onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-haspopup="menu"
          className={cn("inline-flex h-9 items-center gap-1 rounded-full px-3 text-[13px] font-semibold transition", more.some(on) ? "bg-ink text-on-ink" : "text-ink-2 hover:bg-soft hover:text-ink")}>
          {more.find(on)?.label ?? "More"}<ChevronDown className={cn("size-4 transition", open && "rotate-180")} />
        </button>
        {open && (
          <div role="menu" className="absolute end-0 top-full z-40 mt-2 w-56 rounded-2xl bg-panel p-1.5 shadow-xl ring-1 ring-line">
            {more.map((t) => (
              <Link key={t.href} role="menuitem" href={t.href} onClick={() => setOpen(false)} aria-current={on(t) ? "page" : undefined}
                className={cn("flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-[13.5px] font-medium transition hover:bg-soft", on(t) && "bg-soft")}>
                <t.icon className="size-4 text-ink-3" />{t.label}
              </Link>
            ))}
          </div>
        )}
      </div>}
    </nav>
  );
}
