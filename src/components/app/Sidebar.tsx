"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import {
  BarChart3, ChevronsUpDown, CreditCard, Globe, Inbox, LayoutDashboard, LayoutTemplate, LogOut, Menu, Plus, Settings, Shield,
  Sparkles, Users, X, PanelsTopLeft, Check,
} from "lucide-react";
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

const NAV = [
  { href: "/app", label: "Overview", icon: LayoutDashboard, exact: true },
  { href: "/app/sites", label: "My websites", icon: PanelsTopLeft },
  { href: "/app/create", label: "Create with AI", icon: Sparkles },
  { href: "/app/templates", label: "Templates", icon: LayoutTemplate },
  { href: "/app/domains", label: "Domains & hosting", icon: Globe },
  { href: "/app/analytics", label: "Analytics", icon: BarChart3 },
  { href: "/app/leads", label: "Leads & forms", icon: Inbox, badge: "leads" },
  { href: "/app/billing", label: "Billing & plans", icon: CreditCard },
  { href: "/app/team", label: "Team", icon: Users },
  { href: "/app/settings", label: "Settings", icon: Settings },
] as const;

function WorkspaceSwitcher({ workspace, workspaces }: Pick<Props, "workspace" | "workspaces">) {
  const [open, setOpen] = useState(false);
  const [pending, start] = useTransition();
  const router = useRouter();
  return (
    <div className="relative">
      <button onClick={() => setOpen((o) => !o)} className="flex w-full items-center gap-2.5 rounded-xl border border-line bg-panel px-2.5 py-2 text-left transition hover:border-line-2" aria-expanded={open}>
        <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-ink text-[13px] font-semibold text-white">{workspace.name.charAt(0).toUpperCase()}</span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-[13px] font-semibold">{workspace.name}</span>
          <span className="block text-[11px] text-ink-3">{workspace.plan} plan</span>
        </span>
        <ChevronsUpDown className="size-4 text-ink-3" />
      </button>
      {open && (
        <div className="absolute inset-x-0 z-50 mt-1.5 rounded-xl border border-line bg-panel p-1.5 shadow-xl animate-fade-up">
          <p className="px-2 py-1.5 text-[11px] font-medium uppercase tracking-wider text-ink-3">Workspaces</p>
          {workspaces.map((w) => (
            <button key={w.id} disabled={pending} onClick={() => start(async () => { await switchWorkspace(w.id); setOpen(false); router.refresh(); })}
              className="flex w-full items-center gap-2 rounded-lg px-2 py-2 text-left text-[13px] hover:bg-soft">
              <span className="flex-1 truncate">{w.name}</span>
              <span className="text-[11px] capitalize text-ink-3">{w.role}</span>
              {w.id === workspace.id && <Check className="size-3.5 text-accent" />}
            </button>
          ))}
          <button disabled={pending} onClick={() => { const name = prompt("Name your new workspace (for example a client or brand):"); if (name) start(async () => { const r = await createWorkspace(name); if (!r.ok) alert(r.error); setOpen(false); router.push("/app"); router.refresh(); }); }}
            className="mt-1 flex w-full items-center gap-2 rounded-lg border-t border-line px-2 py-2 text-left text-[13px] text-ink-2 hover:bg-soft">
            <Plus className="size-3.5" /> New workspace
          </button>
        </div>
      )}
    </div>
  );
}

function NavList({ unreadLeads, isAdmin, onNavigate }: { unreadLeads: number; isAdmin: boolean; onNavigate?: () => void }) {
  const path = usePathname();
  const items = [...NAV, ...(isAdmin ? [{ href: "/admin", label: "Admin", icon: Shield } as const] : [])];
  return (
    <nav className="space-y-0.5">
      {items.map((item) => {
        const active = "exact" in item && item.exact ? path === item.href : path === item.href || path.startsWith(item.href + "/");
        return (
          <Link key={item.href} href={item.href} onClick={onNavigate}
            className={cn("group flex items-center gap-2.5 rounded-lg px-2.5 py-[7px] text-[13.5px] transition-colors",
              active ? "bg-panel font-medium text-ink shadow-[0_1px_2px_rgba(16,16,40,.06)] ring-1 ring-line" : "text-ink-2 hover:bg-panel/70 hover:text-ink")}>
            <item.icon className={cn("size-[17px]", active ? "text-accent" : "text-ink-3 group-hover:text-ink-2")} strokeWidth={1.9} />
            <span className="flex-1">{item.label}</span>
            {"badge" in item && unreadLeads > 0 && <span className="rounded-full bg-accent px-1.5 text-[11px] font-semibold text-white">{unreadLeads}</span>}
          </Link>
        );
      })}
    </nav>
  );
}

function UserBlock({ user }: Pick<Props, "user">) {
  return (
    <div className="flex items-center gap-2.5 rounded-xl px-2 py-2">
      <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-accent-soft text-[13px] font-semibold text-accent-ink">{(user.name || user.email).charAt(0).toUpperCase()}</span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[13px] font-medium">{user.name || "Account"}</span>
        <span className="block truncate text-[11px] text-ink-3">{user.isGuest ? "Guest session" : user.email}</span>
      </span>
      <form action="/auth/signout" method="post">
        <button className="rounded-md p-1.5 text-ink-3 hover:bg-soft hover:text-ink" title="Log out" aria-label="Log out"><LogOut className="size-4" /></button>
      </form>
    </div>
  );
}

export function Sidebar(props: Props) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const inner = (
    <>
      <div className="px-2 pb-4 pt-1"><Link href="/app"><Logo /></Link></div>
      <WorkspaceSwitcher workspace={props.workspace} workspaces={props.workspaces} />
      <Link href="/app/create" onClick={() => setMobileOpen(false)} className="mt-4 flex items-center justify-center gap-2 rounded-[10px] bg-accent py-2.5 text-sm font-medium text-white shadow-[0_1px_2px_rgba(30,20,120,.25)] transition hover:bg-accent-ink">
        <Plus className="size-4" /> New website
      </Link>
      <div className="mt-5 flex-1 overflow-y-auto"><NavList unreadLeads={props.unreadLeads} isAdmin={props.user.isAdmin} onNavigate={() => setMobileOpen(false)} /></div>
      {props.user.isGuest && (
        <div className="mb-3 rounded-xl border border-accent/20 bg-accent-soft p-3 text-[12px] leading-snug text-accent-ink">
          <p className="font-semibold">You&apos;re testing as a guest</p>
          <p className="mt-0.5 opacity-90">Your work is saved to this browser&apos;s guest session. Logging out ends it.</p>
          <Link href="/signup" className="mt-1.5 inline-block font-medium underline">Create a real account</Link>
        </div>
      )}
      {props.demo && (
        <div className="mb-3 rounded-xl border border-warn/20 bg-warn-soft p-3 text-[12px] leading-snug text-warn">
          <p className="font-semibold">AI demo mode</p>
          <p className="mt-0.5 opacity-90">Sites are generated by the built-in designer. Add a Claude API key to switch on full AI.</p>
        </div>
      )}
      <div className="border-t border-line pt-2"><UserBlock user={props.user} /></div>
    </>
  );
  return (
    <>
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-[248px] flex-col border-r border-line bg-[#f7f7fa] p-3 lg:flex">{inner}</aside>
      <div className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-line bg-panel/90 px-4 backdrop-blur lg:hidden">
        <Link href="/app"><Logo /></Link>
        <button onClick={() => setMobileOpen(true)} className="rounded-lg p-2 hover:bg-soft" aria-label="Open menu"><Menu className="size-5" /></button>
      </div>
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-black/30" onClick={() => setMobileOpen(false)} />
          <aside className="absolute inset-y-0 left-0 flex w-[280px] flex-col bg-[#f7f7fa] p-3 shadow-2xl animate-fade-up">
            <button onClick={() => setMobileOpen(false)} className="absolute right-3 top-3 rounded-lg p-1.5 hover:bg-soft" aria-label="Close menu"><X className="size-5" /></button>
            {inner}
          </aside>
        </div>
      )}
    </>
  );
}
