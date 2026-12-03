"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { Check, ChevronDown, LogOut, Menu, Plus, Shield, Sparkles, X } from "lucide-react";
import { Logo } from "@/components/ui";
import { cn } from "@/lib/utils";
import { switchWorkspace, createWorkspace } from "@/app/actions/workspace";

type Props = {
  user: { name: string; email: string; isAdmin: boolean; isGuest: boolean };
  workspace: { id: string; name: string; plan: string };
  workspaces: { id: string; name: string; role: string }[];
  unreadLeads: number;
  demo: boolean;
};

const TABS = [
  { href: "/app", label: "Websites", match: ["/app", "/app/sites", "/app/create", "/app/templates"] },
  { href: "/app/hosting", label: "Hosting", match: ["/app/hosting", "/app/domains"] },
  { href: "/app/leads", label: "Enquiries", match: ["/app/leads"], badge: true },
  { href: "/app/analytics", label: "Analytics", match: ["/app/analytics"] },
  { href: "/app/settings", label: "Settings", match: ["/app/settings", "/app/team", "/app/billing"] },
] as const;

function isActive(path: string, match: readonly string[]) {
  return match.some((m) => (m === "/app" ? path === "/app" : path === m || path.startsWith(m + "/")));
}

function AccountMenu({ user, workspace, workspaces, demo }: Omit<Props, "unreadLeads">) {
  const [open, setOpen] = useState(false);
  const [pending, start] = useTransition();
  const router = useRouter();
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => { if (!ref.current?.contains(e.target as Node)) setOpen(false); };
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", esc);
    return () => { document.removeEventListener("mousedown", close); document.removeEventListener("keydown", esc); };
  }, [open]);

  const initial = (user.name || user.email || "?").charAt(0).toUpperCase();
  return (
    <div className="relative" ref={ref}>
      <button onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-label="Account menu"
        className="flex items-center gap-2 rounded-full border border-line bg-panel py-1 pl-1 pr-2.5 transition hover:border-line-2">
        <span className="flex size-7 items-center justify-center rounded-full bg-gradient-to-br from-accent to-[#8b7bff] text-[12px] font-semibold text-white">{initial}</span>
        <span className="hidden max-w-[140px] truncate text-[13px] font-medium sm:block">{workspace.name}</span>
        <ChevronDown className="size-3.5 text-ink-3" />
      </button>
      {open && (
        <div className="absolute right-0 z-50 mt-2 w-72 rounded-2xl border border-line bg-panel p-1.5 shadow-[0_20px_50px_-12px_rgba(22,20,15,.25)] animate-fade-up">
          <div className="px-3 pb-2.5 pt-2">
            <p className="truncate text-sm font-semibold">{user.name || "Your account"}</p>
            <p className="truncate text-xs text-ink-3">{user.isGuest ? "Guest session" : user.email}</p>
          </div>
          <div className="border-t border-line pt-1.5">
            <p className="px-3 py-1 text-[11px] font-medium uppercase tracking-wider text-ink-3">Workspace</p>
            {workspaces.map((w) => (
              <button key={w.id} disabled={pending} onClick={() => start(async () => { await switchWorkspace(w.id); setOpen(false); router.refresh(); })}
                className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-[13px] hover:bg-soft">
                <span className="flex size-6 items-center justify-center rounded-md bg-ink text-[11px] font-semibold text-white">{w.name.charAt(0).toUpperCase()}</span>
                <span className="flex-1 truncate">{w.name}</span>
                {w.id === workspace.id ? <Check className="size-4 text-accent" /> : <span className="text-[11px] capitalize text-ink-3">{w.role}</span>}
              </button>
            ))}
            <button disabled={pending} onClick={() => { const name = prompt("Name your new workspace (for example a client or brand):"); if (name) start(async () => { const r = await createWorkspace(name); if (!r.ok) alert(r.error); setOpen(false); router.push("/app"); router.refresh(); }); }}
              className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-[13px] text-ink-2 hover:bg-soft">
              <span className="flex size-6 items-center justify-center rounded-md border border-dashed border-line-2"><Plus className="size-3.5" /></span> New workspace
            </button>
          </div>
          <div className="mt-1 border-t border-line pt-1.5">
            <p className="px-3 py-1.5 text-[12px] text-ink-3">{workspace.plan} plan</p>
            {demo && (
              <p className="mx-1.5 mb-1.5 flex gap-2 rounded-lg bg-warn-soft px-2.5 py-2 text-[12px] leading-snug text-warn">
                <Sparkles className="mt-0.5 size-3.5 shrink-0" />AI demo mode: sites are made by the built-in designer until a Claude API key is added.
              </p>
            )}
            {user.isAdmin && <Link href="/admin" onClick={() => setOpen(false)} className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-[13px] hover:bg-soft"><Shield className="size-4 text-ink-3" />Admin</Link>}
            <form action="/auth/signout" method="post">
              <button className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-[13px] hover:bg-soft"><LogOut className="size-4 text-ink-3" />{user.isGuest ? "End guest session" : "Log out"}</button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export function TopBar(props: Props) {
  const path = usePathname();
  const [mobile, setMobile] = useState(false);
  return (
    <>
      {props.user.isGuest && (
        <div className="bg-ink px-4 py-2 text-center text-[12.5px] text-white/80">
          You&apos;re trying Caspa Studio as a guest. Your work is kept in this browser.{" "}
          <Link href="/signup" className="font-medium text-white underline underline-offset-2">Save it to an account</Link>
        </div>
      )}
      <header className="sticky top-0 z-40 border-b border-line/80 bg-white/80 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-7xl items-center gap-6 px-4 sm:px-8">
          <Link href="/app" className="shrink-0"><Logo /></Link>
          <nav className="hidden items-center gap-1 md:flex">
            {TABS.map((t) => {
              const active = isActive(path, t.match);
              return (
                <Link key={t.href} href={t.href}
                  className={cn("relative flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[14px] font-medium transition-colors",
                    active ? "bg-ink text-white" : "text-ink-2 hover:bg-soft hover:text-ink")}>
                  {t.label}
                  {"badge" in t && props.unreadLeads > 0 && (
                    <span className={cn("rounded-full px-1.5 text-[11px] font-semibold", active ? "bg-white text-ink" : "bg-accent text-white")}>{props.unreadLeads}</span>
                  )}
                </Link>
              );
            })}
          </nav>
          <div className="ml-auto flex items-center gap-2.5">
            <Link href="/app/create" className="hidden h-9 items-center gap-1.5 rounded-full bg-accent px-4 text-[13.5px] font-medium text-white shadow-[0_4px_14px_-4px_rgba(75,63,209,.6)] transition hover:bg-accent-ink sm:inline-flex">
              <Sparkles className="size-4" /> New website
            </Link>
            <AccountMenu {...props} />
            <button onClick={() => setMobile(true)} className="rounded-full p-2 hover:bg-soft md:hidden" aria-label="Open menu"><Menu className="size-5" /></button>
          </div>
        </div>
      </header>
      {mobile && (
        <div className="fixed inset-0 z-50 md:hidden">
          <div className="absolute inset-0 bg-black/30" onClick={() => setMobile(false)} />
          <div className="absolute inset-x-3 top-3 rounded-3xl bg-panel p-4 shadow-2xl animate-fade-up">
            <div className="flex items-center justify-between"><Logo /><button onClick={() => setMobile(false)} className="rounded-full p-2 hover:bg-soft" aria-label="Close menu"><X className="size-5" /></button></div>
            <nav className="mt-4 grid gap-1">
              {TABS.map((t) => (
                <Link key={t.href} href={t.href} onClick={() => setMobile(false)}
                  className={cn("flex items-center justify-between rounded-2xl px-4 py-3 text-[15px] font-medium", isActive(path, t.match) ? "bg-soft text-ink" : "text-ink-2")}>
                  {t.label}
                  {"badge" in t && props.unreadLeads > 0 && <span className="rounded-full bg-accent px-2 text-xs font-semibold text-white">{props.unreadLeads}</span>}
                </Link>
              ))}
            </nav>
            <Link href="/app/create" onClick={() => setMobile(false)} className="mt-3 flex h-12 items-center justify-center gap-2 rounded-2xl bg-accent font-medium text-white"><Sparkles className="size-4" />New website</Link>
          </div>
        </div>
      )}
    </>
  );
}
