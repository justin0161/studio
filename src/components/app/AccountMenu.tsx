"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { ChevronRight, ChevronsUpDown, LogOut, Search } from "lucide-react";
import { AccountIc, CrownIc, ShieldIc } from "@/components/app/NavIcons";
import { ThemeChoice } from "@/components/theme/ThemeToggle";
import { cn } from "@/lib/utils";

type Props = {
  user: { name: string; photo?: string | null; email: string; isAdmin: boolean; isGuest: boolean };
  workspace: { plan: string; planId: string };
  /** Websites are built from the built-in designs (no live AI). */
  demo: boolean;
  /** Opens search (shown in the menu on phones, where the top bar has no search box). */
  onSearch: () => void;
  shortcut: string;
  /** "sidebar": a full-width row at the foot of the menu that opens upwards; "rail": just the picture, opening beside the slim rail. */
  variant?: "sidebar" | "rail";
  onNavigate?: () => void;
};

const item = "group/i flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-start text-[13.5px] font-medium text-ink-2 outline-none transition-colors hover:bg-soft hover:text-ink focus-visible:bg-soft focus-visible:text-ink";

/**
 * You, at the foot of the side menu. Everything that isn't needed all the time lives here:
 * account, plan, appearance, search on phones, and signing out.
 */
export function AccountMenu({ user, workspace, demo, onSearch, shortcut, variant = "sidebar", onNavigate }: Props) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const close = useCallback((focus = false) => { setOpen(false); if (focus) button.current?.focus(); }, []);
  const go = () => { close(); onNavigate?.(); };

  useEffect(() => {
    if (!open) return;
    const down = (e: MouseEvent) => { if (!ref.current?.contains(e.target as Node)) close(); };
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") close(true); };
    document.addEventListener("mousedown", down);
    document.addEventListener("keydown", esc);
    return () => { document.removeEventListener("mousedown", down); document.removeEventListener("keydown", esc); };
  }, [open, close]);

  const name = user.isGuest ? "Guest" : user.name || user.email.split("@")[0] || "Your account";
  const avatarName = user.isGuest ? "Guest" : user.name || user.email;
  const first = user.isGuest ? "Guest" : name.split(/[\s@._-]/)[0].replace(/^./, (ch) => ch.toUpperCase());
  const free = workspace.planId === "free";

  return (
    <div className={cn("relative", variant === "sidebar" && "flex items-center gap-1.5")} ref={ref} data-account-open={open || undefined}>
      {variant === "rail" ? (
        <button ref={button} type="button" onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-haspopup="true" aria-label="Account and settings" data-tip={open ? undefined : "Your account"}
          className={cn("grid size-10 place-items-center rounded-xl transition hover:bg-soft", open && "bg-soft")}>
          <Initial name={avatarName} photo={user.photo} />
        </button>
      ) : (
        <button ref={button} type="button" onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-haspopup="true" aria-label="Account and settings"
          className={cn("group flex h-12 min-w-0 flex-1 items-center gap-2.5 rounded-[14px] ps-1.5 pe-2 text-start transition hover:bg-panel/80", open && "bg-panel shadow-[0_1px_2px_rgba(12,14,20,.05)] ring-1 ring-line")}>
          <Initial name={avatarName} photo={user.photo} mid />
          <span className="min-w-0 flex-1 leading-tight">
            <span className="block truncate text-[13.5px] font-semibold text-ink">{first}</span>
            <span className="block truncate text-[11.5px] text-ink-3">{workspace.plan.replace(/^./, (c) => c.toUpperCase())} plan</span>
          </span>
          <ChevronsUpDown className="size-4 shrink-0 text-ink-3 transition group-hover:text-ink-2" />
        </button>
      )}
      {variant === "sidebar" && !user.isGuest && free && (
        <Link href="/app/billing" onClick={() => onNavigate?.()} className="inline-flex h-8 shrink-0 items-center gap-1 rounded-full bg-ink px-3 text-[12px] font-semibold text-on-ink transition hover:bg-ink-hover"><CrownIc className="size-3.5" />Upgrade</Link>
      )}
      {variant === "sidebar" && user.isGuest && (
        <Link href="/signup" onClick={() => onNavigate?.()} className="inline-flex h-8 shrink-0 items-center rounded-full bg-ink px-3 text-[12px] font-semibold text-on-ink transition hover:bg-ink-hover">Save</Link>
      )}

      {open && (
        <div className={cn("absolute z-50 overflow-hidden rounded-[20px] bg-panel p-1.5 shadow-[0_0_0_1px_rgba(12,14,20,.07),0_16px_40px_-12px_rgba(12,14,20,.25),0_2px_6px_rgba(12,14,20,.05)] animate-palette",
          variant === "rail" ? "bottom-0 start-full ms-2 w-[280px]" : "bottom-full start-0 mb-2 w-full")}>
          {/* Who you are and your plan */}
          <div className="rounded-[14px] bg-soft/70 p-3">
            <div className="flex items-center gap-3">
              <Initial name={avatarName} photo={user.photo} big />
              <div className="min-w-0 flex-1">
                <p className="flex items-center gap-1.5 truncate text-[14px] font-semibold text-ink">
                  <span className="truncate">{name}</span>
                  <span className="shrink-0 rounded-full bg-panel px-1.5 py-px text-[10.5px] font-semibold capitalize text-ink-2 ring-1 ring-inset ring-line">{workspace.plan}</span>
                </p>
                <p className="mt-0.5 truncate text-[12px] text-ink-3">{user.isGuest ? "Saves automatically on this device" : user.email}</p>
              </div>
            </div>
            {user.isGuest ? (
              <Link href="/signup" onClick={go} className="mt-3 flex h-9 items-center justify-center gap-1.5 rounded-xl bg-ink text-[13px] font-semibold text-on-ink">Create a free account</Link>
            ) : (
              <Link href="/app/billing" onClick={go} className={cn("mt-3 flex h-9 items-center justify-center gap-1.5 rounded-xl text-[13px] font-semibold", free ? "bg-accent text-white" : "btn-soft text-ink")}>
                <CrownIc className="size-4" />{free ? "Upgrade your plan" : "Manage your plan"}
              </Link>
            )}
          </div>

          <div className="mt-1.5 space-y-0.5">
            <button type="button" onClick={() => { close(); onSearch(); }} className={cn(item, "lg:hidden")}>
              <Search className="size-[18px] text-ink-3" /><span className="flex-1">Search</span>
            </button>
            <Link href="/app/settings" onClick={go} className={item}><AccountIc className="size-[18px] text-ink-3" /><span className="flex-1">Account settings</span><ChevronRight className="size-3.5 text-ink-3 opacity-0 transition group-hover/i:opacity-100" /></Link>
            {!user.isGuest && <Link href="/app/billing" onClick={go} className={item}><CrownIc className="size-[18px] text-ink-3" /><span className="flex-1">Plan and billing</span><ChevronRight className="size-3.5 text-ink-3 opacity-0 transition group-hover/i:opacity-100" /></Link>}
            {user.isAdmin && <Link href="/admin" onClick={go} className={item}><ShieldIc className="size-[18px] text-ink-3" /><span className="flex-1">Platform admin</span><ChevronRight className="size-3.5 text-ink-3 opacity-0 transition group-hover/i:opacity-100" /></Link>}
          </div>

          <div className="mx-1 mt-1.5 border-t border-line/70 px-1.5 pb-1 pt-2.5">
            <p className="pb-1.5 text-[11.5px] font-medium text-ink-3">Appearance</p>
            <ThemeChoice />
          </div>

          <div className="mt-1.5 border-t border-line/70 pt-1.5">
            <form action="/auth/signout" method="post">
              <button className={cn(item, "text-ink-2 hover:text-bad")}><LogOut className="size-[18px] text-ink-3 group-hover/i:text-bad" />{user.isGuest ? "End guest session" : "Log out"}</button>
            </form>
          </div>

          <div className={cn("mt-1.5 items-center gap-2 rounded-xl bg-soft/60 px-3 py-2 text-[11.5px] text-ink-3", demo ? "flex" : "hidden lg:flex")}>
            {demo
              ? <span className="flex min-w-0 items-center gap-1.5" title="Websites are built from the built-in designs until a Claude API key is added in the server settings."><span className="size-1.5 shrink-0 rounded-full bg-[#f59e0b]" /><span className="truncate">Demo mode: built-in designs</span></span>
              : <span>Search anything</span>}
            <kbd className="ms-auto hidden rounded-[5px] bg-panel px-1.5 py-px font-sans text-[11px] font-medium text-ink-3 shadow-[0_0_0_1px_rgba(9,9,11,.08)] lg:inline">{shortcut}</kbd>
          </div>
        </div>
      )}
    </div>
  );
}

/** A friendly letter instead of a photo: the first letter of their name on a soft tile. */
function Initial({ name, big = false, mid = false, photo }: { name: string; big?: boolean; mid?: boolean; photo?: string | null }) {
  const letter = (name.trim()[0] || "?").toUpperCase();
  if (photo) return (
    // eslint-disable-next-line @next/next/no-img-element -- the person's own small profile photo
    <img src={photo} alt="" className={cn("shrink-0 rounded-full object-cover ring-1 ring-inset ring-black/10", big ? "size-11" : mid ? "size-9" : "size-[28px]")} />
  );
  return (
    <span aria-hidden className={cn("grid shrink-0 place-items-center rounded-full bg-gradient-to-b from-[#f3efff] to-[#e2daff] font-semibold text-[#3b1fa8] ring-1 ring-inset ring-[#3b1fa8]/10 dark:from-[#1e293b] dark:to-[#0f172a] dark:text-[#c7d2fe]", big ? "size-11 text-[16px]" : mid ? "size-9 text-[14px]" : "size-[28px] text-[12.5px]")}>
      {letter}
    </span>
  );
}
