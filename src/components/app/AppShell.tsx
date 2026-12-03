"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore, useTransition, type ComponentType, type ReactNode } from "react";
import {
  Blocks, BarChart3, Bell, Check, ChevronRight, ChevronsUpDown, Inbox, LayoutGrid, LayoutTemplate, LogOut, Menu, PanelLeftClose,
  PanelLeftOpen, Plus, Search, Server, Settings, Shield, Sparkles, X,
} from "lucide-react";
import { Logo, LogoMark } from "@/components/ui";
import { cn } from "@/lib/utils";
import { appById } from "@/lib/apps/catalog";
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
    <span role="tooltip" className="pointer-events-none absolute left-full top-1/2 z-50 ml-3.5 -translate-y-1/2 whitespace-nowrap rounded-lg bg-white px-2.5 py-1.5 text-[12.5px] font-medium text-ink opacity-0 shadow-pop transition-opacity duration-150 group-hover:opacity-100 group-focus-visible:opacity-100">
      {children}
    </span>
  );
}

const menuItem = "flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-[13px] text-ink-2 transition-colors hover:bg-soft hover:text-ink";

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
        className={cn("group relative flex w-full items-center gap-2.5 rounded-[10px] text-left transition-colors hover:bg-white/[.06]", rail ? "justify-center p-1.5" : "p-1.5 pr-2")}>
        <span className="flex size-7 shrink-0 items-center justify-center rounded-[8px] bg-gradient-to-br from-[#f0abfc] via-[#a78bfa] to-[#6366f1] text-[12px] font-semibold text-white shadow-[inset_0_1px_0_rgba(255,255,255,.3)]">{initial}</span>
        {!rail && (
          <>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-[13.5px] font-medium leading-tight text-white">{workspace.name}</span>
              <span className="block truncate text-[11.5px] leading-tight text-white/45">{workspace.plan} plan</span>
            </span>
            <ChevronsUpDown className="size-4 shrink-0 text-white/35 transition-colors group-hover:text-white/70" />
          </>
        )}
        <Tip show={rail}>{workspace.name}</Tip>
      </button>
      {open && (
        <div className={cn("absolute z-50 mt-1.5 w-64 rounded-xl bg-panel p-1.5 shadow-pop animate-palette", rail ? "left-full top-0 ml-2 mt-0" : "left-0")}>
          <p className="px-2.5 pb-1 pt-1.5 text-[11px] font-medium uppercase tracking-wider text-ink-3">Workspaces</p>
          {workspaces.map((w) => (
            <button key={w.id} disabled={pending} onClick={() => start(async () => { await switchWorkspace(w.id); setOpen(false); router.refresh(); })} className={menuItem}>
              <span className="flex size-6 items-center justify-center rounded-md bg-ink text-[11px] font-semibold text-white">{w.name.charAt(0).toUpperCase()}</span>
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

function UserMenu({ user, rail }: { user: Props["user"]; rail: boolean }) {
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);
  const ref = useDismiss(open, close);
  const label = user.isGuest ? "Guest" : user.name || user.email.split("@")[0] || "Your account";
  return (
    <div className="relative" ref={ref}>
      <button onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-label="Account menu"
        className={cn("group relative flex w-full items-center gap-2.5 rounded-[10px] p-1.5 text-left transition-colors hover:bg-white/[.06]", rail && "justify-center")}>
        <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-white/10 text-[12px] font-semibold text-white ring-1 ring-white/15">{label.charAt(0).toUpperCase()}</span>
        {!rail && (
          <>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-[13px] font-medium leading-tight text-white">{label}</span>
              <span className="block truncate text-[11.5px] leading-tight text-white/45">{user.isGuest ? "Guest session" : user.email}</span>
            </span>
            <ChevronsUpDown className="size-4 shrink-0 text-white/35 transition-colors group-hover:text-white/70" />
          </>
        )}
        <Tip show={rail}>Account</Tip>
      </button>
      {open && (
        <div className={cn("absolute bottom-full z-50 mb-1.5 w-60 rounded-xl bg-panel p-1.5 shadow-pop animate-palette", rail ? "left-0" : "inset-x-0 w-auto")}>
          <div className="px-2.5 pb-2 pt-1.5">
            <p className="truncate text-[13px] font-medium">{label}</p>
            <p className="truncate text-[12px] text-ink-3">{user.isGuest ? "Not saved to an account yet" : user.email}</p>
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

const NAV: (Omit<NavItem, "badge" | "hint">)[] = [
  { href: "/app", label: "Websites", icon: LayoutGrid, match: ["/app", "/app/sites"] },
  { href: "/app/templates", label: "Templates", icon: LayoutTemplate, match: ["/app/templates"] },
  { href: "/app/hosting", label: "Hosting", icon: Server, match: ["/app/hosting", "/app/domains"] },
  { href: "/app/leads", label: "Enquiries", icon: Inbox, match: ["/app/leads"] },
  { href: "/app/analytics", label: "Analytics", icon: BarChart3, match: ["/app/analytics"] },
  { href: "/app/apps", label: "Apps", icon: Blocks, match: ["/app/apps"] },
];
const SETTINGS: NavItem = {
  href: "/app/settings", label: "Settings", icon: Settings, match: ["/app/settings", "/app/team", "/app/billing"],
  children: [{ href: "/app/settings", label: "Account" }, { href: "/app/team", label: "Team" }, { href: "/app/billing", label: "Plan & billing" }],
};

function SidebarBody(props: Props & { rail: boolean; onToggleRail?: () => void; onNavigate?: () => void; onSearch: () => void; mobile?: boolean }) {
  const { rail, user, workspace, sites, unreadLeads, onNavigate, onSearch } = props;
  const path = usePathname();
  const shortcut = useShortcutLabel();

  const nav: NavItem[] = NAV.map((n) => ({
    ...n,
    badge: n.href === "/app/leads" ? unreadLeads : undefined,
    hint: n.href === "/app/templates" ? String(props.templates.length) : undefined,
  }));

  const item = (n: NavItem) => {
    const active = isActive(path, n.match);
    const I = n.icon;
    return (
      <li key={n.href}>
        <Link href={n.href} onClick={onNavigate} aria-current={active ? "page" : undefined}
          className={cn("group relative flex h-9 items-center gap-3 rounded-[9px] text-[13.5px] font-medium transition-colors duration-150",
            rail ? "justify-center" : "px-2.5",
            active ? "bg-white/[.09] text-white shadow-[inset_0_0_0_1px_rgba(255,255,255,.06)]" : "text-white/60 hover:bg-white/[.05] hover:text-white")}>
          <I className={cn("size-[17px] shrink-0 transition-colors", active ? "text-[#a99dff]" : "text-white/45 group-hover:text-white/80")} />
          {!rail && <span className="flex-1 truncate">{n.label}</span>}
          {!rail && !!n.badge && <span className="min-w-5 rounded-full bg-accent px-1.5 py-px text-center text-[11px] font-semibold tabular-nums text-white">{n.badge}</span>}
          {!rail && !n.badge && n.hint && <span className="text-[11.5px] tabular-nums text-white/35">{n.hint}</span>}
          {rail && !!n.badge && <span className="absolute right-1.5 top-1.5 size-2 rounded-full bg-accent ring-2 ring-frame" />}
          <Tip show={rail}>{n.label}{n.badge ? ` · ${n.badge} new` : ""}</Tip>
        </Link>
        {!rail && active && n.children && (
          <ul className="relative ml-[19px] mt-1 space-y-0.5 border-l border-white/10 pl-3">
            {n.children.map((c) => {
              const on = path === c.href || path.startsWith(c.href + "/");
              return (
                <li key={c.href}>
                  <Link href={c.href} onClick={onNavigate} aria-current={on ? "page" : undefined}
                    className={cn("relative flex h-8 items-center rounded-lg px-2.5 text-[13px] transition-colors",
                      on ? "font-medium text-white before:absolute before:-left-[13px] before:top-2 before:h-4 before:w-px before:bg-[#a99dff]" : "text-white/50 hover:text-white")}>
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

  const shown = sites.slice(0, 5);
  const used = sites.length;
  const creating = path === "/app/create";
  const full = used >= workspace.maxWebsites;
  const pct = Math.min(100, Math.round((used / Math.max(1, workspace.maxWebsites)) * 100));

  return (
    <div className={cn("flex h-full flex-col text-white", !rail && "overflow-y-auto overscroll-contain [scrollbar-color:rgba(255,255,255,.15)_transparent] [scrollbar-width:thin]")}>
      {/* Brand */}
      <div className={cn("flex h-14 shrink-0 items-center", rail ? "justify-center" : "justify-between pl-4 pr-2.5")}>
        <Link href="/app" onClick={onNavigate} aria-label="Caspa Studio home" className="rounded-lg">{rail ? <LogoMark className="size-[28px]" /> : <Logo light className="text-[14.5px]" />}</Link>
        {!rail && props.onToggleRail && (
          <button onClick={props.onToggleRail} className="rounded-md p-1.5 text-white/40 transition hover:bg-white/[.06] hover:text-white" aria-label="Collapse sidebar" title="Collapse sidebar (Ctrl+\)">
            <PanelLeftClose className="size-[17px]" />
          </button>
        )}
      </div>

      <div className="space-y-2 px-2.5">
        <WorkspaceSwitcher workspace={workspace} workspaces={props.workspaces} rail={rail} />
        <div className={cn("flex gap-1.5", rail && "flex-col")}>
          <Link href="/app/create" onClick={onNavigate} aria-current={creating ? "page" : undefined}
            className={cn("group relative flex h-9 items-center justify-center gap-2 rounded-[9px] bg-white text-[13.5px] font-semibold text-ink shadow-[0_1px_0_rgba(255,255,255,.5)_inset,0_8px_24px_-10px_rgba(91,76,255,.8)] transition hover:bg-white/90",
              rail ? "w-full" : "flex-1", creating && "ring-2 ring-[#a99dff]/60 ring-offset-2 ring-offset-frame")}>
            <Plus className="size-4" strokeWidth={2.5} />{!rail && "New website"}
            <Tip show={rail}>New website</Tip>
          </Link>
          {!rail && (
            <button onClick={onSearch} aria-label={`Search (${shortcut})`} title={`Search (${shortcut})`}
              className="flex size-9 shrink-0 items-center justify-center rounded-[9px] bg-white/[.06] text-white/60 ring-1 ring-inset ring-white/[.08] transition hover:bg-white/10 hover:text-white">
              <Search className="size-4" />
            </button>
          )}
          {rail && (
            <button onClick={onSearch} aria-label="Search" className="group relative flex h-9 items-center justify-center rounded-[9px] text-white/55 transition hover:bg-white/[.06] hover:text-white">
              <Search className="size-[17px]" /><Tip show>Search · {shortcut}</Tip>
            </button>
          )}
        </div>
      </div>

      <nav aria-label="Main" className="mt-5 flex-1 px-2.5 pb-4">
        <ul className="space-y-px">{nav.map(item)}</ul>

        {!rail && (
          <div className="mt-7">
            <div className="flex items-center justify-between px-2.5 pb-1.5">
              <p className="text-[11px] font-medium text-white/35">Your websites</p>
              <Link href="/app/create" onClick={onNavigate} className="rounded-md p-0.5 text-white/35 transition hover:bg-white/[.06] hover:text-white" aria-label="Create a website"><Plus className="size-3.5" /></Link>
            </div>
            {shown.length === 0 ? (
              <Link href="/app/create" onClick={onNavigate} className="mx-0.5 flex items-center gap-2.5 rounded-[9px] border border-dashed border-white/15 px-3 py-2.5 text-[12.5px] text-white/50 transition hover:border-white/30 hover:text-white">
                <Plus className="size-4 shrink-0" />Create your first website
              </Link>
            ) : (
              <ul className="space-y-px">
                {shown.map((s) => (
                  <li key={s.id}>
                    <Link href={`/editor/${s.id}`} onClick={onNavigate} title={`Edit ${s.name}`}
                      className="group flex h-8 items-center gap-2.5 rounded-[9px] px-2.5 text-[13px] text-white/60 transition-colors hover:bg-white/[.05] hover:text-white">
                      <span className="relative flex size-[17px] shrink-0 items-center justify-center rounded-[5px] bg-white/[.08] text-[9.5px] font-semibold text-white/75">
                        {s.name.charAt(0).toUpperCase()}
                        {s.status === "published" && <span className="absolute -bottom-0.5 -right-0.5 size-[7px] rounded-full bg-[#34d399] ring-2 ring-frame" />}
                      </span>
                      <span className="flex-1 truncate">{s.name}</span>
                      <span className="text-[11px] text-white/35 opacity-0 transition group-hover:opacity-100">{s.status === "published" ? "Live" : "Draft"}</span>
                    </Link>
                  </li>
                ))}
                {sites.length > shown.length && (
                  <li><Link href="/app" onClick={onNavigate} className="flex h-8 items-center gap-1 px-2.5 text-[12.5px] text-white/40 hover:text-white">View all {sites.length}<ChevronRight className="size-3.5" /></Link></li>
                )}
              </ul>
            )}
          </div>
        )}
      </nav>

      <div className="shrink-0 space-y-2 px-2.5 pb-2.5">
        <ul className="space-y-px">
          {item(SETTINGS)}
          {user.isAdmin && item({ href: "/admin", label: "Platform admin", icon: Shield, match: ["/admin"] })}
        </ul>

        {!rail && (
          <Link href="/app/billing" onClick={onNavigate} className="group block rounded-xl bg-white/[.04] p-3 ring-1 ring-inset ring-white/[.07] transition hover:bg-white/[.06]">
            <div className="flex items-center justify-between text-[12.5px]">
              <span className="font-medium text-white">{workspace.plan} plan</span>
              <span className={cn("inline-flex items-center gap-0.5 font-medium", full ? "text-[#b4abff]" : "text-white/45 group-hover:text-white")}>{full ? "Upgrade" : "Manage"}<ChevronRight className="size-3.5" /></span>
            </div>
            <div className="mt-2.5 h-1 overflow-hidden rounded-full bg-white/10" aria-hidden>
              <div className="h-full rounded-full bg-gradient-to-r from-[#7d70ff] to-[#c4b5fd]" style={{ width: `${Math.max(4, pct)}%` }} />
            </div>
            <p className="mt-2 text-[11.5px] text-white/45">{used} of {workspace.maxWebsites} website{workspace.maxWebsites === 1 ? "" : "s"} used</p>
          </Link>
        )}

        <div className="border-t border-white/[.07] pt-2">
          <UserMenu user={user} rail={rail} />
          {rail && props.onToggleRail && (
            <button onClick={props.onToggleRail} className="group relative mt-1 flex h-9 w-full items-center justify-center rounded-[9px] text-white/40 transition hover:bg-white/[.06] hover:text-white" aria-label="Expand sidebar">
              <PanelLeftOpen className="size-[17px]" /><Tip show>Expand sidebar</Tip>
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
  const crumbs: { label: string; href?: string }[] = [];
  const top = parts[1];
  if (!top || top === "sites") crumbs.push({ label: "Websites" });
  else if (top === "create") crumbs.push({ label: "Websites", href: "/app" }, { label: "New website" });
  else if (top === "templates") {
    crumbs.push({ label: "Templates", href: parts[2] ? "/app/templates" : undefined });
    const t = parts[2] && templates.find((x) => x.id === parts[2]);
    if (t) crumbs.push({ label: t.name });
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
  const corner = "pointer-events-none absolute top-0 size-[14px]";
  return (
    <header className="sticky top-2 z-30 hidden h-[52px] items-center gap-4 rounded-t-[14px] border-b border-line/80 bg-canvas/85 px-6 backdrop-blur-xl backdrop-saturate-150 lg:flex">
      {/* Paint the frame colour outside the rounded corners so scrolled content never peeks through. */}
      <span aria-hidden className={cn(corner, "left-0 bg-[radial-gradient(circle_at_100%_100%,transparent_13.5px,var(--frame)_14px)]")} />
      <span aria-hidden className={cn(corner, "right-0 bg-[radial-gradient(circle_at_0%_100%,transparent_13.5px,var(--frame)_14px)]")} />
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
        className="group flex h-8 w-[min(320px,28vw)] items-center gap-2 rounded-lg bg-soft px-2.5 text-[13px] text-ink-3 ring-1 ring-inset ring-ink/[.04] transition hover:bg-[#ececf0] hover:text-ink-2">
        <Search className="size-[15px] shrink-0" />
        <span className="flex-1 truncate text-left">Search…</span>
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
        <Link href="/app/leads" aria-label={unreadLeads ? `${unreadLeads} new enquiries` : "Enquiries"} title={unreadLeads ? `${unreadLeads} new enquir${unreadLeads === 1 ? "y" : "ies"}` : "No new enquiries"}
          className="relative flex size-8 items-center justify-center rounded-lg text-ink-3 transition hover:bg-soft hover:text-ink">
          <Bell className="size-[17px]" />
          {unreadLeads > 0 && <span className="absolute right-1 top-1 size-2 rounded-full bg-accent ring-2 ring-canvas" />}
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
    <div className="relative isolate min-h-dvh bg-canvas [--app-top:3.5rem] lg:bg-frame lg:[--app-top:3.75rem]" style={{ "--sb": rail ? "68px" : "248px" } as React.CSSProperties}>
      {/* Desktop sidebar: a dark frame, with the work on a bright canvas set into it. */}
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-[var(--sb)] bg-frame transition-[width] duration-200 lg:block">
        <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-72 bg-[radial-gradient(80%_60%_at_20%_0%,rgba(125,112,255,.16),transparent)]" />
        <div className="relative h-full"><SidebarBody {...props} rail={rail} onToggleRail={toggleRail} onSearch={() => setPalette(true)} /></div>
      </aside>

      {/* Phone and tablet top bar */}
      <header className="sticky top-0 z-40 flex h-14 items-center gap-2 border-b border-line bg-canvas/85 px-3 backdrop-blur-xl lg:hidden">
        <button onClick={() => setDrawer(true)} className="rounded-lg p-2 text-ink-2 hover:bg-soft" aria-label="Open menu" aria-expanded={drawer}><Menu className="size-5" /></button>
        <Link href="/app" aria-label="Caspa Studio home"><Logo className="text-[14px]" /></Link>
        <div className="ml-auto flex items-center gap-0.5">
          <button onClick={() => setPalette(true)} className="rounded-lg p-2 text-ink-2 hover:bg-soft" aria-label="Search or jump to"><Search className="size-5" /></button>
          <Link href="/app/leads" className="relative rounded-lg p-2 text-ink-2 hover:bg-soft" aria-label={props.unreadLeads ? `${props.unreadLeads} new enquiries` : "Enquiries"}>
            <Bell className="size-5" />{props.unreadLeads > 0 && <span className="absolute right-1.5 top-1.5 size-2 rounded-full bg-accent ring-2 ring-canvas" />}
          </Link>
          <Link href="/app/create" className="ml-1 flex size-9 items-center justify-center rounded-[10px] bg-ink text-white" aria-label="New website"><Plus className="size-4" strokeWidth={2.5} /></Link>
        </div>
      </header>

      {drawer && (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Menu">
          <div className="absolute inset-0 bg-black/40 backdrop-blur-[2px] animate-fade-in" onClick={() => setDrawer(false)} />
          <div className="absolute inset-y-0 left-0 w-[min(288px,86vw)] overflow-y-auto bg-frame shadow-2xl animate-slide-in-left">
            <button onClick={() => setDrawer(false)} className="absolute right-2.5 top-3 z-10 rounded-lg p-1.5 text-white/50 hover:bg-white/[.06] hover:text-white" aria-label="Close menu"><X className="size-5" /></button>
            <SidebarBody {...props} rail={false} mobile onNavigate={() => setDrawer(false)} onSearch={() => { setDrawer(false); setPalette(true); }} />
          </div>
        </div>
      )}

      <div className="transition-[padding] duration-200 lg:pl-[var(--sb)]">
        {/* A strip of frame colour above the canvas, so content scrolls away beneath a clean edge. */}
        <div aria-hidden className="fixed inset-x-0 top-0 z-30 hidden h-2 bg-frame lg:block" />
        <div className="lg:py-2 lg:pr-2">
          <div className="relative min-h-[calc(100dvh-3.5rem)] overflow-clip bg-canvas lg:min-h-[calc(100dvh-1rem)] lg:rounded-[14px]">
            <ContentHeader sites={props.sites} templates={props.templates} unreadLeads={props.unreadLeads} demo={props.demo} user={props.user} workspace={props.workspace} onSearch={() => setPalette(true)} />
            <main className="relative mx-auto max-w-[1160px] px-4 pb-24 pt-7 sm:px-8 lg:px-10 lg:pt-10">{props.children}</main>
          </div>
        </div>
      </div>

      <CommandPalette open={palette} onClose={() => setPalette(false)} sites={props.sites} templates={props.templates} isAdmin={props.user.isAdmin} />
    </div>
  );
}
