"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore, useTransition, type ComponentType, type ReactNode } from "react";
import {
  BarChart3, Bell, Check, ChevronRight, ChevronsUpDown, Inbox, LayoutGrid, LayoutTemplate, LogOut, Menu, MoreHorizontal, PanelLeftClose,
  PanelLeftOpen, Plus, Search, Server, Settings, Shield, Sparkles, X,
} from "lucide-react";
import { Logo, LogoMark } from "@/components/ui";
import { cn } from "@/lib/utils";
import { switchWorkspace, createWorkspace } from "@/app/actions/workspace";
import { CommandPalette, type PaletteSite, type PaletteTemplate } from "./CommandPalette";

type Props = {
  children: ReactNode;
  collapsed: boolean;
  user: { name: string; email: string; isAdmin: boolean; isGuest: boolean };
  workspace: { id: string; name: string; plan: string; maxWebsites: number };
  workspaces: { id: string; name: string; role: string }[];
  unreadLeads: number;
  demo: boolean;
  sites: PaletteSite[];
  templates: PaletteTemplate[];
};

type Icon = ComponentType<{ className?: string }>;
type NavItem = { href: string; label: string; icon: Icon; match: string[]; badge?: number; hint?: string; children?: { href: string; label: string }[] };

function isActive(path: string, match: string[]) {
  return match.some((m) => (m === "/app" ? path === "/app" : path === m || path.startsWith(m + "/")));
}

/** Closes a popover when the user clicks outside it or presses Escape. */
function useDismiss(open: boolean, close: () => void) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const down = (e: MouseEvent) => { if (!ref.current?.contains(e.target as Node)) close(); };
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") close(); };
    document.addEventListener("mousedown", down);
    document.addEventListener("keydown", esc);
    return () => { document.removeEventListener("mousedown", down); document.removeEventListener("keydown", esc); };
  }, [open, close]);
  return ref;
}

const noop = () => () => {};
/** "⌘K" on Apple devices, "Ctrl K" everywhere else. */
function useShortcutLabel() {
  return useSyncExternalStore(noop, () => (/Mac|iPhone|iPad/.test(navigator.platform) ? "⌘K" : "Ctrl K"), () => "⌘K");
}

/** Hover label for the compact (icon-only) sidebar. */
function Tip({ show, children }: { show: boolean; children: ReactNode }) {
  if (!show) return null;
  return (
    <span role="tooltip" className="pointer-events-none absolute left-full top-1/2 z-50 ml-3 -translate-y-1/2 whitespace-nowrap rounded-lg bg-ink px-2.5 py-1.5 text-[12.5px] font-medium text-white opacity-0 shadow-lg transition-opacity duration-150 group-hover:opacity-100 group-focus-visible:opacity-100">
      {children}
    </span>
  );
}

function WorkspaceSwitcher({ workspace, workspaces, rail }: Pick<Props, "workspace" | "workspaces"> & { rail: boolean }) {
  const [open, setOpen] = useState(false);
  const [pending, start] = useTransition();
  const router = useRouter();
  const close = useCallback(() => setOpen(false), []);
  const ref = useDismiss(open, close);
  const initial = workspace.name.charAt(0).toUpperCase() || "W";
  return (
    <div className="relative" ref={ref}>
      <button onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-label={`Workspace: ${workspace.name}. Switch workspace`}
        className={cn("group relative flex w-full items-center gap-2.5 rounded-xl text-left transition",
          rail ? "justify-center p-1.5 hover:bg-ink/[.05]" : "p-1.5 hover:bg-ink/[.05]")}>
        <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-accent to-[#8b7bff] text-[13px] font-semibold text-white shadow-[inset_0_1px_0_rgba(255,255,255,.25)]">{initial}</span>
        {!rail && (
          <>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-[13.5px] font-semibold leading-tight">{workspace.name}</span>
              <span className="block truncate text-[12px] leading-tight text-ink-3">{workspace.plan} plan</span>
            </span>
            <ChevronsUpDown className="size-4 shrink-0 text-ink-3" />
          </>
        )}
        <Tip show={rail}>{workspace.name}</Tip>
      </button>
      {open && (
        <div className={cn("absolute z-50 mt-2 w-64 rounded-2xl bg-panel p-1.5 shadow-pop animate-fade-up", rail ? "left-full top-0 ml-2 mt-0" : "left-0")}>
          <p className="px-3 pb-1 pt-1.5 text-[11px] font-medium uppercase tracking-wider text-ink-3">Workspaces</p>
          {workspaces.map((w) => (
            <button key={w.id} disabled={pending} onClick={() => start(async () => { await switchWorkspace(w.id); setOpen(false); router.refresh(); })}
              className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-[13px] hover:bg-soft">
              <span className="flex size-6 items-center justify-center rounded-md bg-ink text-[11px] font-semibold text-white">{w.name.charAt(0).toUpperCase()}</span>
              <span className="flex-1 truncate">{w.name}</span>
              {w.id === workspace.id ? <Check className="size-4 text-accent" /> : <span className="text-[11px] capitalize text-ink-3">{w.role}</span>}
            </button>
          ))}
          <button disabled={pending}
            onClick={() => { const name = prompt("Name your new workspace (for example a client or brand):"); if (name) start(async () => { const r = await createWorkspace(name); if (!r.ok) alert(r.error); setOpen(false); router.push("/app"); router.refresh(); }); }}
            className="mt-1 flex w-full items-center gap-2.5 rounded-lg border-t border-line px-3 py-2 text-left text-[13px] text-ink-2 hover:bg-soft">
            <span className="flex size-6 items-center justify-center rounded-md border border-dashed border-line-2"><Plus className="size-3.5" /></span> New workspace
          </button>
        </div>
      )}
    </div>
  );
}

function UserMenu({ user, rail }: { user: Props["user"]; rail: boolean }) {
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);
  const ref = useDismiss(open, close);
  const label = user.isGuest ? "Guest" : user.name || user.email.split("@")[0] || "Your account";
  return (
    <div className="relative" ref={ref}>
      <button onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-label="Account menu"
        className={cn("group relative flex w-full items-center gap-2.5 rounded-xl p-1.5 text-left transition hover:bg-ink/[.05]", rail && "justify-center")}>
        <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-ink text-[12px] font-semibold text-white">{label.charAt(0).toUpperCase()}</span>
        {!rail && (
          <>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-[13px] font-medium leading-tight">{label}</span>
              <span className="block truncate text-[11.5px] leading-tight text-ink-3">{user.isGuest ? "Guest session" : user.email}</span>
            </span>
            <MoreHorizontal className="size-4 shrink-0 text-ink-3" />
          </>
        )}
        <Tip show={rail}>Account</Tip>
      </button>
      {open && (
        <div className={cn("absolute bottom-full z-50 mb-2 w-60 rounded-2xl bg-panel p-1.5 shadow-pop animate-fade-up", rail ? "left-0" : "inset-x-0 w-auto")}>
          <Link href="/app/settings" onClick={close} className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-[13px] hover:bg-soft"><Settings className="size-4 text-ink-3" />Account settings</Link>
          {user.isAdmin && <Link href="/admin" onClick={close} className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-[13px] hover:bg-soft"><Shield className="size-4 text-ink-3" />Platform admin</Link>}
          <form action="/auth/signout" method="post">
            <button className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-[13px] hover:bg-soft"><LogOut className="size-4 text-ink-3" />{user.isGuest ? "End guest session" : "Log out"}</button>
          </form>
        </div>
      )}
    </div>
  );
}

const NAV: (Omit<NavItem, "badge" | "hint">)[] = [
  { href: "/app", label: "Websites", icon: LayoutGrid, match: ["/app", "/app/sites"] },
  { href: "/app/templates", label: "Templates", icon: LayoutTemplate, match: ["/app/templates"] },
  { href: "/app/hosting", label: "Hosting", icon: Server, match: ["/app/hosting", "/app/domains"] },
  { href: "/app/leads", label: "Enquiries", icon: Inbox, match: ["/app/leads"] },
  { href: "/app/analytics", label: "Analytics", icon: BarChart3, match: ["/app/analytics"] },
];
const SETTINGS: NavItem = {
  href: "/app/settings", label: "Settings", icon: Settings, match: ["/app/settings", "/app/team", "/app/billing"],
  children: [{ href: "/app/settings", label: "Account" }, { href: "/app/team", label: "Team" }, { href: "/app/billing", label: "Plan & billing" }],
};

function SidebarBody(props: Props & { rail: boolean; onToggleRail?: () => void; onNavigate?: () => void; onSearch: () => void; mobile?: boolean }) {
  const { rail, user, workspace, sites, unreadLeads, onNavigate, onSearch } = props;
  const path = usePathname();

  const nav: NavItem[] = NAV.map((n) => ({
    ...n,
    badge: n.href === "/app/leads" ? unreadLeads : undefined,
    hint: n.href === "/app/templates" ? String(props.templates.length) : n.href === "/app" && sites.length ? String(sites.length) : undefined,
  }));

  const item = (n: NavItem) => {
    const active = isActive(path, n.match);
    const I = n.icon;
    return (
      <li key={n.href}>
        <Link href={n.href} onClick={onNavigate} aria-current={active ? "page" : undefined}
          className={cn("group relative flex h-9 items-center gap-3 rounded-[10px] text-[14px] font-medium transition-[background-color,color,box-shadow] duration-150",
            rail ? "justify-center" : "px-2.5",
            active ? "bg-panel text-ink shadow-[0_0_0_1px_rgba(17,17,24,.06),0_1px_2px_rgba(17,17,24,.06),0_4px_12px_-6px_rgba(17,17,24,.12)]" : "text-ink-2 hover:bg-ink/[.045] hover:text-ink")}>
          {active && !rail && <span aria-hidden className="absolute -left-3 top-2 h-5 w-[3px] rounded-r-full bg-gradient-to-b from-accent to-[#8b7bff]" />}
          <I className={cn("size-[18px] shrink-0 transition-colors", active ? "text-accent" : "text-ink-3 group-hover:text-ink-2")} />
          {!rail && <span className="flex-1 truncate">{n.label}</span>}
          {!rail && !!n.badge && <span className="min-w-5 rounded-full bg-accent px-1.5 py-px text-center text-[11px] font-semibold tabular-nums text-white shadow-[0_2px_6px_-2px_rgba(75,63,209,.7)]">{n.badge}</span>}
          {!rail && !n.badge && n.hint && <span className="text-[12px] tabular-nums text-ink-3">{n.hint}</span>}
          {rail && !!n.badge && <span className="absolute right-1.5 top-1.5 size-2 rounded-full bg-accent ring-2 ring-bg" />}
          <Tip show={rail}>{n.label}{n.badge ? ` · ${n.badge} new` : ""}</Tip>
        </Link>
        {!rail && active && n.children && (
          <ul className="relative ml-[21px] mt-1 space-y-0.5 border-l border-line-2 pl-3">
            {n.children.map((c) => {
              const on = path === c.href || path.startsWith(c.href + "/");
              return (
                <li key={c.href}>
                  <Link href={c.href} onClick={onNavigate} aria-current={on ? "page" : undefined}
                    className={cn("relative flex h-8 items-center rounded-lg px-2.5 text-[13.5px] transition-colors",
                      on ? "font-semibold text-ink before:absolute before:-left-[13px] before:top-1.5 before:h-5 before:w-[2px] before:rounded-full before:bg-accent" : "text-ink-2 hover:bg-ink/[.045] hover:text-ink")}>
                    {c.label}
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </li>
    );
  };

  const shown = sites.slice(0, 6);
  const used = sites.length;
  const creating = path === "/app/create";
  const full = used >= workspace.maxWebsites;

  return (
    <div className={cn("flex h-full flex-col", !rail && "overflow-y-auto overscroll-contain [scrollbar-width:thin]")}>
      {/* Brand */}
      <div className={cn("flex h-[60px] shrink-0 items-center", rail ? "justify-center" : "justify-between pl-[18px] pr-3")}>
        <Link href="/app" onClick={onNavigate} aria-label="Caspa Studio home" className="rounded-lg">{rail ? <LogoMark className="size-[30px]" /> : <Logo className="text-[15px]" />}</Link>
        {!rail && props.onToggleRail && (
          <button onClick={props.onToggleRail} className="rounded-lg p-1.5 text-ink-3 transition hover:bg-ink/[.05] hover:text-ink" aria-label="Collapse sidebar" title="Collapse sidebar (Ctrl+\)">
            <PanelLeftClose className="size-[18px]" />
          </button>
        )}
      </div>

      <div className="space-y-1.5 px-3">
        <WorkspaceSwitcher workspace={workspace} workspaces={props.workspaces} rail={rail} />
        {props.mobile && (
          <button onClick={onSearch} aria-label="Search or jump to"
            className="flex h-9 w-full items-center gap-2.5 rounded-[10px] bg-panel px-2.5 text-[13.5px] text-ink-3 shadow-card">
            <Search className="size-4 shrink-0" /><span className="flex-1 text-left">Search or jump to…</span>
          </button>
        )}
        <Link href="/app/create" onClick={onNavigate} aria-current={creating ? "page" : undefined}
          className={cn("group relative mt-1 flex h-10 items-center justify-center gap-2 overflow-hidden rounded-[11px] bg-gradient-to-b from-[#5a4ee0] to-accent text-[14px] font-medium text-white shadow-[0_1px_0_rgba(255,255,255,.22)_inset,0_0_0_1px_rgba(58,47,176,.9),0_8px_20px_-10px_rgba(75,63,209,.9)] transition hover:brightness-110",
            creating && "ring-2 ring-accent/30 ring-offset-2 ring-offset-bg")}>
          <span aria-hidden className="absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/25 to-transparent transition-transform duration-700 group-hover:translate-x-full" />
          <Sparkles className="relative size-4" />{!rail && <span className="relative">New website</span>}
          <Tip show={rail}>New website</Tip>
        </Link>
      </div>

      <nav aria-label="Main" className="mt-5 flex-1 px-3 pb-4">
        {!rail && <p className="px-2.5 pb-1.5 text-[11px] font-semibold uppercase tracking-[0.09em] text-ink-3/80">Workspace</p>}
        <ul className="space-y-0.5">{nav.map(item)}</ul>

        {!rail && (
          <div className="mt-6">
            <div className="flex items-center justify-between px-2.5 pb-1.5">
              <p className="text-[11px] font-semibold uppercase tracking-[0.09em] text-ink-3/80">Your websites</p>
              <Link href="/app/create" onClick={onNavigate} className="rounded-md p-0.5 text-ink-3 hover:bg-ink/[.05] hover:text-ink" aria-label="Create a website"><Plus className="size-3.5" /></Link>
            </div>
            {shown.length === 0 ? (
              <Link href="/app/create" onClick={onNavigate} className="mx-0.5 flex items-center gap-2.5 rounded-xl border border-dashed border-line-2 px-3 py-2.5 text-[12.5px] leading-snug text-ink-3 transition hover:border-accent/40 hover:text-ink">
                <Plus className="size-4 shrink-0 text-accent" />Create your first website
              </Link>
            ) : (
              <ul className="space-y-0.5">
                {shown.map((s) => (
                  <li key={s.id}>
                    <Link href={`/editor/${s.id}`} onClick={onNavigate} title={`Edit ${s.name}`}
                      className="group flex h-8 items-center gap-2.5 rounded-lg px-2.5 text-[13.5px] text-ink-2 transition-colors hover:bg-ink/[.045] hover:text-ink">
                      <span className="flex size-5 shrink-0 items-center justify-center rounded-md bg-panel text-[10px] font-semibold text-ink-2 shadow-card">{s.name.charAt(0).toUpperCase()}</span>
                      <span className="flex-1 truncate">{s.name}</span>
                      <span className={cn("size-1.5 shrink-0 rounded-full", s.status === "published" ? "bg-good shadow-[0_0_0_3px_rgba(15,138,95,.15)]" : "bg-ink/20")} aria-label={s.status === "published" ? "Live" : "Draft"} />
                    </Link>
                  </li>
                ))}
                {sites.length > shown.length && (
                  <li><Link href="/app" onClick={onNavigate} className="flex h-8 items-center px-2.5 text-[12.5px] font-medium text-ink-3 hover:text-ink">View all {sites.length}</Link></li>
                )}
              </ul>
            )}
          </div>
        )}
      </nav>

      <div className="shrink-0 space-y-2 px-3 pb-3 pt-2">
        <ul className="space-y-0.5">
          {item(SETTINGS)}
          {user.isAdmin && item({ href: "/admin", label: "Platform admin", icon: Shield, match: ["/admin"] })}
        </ul>

        {!rail && (
          <Link href="/app/billing" onClick={onNavigate} className="group block rounded-xl bg-panel/70 p-3 shadow-card transition hover:bg-panel">
            <div className="flex items-center justify-between text-[12.5px]">
              <span className="font-semibold">{workspace.plan} plan</span>
              <span className={cn("inline-flex items-center gap-0.5 font-medium", full ? "text-accent" : "text-ink-3 group-hover:text-ink")}>{full ? "Upgrade" : "Manage"}<ChevronRight className="size-3.5" /></span>
            </div>
            <div className="mt-2.5 flex gap-1" aria-hidden>
              {Array.from({ length: Math.min(10, Math.max(1, workspace.maxWebsites)) }, (_, i) => {
                const slots = Math.min(10, Math.max(1, workspace.maxWebsites));
                const filled = i < Math.round((Math.min(used, workspace.maxWebsites) / Math.max(1, workspace.maxWebsites)) * slots);
                return <span key={i} className={cn("h-1.5 flex-1 rounded-full", filled ? (full ? "bg-warn" : "bg-gradient-to-r from-accent to-[#8b7bff]") : "bg-ink/[.08]")} />;
              })}
            </div>
            <p className="mt-1.5 text-[11.5px] text-ink-3">{used} of {workspace.maxWebsites} website{workspace.maxWebsites === 1 ? "" : "s"} used</p>
          </Link>
        )}

        <div className={cn("pt-1", rail && "space-y-1")}>
          <UserMenu user={user} rail={rail} />
          {rail && props.onToggleRail && (
            <button onClick={props.onToggleRail} className="group relative flex h-9 w-full items-center justify-center rounded-[10px] text-ink-3 transition hover:bg-ink/[.05] hover:text-ink" aria-label="Expand sidebar">
              <PanelLeftOpen className="size-[18px]" /><Tip show>Expand sidebar</Tip>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

/** Where am I? Builds the header trail from the URL, using real names for websites and templates. */
function useCrumbs(sites: PaletteSite[], templates: PaletteTemplate[]) {
  const path = usePathname();
  const parts = path.split("/").filter(Boolean); // ["app", ...]
  const crumbs: { label: string; href?: string; icon?: Icon }[] = [];
  const top = parts[1];
  if (!top || top === "sites") crumbs.push({ label: "Websites", icon: LayoutGrid });
  else if (top === "create") crumbs.push({ label: "Websites", href: "/app", icon: LayoutGrid }, { label: "New website" });
  else if (top === "templates") {
    crumbs.push({ label: "Templates", href: parts[2] ? "/app/templates" : undefined, icon: LayoutTemplate });
    const t = parts[2] && templates.find((x) => x.id === parts[2]);
    if (t) crumbs.push({ label: t.name });
  } else if (top === "hosting" || top === "domains") {
    crumbs.push({ label: "Hosting", href: parts[2] ? "/app/hosting" : undefined, icon: Server });
    const s = parts[2] && sites.find((x) => x.id === parts[2]);
    if (s) crumbs.push({ label: s.name });
  } else if (top === "leads") crumbs.push({ label: "Enquiries", icon: Inbox });
  else if (top === "analytics") crumbs.push({ label: "Analytics", icon: BarChart3 });
  else if (top === "settings" || top === "team" || top === "billing") {
    crumbs.push({ label: "Settings", href: top === "settings" ? undefined : "/app/settings", icon: Settings });
    crumbs.push({ label: top === "settings" ? "Account" : top === "team" ? "Team" : "Plan & billing" });
  }
  return crumbs;
}

function ContentHeader({ sites, templates, unreadLeads, demo, user, onSearch }: Pick<Props, "sites" | "templates" | "unreadLeads" | "demo" | "user"> & { onSearch: () => void }) {
  const crumbs = useCrumbs(sites, templates);
  const shortcut = useShortcutLabel();
  const corner = "pointer-events-none absolute top-0 size-[18px]";
  return (
    <header className="sticky top-2 z-30 hidden h-14 items-center gap-4 rounded-t-[18px] border-b border-line/70 bg-canvas/80 px-6 backdrop-blur-xl backdrop-saturate-150 lg:flex">
      {/* Paint the page colour outside the rounded corners so scrolled content never peeks through. */}
      <span aria-hidden className={cn(corner, "left-0 bg-[radial-gradient(circle_at_100%_100%,transparent_17.5px,var(--bg)_18px)]")} />
      <span aria-hidden className={cn(corner, "right-0 bg-[radial-gradient(circle_at_0%_100%,transparent_17.5px,var(--bg)_18px)]")} />
      <nav aria-label="Breadcrumb" className="min-w-0 flex-1">
        <ol className="flex items-center gap-1.5 text-[13.5px]">
          {crumbs.map((c, i) => {
            const last = i === crumbs.length - 1;
            const I = c.icon;
            const inner = <>{I && <I className="size-4 text-ink-3" />}<span className="truncate">{c.label}</span></>;
            return (
              <li key={i} className="flex min-w-0 items-center gap-1.5">
                {i > 0 && <ChevronRight className="size-3.5 shrink-0 text-ink-3/60" />}
                {c.href && !last
                  ? <Link href={c.href} className="flex min-w-0 items-center gap-2 rounded-md px-1 py-0.5 text-ink-3 transition hover:text-ink">{inner}</Link>
                  : <span aria-current={last ? "page" : undefined} className={cn("flex min-w-0 items-center gap-2 px-1 py-0.5", last ? "font-semibold text-ink" : "text-ink-3")}>{inner}</span>}
              </li>
            );
          })}
        </ol>
      </nav>

      <button onClick={onSearch} aria-label="Search or jump to"
        className="group flex h-9 w-[min(340px,30vw)] items-center gap-2.5 rounded-[10px] bg-panel px-3 text-[13.5px] text-ink-3 shadow-card transition hover:text-ink-2 hover:shadow-[0_0_0_1px_rgba(17,17,24,.12),0_2px_6px_-2px_rgba(17,17,24,.08)]">
        <Search className="size-4 shrink-0" />
        <span className="flex-1 truncate text-left">Search websites, templates, pages…</span>
        <kbd className="rounded-md border border-line bg-soft px-1.5 py-px font-sans text-[11px] font-medium text-ink-3">{shortcut}</kbd>
      </button>

      <div className="flex flex-1 items-center justify-end gap-2">
        {demo && (
          <span title="Websites are built from the built-in designs until a Claude API key is added in the server settings." className="hidden items-center gap-1.5 rounded-full bg-warn-soft px-2.5 py-1 text-[12px] font-medium text-warn ring-1 ring-inset ring-warn/15 xl:inline-flex">
            <span className="size-1.5 rounded-full bg-warn" />AI demo mode
          </span>
        )}
        {user.isGuest && (
          <Link href="/signup" className="inline-flex h-8 items-center gap-1.5 rounded-[9px] bg-ink px-3 text-[12.5px] font-medium text-white transition hover:bg-black">Save your work</Link>
        )}
        <Link href="/app/leads" aria-label={unreadLeads ? `${unreadLeads} new enquiries` : "Enquiries"} title={unreadLeads ? `${unreadLeads} new enquir${unreadLeads === 1 ? "y" : "ies"}` : "No new enquiries"}
          className="relative flex size-9 items-center justify-center rounded-[10px] text-ink-2 transition hover:bg-ink/[.05] hover:text-ink">
          <Bell className="size-[18px]" />
          {unreadLeads > 0 && <span className="absolute right-1 top-1 flex min-w-4 items-center justify-center rounded-full bg-accent px-1 text-[10px] font-semibold leading-4 text-white ring-2 ring-canvas">{unreadLeads > 9 ? "9+" : unreadLeads}</span>}
        </Link>
      </div>
    </header>
  );
}

export function AppShell(props: Props) {
  const [rail, setRail] = useState(props.collapsed);
  const [drawer, setDrawer] = useState(false);
  const [palette, setPalette] = useState(false);
  const path = usePathname();

  const toggleRail = useCallback(() => setRail((r) => !r), []);
  // Remember the choice so the next page load renders the same width straight away.
  useEffect(() => {
    document.cookie = `sidebar=${rail ? "rail" : "full"}; path=/; max-age=31536000; samesite=lax`;
  }, [rail]);

  // Close the phone menu whenever the page changes.
  const [lastPath, setLastPath] = useState(path);
  if (lastPath !== path) { setLastPath(path); setDrawer(false); }

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const typing = e.target instanceof HTMLElement && (e.target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName));
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") { e.preventDefault(); setPalette((o) => !o); }
      else if (e.key === "/" && !typing) { e.preventDefault(); setPalette(true); }
      else if ((e.metaKey || e.ctrlKey) && e.key === "\\") { e.preventDefault(); toggleRail(); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [toggleRail]);

  useEffect(() => {
    if (!drawer) return;
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") setDrawer(false); };
    document.addEventListener("keydown", esc);
    document.body.style.overflow = "hidden";
    return () => { document.removeEventListener("keydown", esc); document.body.style.overflow = ""; };
  }, [drawer]);

  return (
    <div className="relative isolate min-h-dvh bg-bg [--app-top:3.5rem] lg:[--app-top:4rem]" style={{ "--sb": rail ? "76px" : "264px" } as React.CSSProperties}>
      {/* Desktop sidebar: sits on the page colour, the work sits on a raised canvas beside it. */}
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-[var(--sb)] transition-[width] duration-200 lg:block">
        <SidebarBody {...props} rail={rail} onToggleRail={toggleRail} onSearch={() => setPalette(true)} />
      </aside>

      {/* Phone and tablet top bar */}
      <header className="sticky top-0 z-40 flex h-14 items-center gap-2 border-b border-line bg-canvas/85 px-3 backdrop-blur-xl lg:hidden">
        <button onClick={() => setDrawer(true)} className="rounded-lg p-2 hover:bg-soft" aria-label="Open menu" aria-expanded={drawer}><Menu className="size-5" /></button>
        <Link href="/app" aria-label="Caspa Studio home"><Logo className="text-[14px]" /></Link>
        <div className="ml-auto flex items-center gap-1">
          <button onClick={() => setPalette(true)} className="rounded-lg p-2 text-ink-2 hover:bg-soft" aria-label="Search or jump to"><Search className="size-5" /></button>
          <Link href="/app/leads" className="relative rounded-lg p-2 text-ink-2 hover:bg-soft" aria-label={props.unreadLeads ? `${props.unreadLeads} new enquiries` : "Enquiries"}>
            <Bell className="size-5" />{props.unreadLeads > 0 && <span className="absolute right-1.5 top-1.5 size-2 rounded-full bg-accent ring-2 ring-canvas" />}
          </Link>
          <Link href="/app/create" className="ml-1 flex size-9 items-center justify-center rounded-[10px] bg-accent text-white shadow-[0_6px_16px_-8px_rgba(75,63,209,.8)]" aria-label="New website"><Sparkles className="size-4" /></Link>
        </div>
      </header>

      {drawer && (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Menu">
          <div className="absolute inset-0 bg-ink/30 backdrop-blur-[2px] animate-fade-in" onClick={() => setDrawer(false)} />
          <div className="absolute inset-y-0 left-0 w-[min(300px,86vw)] overflow-y-auto bg-bg shadow-2xl animate-slide-in-left">
            <button onClick={() => setDrawer(false)} className="absolute right-3 top-3.5 z-10 rounded-lg p-1.5 text-ink-3 hover:bg-ink/[.05]" aria-label="Close menu"><X className="size-5" /></button>
            <SidebarBody {...props} rail={false} mobile onNavigate={() => setDrawer(false)} onSearch={() => { setDrawer(false); setPalette(true); }} />
          </div>
        </div>
      )}

      <div className="transition-[padding] duration-200 lg:pl-[var(--sb)]">
        {/* A strip of page colour above the canvas, so content scrolls away beneath a clean edge. */}
        <div aria-hidden className="fixed inset-x-0 top-0 z-30 hidden h-2 bg-bg lg:block" />
        <div className="lg:py-2 lg:pr-2">
          <div className="relative isolate min-h-[calc(100dvh-3.5rem)] bg-canvas lg:min-h-[calc(100dvh-1rem)] lg:rounded-[18px] lg:shadow-[0_0_0_1px_rgba(17,17,24,.06),0_1px_3px_rgba(17,17,24,.05),0_8px_24px_-12px_rgba(17,17,24,.08)]">
            <ContentHeader sites={props.sites} templates={props.templates} unreadLeads={props.unreadLeads} demo={props.demo} user={props.user} onSearch={() => setPalette(true)} />
            <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[420px] overflow-hidden lg:rounded-t-[18px]">
              <div className="absolute inset-0 bg-[radial-gradient(45%_60%_at_20%_0%,rgba(108,92,240,.07),transparent),radial-gradient(35%_50%_at_90%_0%,rgba(192,132,252,.05),transparent)]" />
            </div>
            <main className="relative mx-auto max-w-[1200px] px-4 pb-20 pt-6 sm:px-8 lg:px-10 lg:pt-9">{props.children}</main>
          </div>
        </div>
      </div>

      <CommandPalette open={palette} onClose={() => setPalette(false)} sites={props.sites} templates={props.templates} isAdmin={props.user.isAdmin} />
    </div>
  );
}
