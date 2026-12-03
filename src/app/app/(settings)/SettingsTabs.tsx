"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

const TABS = [
  { href: "/app/settings", label: "Account" },
  { href: "/app/team", label: "Team" },
  { href: "/app/billing", label: "Plan & billing" },
  { href: "/app/domains", label: "Domains" },
];

export function SettingsTabs() {
  const path = usePathname();
  return (
    <nav className="-mx-1 mb-8 flex gap-1 overflow-x-auto border-b border-line px-1" aria-label="Settings">
      {TABS.map((t) => {
        const active = path === t.href || path.startsWith(t.href + "/");
        return (
          <Link key={t.href} href={t.href} aria-current={active ? "page" : undefined}
            className={cn("relative whitespace-nowrap px-3 pb-3 pt-1 text-[14px] font-medium transition-colors",
              active ? "text-ink after:absolute after:inset-x-3 after:-bottom-px after:h-[2px] after:rounded-full after:bg-ink" : "text-ink-3 hover:text-ink")}>
            {t.label}
          </Link>
        );
      })}
    </nav>
  );
}
