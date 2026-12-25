"use client";

import Link from "next/link";
import { EmployeeAvatar } from "@/components/employees/EmployeeAvatar";
import { STAFF, staffForApp, staffHref, type Staff } from "@/lib/employees/staff";
import { cn } from "@/lib/utils";

/** The employee whose page (or app) is open. */
export function staffOpen(path: string): Staff | undefined {
  const m = path.match(/^\/app\/staff\/([^/]+)/);
  if (m) return STAFF.find((s) => s.id === m[1]);
  const a = path.match(/^\/app\/apps\/([^/]+)/);
  return a ? staffForApp(a[1]) : undefined;
}

/** The AI employees, listed under Employees in the sidebar: face, name and job. */
export function SidebarStaffList({ path, working, onNavigate }: { path: string; working: Set<string>; onNavigate?: () => void }) {
  const open = staffOpen(path);
  return (
    <ul aria-label="Your AI employees" className="relative ms-[17px] mt-0.5 space-y-0.5 border-s border-line ps-2 animate-fade-in">
      {STAFF.map((s) => {
        const active = open?.id === s.id;
        const on = s.apps.some((a) => working.has(a));
        return (
          <li key={s.id}>
            <Link href={staffHref(s.id)} onClick={onNavigate} aria-current={active ? "page" : undefined} title={`${s.name}, ${s.job}`}
              className={cn("emp-host group relative flex h-9 items-center gap-2 rounded-lg ps-1 pe-2 text-[13px] transition-all",
                active ? "bg-soft font-semibold text-ink before:absolute before:-start-[9px] before:top-2.5 before:h-4 before:w-px before:bg-ink" : "text-ink-2 hover:bg-soft hover:text-ink")}>
              <EmployeeAvatar id={s.id} still className="size-7" />
              <span className="min-w-0 flex-1 leading-tight">
                <span className="block truncate">{s.name}</span>
                <span className="block truncate text-[11px] font-normal text-ink-3">{s.job}</span>
              </span>
              {on && <span aria-label="Working" className="size-1.5 shrink-0 rounded-full bg-[#10b981]" />}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
