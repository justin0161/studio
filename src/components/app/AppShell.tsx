"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Fragment, useCallback, useEffect, useState, useSyncExternalStore, type ComponentType, type ReactNode } from "react";
import { employeeById } from "@/lib/employees/roster";
import { BarChart3, Bell, Blocks, Bot, Brain, ChevronDown, Clapperboard, Globe, Pencil, ChevronRight, Crown, Ghost, GraduationCap, Home, Inbox, LayoutTemplate, Menu, PanelLeftClose, PanelLeftOpen, Search, Server, Settings, Shield, SlidersHorizontal, Sparkles, Workflow, X } from "lucide-react";
import { Logo } from "@/components/ui";
import { ThemeScope } from "@/components/theme/ThemeToggle";
import { cn } from "@/lib/utils";
import { appById } from "@/lib/apps/catalog";
import { AppIcon } from "./AppIcon";
import { SidebarAppList, sidebarApps, type SidebarInstall } from "./SidebarApps";
import { SidebarTeam } from "./SidebarTeam";
import { CommandPalette, type PaletteSite, type PaletteTemplate } from "./CommandPalette";
import { AskCaspaButton, CaspaHelper } from "@/components/helper/CaspaHelper";
import { WelcomeIntro } from "./WelcomeIntro";
import { SiteSwitcher } from "./SiteSwitcher";
import { AccountMenu } from "./AccountMenu";
import { findCourse } from "@/lib/learn/courses";
import { WEBSITE_LIMIT_ENABLED, websiteLimitReached } from "@/lib/limits";
import { LEARN_ON, POINTS_ON } from "@/lib/features";
import { LEVEL_COOKIE, type Level } from "@/lib/modes";
import { LevelSwitch } from "./LevelSwitch";
import { MODE_COOKIE, MODE_INFO, MODES, appMode, modeOfPath, type Mode } from "@/lib/modes";

type Props = {
  children: ReactNode;
  collapsed: boolean;
  user: { name: string; photo?: string | null; email: string; isAdmin: boolean; isGuest: boolean };
  workspace: { id: string; name: string; plan: string; planId: string; maxWebsites: number };
  unreadLeads: number;
  demo: boolean;
  points: { balance: number; latest: { id: string; points: number; note: string | null } | null };
  sites: PaletteSite[];
  /** The website the dashboard is showing (null when there are none yet). */
  currentSiteId: string | null;
  /** Can create websites (not view-only). */
  canCreate: boolean;
  /** The hand-made themes and top picks, for search and breadcrumbs (the full library is thousands). */
  templates: PaletteTemplate[];
  /** How many themes there are in all. */
  templateTotal: number;
  /** Hasn't seen the welcome intro yet, so Ghozio flies in and plays it. */
  firstVisit: boolean;
  /** App installs on this workspace's websites. */
  apps: SidebarInstall[];
  /** Website or Marketing: which tools the menu shows (remembered in a cookie). */
  mode: Mode;
  /** Beginner hides the advanced tools from the menu; Advanced shows everything. */
  level: Level;
};

type Icon = ComponentType<{ className?: string }>;
type NavItem = { href: string; label: string; icon: Icon; match: string[]; exclude?: string[]; badge?: number; hint?: string; children?: { href: string; label: string }[]; /** Only shown in Advanced view. */ advanced?: boolean };

const under = (path: string, m: string) => (m === "/app" ? path === "/app" : path === m || path.startsWith(m + "/"));
function isActive(path: string, match: string[], exclude: string[] = []) {
  return match.some((m) => under(path, m)) && !exclude.some((m) => under(path, m));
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

type Group = { title: string; items: Omit<NavItem, "badge" | "hint">[] };
const HOME = { href: "/app", label: "Home", icon: Home, match: ["/app"] };
const ANALYTICS = { href: "/app/analytics", label: "Analytics", icon: BarChart3, match: ["/app/analytics"] };
const APPS_ITEM = { href: "/app/apps", label: "Apps", icon: Blocks, match: ["/app/apps"], advanced: true };
/** Each mode's menu. Home, Analytics and Apps are in both (Apps lists that mode's apps). */
const NAV: Record<Mode, Group[]> = {
  web: [
    { title: "Website", items: [
      HOME,
      { href: "/app/templates", label: "Themes Library", icon: LayoutTemplate, match: ["/app/templates"] },
      APPS_ITEM,
      { href: "/app/hosting", label: "Server & domains", icon: Server, match: ["/app/hosting", "/app/domains"], advanced: true },
      ANALYTICS,
    ] },
  ],
  marketing: [
    { title: "Marketing", items: [
      HOME,
      { href: "/app/employees", label: "AI employees", icon: Bot, match: ["/app/employees"], exclude: ["/app/employees/social"], advanced: true },
      { href: "/app/employees/social", label: "Social media", icon: Clapperboard, match: ["/app/employees/social"] },
      { href: "/app/brain", label: "My business brain", icon: Brain, match: ["/app/brain"] },
      { href: "/app/leads", label: "Enquiries", icon: Inbox, match: ["/app/leads"] },
      { href: "/app/workflows", label: "Workflows", icon: Workflow, match: ["/app/workflows"], advanced: true },
      APPS_ITEM,
      ANALYTICS,
    ] },
  ],
};
const POINTS: NavItem = { href: "/app/rewards", label: "Ghozio Points", icon: Ghost, match: ["/app/rewards"] };
const LEARN: NavItem = { href: "/app/learn", label: "Learn", icon: GraduationCap, match: ["/app/learn"] };
const SETTINGS: NavItem = {
  href: "/app/settings", label: "Settings", icon: Settings, match: ["/app/settings", "/app/billing"],
  children: [{ href: "/app/settings", label: "Account" }, { href: "/app/billing", label: "Upgrade & plan" }],
};
const ADMIN: NavItem = { href: "/admin", label: "Platform admin", icon: Shield, match: ["/admin"] };

type SidebarProps = Props & { collapsed: boolean; onToggle?: () => void; onNavigate?: () => void; onSearch: () => void; onMode: (m: Mode) => void; onLevel: (l: Level) => void };

function useNav(props: Props) {
  // "More" holds what's switched on (see lib/features) and, for admins, the platform admin.
  const more = [...(POINTS_ON ? [POINTS] : []), ...(LEARN_ON ? [LEARN] : []), ...(props.user.isAdmin ? [ADMIN] : [])];
  const groups: Group[] = more.length ? [...NAV[props.mode], { title: "More", items: more }] : NAV[props.mode];
  // Beginner view keeps the menu short: the advanced tools are still in search and on their pages.
  const shown = props.level === "advanced" ? groups : groups.map((g) => ({ ...g, items: g.items.filter((n) => !n.advanced) }));
  return shown.map((g) => ({
    ...g,
    items: g.items.map((n): NavItem => ({
      ...n,
      badge: n.href === "/app/leads" ? props.unreadLeads : undefined,
      hint: n.href === "/app/templates" ? props.templateTotal.toLocaleString("en-GB") : n.href === "/app/rewards" ? props.points.balance.toLocaleString("en-GB") : undefined,
    })),
  }));
}

const MODE_ICON: Record<Mode, Icon> = { web: Globe, marketing: Ghost };

/** Website or Marketing: a two-way switch at the top of the menu. */
function ModeSwitch({ variant, mode, onMode }: { variant: "panel" | "rail"; mode: Mode; onMode: (m: Mode) => void }) {
  if (variant === "rail") {
    return (
      <div role="radiogroup" aria-label="Mode" className="mb-2 flex flex-col gap-0.5 rounded-xl bg-soft p-0.5">
        {MODES.map((m) => {
          const I = MODE_ICON[m];
          const on = m === mode;
          return (
            <button key={m} role="radio" aria-checked={on} aria-label={MODE_INFO[m].label} onClick={() => onMode(m)}
              className={cn("group relative flex size-9 items-center justify-center rounded-[10px] transition", on ? "bg-panel text-ink shadow-[0_1px_3px_rgba(17,17,24,.12)]" : "text-ink-3 hover:text-ink")}>
              <I className="size-[17px]" />
              <Tip show>{MODE_INFO[m].label}</Tip>
            </button>
          );
        })}
      </div>
    );
  }
  return (
    <div role="radiogroup" aria-label="Mode" className="relative grid grid-cols-2 rounded-xl bg-soft p-1">
      <span aria-hidden className={cn("absolute inset-y-1 start-1 w-[calc(50%-4px)] rounded-[9px] bg-panel shadow-[0_1px_3px_rgba(17,17,24,.12),0_0_0_1px_rgba(17,17,24,.04)] transition-transform duration-300 ease-[cubic-bezier(.2,.8,.2,1)]",
        mode === "marketing" && "translate-x-full rtl:-translate-x-full")} />
      {MODES.map((m) => {
        const I = MODE_ICON[m];
        const on = m === mode;
        return (
          <button key={m} role="radio" aria-checked={on} onClick={() => onMode(m)} title={MODE_INFO[m].about}
            className={cn("relative z-10 flex h-8 items-center justify-center gap-1.5 rounded-[9px] text-[13px] transition-colors", on ? "font-semibold text-ink" : "font-medium text-ink-3 hover:text-ink-2")}>
            <I className="size-[15px]" />{MODE_INFO[m].label}
          </button>
        );
      })}
    </div>
  );
}

/** The narrow icon column: the ghost, one icon per page, and the account avatar at the foot. */
function Rail(props: SidebarProps) {
  const path = usePathname();
  const groups = useNav(props);
  // Only this mode's switched-on apps (and the one being viewed) get an icon here; the full list is under Apps.
  const installed = sidebarApps(props.apps, props.currentSiteId ? [props.currentSiteId] : []).filter((a) => appMode(a.app) === props.mode && (a.on || path.startsWith(`/app/apps/${a.app.id}`)));
  const icon = (n: NavItem) => {
    const active = isActive(path, n.match, n.exclude);
    const I = n.icon;
    return (
      <li key={n.href}>
        <Link href={n.href} aria-current={active ? "page" : undefined} aria-label={n.label}
          className={cn("group relative flex size-10 items-center justify-center rounded-xl transition-all duration-200",
            active ? "bg-soft text-ink" : "text-ink-3 hover:bg-soft hover:text-ink")}>
          <I className={cn("size-[19px] transition-transform duration-200", !active && "group-hover:scale-110")} />
          {!!n.badge && <span className="absolute end-1.5 top-1.5 size-2 rounded-full bg-accent ring-2 ring-white" />}
          <Tip show>{n.label}{n.badge ? ` · ${n.badge} new` : ""}</Tip>
        </Link>
      </li>
    );
  };
  return (
    <div className="flex h-full w-16 shrink-0 flex-col items-center pb-3 animate-fade-in">
      <Link href="/app" aria-label="Ghozio home" className="flex h-16 shrink-0 items-center justify-center"><Logo stacked className="text-[12.5px]" /></Link>
      <div className="mb-1.5"><SiteSwitcher variant="rail" sites={props.sites} currentId={props.currentSiteId} full={websiteLimitReached(props.sites.length, props.workspace.maxWebsites)} canCreate={props.canCreate} /></div>
      <ModeSwitch variant="rail" mode={props.mode} onMode={props.onMode} />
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
                      className={cn("group relative flex size-8 items-center justify-center rounded-lg transition hover:bg-soft", path.startsWith(`/app/apps/${a.app.id}`) && "bg-soft")}>
                      <AppIcon app={a.app} size={22} className="transition duration-200 group-hover:scale-110" />
                      {a.on && <span aria-hidden className="absolute end-0.5 top-0.5 size-2 rounded-full bg-[#10b981] ring-2 ring-panel" />}
                      <Tip show>{a.app.name}{!a.on ? " · Off" : ""}</Tip>
                    </Link>
                  </li>
                ))}
              </Fragment>
            ) : icon(n))}
          </Fragment>
        ))}
        <SidebarTeam variant="rail" path={path} />
      </ul>
      <ul className="mb-3 mt-2 flex shrink-0 flex-col items-center gap-1.5 border-t border-line/70 pt-3">
        <li>
          <button onClick={() => props.onLevel(props.level === "beginner" ? "advanced" : "beginner")} aria-label={props.level === "beginner" ? "Beginner view. Switch to Advanced to see every tool" : "Advanced view. Switch to Beginner to see just the basics"}
            className="group relative flex size-10 items-center justify-center rounded-xl text-ink-3 transition hover:bg-soft hover:text-ink">
            <SlidersHorizontal className="size-[18px]" />
            <Tip show>{props.level === "beginner" ? "Beginner view · Show every tool" : "Advanced view · Show just the basics"}</Tip>
          </button>
        </li>
        {icon(SETTINGS)}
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
    </div>
  );
}

/** The labelled menu beside the rail: workspace, sections with headings, your websites and the plan. */
function Panel(props: SidebarProps & { mobile?: boolean }) {
  const { workspace, sites, onNavigate } = props;
  const path = usePathname();
  const groups = useNav(props);
  const installed = sidebarApps(props.apps, props.currentSiteId ? [props.currentSiteId] : []).filter((a) => appMode(a.app) === props.mode);
  const [appsOpen, setAppsOpen] = useState(() => path.startsWith("/app/apps/"));
  const current = sites.find((x) => x.id === props.currentSiteId) as (PaletteSite & { host?: string | null }) | undefined;

  const row = (n: NavItem, expandable?: { open: boolean; toggle: () => void }) => {
    const active = isActive(path, n.match, n.exclude);
    const I = n.icon;
    return (
      <div className="relative flex items-center">
        <Link href={n.href} onClick={onNavigate} aria-current={active ? "page" : undefined}
          className={cn("group relative flex h-8 flex-1 items-center gap-2 overflow-hidden rounded-lg ps-1.5 pe-2.5 text-[13.5px] transition-all duration-200",
            active ? "bg-soft font-semibold text-ink" : "font-medium text-ink-2 hover:bg-soft/70 hover:text-ink")}>
          <span className={cn("flex size-6 shrink-0 items-center justify-center transition-colors duration-200",
            active ? "text-ink" : "text-ink-3 group-hover:text-ink-2")}>
            <I className="size-[15px]" />
          </span>
          <span className="flex-1 truncate">{n.label}</span>
          {!!n.badge && <span className="min-w-5 rounded-full bg-ink px-1.5 py-px text-center text-[11px] font-semibold tabular-nums text-on-ink">{n.badge}</span>}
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
    <div className="flex items-center justify-between gap-2 px-2.5 pb-1 pt-5">
      <p className="shrink-0 text-[11px] font-medium text-ink-3">{title}</p>
      {extra}
    </div>
  );


  const used = sites.length;
  const full = websiteLimitReached(used, workspace.maxWebsites);
  const pct = Math.min(100, Math.round((used / Math.max(1, workspace.maxWebsites)) * 100));

  return (
    <div className="flex h-full w-full flex-col">
      {/* The website you're working on stays pinned at the top; only the menu scrolls. */}
      <div className="shrink-0 border-b border-line/70 pb-3">
      <div className="flex h-14 items-center justify-between ps-4 pe-2.5">
        <Link href="/app" onClick={onNavigate} aria-label="Ghozio home" className="rounded-lg"><Logo noIcon className="text-[17px]" /></Link>
        {props.onToggle && (
          <button onClick={props.onToggle} aria-label="Collapse sidebar" title="Collapse sidebar (Ctrl+\)"
            className="flex size-8 items-center justify-center rounded-lg text-ink-3 transition hover:bg-soft hover:text-ink">
            <PanelLeftClose className="size-[18px]" />
          </button>
        )}
      </div>

      <div className="space-y-2 px-3">
        <SiteSwitcher variant="panel" sites={sites} currentId={props.currentSiteId} full={full} canCreate={props.canCreate} onNavigate={onNavigate} />
        <ModeSwitch variant="panel" mode={props.mode} onMode={props.onMode} />
      </div>
      </div>

      <div className="flex min-h-0 flex-1 flex-col overflow-y-auto overscroll-contain [scrollbar-color:rgba(9,9,11,.12)_transparent] [scrollbar-width:thin]">
      <div className="px-3 pt-3">
        {/* The one thing you're most likely to do next in this mode. */}
        {current && (props.mode === "web"
          ? <Link href={current.host ? `/app/connect/${current.id}` : `/editor/${current.id}`} onClick={onNavigate}
              className="group flex h-8 w-full items-center justify-center gap-2 rounded-lg text-[13px] font-medium text-ink ring-1 ring-inset ring-line transition hover:bg-soft">
              <Pencil className="size-4 text-ink-3" strokeWidth={2.25} />{current.host ? "Set up your website" : "Edit website"}
            </Link>
          : props.level === "advanced" ? <Link href="/app/workflows/new" onClick={onNavigate} aria-current={path === "/app/workflows/new" ? "page" : undefined}
              className={cn("group flex h-8 w-full items-center justify-center gap-2 rounded-lg text-[13px] font-medium text-ink ring-1 ring-inset ring-line transition hover:bg-soft",
                path === "/app/workflows/new" && "bg-soft")}>
              <Workflow className="size-4 text-ink-3" strokeWidth={2.25} />New workflow
            </Link>
          : null)}
      </div>

      <nav aria-label="Main" className="flex-1 px-3 pb-4">
        {groups.map((g, gi) => (
          <div key={g.title} className={gi === 0 ? "pt-2" : undefined}>
            {gi > 0 && heading(g.title)}
            <ul className="space-y-0.5">{g.items.map((n) => n.href === "/app/apps" ? (
              <li key={n.href}>
                {row({ ...n, match: ["/app/apps"].filter((m) => path === m || !installed.some((a) => path.startsWith(`/app/apps/${a.app.id}/`) || path === `/app/apps/${a.app.id}`)) }, { open: appsOpen, toggle: () => setAppsOpen((o) => !o) })}
                {appsOpen && <SidebarAppList apps={installed} path={path} onNavigate={onNavigate} />}
              </li>
            ) : <li key={n.href}>{row(n)}</li>)}
</ul>
          </div>
        ))}
        <SidebarTeam variant="panel" path={path} onNavigate={onNavigate} />
      </nav>
      </div>

      <div className="shrink-0 space-y-1.5 border-t border-line/70 px-3 pb-3 pt-2.5">
        <LevelSwitch level={props.level} onLevel={props.onLevel} />
        <Link href="/app/billing" onClick={onNavigate} className="group block rounded-xl px-2.5 py-2 ring-1 ring-inset ring-line transition hover:bg-soft hover:ring-line-2">
          <div className="flex items-center gap-2 text-[12px]">
            <span className="inline-flex items-center gap-1 rounded-md bg-soft px-1.5 py-px text-[11px] font-semibold capitalize text-ink-2"><Sparkles className="size-3" />{workspace.plan}</span>
            <span className="flex-1 truncate text-ink-3">{WEBSITE_LIMIT_ENABLED ? `${used} of ${workspace.maxWebsites} websites` : used === 1 ? "1 website" : `${used} websites`}</span>
            <span className={cn("inline-flex items-center font-medium", full || workspace.planId === "free" ? "font-semibold text-ink" : "text-ink-3 group-hover:text-ink")}>{full || workspace.planId === "free" ? "Upgrade" : "Manage"}<ChevronRight className="size-3.5 transition-transform group-hover:translate-x-0.5" /></span>
          </div>
          {WEBSITE_LIMIT_ENABLED && (
            <div className="mt-2 h-1 overflow-hidden rounded-full bg-soft" aria-hidden>
              <div className="h-full rounded-full bg-ink-3" style={{ width: `${Math.max(4, pct)}%` }} />
            </div>
          )}
        </Link>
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
  if (!top) crumbs.push({ label: "Home" });
  else if (top === "sites") crumbs.push({ label: "All websites" });
  else if (top === "create") crumbs.push({ label: "All websites", href: "/app/sites" }, { label: "New website" });
  else if (top === "templates") {
    crumbs.push({ label: "Themes Library", href: parts[2] ? "/app/templates" : undefined });
    const t = parts[2] && templates.find((x) => x.id === parts[2]);
    // Generated themes aren't in the list sent to the browser; their ids are their names.
    if (t) crumbs.push({ label: t.name });
    else if (parts[2]) crumbs.push({ label: decodeURIComponent(parts[2]).split("-").map((w) => (w === "and" ? "&" : w.charAt(0).toUpperCase() + w.slice(1))).join(" ") });
  } else if (top === "hosting" || top === "domains") {
    // The website's name already starts the trail.
    crumbs.push({ label: "Server & domains" });
  } else if (top === "apps") {
    crumbs.push({ label: "Apps", href: parts[2] ? "/app/apps" : undefined });
    const app = parts[2] && appById(parts[2]);
    if (app) crumbs.push({ label: app.name, href: parts[3] ? `/app/apps/${app.id}` : undefined });
  } else if (top === "employees") {
    crumbs.push({ label: "AI employees", href: parts[2] ? "/app/employees" : undefined });
    const em = parts[2] ? employeeById(parts[2]) : undefined;
    if (em) crumbs.push({ label: em.name });
  } else if (top === "brain") crumbs.push({ label: "My business brain" });
  else if (top === "leads") crumbs.push({ label: "Enquiries" });
  else if (top === "rewards") crumbs.push({ label: "Ghozio Points" });
  else if (top === "learn") {
    crumbs.push({ label: "Learn", href: parts[2] ? "/app/learn" : undefined });
    const c = parts[2] && findCourse(parts[2]);
    if (c) crumbs.push({ label: c.title });
  }
  else if (top === "analytics") crumbs.push({ label: "Analytics" });
  else if (top === "settings" || top === "billing") {
    crumbs.push({ label: "Settings", href: top === "settings" ? undefined : "/app/settings" });
    crumbs.push({ label: top === "settings" ? "Account" : "Upgrade & plan" });
  }
  return crumbs;
}

function ContentHeader({ sites, templates, unreadLeads, demo, user, workspace, currentSiteId, onSearch, level, onLevel }: Pick<Props, "sites" | "templates" | "unreadLeads" | "demo" | "user" | "workspace" | "currentSiteId" | "level"> & { onSearch: () => void; onLevel: (l: Level) => void }) {
  const crumbs = useCrumbs(sites, templates);
  const path = usePathname();
  // Website pages start the trail with the website they're about; account pages with the workspace.
  const accountPage = /^\/app\/(sites|create|templates|learn|rewards|settings|billing|team|brain)(\/|$)/.test(path);
  const site = accountPage ? null : sites.find((s) => s.id === currentSiteId);
  const shortcut = useShortcutLabel();
  return (
    <header className="sticky top-0 z-30 hidden h-16 has-[[data-account-open]]:z-[46] items-center gap-4 border-b border-line/80 bg-canvas/80 px-8 backdrop-blur-xl backdrop-saturate-150 lg:flex">
      <nav aria-label="Breadcrumb" className="min-w-0 flex-1">
        <ol className="flex items-center gap-1 text-[13px]">
          <li className="hidden min-w-0 items-center gap-1 xl:flex">
            <span className={cn("truncate", site ? "font-medium text-ink-2" : "text-ink-3")}>{site ? site.name : workspace.name}</span>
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

      <div className="flex flex-1 items-center justify-end gap-1">
        {user.isGuest && (
          <Link href="/signup" className="me-1 inline-flex h-8 items-center rounded-lg px-3 text-[12.5px] font-semibold text-ink ring-1 ring-inset ring-line transition hover:bg-soft">Save your work</Link>
        )}
        {!user.isGuest && workspace.planId === "free" && (
          <Link href="/app/billing" className="me-1 inline-flex h-8 items-center gap-1.5 rounded-lg bg-ink px-3 text-[12.5px] font-semibold text-on-ink transition hover:bg-ink-hover"><Crown className="size-3.5" />Upgrade</Link>
        )}
        <AskCaspaButton />
        <Link href="/app/leads" aria-label={unreadLeads ? `${unreadLeads} new enquiries` : "Enquiries"} title={unreadLeads ? `${unreadLeads} new enquir${unreadLeads === 1 ? "y" : "ies"}` : "No new enquiries"}
          className="relative flex size-9 items-center justify-center rounded-lg text-ink-3 transition hover:bg-soft hover:text-ink">
          <Bell className="size-[17px]" />
          {unreadLeads > 0 && <span className="absolute end-1.5 top-1.5 size-2 rounded-full bg-accent ring-2 ring-canvas" />}
        </Link>
        <span aria-hidden className="mx-1 h-5 w-px bg-line" />
        <AccountMenu user={user} workspace={workspace} demo={demo} onSearch={onSearch} shortcut={shortcut} level={level} onLevel={onLevel} />
      </div>
    </header>
  );
}

export function AppShell(props: Props) {
  const [rail, setRail] = useState(props.collapsed);
  const [drawer, setDrawer] = useState(false);
  const [palette, setPalette] = useState(false);
  const shortcut = useShortcutLabel();
  const path = usePathname();
  const router = useRouter();
  // The page decides the mode when it belongs to one; otherwise the last mode chosen.
  const [mode, setModeState] = useState<Mode>(() => modeOfPath(path) ?? props.mode);
  const saveMode = (m: Mode) => { document.cookie = `${MODE_COOKIE}=${m}; path=/; max-age=31536000; samesite=lax`; };
  const chooseMode = useCallback((m: Mode) => {
    if (m === mode) return;
    setModeState(m);
    saveMode(m);
    // A page from the other mode makes way for that mode's Home; Home itself redraws for the new mode.
    const own = modeOfPath(path);
    if (own && own !== m) router.push("/app");
    else router.refresh();
  }, [mode, path, router]);

  // Beginner or Advanced: the menu changes straight away, and Home redraws to match.
  const [level, setLevel] = useState<Level>(props.level);
  const chooseLevel = useCallback((l: Level) => {
    if (l === level) return;
    setLevel(l);
    document.cookie = `${LEVEL_COOKIE}=${l}; path=/; max-age=31536000; samesite=lax`;
    router.refresh();
  }, [level, router]);

  const toggleRail = useCallback(() => setRail((r) => !r), []);
  // Remember the choice so the next page load renders the same width straight away.
  useEffect(() => {
    document.cookie = `sidebar=${rail ? "rail" : "full"}; path=/; max-age=31536000; samesite=lax`;
  }, [rail]);

  // Close the phone menu whenever the page changes.
  const [lastPath, setLastPath] = useState(path);
  if (lastPath !== path) {
    setLastPath(path); setDrawer(false);
    const own = modeOfPath(path);
    if (own && own !== mode) setModeState(own);
  }
  // Keep the cookie in step, so Home shows the same mode as the menu.
  useEffect(() => { if (mode !== props.mode) saveMode(mode); }, [mode, props.mode]);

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
      <aside className={cn("fixed inset-y-0 start-0 z-40 hidden w-[var(--sb)] border-e border-line shadow-[8px_0_30px_-24px_rgba(17,17,24,.25)] dark:shadow-none transition-[width] duration-300 ease-[cubic-bezier(.2,.8,.2,1)] lg:flex", rail ? "bg-panel" : "overflow-hidden bg-panel")}>
        {rail
          ? <Rail {...props} mode={mode} onMode={chooseMode} level={level} onLevel={chooseLevel} collapsed onToggle={toggleRail} onSearch={() => setPalette(true)} />
          : <div className="h-full w-64 shrink-0 animate-fade-in"><Panel {...props} mode={mode} onMode={chooseMode} level={level} onLevel={chooseLevel} collapsed={false} onToggle={toggleRail} onSearch={() => setPalette(true)} /></div>}
      </aside>

      {/* Phone and tablet top bar */}
      <header className="sticky top-0 z-40 flex h-14 has-[[data-account-open]]:z-[46] items-center gap-2 border-b border-line bg-canvas/85 px-3 backdrop-blur-xl lg:hidden">
        <button onClick={() => setDrawer(true)} className="rounded-lg p-2 text-ink-2 hover:bg-soft" aria-label="Open menu" aria-expanded={drawer}><Menu className="size-5" /></button>
        {props.currentSiteId
          ? <div className="min-w-0 flex-1"><SiteSwitcher variant="bar" sites={props.sites} currentId={props.currentSiteId} full={websiteLimitReached(props.sites.length, props.workspace.maxWebsites)} canCreate={props.canCreate} /></div>
          : <Link href="/app" aria-label="Ghozio home"><Logo className="text-[15px]" /></Link>}
        <div className="ms-auto flex shrink-0 items-center gap-0.5">
          <AskCaspaButton onClick={() => setDrawer(false)} />
          <Link href="/app/leads" className="relative rounded-lg p-2 text-ink-2 hover:bg-soft" aria-label={props.unreadLeads ? `${props.unreadLeads} new enquiries` : "Enquiries"}>
            <Bell className="size-5" />{props.unreadLeads > 0 && <span className="absolute end-1.5 top-1.5 size-2 rounded-full bg-accent ring-2 ring-canvas" />}
          </Link>
          <AccountMenu user={props.user} workspace={props.workspace} demo={props.demo} onSearch={() => setPalette(true)} shortcut={shortcut} level={level} onLevel={chooseLevel} />
        </div>
      </header>

      {drawer && (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Menu">
          <div className="absolute inset-0 bg-black/30 backdrop-blur-[2px] animate-fade-in" onClick={() => setDrawer(false)} />
          <div className="absolute inset-y-0 start-0 w-[min(288px,86vw)] bg-panel shadow-2xl animate-slide-in-left">
            <button onClick={() => setDrawer(false)} className="absolute end-2.5 top-4 z-10 rounded-lg p-1.5 text-ink-3 hover:bg-soft hover:text-ink" aria-label="Close menu"><X className="size-5" /></button>
            <Panel {...props} mode={mode} onMode={chooseMode} level={level} onLevel={chooseLevel} collapsed={false} mobile onNavigate={() => setDrawer(false)} onSearch={() => { setDrawer(false); setPalette(true); }} />
          </div>
        </div>
      )}

      <div className="transition-[padding] duration-300 ease-[cubic-bezier(.2,.8,.2,1)] lg:ps-[var(--sb)]">
        <div className="relative min-h-[calc(100dvh-3.5rem)] bg-canvas lg:min-h-dvh">
          <ContentHeader sites={props.sites} currentSiteId={props.currentSiteId} templates={props.templates} unreadLeads={props.unreadLeads} demo={props.demo} user={props.user} workspace={props.workspace} onSearch={() => setPalette(true)} level={level} onLevel={chooseLevel} />
          <main className="relative mx-auto max-w-[1160px] px-4 pb-24 pt-7 sm:px-8 lg:px-10 lg:pt-10">{props.children}</main>
        </div>
      </div>

      <CommandPalette open={palette} onClose={() => setPalette(false)} sites={props.sites} templates={props.templates} isAdmin={props.user.isAdmin} mode={mode} onMode={chooseMode} />
      <CaspaHelper aiLive={!props.demo} name={props.user.isGuest ? undefined : props.user.name} points={props.points} />
      <WelcomeIntro firstVisit={props.firstVisit} />
    </div>
  );
}
