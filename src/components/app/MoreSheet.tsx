"use client";

import Link from "next/link";
import { useEffect } from "react";
import { BarChart3, Images, LayoutGrid, Menu, Newspaper, Pencil, Plus, Settings, X } from "lucide-react";
import { EmployeeAvatar } from "@/components/employees/EmployeeAvatar";
import { memberById } from "@/lib/employees/roster";
import { STAFF, staffHref } from "@/lib/employees/staff";
import { CustomGhost } from "@/components/employees/CustomGhost";
import { useCustomStaff } from "@/components/employees/CustomStaffProvider";
import { COLORS, appSkills, customHref } from "@/lib/employees/custom";
import { cn } from "@/lib/utils";

const QUICK = [
  { href: "/app/edit", label: "Edit website", icon: Pencil },
  { href: "/app/media", label: "Media", icon: Images },
  { href: "/app/analytics", label: "Visitors", icon: BarChart3 },
  { href: "/app/blog", label: "Blog", icon: Newspaper },
  { href: "/app/sites", label: "Websites", icon: LayoutGrid },
  { href: "/app/settings", label: "Settings", icon: Settings },
];

/** Phones: "More" in the tab bar slides this up from the bottom: your employees first, then shortcuts and the full menu. */
export function MoreSheet({ open, path, working, onClose, onMenu }: { open: boolean; path: string; working: Set<string>; onClose: () => void; onMenu: () => void }) {
  const mine = useCustomStaff();
  useEffect(() => {
    if (!open) return;
    const key = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", key);
    return () => { window.removeEventListener("keydown", key); document.body.style.overflow = prev; };
  }, [open, onClose]);

  return (
    <div className={cn("fixed inset-0 z-50 lg:hidden", open ? "" : "pointer-events-none")} aria-hidden={!open}>
      <button type="button" aria-label="Close" tabIndex={open ? 0 : -1} onClick={onClose}
        className={cn("absolute inset-0 bg-ink/30 backdrop-blur-[2px] transition-opacity duration-300", open ? "opacity-100" : "opacity-0")} />
      <div role="dialog" aria-modal="true" aria-label="Your employees and more"
        className={cn("absolute inset-x-0 bottom-0 max-h-[88dvh] overflow-y-auto overscroll-contain rounded-t-[28px] bg-panel pb-[calc(1rem+env(safe-area-inset-bottom))] shadow-[0_-20px_60px_-20px_rgba(15,23,42,.35)] transition-transform duration-300 ease-[cubic-bezier(.32,.72,0,1)]",
          open ? "translate-y-0" : "translate-y-full")}>
        <div className="sticky top-0 z-10 bg-panel/95 px-5 pb-2 pt-2.5 backdrop-blur">
          <span aria-hidden className="mx-auto block h-1.5 w-10 rounded-full bg-ink/15" />
          <div className="mt-3 flex items-center justify-between">
            <div>
              <h2 className="text-[19px] font-bold tracking-[-0.02em] text-ink">Your employees</h2>
              <p className="text-[12.5px] text-ink-3">Tap anyone to chat. Free on every plan.</p>
            </div>
            <button type="button" onClick={onClose} aria-label="Close" tabIndex={open ? 0 : -1} className="grid size-9 place-items-center rounded-full bg-soft text-ink-2 active:scale-95"><X className="size-[18px]" /></button>
          </div>
        </div>

        <ul className="grid grid-cols-3 gap-2 px-4 pt-2">
          {STAFF.map((s) => {
            const c = memberById(s.id)?.colors;
            const active = path.startsWith(staffHref(s.id));
            const on = s.apps.some((a) => working.has(a));
            return (
              <li key={s.id}>
                <Link href={staffHref(s.id)} onClick={onClose} tabIndex={open ? 0 : -1} aria-current={active ? "page" : undefined}
                  className={cn("emp-host relative flex flex-col items-center rounded-2xl px-1 pb-2.5 pt-2 text-center transition active:scale-[.97]", active ? "ring-2 ring-accent/40" : "ring-1 ring-line")}
                  style={{ background: c ? `linear-gradient(170deg, ${c.soft}, transparent 85%)` : undefined }}>
                  <EmployeeAvatar id={s.id} still className="size-14" />
                  <span className="mt-1 text-[13.5px] font-semibold leading-tight text-ink">{s.name}</span>
                  <span className="mt-0.5 line-clamp-1 text-[11px] font-medium leading-tight" style={{ color: c?.rim }}>{s.job}</span>
                  {on && <span aria-label="Working" className="absolute end-2 top-2 size-2 rounded-full bg-[#10b981] ring-2 ring-panel" />}
                </Link>
              </li>
            );
          })}
          {mine.map((e) => {
            const c = COLORS[e.look.color];
            const href = customHref(e.id);
            const on = appSkills(e.skills).some((a) => working.has(a));
            return (
              <li key={e.id}>
                <Link href={href} onClick={onClose} tabIndex={open ? 0 : -1} aria-current={path === href ? "page" : undefined}
                  className={cn("relative flex flex-col items-center rounded-2xl px-1 pb-2.5 pt-2 text-center transition active:scale-[.97]", path === href ? "ring-2 ring-accent/40" : "ring-1 ring-line")}
                  style={{ background: `linear-gradient(170deg, ${c.soft}, transparent 85%)` }}>
                  <CustomGhost look={e.look} name={e.name} still className="size-14" />
                  <span className="mt-1 text-[13.5px] font-semibold leading-tight text-ink">{e.name}</span>
                  <span className="mt-0.5 line-clamp-1 text-[11px] font-medium leading-tight" style={{ color: c.rim }}>{e.job}</span>
                  {on && <span aria-label="Working" className="absolute end-2 top-2 size-2 rounded-full bg-[#10b981] ring-2 ring-panel" />}
                </Link>
              </li>
            );
          })}
          <li>
            <Link href="/app/staff/new" onClick={onClose} tabIndex={open ? 0 : -1}
              className="flex h-full min-h-[7.25rem] flex-col items-center justify-center gap-1.5 rounded-2xl border-2 border-dashed border-line px-1 text-center transition active:scale-[.97]">
              <span className="grid size-10 place-items-center rounded-full bg-ink text-on-ink"><Plus className="size-5" /></span>
              <span className="text-[12.5px] font-semibold leading-tight text-ink">Create your own</span>
            </Link>
          </li>
        </ul>

        <div className="mt-5 px-4">
          <p className="px-1 text-[11px] font-semibold uppercase tracking-[0.08em] text-ink-3">Shortcuts</p>
          <ul className="mt-2 grid grid-cols-3 gap-2">
            {QUICK.map((q) => (
              <li key={q.href}>
                <Link href={q.href} onClick={onClose} tabIndex={open ? 0 : -1}
                  className={cn("flex h-[68px] flex-col items-center justify-center gap-1.5 rounded-2xl bg-soft text-[12px] font-semibold text-ink-2 transition active:scale-[.97]", path.startsWith(q.href) && "bg-accent-soft text-accent")}>
                  <q.icon className="size-[19px]" />{q.label}
                </Link>
              </li>
            ))}
          </ul>
          <button type="button" onClick={() => { onClose(); onMenu(); }} tabIndex={open ? 0 : -1}
            className="mt-3 flex h-12 w-full items-center justify-center gap-2 rounded-2xl text-[14px] font-semibold text-ink ring-1 ring-line active:bg-soft">
            <Menu className="size-[18px]" />Full menu
          </button>
        </div>
      </div>
    </div>
  );
}
