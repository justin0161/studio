"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { EmployeeAvatar } from "@/components/employees/EmployeeAvatar";
import { STAFF, staffForApp, staffHref, type Staff } from "@/lib/employees/staff";
import type { MemberId } from "@/lib/employees/roster";
import { cn } from "@/lib/utils";
import { ChevronUp, MessageCircle, Plus } from "lucide-react";
import { CustomGhost } from "@/components/employees/CustomGhost";
import { useCustomStaff } from "@/components/employees/CustomStaffProvider";
import { appSkills, customHref } from "@/lib/employees/custom";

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
  const mine = useCustomStaff();
  const row = (active: boolean) => cn("emp-host group relative flex h-9 items-center gap-2 rounded-lg ps-1 pe-2 text-[13px] transition-all",
    active ? "bg-soft font-semibold text-ink before:absolute before:-start-[9px] before:top-2.5 before:h-4 before:w-px before:bg-ink" : "text-ink-2 hover:bg-soft hover:text-ink");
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
      {mine.map((e) => {
        const href = customHref(e.id);
        const active = path === href;
        const on = appSkills(e.skills).some((a) => working.has(a));
        return (
          <li key={e.id}>
            <Link href={href} onClick={onNavigate} aria-current={active ? "page" : undefined} title={`${e.name}, ${e.job}`} className={row(active)}>
              <CustomGhost look={e.look} name={e.name} still className="size-7" />
              <span className="min-w-0 flex-1 leading-tight">
                <span className="block truncate">{e.name}</span>
                <span className="block truncate text-[11px] font-normal text-ink-3">{e.job}</span>
              </span>
              {on && <span aria-label="Working" className="size-1.5 shrink-0 rounded-full bg-[#10b981]" />}
            </Link>
          </li>
        );
      })}
      <li>
        <Link href="/app/staff/new" onClick={onNavigate} aria-current={path === "/app/staff/new" ? "page" : undefined} className={row(path === "/app/staff/new")}>
          <span className="grid size-7 place-items-center rounded-full border border-dashed border-line text-ink-3 group-hover:border-ink-3 group-hover:text-ink"><Plus className="size-3.5" /></span>
          <span className="truncate">Create an employee</span>
        </Link>
      </li>
    </ul>
  );
}

/**
 * The bottom of the desktop menu: the whole AI team in one card. Click it and pick who to chat with.
 * Maxxe opens in the slide-out chat; everyone else opens on their own page.
 */
export function TeamPicker({ path, working, onMaxxe, onNavigate }: { path: string; working: Set<string>; onMaxxe: () => void; onNavigate?: () => void }) {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const mine = useCustomStaff();
  const current = staffOpen(path);
  useEffect(() => {
    if (!open) return;
    const away = (e: MouseEvent) => { if (!box.current?.contains(e.target as Node)) setOpen(false); };
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("mousedown", away); document.addEventListener("keydown", esc);
    return () => { document.removeEventListener("mousedown", away); document.removeEventListener("keydown", esc); };
  }, [open]);
  const [seen, setSeen] = useState(path);
  if (seen !== path) { setSeen(path); setOpen(false); }
  const faces: MemberId[] = ["maxxe", ...STAFF.slice(0, 2).map((s) => s.id)];
  const count = 1 + STAFF.length + mine.length;
  const item = "group flex items-center gap-2.5 rounded-xl px-2 py-1.5 text-start transition hover:bg-soft";
  const done = () => { setOpen(false); onNavigate?.(); };
  return (
    <div ref={box} className="relative">
      {open && (
        <div role="dialog" aria-label="Chat with your AI team" className="absolute inset-x-0 bottom-full z-40 mb-2 overflow-hidden rounded-2xl bg-panel shadow-[0_0_0_1px_rgba(12,14,20,.07),0_18px_40px_-16px_rgba(12,14,20,.28)] animate-fade-in">
          <p className="px-3.5 pb-1 pt-3 text-[11px] font-semibold uppercase tracking-[0.1em] text-ink-3">Who do you need?</p>
          <ul className="max-h-[min(60vh,440px)] space-y-0.5 overflow-y-auto p-1.5 pt-0 [scrollbar-width:thin]">
            <li>
              <button type="button" onClick={() => { done(); onMaxxe(); }} className={cn(item, "w-full")}>
                <EmployeeAvatar id="maxxe" still className="size-8" />
                <span className="min-w-0 flex-1 leading-tight">
                  <span className="block truncate text-[13px] font-semibold text-ink">Maxxe</span>
                  <span className="block truncate text-[11.5px] text-ink-3">Web Designer · ask anything</span>
                </span>
                <MessageCircle className="size-4 shrink-0 text-ink-3 transition group-hover:text-accent" aria-hidden />
              </button>
            </li>
            {STAFF.map((s) => (
              <li key={s.id}>
                <Link href={staffHref(s.id)} onClick={done} aria-current={current?.id === s.id ? "page" : undefined} className={cn(item, current?.id === s.id && "bg-soft")}>
                  <EmployeeAvatar id={s.id} still className="size-8" />
                  <span className="min-w-0 flex-1 leading-tight">
                    <span className="block truncate text-[13px] font-semibold text-ink">{s.name}</span>
                    <span className="block truncate text-[11.5px] text-ink-3">{s.job}</span>
                  </span>
                  {s.apps.some((a) => working.has(a)) && <span className="text-[11px] font-medium text-good">Working</span>}
                </Link>
              </li>
            ))}
            {mine.map((e) => (
              <li key={e.id}>
                <Link href={customHref(e.id)} onClick={done} className={cn(item, path === customHref(e.id) && "bg-soft")}>
                  <CustomGhost look={e.look} name={e.name} still className="size-8" />
                  <span className="min-w-0 flex-1 leading-tight">
                    <span className="block truncate text-[13px] font-semibold text-ink">{e.name}</span>
                    <span className="block truncate text-[11.5px] text-ink-3">{e.job}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
          <div className="flex items-center justify-between border-t border-line px-3.5 py-2 text-[12.5px]">
            <Link href="/app/staff" onClick={done} className="font-semibold text-ink-2 transition hover:text-ink">See the whole team</Link>
            <Link href="/app/staff/new" onClick={done} className="inline-flex items-center gap-1 font-semibold text-accent transition hover:text-accent-strong"><Plus className="size-3.5" strokeWidth={2.5} />Create one</Link>
          </div>
        </div>
      )}
      <button type="button" onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-haspopup="dialog"
        className={cn("group flex w-full items-center gap-2.5 rounded-2xl bg-panel py-2 ps-2 pe-2.5 text-start ring-1 transition",
          open ? "ring-accent/40" : "ring-line hover:ring-line-2 hover:shadow-[0_6px_18px_-12px_rgba(12,14,20,.3)]")}>
        <span className="flex shrink-0 -space-x-2.5">
          {faces.map((id, i) => (
            <span key={id} className="grid size-8 place-items-center rounded-full bg-soft ring-2 ring-panel" style={{ zIndex: faces.length - i }}>
              <EmployeeAvatar id={id} still className="size-7" />
            </span>
          ))}
        </span>
        <span className="min-w-0 flex-1 leading-tight">
          <span className="block truncate text-[13px] font-semibold text-ink">Your AI team</span>
          <span className="block truncate text-[11.5px] text-ink-3">{count} teammates</span>
        </span>
        <ChevronUp className={cn("size-4 shrink-0 text-ink-3 transition-transform duration-200", !open && "rotate-180")} aria-hidden />
      </button>
    </div>
  );
}
