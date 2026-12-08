"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Fragment, useCallback, useEffect, useRef, useState, useSyncExternalStore, useTransition, type ComponentType, type ReactNode } from "react";
import { BarChart3, Bell, Blocks, Check, ChevronDown, ChevronRight, ChevronsUpDown, Ghost, GraduationCap, Inbox, LayoutGrid, LayoutTemplate, LogOut, Menu, PanelLeftClose, PanelLeftOpen, Plus, Search, Server, Settings, Shield, Sparkles, X } from "lucide-react";
import { Logo } from "@/components/ui";
import { LanguageButton } from "@/i18n/LanguagePicker";
import { ThemeChoice, ThemeScope, ThemeToggle } from "@/components/theme/ThemeToggle";
import { cn } from "@/lib/utils";
import { appById } from "@/lib/apps/catalog";
import { AppIcon } from "./AppIcon";
import { SidebarAppList, sidebarApps, type SidebarInstall } from "./SidebarApps";
import { switchWorkspace, createWorkspace } from "@/app/actions/workspace";
import { CommandPalette, type PaletteSite, type PaletteTemplate } from "./CommandPalette";
import { AskCaspaButton, CaspaHelper } from "@/components/helper/CaspaHelper";
import { WelcomeIntro } from "./WelcomeIntro";
import { findCourse } from "@/lib/learn/courses";
import { WEBSITE_LIMIT_ENABLED, websiteLimitReached } from "@/lib/limits";

type Props = {
  children: ReactNode;
  collapsed: boolean;
  user: { name: string; email: string; isAdmin: boolean; isGuest: boolean };
  workspace: { id: string; name: string; plan: string; maxWebsites: number };
  workspaces: { id: string; name: string; role: string }[];
  unreadLeads: number;
  demo: boolean;
  points: { balance: number; latest: { id: string; points: number; note: string | null } | null };
  sites: PaletteSite[];
  /** The hand-made themes and top picks, for search and breadcrumbs (the full library is thousands). */
  templates: PaletteTemplate[];
  /** How many themes there are in all. */
  templateTotal: number;
  /** Hasn't seen the welcome intro yet, so Caspa flies in and plays it. */
  firstVisit: boolean;
  /** App installs on this workspace's websites. */
  apps: SidebarInstall[];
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

/** Hover label for icons in the narrow rail. */
function Tip({ show, children }: { show: boolean; children: ReactNode }) {
  if (!show) return null;
  return (
    <span role="tooltip" className="pointer-events-none absolute start-full top-1/2 z-50 ms-3 -translate-x-1 -translate-y-1/2 whitespace-nowrap rounded-lg bg-ink px-2.5 py-1.5 text-[12px] font-medium text-on-ink opacity-0 shadow-pop transition duration-150 group-hover:translate-x-0 group-hover:opacity-100 group-focus-visible:translate-x-0 group-focus-visible:opacity-100">
      {children}
    </span>
  );
}

const menuItem = "flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-start text-[13px] text-ink-2 transition-colors hover:bg-soft hover:text-ink";

function WorkspaceSwitcher({ workspace, workspaces }: Pick<Props, "workspace" | "workspaces">) {
  const [open, setOpen] = useState(false);
  const [pending, start] = useTransition();
  const router = useRouter();
  const close = useCallback(() => setOpen(false), []);
  const ref = useDismiss(open, close);
  const initial = workspace.name.charAt(0).toUpperCase() || "W";
  return (
    <div className="relative" ref={ref}>
      <button onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-label={`Workspace: ${workspace.name}. Switch workspace`}
        title={`${workspace.name} · ${workspace.plan} plan`}
        className={cn("group flex w-full items-center gap-2.5 rounded-xl bg-panel p-1.5 pe-2.5 text-start shadow-[0_1px_2px_rgba(17,17,24,.05)] ring-1 ring-line transition hover:ring-line-2 dark:bg-soft/40", open && "ring-accent/40")}>
        <span className="flex size-8 shrink-0 items-center justify-center rounded-[9px] bg-gradient-to-br from-[#f0abfc] via-[#a78bfa] to-[#6366f1] text-[13px] font-semibold text-white shadow-[inset_0_1px_0_rgba(255,255,255,.3)]">{initial}</span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-[13px] font-semibold leading-tight text-ink">{workspace.name}</span>
          <span className="block truncate text-[11.5px] leading-tight text-ink-3">{`${workspace.plan} plan`}</span>
        </span>
        <ChevronsUpDown className="size-3.5 shrink-0 text-ink-3 transition-colors group-hover:text-ink" />
      </button>
      {open && (
        <div className="absolute inset-x-0 z-50 mt-1.5 rounded-xl bg-panel p-1.5 shadow-pop ring-1 ring-line animate-palette">
          <p className="px-2.5 pb-1 pt-1.5 text-[11px] font-medium uppercase tracking-wider text-ink-3">Workspaces</p>
          {workspaces.map((w) => (
            <button key={w.id} disabled={pending} onClick={() => start(async () => { await switchWorkspace(w.id); setOpen(false); router.refresh(); })} className={menuItem}>
              <span className="flex size-6 items-center justify-center rounded-md bg-ink text-[11px] font-semibold text-on-ink">{w.name.charAt(0).toUpperCase()}</span>
              <span className="flex-1 truncate text-ink">{w.name}</span>
              {w.id === workspace.id ? <Check className="size-4 text-accent" /> : <span className="text-[11px] capitalize text-ink-3">{w.role}</span>}
            </button>
          ))}
          <div className="my-1 h-px bg-line" />
          <button disabled={pending} className={menuItem}
            onClick={() => { const name = prompt("Name your new workspace (for example a client or brand):"); if (name) start(async () => { const r = await createWorkspace(name); if (!r.ok) alert(r.error); setOpen(false); router.push("/app"); router.refresh(); }); }}>
            <span className="flex size-6 items-center justify-center rounded-md border border-dashed border-line-2"><Plus className="size-3.5" /></span> New workspace
          </button>
        </div>
      )}
    </div>
  );
}

function UserMenu({ user, compact }: { user: Props["user"]; compact: boolean }) {
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);
  const ref = useDismiss(open, close);
  const label = user.isGuest ? "Guest" : user.name || user.email.split("@")[0] || "Your account";
  const avatar = (
    <span className="relative flex size-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#c4b5fd] to-[#7d70ff] text-[13px] font-semibold text-white ring-2 ring-panel shadow-[0_4px_12px_-4px_rgba(91,76,255,.6)]">
      {label.charAt(0).toUpperCase()}
      <span className="absolute -bottom-px -end-px size-2.5 rounded-full bg-[#34d399] ring-2 ring-panel" />
    </span>
  );
  return (
    <div className="relative" ref={ref}>
      <button onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-label="Account menu"
        className={cn("group relative flex items-center gap-2.5 rounded-xl text-start transition", compact ? "justify-center p-0.5 hover:scale-105" : "w-full p-1.5 hover:bg-soft")}>
        {avatar}
        {!compact && (
          <>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-[13px] font-semibold leading-tight text-ink">{label}</span>
              <span className="block truncate text-[11.5px] leading-tight text-ink-3">{user.isGuest ? "Guest session" : user.email}</span>
            </span>
            <ChevronsUpDown className="size-4 shrink-0 text-ink-3" />
          </>
        )}
        <Tip show={compact && !open}>{label}</Tip>
      </button>
      {open && (
        <div className={cn("absolute bottom-0 z-50 w-60 rounded-xl bg-panel p-1.5 shadow-pop animate-palette", compact ? "start-full ms-3" : "inset-x-0 bottom-full mb-1.5 w-auto")}>
          <div className="px-2.5 pb-2 pt-1.5">
            <p className="truncate text-[13px] font-medium">{label}</p>
            <p className="truncate text-[12px] text-ink-3">{user.isGuest ? "Not saved to an account yet" : user.email}</p>
          </div>
          <div className="mb-1 h-px bg-line" />
          <div className="px-1 pb-1.5 pt-0.5">
            <p className="px-1.5 pb-1.5 text-[11.5px] font-medium text-ink-3">Appearance</p>
            <ThemeChoice />
          </div>
          <div className="mb-1 h-px bg-line" />
          <Link href="/app/settings" onClick={close} className={menuItem}><Settings className="size-4 text-ink-3" />Account settings</Link>
          {user.isAdmin && <Link href="/admin" onClick={close} className={menuItem}><Shield className="size-4 text-ink-3" />Platform admin</Link>}
          {user.isGuest && <Link href="/signup" onClick={close} className={menuItem}><Sparkles className="size-4 text-accent" />Create a free account</Link>}
          <form action="/auth/signout" method="post">
            <button className={menuItem}><LogOut className="size-4 text-ink-3" />{user.isGuest ? "End guest session" : "Log out"}</button>
          </form>
        </div>
      )}
    </div>
  );
}

type Group = { title: string; items: Omit<NavItem, "badge" | "hint">[] };
const GROUPS: Group[] = [
  { title: "Build", items: [
    { href: "/app", label: "My websites", icon: LayoutGrid, match: ["/app", "/app/sites"] },
    { href: "/app/templates", label: "Themes", icon: LayoutTemplate, match: ["/app/templates"] },
    { href: "/app/hosting", label: "Hosting & domains", icon: Server, match: ["/app/hosting", "/app/domains"] },
  ] },
  { title: "Grow", items: [
    { href: "/app/leads", label: "Enquiries", icon: Inbox, match: ["/app/leads"] },
    { href: "/app/analytics", label: "Analytics", icon: BarChart3, match: ["/app/analytics"] },
    { href: "/app/rewards", label: "Caspa Points", icon: Ghost, match: ["/app/rewards"] },
  ] },
  { title: "Apps", items: [
    { href: "/app/apps", label: "All apps", icon: Blocks, match: ["/app/apps"] },
  ] },
];
const LEARN: NavItem = { href: "/app/learn", label: "Learn", icon: GraduationCap, match: ["/app/learn"] };
const SETTINGS: NavItem = {
  href: "/app/settings", label: "Settings", icon: Settings, match: ["/app/settings", "/app/team", "/app/billing"],
  children: [{ href: "/app/settings", label: "Account" }, { href: "/app/team", label: "Team" }, { href: "/app/billing", label: "Plan & billing" }],
};
const ADMIN: NavItem = { href: "/admin", label: "Platform admin", icon: Shield, match: ["/admin"] };

type SidebarProps = Props & { collapsed: boolean; onToggle?: () => void; onNavigate?: () => void; onSearch: () => void };

function useNav(props: Props) {
  return GROUPS.map((g) => ({
    ...g,
    items: g.items.map((n): NavItem => ({
      ...n,
      badge: n.href === "/app/leads" ? props.unreadLeads : undefined,
      hint: n.href === "/app/templates" ? props.templateTotal.toLocaleString("en-GB") : n.href === "/app/rewards" ? props.points.balance.toLocaleString("en-GB") : undefined,
    })),
  }));
}

/** The narrow icon column: the ghost, one icon per page, and the account avatar at the foot. */
function Rail(props: SidebarProps) {
  const path = usePathname();
  const groups = useNav(props);
  // Only switched-on apps (and the one being viewed) get an icon here; the full list is under Apps.
  const installed = sidebarApps(props.apps, props.sites.map((x) => x.id)).filter((a) => a.on || path.startsWith(`/app/apps/${a.app.id}`));
  const icon = (n: NavItem) => {
    const active = isActive(path, n.match);
    const I = n.icon;
    return (
      <li key={n.href}>
        <Link href={n.href} aria-current={active ? "page" : undefined} aria-label={n.label}
          className={cn("group relative flex size-10 items-center justify-center rounded-xl transition-all duration-200",
            active ? "bg-accent-soft text-accent shadow-[inset_0_0_0_1px_rgba(91,76,255,.12)]" : "text-ink-3 hover:bg-soft hover:text-ink")}>
          <I className={cn("size-[19px] transition-transform duration-200", !active && "group-hover:scale-110")} />
          {!!n.badge && <span className="absolute end-1.5 top-1.5 size-2 rounded-full bg-accent ring-2 ring-white" />}
          <Tip show>{n.label}{n.badge ? ` · ${n.badge} new` : ""}</Tip>
        </Link>
      </li>
    );
  };
  return (
    <div className="flex h-full w-16 shrink-0 flex-col items-center pb-3 animate-fade-in">
      <Link href="/app" aria-label="Caspa home" className="flex h-16 shrink-0 items-center justify-center"><Logo className="text-[12.5px]" /></Link>
      <button onClick={props.onSearch} aria-label="Search" className="group relative mb-2 flex size-10 items-center justify-center rounded-xl text-ink-3 transition hover:bg-soft hover:text-ink">
        <Search className="size-[18px]" /><Tip show>Search</Tip>
      </button>
      <ul className="flex min-h-0 w-full flex-1 flex-col items-center gap-1.5 overflow-y-auto overflow-x-hidden py-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {groups.map((g, i) => (
          <Fragment key={g.title}>
            {i > 0 && <li aria-hidden className="my-1 h-px w-6 bg-line" />}
            {g.items.map((n) => n.href === "/app/apps" ? (
              <Fragment key={n.href}>
                {icon(n)}
                {installed.map((a) => (
                  <li key={a.app.id}>
                    <Link href={a.href} aria-label={a.on ? `${a.app.name} (active)` : a.app.name} aria-current={path.startsWith(`/app/apps/${a.app.id}`) ? "page" : undefined}
                      className={cn("group relative flex size-8 items-center justify-center rounded-lg transition hover:bg-soft", path.startsWith(`/app/apps/${a.app.id}`) && "bg-accent-soft")}>
                      <AppIcon app={a.app} size={20} className="shadow-none transition duration-200 group-hover:scale-110" />
                      {a.on && <span aria-hidden className="absolute end-0.5 top-0.5 size-2 rounded-full bg-[#10b981] ring-2 ring-panel" />}
                      <Tip show>{a.app.name}{!a.on ? " · Off" : ""}</Tip>
                    </Link>
                  </li>
                ))}
              </Fragment>
            ) : icon(n))}
          </Fragment>
        ))}
      </ul>
      <ul className="mb-3 mt-2 flex shrink-0 flex-col items-center gap-1.5 border-t border-line/70 pt-3">
        <li><AskCaspaButton variant="rail" /></li>
        {icon(LEARN)}
        {icon(SETTINGS)}
        {props.user.isAdmin && icon(ADMIN)}
        {props.onToggle && (
          <li>
            <button onClick={props.onToggle} aria-label="Expand sidebar"
              className="group relative flex size-10 items-center justify-center rounded-xl text-ink-3 transition hover:bg-soft hover:text-ink">
              <PanelLeftOpen className="size-[18px]" />
              <Tip show>Expand sidebar · Ctrl+\</Tip>
            </button>
          </li>
        )}
      </ul>
      <UserMenu user={props.user} compact />
    </div>
  );
}

/** The labelled menu beside the rail: workspace, sections with headings, your websites and the plan. */
function Panel(props: SidebarProps & { mobile?: boolean }) {
  const { workspace, sites, onNavigate } = props;
  const path = usePathname();
  const groups = useNav(props);
  const settingsActive = isActive(path, SETTINGS.match);
  const [settingsOpen, setSettingsOpen] = useState(settingsActive);
  const [sitesOpen, setSitesOpen] = useState(true);
  const installed = sidebarApps(props.apps, props.sites.map((x) => x.id));
  const [appsOpen, setAppsOpen] = useState(true);
  const shortcut = useShortcutLabel();

  const row = (n: NavItem, expandable?: { open: boolean; toggle: () => void }) => {
    const active = isActive(path, n.match);
    const I = n.icon;
    return (
      <div className="relative flex items-center">
        <Link href={n.href} onClick={onNavigate} aria-current={active ? "page" : undefined}
          className={cn("group relative flex h-9 flex-1 items-center gap-2.5 overflow-hidden rounded-[10px] ps-1.5 pe-3 text-[13.5px] transition-all duration-200",
            active ? "bg-accent-soft font-semibold text-accent-ink" : "font-medium text-ink-2 hover:bg-soft hover:text-ink")}>
          {active && <span aria-hidden className="absolute inset-y-2 start-0 w-[3px] rounded-e-full bg-accent animate-nav-in" />}
          <span className={cn("flex size-6 shrink-0 items-center justify-center rounded-[7px] transition-colors duration-200",
            active ? "bg-accent text-white shadow-[0_2px_6px_-2px_rgba(91,76,255,.6)]" : "text-ink-3 group-hover:bg-panel group-hover:text-ink-2 group-hover:shadow-[0_1px_2px_rgba(17,17,24,.08)]")}>
            <I className="size-[15px]" />
          </span>
          <span className="flex-1 truncate">{n.label}</span>
          {!!n.badge && <span className="min-w-5 rounded-full bg-accent px-1.5 py-px text-center text-[11px] font-semibold tabular-nums text-white">{n.badge}</span>}
          {!n.badge && n.hint && <span className="rounded-md bg-soft px-1.5 py-px text-[11px] tabular-nums text-ink-3">{n.hint}</span>}
          {expandable && <span className="w-5" />}
        </Link>
        {expandable && (
          <button onClick={expandable.toggle} aria-expanded={expandable.open} aria-label={`${expandable.open ? "Hide" : "Show"} ${n.label} pages`}
            className="absolute end-1.5 flex size-6 items-center justify-center rounded-md text-ink-3 transition hover:bg-panel hover:text-ink">
            <ChevronDown className={cn("size-4 transition-transform duration-200", expandable.open && "rotate-180")} />
          </button>
        )}
      </div>
    );
  };

  const heading = (title: string, extra?: ReactNode) => (
    <div className="flex items-center justify-between gap-2 px-2.5 pb-1.5 pt-5">
      <p className="shrink-0 text-[10.5px] font-semibold uppercase tracking-[0.09em] text-ink-3">{title}</p>
      <span aria-hidden className="h-px flex-1 bg-line/70" />
      {extra}
    </div>
  );

  const shown = sites.slice(0, 5);
  const used = sites.length;
  const creating = path === "/app/create";
  const full = websiteLimitReached(used, workspace.maxWebsites);
  const pct = Math.min(100, Math.round((used / Math.max(1, workspace.maxWebsites)) * 100));

  return (
    <div className="flex h-full w-full flex-col">
      {/* The menu scrolls; Ask Caspa, the plan and the account stay pinned at the foot. */}
      <div className="flex min-h-0 flex-1 flex-col overflow-y-auto overscroll-contain [scrollbar-color:rgba(9,9,11,.12)_transparent] [scrollbar-width:thin]">
      <div className="flex h-16 shrink-0 items-center justify-between ps-4 pe-2.5">
        <Link href="/app" onClick={onNavigate} aria-label="Caspa home" className="rounded-lg"><Logo className="text-[17px]" /></Link>
        {props.onToggle && (
          <button onClick={props.onToggle} aria-label="Collapse sidebar" title="Collapse sidebar (Ctrl+\)"
            className="flex size-8 items-center justify-center rounded-lg text-ink-3 transition hover:bg-soft hover:text-ink">
            <PanelLeftClose className="size-[18px]" />
          </button>
        )}
      </div>

      <div className="space-y-3 px-3">
        <WorkspaceSwitcher workspace={workspace} workspaces={props.workspaces} />
        <Link href="/app/create" onClick={onNavigate} aria-current={creating ? "page" : undefined}
            className={cn("group relative flex h-9 w-full items-center justify-center gap-2 overflow-hidden rounded-[10px] bg-accent text-[13px] font-semibold text-white shadow-[0_2px_6px_-2px_rgba(91,76,255,.5)] transition hover:bg-accent-strong",
              creating && "ring-2 ring-accent/30 ring-offset-2 ring-offset-white")}>
            <span aria-hidden className="pointer-events-none absolute inset-y-0 -left-1/2 w-1/3 -skew-x-12 bg-white/25 blur-sm transition-transform duration-700 group-hover:translate-x-[420%]" />
            <Plus className="size-4 transition-transform duration-300 group-hover:rotate-90" strokeWidth={2.5} />New website
        </Link>
        <button onClick={props.onSearch} aria-label="Search or jump to"
          className="group flex h-8 w-full items-center gap-2 rounded-[10px] bg-soft px-2.5 text-[12.5px] text-ink-3 ring-1 ring-inset ring-ink/[.04] transition hover:text-ink-2">
          <Search className="size-[15px] shrink-0" />
          <span className="flex-1 truncate text-start">Search</span>
          <kbd className="rounded-[5px] bg-panel px-1.5 py-px font-sans text-[10.5px] font-medium text-ink-3 shadow-[0_0_0_1px_rgba(9,9,11,.08),0_1px_1px_rgba(9,9,11,.06)]">{shortcut}</kbd>
        </button>
      </div>

      <nav aria-label="Main" className="flex-1 px-3 pb-4">
        {groups.map((g) => (
          <div key={g.title}>
            {heading(g.title)}
            <ul className="space-y-0.5">{g.items.map((n) => n.href === "/app/apps" ? (
              <li key={n.href}>
                {row({ ...n, match: ["/app/apps"].filter((m) => path === m || !installed.some((a) => path.startsWith(`/app/apps/${a.app.id}/`) || path === `/app/apps/${a.app.id}`)) }, { open: appsOpen, toggle: () => setAppsOpen((o) => !o) })}
                {appsOpen && <SidebarAppList apps={installed} path={path} onNavigate={onNavigate} />}
              </li>
            ) : <li key={n.href}>{row(n)}</li>)}</ul>
          </div>
        ))}

        {heading("Your websites",
          <span className="flex items-center gap-0.5">
            <Link href="/app/create" onClick={onNavigate} className="rounded-md p-0.5 text-ink-3 transition hover:bg-soft hover:text-ink" aria-label="Create a website"><Plus className="size-3.5" /></Link>
            {shown.length > 0 && (
              <button onClick={() => setSitesOpen((o) => !o)} aria-expanded={sitesOpen} aria-label={sitesOpen ? "Hide your websites" : "Show your websites"} className="rounded-md p-0.5 text-ink-3 transition hover:bg-soft hover:text-ink">
                <ChevronDown className={cn("size-3.5 transition-transform duration-200", sitesOpen && "rotate-180")} />
              </button>
            )}
          </span>)}
        {shown.length === 0 ? (
          <Link href="/app/create" onClick={onNavigate} className="flex items-center gap-2.5 rounded-[10px] border border-dashed border-line-2 px-3 py-2.5 text-[12.5px] text-ink-3 transition hover:border-accent/40 hover:text-accent">
            <Plus className="size-4 shrink-0" />Create your first website
          </Link>
        ) : sitesOpen && (
          <ul className="space-y-0.5 animate-fade-in">
            {shown.map((s) => (
              <li key={s.id}>
                <Link href={`/editor/${s.id}`} onClick={onNavigate} title={`Edit ${s.name}`}
                  className="group flex h-8 items-center gap-2.5 rounded-[10px] px-3 text-[13px] text-ink-2 transition-all hover:translate-x-0.5 hover:bg-soft hover:text-ink">
                  <span className="relative flex size-[18px] shrink-0 items-center justify-center rounded-[5px] bg-soft text-[10px] font-semibold text-ink-2 ring-1 ring-inset ring-line">
                    {s.name.charAt(0).toUpperCase()}
                    {s.status === "published" && <span className="absolute -bottom-0.5 -end-0.5 size-[7px] rounded-full bg-[#34d399] ring-2 ring-panel" />}
                  </span>
                  <span className="flex-1 truncate">{s.name}</span>
                  <span className="text-[11px] text-ink-3 opacity-0 transition group-hover:opacity-100">{s.status === "published" ? "Live" : "Draft"}</span>
                </Link>
              </li>
            ))}
            {sites.length > shown.length && (
              <li><Link href="/app" onClick={onNavigate} className="flex h-8 items-center gap-1 px-3 text-[12.5px] text-ink-3 hover:text-ink">View all {sites.length}<ChevronRight className="size-3.5" /></Link></li>
            )}
          </ul>
        )}

        {heading("Account")}
        <ul className="space-y-0.5">
          <li>
            {row(SETTINGS, { open: settingsOpen, toggle: () => setSettingsOpen((o) => !o) })}
            {settingsOpen && (
              <ul className="relative ms-[21px] mt-0.5 space-y-0.5 border-s border-line ps-3 animate-fade-in">
                {SETTINGS.children!.map((c) => {
                  const on = path === c.href || path.startsWith(c.href + "/");
                  return (
                    <li key={c.href}>
                      <Link href={c.href} onClick={onNavigate} aria-current={on ? "page" : undefined}
                        className={cn("relative flex h-8 items-center rounded-lg px-2.5 text-[13px] transition-colors",
                          on ? "font-semibold text-accent-ink before:absolute before:-start-[13px] before:top-2 before:h-4 before:w-px before:bg-accent" : "text-ink-3 hover:bg-soft hover:text-ink")}>
                        {c.label}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            )}
          </li>
          <li>{row(LEARN)}</li>
          {props.user.isAdmin && <li>{row(ADMIN)}</li>}
        </ul>
      </nav>
      </div>

      <div className="shrink-0 space-y-1.5 border-t border-line/70 bg-gradient-to-b from-transparent to-soft/40 px-3 pb-3 pt-3">
        <AskCaspaButton variant="row" onClick={onNavigate} />
        <Link href="/app/billing" onClick={onNavigate} className="group block rounded-xl px-2.5 py-2 ring-1 ring-inset ring-line transition hover:bg-soft hover:ring-line-2">
          <div className="flex items-center gap-2 text-[12px]">
            <span className="inline-flex items-center gap-1 rounded-md bg-accent-soft px-1.5 py-px text-[11px] font-semibold capitalize text-accent-ink"><Sparkles className="size-3" />{workspace.plan}</span>
            <span className="flex-1 truncate text-ink-3">{WEBSITE_LIMIT_ENABLED ? `${used} of ${workspace.maxWebsites} websites` : used === 1 ? "1 website" : `${used} websites`}</span>
            <span className={cn("inline-flex items-center font-medium", full ? "text-accent" : "text-ink-3 group-hover:text-ink")}>{full ? "Upgrade" : "Manage"}<ChevronRight className="size-3.5 transition-transform group-hover:translate-x-0.5" /></span>
          </div>
          {WEBSITE_LIMIT_ENABLED && (
            <div className="mt-2 h-1 overflow-hidden rounded-full bg-soft" aria-hidden>
              <div className="h-full rounded-full bg-gradient-to-r from-[#7d70ff] to-[#5b4cff]" style={{ width: `${Math.max(4, pct)}%` }} />
            </div>
          )}
        </Link>
        <UserMenu user={props.user} compact={false} />
      </div>
    </div>
  );
}

/** Where am I? Builds the header trail from the URL, using real names for websites and templates. */
function useCrumbs(sites: PaletteSite[], templates: PaletteTemplate[]) {
  const path = usePathname();
  const parts = path.split("/").filter(Boolean); // ["app", ...]
  const crumbs: { label: string; href?: string }[] = [];
  const top = parts[1];
  if (!top || top === "sites") crumbs.push({ label: "My websites" });
  else if (top === "create") crumbs.push({ label: "My websites", href: "/app" }, { label: "New website" });
  else if (top === "templates") {
    crumbs.push({ label: "Themes", href: parts[2] ? "/app/templates" : undefined });
    const t = parts[2] && templates.find((x) => x.id === parts[2]);
    // Generated themes aren't in the list sent to the browser; their ids are their names.
    if (t) crumbs.push({ label: t.name });
    else if (parts[2]) crumbs.push({ label: decodeURIComponent(parts[2]).split("-").map((w) => (w === "and" ? "&" : w.charAt(0).toUpperCase() + w.slice(1))).join(" ") });
  } else if (top === "hosting" || top === "domains") {
    crumbs.push({ label: "Hosting", href: parts[2] ? "/app/hosting" : undefined });
    const s = parts[2] && sites.find((x) => x.id === parts[2]);
    if (s) crumbs.push({ label: s.name });
  } else if (top === "apps") {
    crumbs.push({ label: "Apps", href: parts[2] ? "/app/apps" : undefined });
    const app = parts[2] && appById(parts[2]);
    if (app) crumbs.push({ label: app.name, href: parts[3] ? `/app/apps/${app.id}` : undefined });
    const s = parts[3] && sites.find((x) => x.id === parts[3]);
    if (s) crumbs.push({ label: s.name });
  } else if (top === "leads") crumbs.push({ label: "Enquiries" });
  else if (top === "rewards") crumbs.push({ label: "Caspa Points" });
  else if (top === "learn") {
    crumbs.push({ label: "Learn", href: parts[2] ? "/app/learn" : undefined });
    const c = parts[2] && findCourse(parts[2]);
    if (c) crumbs.push({ label: c.title });
  }
  else if (top === "analytics") crumbs.push({ label: "Analytics" });
  else if (top === "settings" || top === "team" || top === "billing") {
    crumbs.push({ label: "Settings", href: top === "settings" ? undefined : "/app/settings" });
    crumbs.push({ label: top === "settings" ? "Account" : top === "team" ? "Team" : "Plan & billing" });
  }
  return crumbs;
}

function ContentHeader({ sites, templates, unreadLeads, demo, user, workspace, onSearch }: Pick<Props, "sites" | "templates" | "unreadLeads" | "demo" | "user" | "workspace"> & { onSearch: () => void }) {
  const crumbs = useCrumbs(sites, templates);
  const shortcut = useShortcutLabel();
  return (
    <header className="sticky top-0 z-30 hidden h-16 items-center gap-4 border-b border-line/80 bg-canvas/80 px-8 backdrop-blur-xl backdrop-saturate-150 lg:flex">
      <nav aria-label="Breadcrumb" className="min-w-0 flex-1">
        <ol className="flex items-center gap-1 text-[13px]">
          <li className="hidden min-w-0 items-center gap-1 xl:flex">
            <span className="truncate text-ink-3">{workspace.name}</span>
            <span className="px-0.5 text-line-2">/</span>
          </li>
          {crumbs.map((c, i) => {
            const last = i === crumbs.length - 1;
            return (
              <li key={i} className="flex min-w-0 items-center gap-1">
                {i > 0 && <span className="px-0.5 text-line-2">/</span>}
                {c.href && !last
                  ? <Link href={c.href} className="truncate rounded-md px-1 py-0.5 text-ink-3 transition hover:bg-soft hover:text-ink">{c.label}</Link>
                  : <span aria-current={last ? "page" : undefined} className={cn("truncate px-1 py-0.5", last ? "font-medium text-ink" : "text-ink-3")}>{c.label}</span>}
              </li>
            );
          })}
        </ol>
      </nav>

      <button onClick={onSearch} aria-label="Search or jump to"
        className="group flex h-8 w-[min(320px,28vw)] items-center gap-2 rounded-lg bg-soft px-2.5 text-[13px] text-ink-3 ring-1 ring-inset ring-ink/[.04] transition hover:bg-[#ececf0] dark:hover:bg-soft hover:text-ink-2">
        <Search className="size-[15px] shrink-0" />
        <span className="flex-1 truncate text-start">Search…</span>
        <kbd className="rounded-[5px] bg-panel px-1.5 py-px font-sans text-[11px] font-medium text-ink-3 shadow-[0_0_0_1px_rgba(9,9,11,.08),0_1px_1px_rgba(9,9,11,.06)]">{shortcut}</kbd>
      </button>

      <div className="flex flex-1 items-center justify-end gap-1.5">
        {demo && (
          <span title="Websites are built from the built-in designs until a Claude API key is added in the server settings." className="hidden h-7 items-center gap-1.5 rounded-full px-2.5 text-[12px] font-medium text-ink-3 ring-1 ring-inset ring-line xl:inline-flex">
            <span className="size-1.5 rounded-full bg-[#f59e0b]" />Demo mode
          </span>
        )}
        {user.isGuest && (
          <Link href="/signup" className="inline-flex h-8 items-center rounded-lg px-3 text-[12.5px] font-medium text-accent transition hover:bg-accent-soft">Save your work</Link>
        )}
        <ThemeToggle />
        <LanguageButton ai={!demo} />
        <Link href="/app/leads" aria-label={unreadLeads ? `${unreadLeads} new enquiries` : "Enquiries"} title={unreadLeads ? `${unreadLeads} new enquir${unreadLeads === 1 ? "y" : "ies"}` : "No new enquiries"}
          className="relative flex size-8 items-center justify-center rounded-lg text-ink-3 transition hover:bg-soft hover:text-ink">
          <Bell className="size-[17px]" />
          {unreadLeads > 0 && <span className="absolute end-1 top-1 size-2 rounded-full bg-accent ring-2 ring-canvas" />}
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
    <div className="relative isolate min-h-dvh bg-canvas [--app-top:3.5rem] lg:[--app-top:4rem]" style={{ "--sb": rail ? "64px" : "256px" } as React.CSSProperties}>
      <ThemeScope />
      {/* Desktop sidebar: the full menu, or collapsed to a slim icon rail. Only one shows at a time. */}
      <aside className={cn("fixed inset-y-0 start-0 z-40 hidden w-[var(--sb)] border-e border-line shadow-[8px_0_30px_-24px_rgba(17,17,24,.25)] dark:shadow-none transition-[width] duration-300 ease-[cubic-bezier(.2,.8,.2,1)] lg:flex", rail ? "bg-[#fbfbfe] dark:bg-panel" : "overflow-hidden bg-panel")}>
        {rail
          ? <Rail {...props} collapsed onToggle={toggleRail} onSearch={() => setPalette(true)} />
          : <div className="h-full w-64 shrink-0 animate-fade-in"><Panel {...props} collapsed={false} onToggle={toggleRail} onSearch={() => setPalette(true)} /></div>}
      </aside>

      {/* Phone and tablet top bar */}
      <header className="sticky top-0 z-40 flex h-14 items-center gap-2 border-b border-line bg-canvas/85 px-3 backdrop-blur-xl lg:hidden">
        <button onClick={() => setDrawer(true)} className="rounded-lg p-2 text-ink-2 hover:bg-soft" aria-label="Open menu" aria-expanded={drawer}><Menu className="size-5" /></button>
        <Link href="/app" aria-label="Caspa home"><Logo className="text-[15px]" /></Link>
        <div className="ms-auto flex items-center gap-0.5">
          <ThemeToggle />
          <LanguageButton ai={!props.demo} className="h-9" />
          <button onClick={() => setPalette(true)} className="rounded-lg p-2 text-ink-2 hover:bg-soft" aria-label="Search or jump to"><Search className="size-5" /></button>
          <Link href="/app/leads" className="relative rounded-lg p-2 text-ink-2 hover:bg-soft" aria-label={props.unreadLeads ? `${props.unreadLeads} new enquiries` : "Enquiries"}>
            <Bell className="size-5" />{props.unreadLeads > 0 && <span className="absolute end-1.5 top-1.5 size-2 rounded-full bg-accent ring-2 ring-canvas" />}
          </Link>
          <Link href="/app/create" className="ms-1 flex size-9 items-center justify-center rounded-[10px] bg-accent text-white" aria-label="New website"><Plus className="size-4" strokeWidth={2.5} /></Link>
        </div>
      </header>

      {drawer && (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Menu">
          <div className="absolute inset-0 bg-black/30 backdrop-blur-[2px] animate-fade-in" onClick={() => setDrawer(false)} />
          <div className="absolute inset-y-0 start-0 w-[min(288px,86vw)] bg-panel shadow-2xl animate-slide-in-left">
            <button onClick={() => setDrawer(false)} className="absolute end-2.5 top-4 z-10 rounded-lg p-1.5 text-ink-3 hover:bg-soft hover:text-ink" aria-label="Close menu"><X className="size-5" /></button>
            <Panel {...props} collapsed={false} mobile onNavigate={() => setDrawer(false)} onSearch={() => { setDrawer(false); setPalette(true); }} />
          </div>
        </div>
      )}

      <div className="transition-[padding] duration-300 ease-[cubic-bezier(.2,.8,.2,1)] lg:ps-[var(--sb)]">
        <div className="relative min-h-[calc(100dvh-3.5rem)] bg-canvas lg:min-h-dvh">
          <ContentHeader sites={props.sites} templates={props.templates} unreadLeads={props.unreadLeads} demo={props.demo} user={props.user} workspace={props.workspace} onSearch={() => setPalette(true)} />
          <main className="relative mx-auto max-w-[1160px] px-4 pb-24 pt-7 sm:px-8 lg:px-10 lg:pt-10">{props.children}</main>
        </div>
      </div>

      <CommandPalette open={palette} onClose={() => setPalette(false)} sites={props.sites} templates={props.templates} isAdmin={props.user.isAdmin} />
      <CaspaHelper aiLive={!props.demo} name={props.user.isGuest ? undefined : props.user.name} points={props.points} />
      <WelcomeIntro firstVisit={props.firstVisit} />
    </div>
  );
}
