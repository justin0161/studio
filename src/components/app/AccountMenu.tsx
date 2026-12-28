"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { ChevronDown, ChevronRight, LogOut, Search } from "lucide-react";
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
};

const item = "group/i flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-start text-[13.5px] font-medium text-ink-2 outline-none transition-colors hover:bg-soft hover:text-ink focus-visible:bg-soft focus-visible:text-ink";

/**
 * The avatar at the top right. Everything that isn't needed all the time lives here:
 * account, plan, appearance, search on phones, and signing out.
 */
export function AccountMenu({ user, workspace, demo, onSearch, shortcut }: Props) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const close = useCallback((focus = false) => { setOpen(false); if (focus) button.current?.focus(); }, []);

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
    <div className="relative" ref={ref} data-account-open={open || undefined}>
      <button ref={button} type="button" onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-haspopup="true" aria-label="Account and settings" data-tip={open ? undefined : "Your account"} data-tip-hint="Profile, plan, theme and sign out" data-tip-side="bottom"
        className={cn("btn-soft flex h-9 items-center gap-2 rounded-full p-[3px] pe-3 transition", open && "shadow-[0_0_0_1.5px_var(--color-accent)]")}>
        <Initial name={avatarName} photo={user.photo} />
        <span className="hidden max-w-[110px] truncate text-[13px] font-semibold text-ink sm:block">{first}</span>
        <ChevronDown className={cn("size-3.5 text-ink-3 transition-transform duration-200", open && "rotate-180")} />
      </button>

      {open && (
        <div className="absolute end-0 top-full z-50 mt-2 w-[min(300px,calc(100vw-24px))] origin-top-right overflow-hidden rounded-[20px] bg-panel p-1.5 shadow-[0_0_0_1px_rgba(12,14,20,.07),0_16px_40px_-12px_rgba(12,14,20,.25),0_2px_6px_rgba(12,14,20,.05)] animate-palette">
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
              <Link href="/signup" onClick={() => close()} className="mt-3 flex h-9 items-center justify-center gap-1.5 rounded-xl bg-ink text-[13px] font-semibold text-on-ink">Create a free account</Link>
            ) : (
              <Link href="/app/billing" onClick={() => close()} className={cn("mt-3 flex h-9 items-center justify-center gap-1.5 rounded-xl text-[13px] font-semibold", free ? "bg-accent text-white" : "btn-soft text-ink")}>
                <CrownIc className="size-4" />{free ? "Upgrade your plan" : "Manage your plan"}
              </Link>
            )}
          </div>

          <div className="mt-1.5 space-y-0.5">
            <button type="button" onClick={() => { close(); onSearch(); }} className={cn(item, "lg:hidden")}>
              <Search className="size-[18px] text-ink-3" /><span className="flex-1">Search</span>
            </button>
            <Link href="/app/settings" onClick={() => close()} className={item}><AccountIc className="size-[18px] text-ink-3" /><span className="flex-1">Account settings</span><ChevronRight className="size-3.5 text-ink-3 opacity-0 transition group-hover/i:opacity-100" /></Link>
            {!user.isGuest && <Link href="/app/billing" onClick={() => close()} className={item}><CrownIc className="size-[18px] text-ink-3" /><span className="flex-1">Plan and billing</span><ChevronRight className="size-3.5 text-ink-3 opacity-0 transition group-hover/i:opacity-100" /></Link>}
            {user.isAdmin && <Link href="/admin" onClick={() => close()} className={item}><ShieldIc className="size-[18px] text-ink-3" /><span className="flex-1">Platform admin</span><ChevronRight className="size-3.5 text-ink-3 opacity-0 transition group-hover/i:opacity-100" /></Link>}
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
function Initial({ name, big = false, photo }: { name: string; big?: boolean; photo?: string | null }) {
  const letter = (name.trim()[0] || "?").toUpperCase();
  if (photo) return (
    // eslint-disable-next-line @next/next/no-img-element -- the person's own small profile photo
    <img src={photo} alt="" className={cn("shrink-0 rounded-full object-cover ring-1 ring-inset ring-black/10", big ? "size-11" : "size-[28px]")} />
  );
  return (
    <span aria-hidden className={cn("grid shrink-0 place-items-center rounded-full bg-gradient-to-b from-[#f3efff] to-[#e2daff] font-semibold text-[#3b1fa8] ring-1 ring-inset ring-[#3b1fa8]/10 dark:from-[#1e293b] dark:to-[#0f172a] dark:text-[#c7d2fe]", big ? "size-11 text-[16px]" : "size-[28px] text-[12.5px]")}>
      {letter}
    </span>
  );
}
