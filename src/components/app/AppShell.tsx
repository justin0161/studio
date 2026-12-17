"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Fragment, useCallback, useEffect, useState, useSyncExternalStore, type ComponentType, type ReactNode } from "react";
import { employeeById } from "@/lib/employees/roster";
import { CalendarDays, Bell, Blocks, Bot, Brain, ChevronDown, Clapperboard, Pencil, Plus, ChevronRight, Crown, Ghost, Globe, GraduationCap, LayoutDashboard, Inbox, LayoutTemplate, Megaphone, Menu, PanelLeftClose, PanelLeftOpen, Search, Settings, Shield, Sparkles, StickyNote, UserRound, Workflow, X } from "lucide-react";
import { SPACE_COOKIE, SPACE_HOME, spaceOf, type Space } from "@/lib/spaces";
import { Logo } from "@/components/ui";
import { ThemeScope } from "@/components/theme/ThemeToggle";
import { cn } from "@/lib/utils";
import { FloatingTips } from "@/components/ui/FloatingTips";
import { appById } from "@/lib/apps/catalog";
import { AppIcon } from "./AppIcon";
import { SidebarAppList, sidebarApps, type SidebarInstall } from "./SidebarApps";
import { SidebarTeam } from "./SidebarTeam";
import { CommandPalette, type PaletteSite, type PaletteTemplate } from "./CommandPalette";
import { AskCaspaButton, CaspaHelper } from "@/components/helper/CaspaHelper";
import { WelcomeIntro } from "./WelcomeIntro";
import { SiteSwitcher, type SwitcherWorkspace } from "./SiteSwitcher";
import { AccountMenu } from "./AccountMenu";
import { BrainArt } from "@/components/brain/BrainArt";
import { findCourse } from "@/lib/learn/courses";
import { WEBSITE_LIMIT_ENABLED, websiteLimitReached } from "@/lib/limits";
import { LEARN_ON, POINTS_ON } from "@/lib/features";

type Props = {
  children: ReactNode;
  collapsed: boolean;
  user: { name: string; photo?: string | null; email: string; isAdmin: boolean; isGuest: boolean };
  workspace: { id: string; name: string; plan: string; planId: string; maxWebsites: number };
  unreadLeads: number;
  /** How many things the business brain holds for this workspace. */
  brainCount: number;
  /** Teammates fired from the AI team (they leave the sidebar). */
  firedTeam: string[];
  demo: boolean;
  points: { balance: number; latest: { id: string; points: number; note: string | null } | null };
  sites: PaletteSite[];
  /** The website the dashboard is showing (null when there are none yet). */
  currentSiteId: string | null;
  /** Every workspace this person belongs to, for the switcher. */
  workspaces: SwitcherWorkspace[];
  /** The plan a new workspace gets. */
  newWorkspacePlan: string;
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
  /** The side last used (from the cookie), for pages that belong to both. */
  space: Space;
};

type Icon = ComponentType<{ className?: string }>;
type NavItem = { href: string; label: string; icon: Icon; match: string[]; exclude?: string[]; badge?: number; hint?: string };

const under = (path: string, m: string) => (m === "/app" ? path === "/app" : path === m || path.startsWith(m + "/"));
function isActive(path: string, match: string[], exclude: string[] = []) {
  return match.some((m) => under(path, m)) && !exclude.some((m) => under(path, m));
}

const noop = () => () => {};
/** "⌘K" on Apple devices, "Ctrl K" everywhere else. */
function useShortcutLabel() {
  return useSyncExternalStore(noop, () => (/Mac|iPhone|iPad/.test(navigator.platform) ? "⌘K" : "Ctrl K"), () => "⌘K");
}

type Group = { title: string; items: Omit<NavItem, "badge" | "hint">[] };
/** Two sides, two short menus. Website: build it and run it. Marketing: Ghozio and the AI team win customers. */
const NAV: Record<Space, Group[]> = {
  website: [{ title: "", items: [
    { href: "/app/website", label: "Overview", icon: LayoutDashboard, match: ["/app/website"] },
    { href: "/app/leads", label: "Enquiries", icon: Inbox, match: ["/app/leads"] },
    { href: "/app/templates", label: "Themes Library", icon: LayoutTemplate, match: ["/app/templates"] },
    { href: "/app/apps", label: "Apps", icon: Blocks, match: ["/app/apps"] },
  ] }],
  marketing: [{ title: "", items: [
    { href: "/app", label: "Overview", icon: LayoutDashboard, match: ["/app"] },
    { href: "/app/employees", label: "AI employees", icon: Bot, match: ["/app/employees"], exclude: ["/app/employees/social"] },
    { href: "/app/employees/social", label: "Social media", icon: Clapperboard, match: ["/app/employees/social"] },
    { href: "/app/calendar", label: "Calendar", icon: CalendarDays, match: ["/app/calendar"] },
    { href: "/app/brain", label: "My business brain", icon: Brain, match: ["/app/brain"] },
    { href: "/app/workflows", label: "Workflows", icon: Workflow, match: ["/app/workflows"] },
  ] }],
};
const NOTES: NavItem = { href: "/app/notes", label: "My notes", icon: StickyNote, match: ["/app/notes"] };
/** Everything you set up once and come back to now and then lives under Settings. */
const SETTINGS_ITEMS: NavItem[] = [
  { href: "/app/settings", label: "Account", icon: UserRound, match: ["/app/settings"] },
  { href: "/app/billing", label: "Upgrade & plan", icon: Crown, match: ["/app/billing"] },
];
const SPACES: { id: Space; label: string; icon: Icon; about: string }[] = [
  { id: "website", label: "Website", icon: Globe, about: "Build and run your website" },
  { id: "marketing", label: "Marketing", icon: Megaphone, about: "Ghozio and your AI team win you customers" },
];
/** The side this page belongs to, or the one you were last on for pages that are on both. */
function useSpace(fallback: Space): Space {
  const path = usePathname();
  const own = spaceOf(path);
  useEffect(() => {
    if (own) document.cookie = `${SPACE_COOKIE}=${own}; path=/; max-age=31536000; samesite=lax`;
  }, [own]);
  return own ?? fallback;
}
const POINTS: NavItem = { href: "/app/rewards", label: "Ghozio Points", icon: Ghost, match: ["/app/rewards"] };
const LEARN: NavItem = { href: "/app/learn", label: "Learn", icon: GraduationCap, match: ["/app/learn"] };
const ADMIN: NavItem = { href: "/admin", label: "Platform admin", icon: Shield, match: ["/admin"] };

type SidebarProps = Props & { collapsed: boolean; onToggle?: () => void; onNavigate?: () => void; onSearch: () => void };

function useNav(props: Props, space: Space) {
  return NAV[space].map((g) => ({
    ...g,
    items: g.items.map((n): NavItem => ({
      ...n,
      badge: n.href === "/app/leads" ? props.unreadLeads : undefined,
      hint: n.href === "/app/templates" ? props.templateTotal.toLocaleString("en-GB") : undefined,
    })),
  }));
}

/** Settings and what's inside it: account, plan, server, workflows (and what's switched on). */
function useSettings(props: Props): NavItem[] {
  return [
    ...SETTINGS_ITEMS,
    ...(POINTS_ON ? [{ ...POINTS, hint: props.points.balance.toLocaleString("en-GB") }] : []),
    ...(LEARN_ON ? [LEARN] : []),
    ...(props.user.isAdmin ? [ADMIN] : []),
  ];
}

/** Website | Marketing: the one choice that decides what the menu shows. */
function SpaceToggle({ space, onNavigate }: { space: Space; onNavigate?: () => void }) {
  const about = SPACES.find((x) => x.id === space)!.about;
  return (
    <div>
      <div role="group" aria-label="Side of the app" className="grid grid-cols-2 gap-0.5 rounded-xl bg-soft p-0.5">
        {SPACES.map((x) => {
          const on = x.id === space;
          const I = x.icon;
          return (
            <Link key={x.id} href={SPACE_HOME[x.id]} onClick={onNavigate} aria-current={on ? "true" : undefined}
              className={cn("flex h-8 items-center justify-center gap-1.5 rounded-[10px] text-[13px] font-semibold transition",
                on ? "bg-panel text-ink shadow-sm ring-1 ring-line" : "text-ink-3 hover:text-ink")}>
              <I className={cn("size-[15px]", on && (x.id === "website" ? "text-[#0ea5e9]" : "text-accent"))} />{x.label}
            </Link>
          );
        })}
      </div>
      <p className="mt-1.5 px-1 text-[11.5px] leading-snug text-ink-3">{about}</p>
    </div>
  );
}

/** The narrow icon column: the ghost, one icon per page, and the account avatar at the foot. */
function Rail(props: SidebarProps) {
  const path = usePathname();
  const space = useSpace(props.space);
  const groups = useNav(props, space);
  const settings = useSettings(props);
  const settingsOn = settings.some((n) => isActive(path, n.match, n.exclude));
  // Only switched-on apps (and the one being viewed) get an icon here; the full list is under Apps.
  const installed = sidebarApps(props.apps, props.currentSiteId ? [props.currentSiteId] : []).filter((a) => a.on || path.startsWith(`/app/apps/${a.app.id}`));
  const icon = (n: NavItem) => {
    const active = isActive(path, n.match, n.exclude);
    const I = n.icon;
    return (
      <li key={n.href}>
        <Link href={n.href} aria-current={active ? "page" : undefined} aria-label={n.label} data-tip={n.label} data-tip-hint={n.badge ? `${n.badge} new` : undefined}
          className={cn("group relative flex size-10 items-center justify-center rounded-xl transition-all duration-200",
            active ? "bg-soft text-ink" : "text-ink-3 hover:bg-soft hover:text-ink")}>
          <I className={cn("size-[19px] transition-transform duration-200", !active && "group-hover:scale-110")} />
          {!!n.badge && <span className="absolute end-1.5 top-1.5 size-2 rounded-full bg-accent ring-2 ring-white" />}
        </Link>
      </li>
    );
  };
  return (
    <div className="flex h-full w-16 shrink-0 flex-col items-center pb-3 animate-fade-in">
      <Link href="/app" aria-label="Ghozio home" className="flex h-16 shrink-0 items-center justify-center"><Logo stacked className="text-[12.5px]" /></Link>
      <div className="mb-1.5"><SiteSwitcher variant="rail" workspaces={props.workspaces} currentWorkspaceId={props.workspace.id} newPlan={props.newWorkspacePlan} sites={props.sites} currentId={props.currentSiteId} /></div>
      {/* Until there's a website, there's only one thing to do, so the two sides stay hidden. */}
      {props.sites.length > 0 && <div role="group" aria-label="Side of the app" className="mb-2 flex flex-col gap-0.5 rounded-xl bg-soft p-0.5">
        {SPACES.map((x) => {
          const on = x.id === space;
          const I = x.icon;
          return (
            <Link key={x.id} href={SPACE_HOME[x.id]} aria-label={x.label} aria-current={on ? "true" : undefined} data-tip={x.label} data-tip-hint={x.about}
              className={cn("group relative flex size-9 items-center justify-center rounded-[10px] transition", on ? "bg-panel text-ink shadow-sm ring-1 ring-line" : "text-ink-3 hover:text-ink")}>
              <I className={cn("size-[17px]", on && (x.id === "website" ? "text-[#0ea5e9]" : "text-accent"))} />
            </Link>
          );
        })}
      </div>}
      <button onClick={props.onSearch} aria-label="Search" data-tip="Search" data-tip-hint="Pages, settings and help" className="group relative mb-2 flex size-10 items-center justify-center rounded-xl text-ink-3 transition hover:bg-soft hover:text-ink">
        <Search className="size-[18px]" />
      </button>
      <ul className="flex min-h-0 w-full flex-1 flex-col items-center gap-1.5 overflow-y-auto overflow-x-hidden py-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {groups.map((g, i) => (
          <Fragment key={g.title || "main"}>
            {i > 0 && <li aria-hidden className="my-1 h-px w-6 bg-line" />}
            {g.items.map((n) => n.href === "/app/apps" ? (
              <Fragment key={n.href}>
                {icon(n)}
                {installed.map((a) => (
                  <li key={a.app.id}>
                    <Link href={a.href} aria-label={a.on ? `${a.app.name} (active)` : a.app.name} data-tip={a.app.name} data-tip-hint={a.on ? "Switched on" : "Off"} aria-current={path.startsWith(`/app/apps/${a.app.id}`) ? "page" : undefined}
                      className={cn("group relative flex size-8 items-center justify-center rounded-lg transition hover:bg-soft", path.startsWith(`/app/apps/${a.app.id}`) && "bg-soft")}>
                      <AppIcon app={a.app} size={22} className="transition duration-200 group-hover:scale-110" />
                      {a.on && <span aria-hidden className="absolute end-0.5 top-0.5 size-2 rounded-full bg-[#10b981] ring-2 ring-panel" />}
                    </Link>
                  </li>
                ))}
              </Fragment>
            ) : icon(n))}
          </Fragment>
        ))}
        {space === "marketing" && props.sites.length > 0 && <SidebarTeam variant="rail" path={path} fired={props.firedTeam} />}
      </ul>
      <ul className="mb-3 mt-2 flex shrink-0 flex-col items-center gap-1.5 border-t border-line/70 pt-3">
        {icon(NOTES)}
        {/* Settings: hover or tab to it and everything inside opens beside the rail. */}
        <li className="group/set relative">
          <Link href="/app/settings" aria-label="Settings" aria-current={settingsOn ? "page" : undefined} aria-haspopup="menu"
            className={cn("flex size-10 items-center justify-center rounded-xl transition", settingsOn ? "bg-soft text-ink" : "text-ink-3 hover:bg-soft hover:text-ink")}>
            <Settings className="size-[18px]" />
          </Link>
          <div className="invisible absolute bottom-0 start-full z-50 ps-2 opacity-0 transition duration-150 group-focus-within/set:visible group-focus-within/set:opacity-100 group-hover/set:visible group-hover/set:opacity-100">
            <div role="menu" aria-label="Settings" className="w-52 rounded-xl bg-panel p-1.5 shadow-pop ring-1 ring-line">
              <p className="px-2.5 pb-1 pt-1.5 text-[11px] font-medium text-ink-3">Settings</p>
              {settings.map((n) => {
                const I = n.icon;
                const active = isActive(path, n.match, n.exclude);
                return (
                  <Link key={n.href} role="menuitem" href={n.href} aria-current={active ? "page" : undefined}
                    className={cn("flex h-8 items-center gap-2.5 rounded-lg px-2.5 text-[13px] transition", active ? "bg-soft font-semibold text-ink" : "text-ink-2 hover:bg-soft hover:text-ink")}>
                    <I className="size-[15px] text-ink-3" /><span className="flex-1 truncate">{n.label}</span>
                  </Link>
                );
              })}
            </div>
          </div>
        </li>
        {props.onToggle && (
          <li>
            <button onClick={props.onToggle} aria-label="Expand sidebar" data-tip="Expand sidebar" data-tip-hint={"Ctrl + \\"}
              className="group relative flex size-10 items-center justify-center rounded-xl text-ink-3 transition hover:bg-soft hover:text-ink">
              <PanelLeftOpen className="size-[18px]" />
            </button>
          </li>
        )}
      </ul>
    </div>
  );
}

/** The labelled menu beside the rail: the website you're on, the menu, your AI team, and Settings and your plan at the foot. */
function Panel(props: SidebarProps & { mobile?: boolean }) {
  const { workspace, sites, onNavigate } = props;
  const path = usePathname();
  const space = useSpace(props.space);
  const groups = useNav(props, space);
  const settings = useSettings(props);
  const installed = sidebarApps(props.apps, props.currentSiteId ? [props.currentSiteId] : []);
  const [appsOpen, setAppsOpen] = useState(() => path.startsWith("/app/apps/"));
  const inSettings = settings.some((n) => isActive(path, n.match, n.exclude));
  const [settingsOpen, setSettingsOpen] = useState(inSettings);
  // Opening a page that lives in Settings (from search or a link) opens Settings to show where you are.
  const [seen, setSeen] = useState(path);
  if (seen !== path) { setSeen(path); if (inSettings && !settingsOpen) setSettingsOpen(true); }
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

  const heading = (title: string) => <p className="px-2.5 pb-1 pt-5 text-[11px] font-medium text-ink-3">{title}</p>;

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
          <button onClick={props.onToggle} aria-label="Collapse sidebar" data-tip="Collapse sidebar" data-tip-hint={"Ctrl + \\"} data-tip-side="bottom"
            className="flex size-8 items-center justify-center rounded-lg text-ink-3 transition hover:bg-soft hover:text-ink">
            <PanelLeftClose className="size-[18px]" />
          </button>
        )}
      </div>

      <div className="space-y-2 px-3">
        <SiteSwitcher variant="panel" workspaces={props.workspaces} currentWorkspaceId={props.workspace.id} newPlan={props.newWorkspacePlan} sites={sites} currentId={props.currentSiteId} onNavigate={onNavigate} />
        {sites.length > 0 && <SpaceToggle space={space} onNavigate={onNavigate} />}
        {current && space === "website" && (
          <Link href={current.host ? `/app/connect/${current.id}` : `/editor/${current.id}`} onClick={onNavigate}
            className="group flex h-8 w-full items-center justify-center gap-2 rounded-lg text-[13px] font-medium text-ink ring-1 ring-inset ring-line transition hover:bg-soft">
            <Pencil className="size-4 text-ink-3" strokeWidth={2.25} />{current.host ? "Set up your website" : "Edit website"}
          </Link>
        )}
        {!current && props.canCreate && (
          <Link href="/app/create" onClick={onNavigate}
            className="group flex h-8 w-full items-center justify-center gap-2 rounded-lg text-[13px] font-medium text-ink ring-1 ring-inset ring-line transition hover:bg-soft">
            <Plus className="size-4 text-accent" strokeWidth={2.5} />Add this workspace&apos;s website
          </Link>
        )}
      </div>
      </div>

      <div className="flex min-h-0 flex-1 flex-col overflow-y-auto overscroll-contain [scrollbar-color:rgba(9,9,11,.12)_transparent] [scrollbar-width:thin]">
      <nav aria-label="Main" className="flex-1 px-3 pb-4 pt-2">
        {groups.map((g) => (
          <div key={g.title || "main"}>
            {g.title && heading(g.title)}
            <ul className="space-y-0.5">{g.items.map((n) => n.href === "/app/apps" ? (
              <li key={n.href}>
                {row({ ...n, match: ["/app/apps"].filter((m) => path === m || !installed.some((a) => path.startsWith(`/app/apps/${a.app.id}/`) || path === `/app/apps/${a.app.id}`)) }, { open: appsOpen, toggle: () => setAppsOpen((o) => !o) })}
                {appsOpen && <SidebarAppList apps={installed} path={path} onNavigate={onNavigate} />}
              </li>
            ) : <li key={n.href}>{row(n)}</li>)}
            </ul>
          </div>
        ))}
        {space === "marketing" && sites.length > 0 && <SidebarTeam variant="panel" path={path} onNavigate={onNavigate} fired={props.firedTeam} />}
      </nav>
      </div>

      <div className="shrink-0 border-t border-line/70 px-3 pb-3 pt-2">
        <div className="mb-0.5">{row(NOTES)}</div>
        {/* Settings opens in place, so the menu above stays short. */}
        <button type="button" onClick={() => setSettingsOpen((o) => !o)} aria-expanded={settingsOpen} aria-controls="sidebar-settings"
          className={cn("group flex h-8 w-full items-center gap-2 rounded-lg ps-1.5 pe-2 text-[13.5px] transition", inSettings && !settingsOpen ? "bg-soft font-semibold text-ink" : "font-medium text-ink-2 hover:bg-soft/70 hover:text-ink")}>
          <span className="flex size-6 shrink-0 items-center justify-center text-ink-3 group-hover:text-ink-2"><Settings className="size-[15px]" /></span>
          <span className="flex-1 text-start">Settings</span>
          <ChevronDown className={cn("size-4 text-ink-3 transition-transform duration-200", settingsOpen && "rotate-180")} />
        </button>
        {settingsOpen && (
          <ul id="sidebar-settings" className="ms-[17px] mt-0.5 space-y-0.5 border-s border-line ps-2 pb-1 animate-fade-in">
            {settings.map((n) => {
              const active = isActive(path, n.match, n.exclude);
              return (
                <li key={n.href}>
                  <Link href={n.href} onClick={onNavigate} aria-current={active ? "page" : undefined}
                    className={cn("flex h-8 items-center gap-2 rounded-lg ps-2 pe-2 text-[13px] transition", active ? "bg-soft font-semibold text-ink" : "text-ink-2 hover:bg-soft hover:text-ink")}>
                    <span className="flex-1 truncate">{n.label}</span>
                    {n.hint && <span className="rounded-md bg-soft px-1.5 py-px text-[11px] tabular-nums text-ink-3">{n.hint}</span>}
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
        <Link href="/app/billing" onClick={onNavigate} className="group mt-1.5 block rounded-xl px-2.5 py-2 ring-1 ring-inset ring-line transition hover:bg-soft hover:ring-line-2">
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
  // Every page on one side starts with that side, so you always know which half of the app you're in.
  const side = spaceOf(path);
  if (side) crumbs.push({ label: side === "website" ? "Website" : "Marketing", href: path === SPACE_HOME[side] ? undefined : SPACE_HOME[side] });
  if (!top || top === "website") crumbs.push({ label: "Overview" });
  else if (top === "workflows") crumbs.push({ label: "Workflows" });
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
  } else if (top === "employees" && parts[2] === "social") crumbs.push({ label: "Social media" });
  else if (top === "employees") {
    crumbs.push({ label: "AI employees", href: parts[2] ? "/app/employees" : undefined });
    const em = parts[2] ? employeeById(parts[2]) : undefined;
    if (em) crumbs.push({ label: em.name });
  } else if (top === "brain") crumbs.push({ label: "My business brain" });
  else if (top === "notes") crumbs.push({ label: "My notes" });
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

/** The business brain, always one click away: a little brain that thinks, with how much it knows. */
function BrainButton({ count, compact }: { count: number; compact?: boolean }) {
  const path = usePathname();
  const on = isActive(path, ["/app/brain"]);
  const hint = count === 0 ? "Teach it about your business" : count === 1 ? "Knows 1 thing about your business" : `Knows ${count.toLocaleString("en-GB")} things about your business`;
  return (
    <Link href="/app/brain" aria-label={`My business brain. ${hint}`} aria-current={on ? "page" : undefined}
      data-tip={compact ? undefined : "My business brain"} data-tip-hint={compact ? undefined : hint} data-tip-side="bottom"
      className={cn("brain-btn relative flex items-center gap-1.5 rounded-lg transition", compact ? "p-1.5" : "h-9 pe-2.5 ps-1.5", on ? "bg-accent-soft text-accent" : "text-ink-2 hover:bg-soft hover:text-ink")}>
      <BrainArt className={compact ? "size-7" : "size-7"} />
      {!compact && <span className="text-[12.5px] font-semibold">Brain</span>}
      {count > 0 && (
        <span className={cn("rounded-full bg-accent px-1.5 text-[10.5px] font-semibold leading-[16px] text-white tabular-nums", compact && "absolute -end-0.5 -top-0.5 ring-2 ring-canvas")}>{count > 99 ? "99+" : count}</span>
      )}
    </Link>
  );
}

function ContentHeader({ sites, templates, unreadLeads, brainCount, demo, user, workspace, currentSiteId, onSearch }: Pick<Props, "sites" | "templates" | "unreadLeads" | "brainCount" | "demo" | "user" | "workspace" | "currentSiteId"> & { onSearch: () => void }) {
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
          <Link href="/signup" className="me-1 inline-flex h-8 shrink-0 items-center whitespace-nowrap rounded-lg px-3 text-[12.5px] font-semibold text-ink ring-1 ring-inset ring-line transition hover:bg-soft">Save your work</Link>
        )}
        {!user.isGuest && workspace.planId === "free" && (
          <Link href="/app/billing" className="me-1 inline-flex h-8 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg bg-ink px-3 text-[12.5px] font-semibold text-on-ink transition hover:bg-ink-hover"><Crown className="size-3.5" />Upgrade</Link>
        )}
        <BrainButton count={brainCount} />
        <AskCaspaButton />
        <Link href="/app/leads" aria-label={unreadLeads ? `${unreadLeads} new enquiries` : "Enquiries"} data-tip="Enquiries" data-tip-hint={unreadLeads ? (unreadLeads === 1 ? "1 new message" : `${unreadLeads} new messages`) : "No new messages"} data-tip-side="bottom"
          className="relative flex size-9 items-center justify-center rounded-lg text-ink-3 transition hover:bg-soft hover:text-ink">
          <Bell className="size-[17px]" />
          {unreadLeads > 0 && <span className="absolute end-1.5 top-1.5 size-2 rounded-full bg-accent ring-2 ring-canvas" />}
        </Link>
        <span aria-hidden className="mx-1 h-5 w-px bg-line" />
        <AccountMenu user={user} workspace={workspace} demo={demo} onSearch={onSearch} shortcut={shortcut} />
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
  const toggleRail = useCallback(() => setRail((r) => !r), []);
  // Remember the choice so the next page load renders the same width straight away.
  useEffect(() => {
    document.cookie = `sidebar=${rail ? "rail" : "full"}; path=/; max-age=31536000; samesite=lax`;
  }, [rail]);

  // Close the phone menu whenever the page changes.
  const [lastPath, setLastPath] = useState(path);
  if (lastPath !== path) {
    setLastPath(path); setDrawer(false);
  }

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
          ? <Rail {...props} collapsed onToggle={toggleRail} onSearch={() => setPalette(true)} />
          : <div className="h-full w-64 shrink-0 animate-fade-in"><Panel {...props} collapsed={false} onToggle={toggleRail} onSearch={() => setPalette(true)} /></div>}
      </aside>

      {/* Phone and tablet top bar */}
      <header className="sticky top-0 z-40 flex h-14 has-[[data-account-open]]:z-[46] items-center gap-2 border-b border-line bg-canvas/85 px-3 backdrop-blur-xl lg:hidden">
        <button onClick={() => setDrawer(true)} className="rounded-lg p-2 text-ink-2 hover:bg-soft" aria-label="Open menu" aria-expanded={drawer}><Menu className="size-5" /></button>
        <div className="min-w-0 flex-1"><SiteSwitcher variant="bar" workspaces={props.workspaces} currentWorkspaceId={props.workspace.id} newPlan={props.newWorkspacePlan} sites={props.sites} currentId={props.currentSiteId} /></div>
        <div className="ms-auto flex shrink-0 items-center gap-0.5">
          <BrainButton count={props.brainCount} compact />
          <AskCaspaButton onClick={() => setDrawer(false)} />
          <Link href="/app/leads" className="relative rounded-lg p-2 text-ink-2 hover:bg-soft" aria-label={props.unreadLeads ? `${props.unreadLeads} new enquiries` : "Enquiries"}>
            <Bell className="size-5" />{props.unreadLeads > 0 && <span className="absolute end-1.5 top-1.5 size-2 rounded-full bg-accent ring-2 ring-canvas" />}
          </Link>
          <AccountMenu user={props.user} workspace={props.workspace} demo={props.demo} onSearch={() => setPalette(true)} shortcut={shortcut} />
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
          <ContentHeader sites={props.sites} currentSiteId={props.currentSiteId} templates={props.templates} unreadLeads={props.unreadLeads} brainCount={props.brainCount} demo={props.demo} user={props.user} workspace={props.workspace} onSearch={() => setPalette(true)} />
          <main className="relative mx-auto max-w-[1160px] px-4 pb-24 pt-7 sm:px-8 lg:px-10 lg:pt-10">{props.children}</main>
        </div>
      </div>

      <FloatingTips />
      <CommandPalette open={palette} onClose={() => setPalette(false)} sites={props.sites} templates={props.templates} isAdmin={props.user.isAdmin} />
      <CaspaHelper aiLive={!props.demo} name={props.user.isGuest ? undefined : props.user.name} points={props.points} />
      <WelcomeIntro firstVisit={props.firstVisit} />
    </div>
  );
}
