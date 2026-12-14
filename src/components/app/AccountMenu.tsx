"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { ChevronDown, ChevronRight, Crown, Globe, LogOut, Search, Settings, Shield, Sparkles } from "lucide-react";
import { LanguageDialog, useCurrentLang } from "@/i18n/LanguagePicker";
import { languageNames } from "@/i18n/languages";
import { ThemeChoice } from "@/components/theme/ThemeToggle";
import { cn } from "@/lib/utils";
import { UserAvatar } from "./UserAvatar";
import { LevelSwitch } from "./LevelSwitch";
import type { Level } from "@/lib/modes";

type Props = {
  user: { name: string; photo?: string | null; email: string; isAdmin: boolean; isGuest: boolean };
  workspace: { plan: string; planId: string };
  /** Websites are built from the built-in designs (no live AI). */
  demo: boolean;
  /** Opens search (shown in the menu on phones, where the top bar has no search box). */
  onSearch: () => void;
  shortcut: string;
  level: Level;
  onLevel: (l: Level) => void;
};

const item = "flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-start text-[13px] text-ink-2 outline-none transition-colors hover:bg-soft hover:text-ink focus-visible:bg-soft focus-visible:text-ink";

/**
 * The avatar at the top right. Everything that isn't needed all the time lives here:
 * account, plan, language, appearance, search on phones, and signing out.
 */
export function AccountMenu({ user, workspace, demo, onSearch, shortcut, level, onLevel }: Props) {
  const [open, setOpen] = useState(false);
  const [lang, setLang] = useState(false);
  const current = useCurrentLang();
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
  const photo = user.isGuest ? null : user.photo;
  const free = workspace.planId === "free";
  const langName = current === "en" ? "English" : languageNames(current).native;

  return (
    <div className="relative" ref={ref} data-account-open={open || undefined}>
      <button ref={button} type="button" onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-haspopup="true" aria-label="Account and settings"
        className={cn("flex h-9 items-center gap-1 rounded-full p-0.5 pe-1.5 transition hover:bg-soft", open && "bg-soft")}>
        <UserAvatar name={avatarName} photo={photo} size={30} />
        <ChevronDown className={cn("size-3.5 text-ink-3 transition-transform duration-200", open && "rotate-180")} />
      </button>

      {open && (
        <div className="absolute end-0 top-full z-50 mt-2 w-[min(296px,calc(100vw-24px))] origin-top-right overflow-hidden rounded-2xl bg-panel shadow-pop ring-1 ring-ink/[.06] animate-palette">
          <div className="flex items-center gap-3 px-4 pb-3 pt-4">
            <UserAvatar name={avatarName} photo={photo} size={40} />
            <div className="min-w-0 flex-1">
              <p className="truncate text-[13.5px] font-semibold text-ink">{name}</p>
              <p className="truncate text-[12px] text-ink-3">{user.isGuest ? "Not saved to an account yet" : user.email}</p>
            </div>
          </div>

          <div className="px-3 pb-2">
            <Link href="/app/billing" onClick={() => close()} className="group flex items-center gap-2 rounded-xl px-3 py-2 ring-1 ring-inset ring-line transition hover:bg-soft">
              <span className="text-[12.5px] text-ink-3"><span className="font-semibold capitalize text-ink">{workspace.plan}</span> plan</span>
              <span className="ms-auto inline-flex items-center text-[12.5px] font-medium text-ink-2 group-hover:text-ink">
                {free ? "Upgrade" : "Manage"}<ChevronRight className="size-3.5 transition-transform group-hover:translate-x-0.5" />
              </span>
            </Link>
          </div>

          <div className="border-t border-line p-1.5">
            <button type="button" onClick={() => { close(); onSearch(); }} className={cn(item, "lg:hidden")}>
              <Search className="size-4 text-ink-3" /><span className="flex-1">Search</span>
            </button>
            <button type="button" onClick={() => { close(); setLang(true); }} className={item}>
              <Globe className="size-4 text-ink-3" /><span className="flex-1">Language</span><span translate="no" className="text-[12px] text-ink-3">{langName}</span>
            </button>
            <div className="px-2.5 pb-1.5 pt-1">
              <p className="pb-1.5 text-[12px] text-ink-3">Appearance</p>
              <ThemeChoice />
            </div>
            <div className="px-2.5 pb-1.5 pt-1">
              <p className="pb-1.5 text-[12px] text-ink-3">How much to show</p>
              <LevelSwitch level={level} onLevel={onLevel} />
            </div>
          </div>

          <div className="border-t border-line p-1.5">
            <Link href="/app/settings" onClick={() => close()} className={item}><Settings className="size-4 text-ink-3" />Account settings</Link>
            {!user.isGuest && <Link href="/app/billing" onClick={() => close()} className={item}><Crown className="size-4 text-ink-3" />Upgrade &amp; plan</Link>}
            {user.isAdmin && <Link href="/admin" onClick={() => close()} className={item}><Shield className="size-4 text-ink-3" />Platform admin</Link>}
            {user.isGuest && <Link href="/signup" onClick={() => close()} className={item}><Sparkles className="size-4 text-ink-3" />Create a free account</Link>}
            <form action="/auth/signout" method="post">
              <button className={item}><LogOut className="size-4 text-ink-3" />{user.isGuest ? "End guest session" : "Log out"}</button>
            </form>
          </div>

          <div className={cn("items-center gap-2 border-t border-line bg-soft/50 px-4 py-2.5 text-[11.5px] text-ink-3", demo ? "flex" : "hidden lg:flex")}>
            {demo
              ? <span className="flex min-w-0 items-center gap-1.5" title="Websites are built from the built-in designs until a Claude API key is added in the server settings."><span className="size-1.5 shrink-0 rounded-full bg-[#f59e0b]" /><span className="truncate">Demo mode: built-in designs</span></span>
              : <span className="hidden lg:inline">Search anything</span>}
            <kbd className="ms-auto hidden rounded-[5px] bg-panel px-1.5 py-px font-sans text-[11px] font-medium text-ink-3 shadow-[0_0_0_1px_rgba(9,9,11,.08)] lg:inline">{shortcut}</kbd>
          </div>
        </div>
      )}
      {lang && <LanguageDialog ai={!demo} current={current} onClose={() => setLang(false)} />}
    </div>
  );
}
