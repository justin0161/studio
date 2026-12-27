"use client";

import { NO_WORKSPACES, ONE_WEBSITE } from "@/lib/features";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Fragment, useCallback, useEffect, useState, useSyncExternalStore, type ComponentType, type ReactNode } from "react";
import { employeeById } from "@/lib/employees/roster";
import { studioTool } from "@/lib/studio/tools";
import { BarChart3, Images, LayoutDashboard, LayoutTemplate, Workflow, ChevronDown, LayoutGrid, Inbox, Newspaper, Pencil, Plus, ChevronRight, Crown, Ghost, Globe, GraduationCap, Home, Menu, PanelLeftClose, PanelLeftOpen, Search, Settings, Shield, Sparkles, StickyNote, UserRound, Users, WandSparkles, X } from "lucide-react";
import { Logo } from "@/components/ui";
import { EmployeeAvatar } from "@/components/employees/EmployeeAvatar";
import { ThemeScope } from "@/components/theme/ThemeToggle";
import { cn } from "@/lib/utils";
import { FloatingTips } from "@/components/ui/FloatingTips";
import { appById } from "@/lib/apps/catalog";
import { type SidebarInstall } from "./SidebarApps";
import { SidebarStaffList, TeamPicker, staffOpen } from "./SidebarStaff";
import { MoreSheet } from "./MoreSheet";
import { STAFF, staffHref } from "@/lib/employees/staff";
import { CustomGhost } from "@/components/employees/CustomGhost";
import { useCustomStaff } from "@/components/employees/CustomStaffProvider";
import { appSkills, customHref } from "@/lib/employees/custom";
import { memberAt } from "./SidebarAgent";
import { WebsiteTabs } from "./WebsiteTabs";
import { CommandPalette, type PaletteSite, type PaletteTemplate } from "./CommandPalette";
import { WelcomeIntro } from "./WelcomeIntro";
import { CreateNew, SitePicker, SiteSwitcher, type SwitcherWorkspace } from "./SiteSwitcher";
import { AccountMenu } from "./AccountMenu";
import { BrainArt } from "@/components/brain/BrainArt";
import { findCourse } from "@/lib/learn/courses";
import { WEBSITE_LIMIT_ENABLED, websiteLimitReached } from "@/lib/limits";
import { BRAIN_ON, LEARN_ON, POINTS_ON, TEAM_ON } from "@/lib/features";
import { HoverPrefetch } from "@/components/app/HoverPrefetch";
import { MaxxePanel, openMaxxe } from "@/components/app/MaxxePanel";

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
  /** Hasn't seen the welcome intro yet, so Maxxe flies in and plays it. */
  firstVisit: boolean;
  /** App installs on this workspace's websites. */
  apps: SidebarInstall[];
};

type Icon = ComponentType<{ className?: string }>;
type NavItem = { href: string; label: string; icon: Icon; match: string[]; exclude?: string[]; badge?: number; hint?: string; feature?: boolean };

const under = (path: string, m: string) => (m === "/app" ? path === "/app" : path === m || path.startsWith(m + "/"));
function isActive(path: string, match: string[], exclude: string[] = []) {
  return match.some((m) => under(path, m)) && !exclude.some((m) => under(path, m));
}

const noop = () => () => {};
/** "⌘K" on Apple devices, "Ctrl K" everywhere else. */
function useShortcutLabel() {
  return useSyncExternalStore(noop, () => (/Mac|iPhone|iPad/.test(navigator.platform) ? "⌘K" : "Ctrl K"), () => "⌘K");
}

type Group = { title: string; items: Omit<NavItem, "badge" | "hint">[]; /** Shows the website dropdown above the items. */ picker?: boolean };
/**
 * One menu. The business comes first: Maxxe, the AI team and everything they look after.
 * Your website is underneath, because it's one of the things the team runs for you.
 */
// The sidebar is mostly the team: everything else (enquiries, calendar, social media, workflows) lives with the teammate who does it.
const HOME: NavItem = { href: "/app", label: "Home", icon: Home, match: ["/app"] };
/** Every website you've made or connected, to open, edit or start another. */
const WEBSITE_ITEMS: Group["items"] = [
  { href: "/app/website", label: "Overview", icon: Globe, match: ["/app/website", "/app/connect", "/app/hosting", "/app/domains", "/app/templates"], exclude: ["/app/website/new"] },
  // The blog has its own menu item while the AI team is off, so Apps doesn't light up for it too.
  // The AI employees: each runs one or two of the website's apps (their pages live under /app/apps).
  { href: "/app/staff", label: "Employees", icon: Users, match: ["/app/staff", "/app/apps"], exclude: TEAM_ON ? [] : ["/app/apps/blog"] },
];
/** The whole team sits behind one menu item; each teammate's page is a click from there. */
const TEAM_ITEMS: Group["items"] = [
  { href: "/app/employees", label: "AI team", icon: Users, match: ["/app/employees", "/app/morgan", "/app/leads", "/app/calendar", "/app/workflows", "/app/brain"] },
  { href: "/app/studio", label: "AI Studio", icon: WandSparkles, match: ["/app/studio"] },
];
/** The blog and the enquiries inbox get their own items while there's no AI team to hold them. */
/** The website on its own, as big as it gets, the way it looks online. */
const BLOG: Group["items"][number] = { href: "/app/blog", label: "Blog", icon: Newspaper, match: ["/app/blog", "/app/apps/blog"] };
const ENQUIRIES: Group["items"][number] = { href: "/app/leads", label: "Enquiries", icon: Inbox, match: ["/app/leads"] };
const VISITORS: Group["items"][number] = { href: "/app/analytics", label: "Visitors", icon: BarChart3, match: ["/app/analytics"] };
const NOTES: NavItem = { href: "/app/notes", label: "My notes", icon: StickyNote, match: ["/app/notes"] };
const ALL_SITES: NavItem = { href: "/app/sites", label: "All websites", icon: LayoutGrid, match: ["/app/sites"] };
const THEMES: NavItem = { href: "/app/templates", label: "Themes", icon: LayoutTemplate, match: ["/app/templates"] };
const MEDIA: NavItem = { href: "/app/media", label: "Media suite", icon: Images, match: ["/app/media"] };
const WORKFLOWS: NavItem = { href: "/app/workflows", label: "Workflows", icon: Workflow, match: ["/app/workflows"] };
/** Everything you set up once and come back to now and then lives under Settings. */
const SETTINGS_ITEMS: NavItem[] = [
  { href: "/app/settings", label: "Account", icon: UserRound, match: ["/app/settings"] },
  { href: "/app/billing", label: "Upgrade & plan", icon: Crown, match: ["/app/billing"] },
];
const POINTS: NavItem = { href: "/app/rewards", label: "Maxxe Points", icon: Ghost, match: ["/app/rewards"] };
const LEARN: NavItem = { href: "/app/learn", label: "Learn", icon: GraduationCap, match: ["/app/learn"] };
const ADMIN: NavItem = { href: "/admin", label: "Platform admin", icon: Shield, match: ["/admin"] };

type SidebarProps = Props & { collapsed: boolean; onToggle?: () => void; onNavigate?: () => void; onSearch: () => void };

const current = (props: Props) => props.sites.find((x) => x.id === props.currentSiteId) as (PaletteSite & { host?: string | null }) | undefined;

/** Editing the website you're on is one click; with no website yet, making one is. */
function websiteEdit(props: Props): Group["items"] {
  const site = current(props);
  return site
    ? [{ href: site.host ? `/app/connect/${site.id}` : `/app/edit/${site.id}`, label: site.host ? "Set up your website" : "Edit website", icon: Pencil, match: [] }]
    : props.canCreate ? [{ href: "/app/website/new", label: "Make my website", icon: Plus, match: ["/app/website/new", "/app/create"] }] : [];
}

function useNav(props: Props) {
  // Website first: your website and its tools, then the team that helps you grow it.
  const groups: Group[] = [
    // With no website yet, "Make my website" stands in for "My website" (they'd open the same page).
    ...(ONE_WEBSITE
      ? [{ title: "", items: [HOME, ...(!props.sites.length ? [] : [{ ...WEBSITE_ITEMS[0], label: "My website" }]), ...websiteEdit(props), ...(props.sites.length ? [MEDIA] : []), ...(TEAM_ON ? [] : [BLOG, ENQUIRIES]), WEBSITE_ITEMS[1]] }]
      // Several websites: the list first, then the website you're working on, under its own name.
      : [
        { title: "", items: [{ ...HOME, label: "Chat with Maxxe", icon: Ghost, feature: true }] },
        // The website you're working on: pick it, then look after it, then grow it.
        ...(current(props)
          ? [
            // The website itself: its home page in the dashboard, the editor, and every website you have.
            { title: "Website", picker: true, items: [
              { ...WEBSITE_ITEMS[0], label: "Dashboard", icon: LayoutDashboard, match: ["/app/website", "/app/view", "/app/connect"] },
              ...websiteEdit(props),
              MEDIA,
              { href: `/app/hosting/${current(props)!.id}`, label: "Domain & hosting", icon: Globe, match: ["/app/hosting", "/app/domains"] },
              THEMES,
            ] },
            { title: "Grow", items: [...(TEAM_ON ? [] : [ENQUIRIES, VISITORS, BLOG, WORKFLOWS]), WEBSITE_ITEMS[1]] },
          ]
          : []),
      ]),
    ...(TEAM_ON ? [{ title: "Grow", items: TEAM_ITEMS }] : []),
  ];
  return groups.map((g) => ({
    ...g,
    items: g.items.map((n): NavItem => ({
      ...n,
      badge: n.href === "/app/employees" || n.href === "/app/leads" ? props.unreadLeads : undefined,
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

/** The narrow icon column: the ghost, one icon per page, and the account avatar at the foot. */
function Rail(props: SidebarProps) {
  const path = usePathname();
  const groups = useNav(props);
  const settings = useSettings(props);
  const settingsOn = settings.some((n) => isActive(path, n.match, n.exclude));
  const working = new Set(props.apps.filter((i) => i.on && i.siteId === props.currentSiteId).map((i) => i.id));
  const openStaff = staffOpen(path);
  const mine = useCustomStaff();
  const icon = (n: NavItem) => {
    const active = isActive(path, n.match, n.exclude);
    const I = n.icon;
    return (
      <li key={n.href}>
        <Link href={n.href} aria-current={active ? "page" : undefined} aria-label={n.label} data-tip={n.label} data-tip-hint={n.badge ? `${n.badge} new` : undefined}
          onClick={n.feature && !active ? (e) => { e.preventDefault(); openMaxxe(); } : undefined}
          className={cn("group emp-host relative flex size-10 items-center justify-center rounded-xl transition-all duration-200",
            active ? "bg-soft text-ink" : "text-ink-3 hover:bg-soft hover:text-ink")}>
          {n.feature ? <EmployeeAvatar id="maxxe" className="size-8 transition-transform duration-200 group-hover:scale-110" /> : <I className={cn("size-[19px] transition-transform duration-200", !active && "group-hover:scale-110")} />}
          {!!n.badge && <span className="absolute end-1.5 top-1.5 size-2 rounded-full bg-accent ring-2 ring-white" />}
        </Link>
      </li>
    );
  };
  return (
    <div className="flex h-full w-16 shrink-0 flex-col items-center pb-3 animate-fade-in">
      <Link href="/app" aria-label="Maxxe home" className="flex h-16 shrink-0 items-center justify-center"><Logo stacked className="text-[12.5px]" /></Link>
      {!ONE_WEBSITE && props.sites.length > 0 && <div className="mb-1"><SitePicker compact sites={props.sites} currentId={props.currentSiteId} /></div>}
      <div className="mb-1.5"><SiteSwitcher variant="rail" workspaces={props.workspaces} currentWorkspaceId={props.workspace.id} newPlan={props.newWorkspacePlan} sites={props.sites} currentId={props.currentSiteId} /></div>
      <button onClick={props.onSearch} aria-label="Search" data-tip="Search" data-tip-hint="Pages, settings and help" className="group relative mb-2 flex size-10 items-center justify-center rounded-xl text-ink-3 transition hover:bg-soft hover:text-ink">
        <Search className="size-[18px]" />
      </button>
      <ul className="flex min-h-0 w-full flex-1 flex-col items-center gap-1.5 overflow-y-auto overflow-x-hidden py-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {groups.map((g, i) => (
          <Fragment key={i}>
            {i > 0 && <li aria-hidden className="my-1 h-px w-6 bg-line" />}
            {g.items.map((n) => n.feature ? null : n.href === "/app/staff" ? (
              // One button for the whole team: click to see everyone, or hover to pick someone.
              <li key={n.href} className="group/team relative">
                <Link href="/app/staff" aria-label="All employees" aria-haspopup="menu" aria-current={path === "/app/staff" || openStaff ? "page" : undefined}
                  className={cn("emp-host flex size-10 items-center justify-center rounded-xl transition", path === "/app/staff" || openStaff ? "bg-soft text-ink" : "text-ink-3 hover:bg-soft hover:text-ink")}>
                  <Users className="size-[19px]" />
                </Link>
                <div className="invisible fixed z-50 -translate-y-[calc(100%-2.75rem)] ps-2 opacity-0 transition duration-150 group-focus-within/team:visible group-focus-within/team:opacity-100 group-hover/team:visible group-hover/team:opacity-100" style={{ insetInlineStart: "3.5rem" }}>
                  <div role="menu" aria-label="Your AI team" className="w-60 rounded-xl bg-panel p-1.5 shadow-pop ring-1 ring-line">
                    <p className="px-2.5 pb-1 pt-1.5 text-[11px] font-medium text-ink-3">Your AI team</p>
                    <div className="max-h-[min(55vh,420px)] overflow-y-auto [scrollbar-width:thin]">
                      <button type="button" role="menuitem" onClick={() => openMaxxe()} className="flex w-full items-center gap-2.5 rounded-lg px-2 py-1.5 text-start transition hover:bg-soft">
                        <EmployeeAvatar id="maxxe" still className="size-7" />
                        <span className="min-w-0 flex-1 leading-tight"><span className="block truncate text-[13px] font-semibold text-ink">Maxxe</span><span className="block truncate text-[11px] text-ink-3">Web Designer</span></span>
                      </button>
                      {STAFF.map((st) => (
                        <Link key={st.id} role="menuitem" href={staffHref(st.id)} aria-current={openStaff?.id === st.id ? "page" : undefined}
                          className={cn("flex items-center gap-2.5 rounded-lg px-2 py-1.5 transition hover:bg-soft", openStaff?.id === st.id && "bg-soft")}>
                          <EmployeeAvatar id={st.id} still className="size-7" />
                          <span className="min-w-0 flex-1 leading-tight"><span className="block truncate text-[13px] font-semibold text-ink">{st.name}</span><span className="block truncate text-[11px] text-ink-3">{st.job}</span></span>
                          {st.apps.some((x) => working.has(x)) && <span aria-label="Working" className="size-1.5 shrink-0 rounded-full bg-[#10b981]" />}
                        </Link>
                      ))}
                      {mine.map((e) => (
                        <Link key={e.id} role="menuitem" href={customHref(e.id)} className={cn("flex items-center gap-2.5 rounded-lg px-2 py-1.5 transition hover:bg-soft", path === customHref(e.id) && "bg-soft")}>
                          <CustomGhost look={e.look} name={e.name} still className="size-7" />
                          <span className="min-w-0 flex-1 leading-tight"><span className="block truncate text-[13px] font-semibold text-ink">{e.name}</span><span className="block truncate text-[11px] text-ink-3">{e.job}</span></span>
                        </Link>
                      ))}
                    </div>
                    <Link role="menuitem" href="/app/staff" className="mt-1 flex h-8 items-center justify-between rounded-lg border-t border-line px-2.5 pt-1 text-[12.5px] font-semibold text-ink-2 transition hover:text-ink">
                      All employees<ChevronRight className="size-3.5" />
                    </Link>
                  </div>
                </div>
              </li>
            ) : icon(n))}
          </Fragment>
        ))}
      </ul>
      <ul className="mb-3 mt-2 flex shrink-0 flex-col items-center gap-1.5 border-t border-line/70 pt-3">
        {icon(ALL_SITES)}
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
/** On phones: the four places people go most, one tap away at the bottom, plus the full menu. */
function MobileTabs({ path, unread, more, onMenu }: { path: string; unread: number; more: boolean; onMenu: () => void }) {
  const tabs = [
    { href: "/app/website", label: "Dashboard", icon: LayoutDashboard, on: path === "/app/website" || path === "/app/view" },
    { href: "/app", label: "Maxxe", icon: null, on: path === "/app" },
    { href: "/app/leads", label: "Enquiries", icon: Inbox, on: path.startsWith("/app/leads"), badge: unread },
    { href: "/app/staff", label: "Team", icon: Users, on: path.startsWith("/app/staff") || path.startsWith("/app/apps") },
  ];
  return (
    <nav aria-label="Quick menu" className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-panel/90 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl lg:hidden">
      <ul className="mx-auto grid h-16 max-w-md grid-cols-5">
        {tabs.map((t) => (
          <li key={t.href}>
            <Link href={t.href} aria-current={t.on ? "page" : undefined}
              className={cn("emp-host relative flex h-full flex-col items-center justify-center gap-1 text-[11px] font-semibold transition", t.on ? "text-accent" : "text-ink-3 active:text-ink")}>
              {t.icon ? (
                <span className={cn("grid h-7 w-12 place-items-center rounded-full transition", t.on && "bg-accent-soft")}><t.icon className="size-[19px]" strokeWidth={t.on ? 2.4 : 2} /></span>
              ) : (
                <span className={cn("grid h-7 w-12 place-items-center rounded-full transition", t.on && "bg-accent-soft")}><EmployeeAvatar id="maxxe" className="size-7" /></span>
              )}
              {t.label}
              {!!t.badge && <span className="absolute end-[22%] top-2 grid h-[18px] min-w-[18px] place-items-center rounded-full bg-bad px-1 text-[10px] font-bold text-white ring-2 ring-panel">{t.badge > 9 ? "9+" : t.badge}</span>}
            </Link>
          </li>
        ))}
        <li>
          <button type="button" onClick={onMenu} aria-expanded={more} aria-haspopup="dialog" className={cn("flex h-full w-full flex-col items-center justify-center gap-1 text-[11px] font-semibold transition", more ? "text-accent" : "text-ink-3 active:text-ink")}>
            <span className={cn("grid h-7 w-12 place-items-center rounded-full transition", more && "bg-accent-soft")}><Menu className="size-[19px]" /></span>More
          </button>
        </li>
      </ul>
    </nav>
  );
}

/** The app's name at the top: the purple M and "Maxxe". */
function StudioLockup({ mark = true }: { mark?: boolean }) {
  return (
    <span dir="ltr" className="inline-flex items-center gap-2 whitespace-nowrap">
      {/* eslint-disable-next-line @next/next/no-img-element -- a tiny static brand mark */}
      {mark && <img src="/maxxe-mark.png" alt="" width={128} height={128} draggable={false} className="size-6 select-none object-contain" />}
      <span className="text-[18px] font-bold leading-none tracking-[-0.04em] text-ink">Maxxe</span>
    </span>
  );
}

/** The sidebar's main button: chat with Maxxe, the one place to ask for anything. */
function ChatButton({ item, active, onNavigate }: { item: NavItem; active: boolean; onNavigate?: () => void }) {
  return (
    // On the chat page it's a link; anywhere else Maxxe slides in from the right, over the page.
    <Link href={item.href} onClick={(e) => { onNavigate?.(); if (!active) { e.preventDefault(); openMaxxe(); } }} aria-current={active ? "page" : undefined}
      className={cn("group emp-host relative mb-2 flex items-center gap-2.5 overflow-hidden rounded-2xl py-1.5 ps-1.5 pe-3 ring-1 transition duration-200",
        active
          ? "bg-[linear-gradient(135deg,var(--accent-soft),var(--panel)_75%)] ring-accent/35 shadow-[0_8px_22px_-14px_rgba(108,71,255,.55)]"
          : "bg-panel ring-line shadow-card hover:-translate-y-px hover:ring-accent/35 hover:shadow-[0_10px_26px_-14px_rgba(108,71,255,.5)]")}>
      <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-[radial-gradient(circle_at_50%_35%,var(--panel),var(--accent-soft))]">
        <EmployeeAvatar id="maxxe" className="size-10" />
      </span>
      <span className="min-w-0 flex-1 leading-tight">
        <span className="block truncate text-[13.5px] font-semibold text-ink">{item.label}</span>
        <span className="mt-0.5 flex items-center gap-1.5 truncate text-[12px] text-ink-3"><span className="size-1.5 shrink-0 rounded-full bg-emerald-500" aria-hidden />Ask for anything</span>
      </span>
      <ChevronRight className={cn("size-4 shrink-0 transition", active ? "text-accent" : "text-ink-3 group-hover:translate-x-0.5 group-hover:text-accent rtl:rotate-180")} aria-hidden />
    </Link>
  );
}

function Panel(props: SidebarProps & { mobile?: boolean }) {
  const { workspace, sites, onNavigate } = props;
  const path = usePathname();
  const groups = useNav(props);
  const chat = groups.flatMap((g) => g.items).find((n) => n.feature);
  const settings = useSettings(props);
  const working = new Set(props.apps.filter((i) => i.on && i.siteId === props.currentSiteId).map((i) => i.id));
  const [appsOpen, setAppsOpen] = useState(true);
  const inSettings = settings.some((n) => isActive(path, n.match, n.exclude));
  const [settingsOpen, setSettingsOpen] = useState(inSettings);
  // Opening a page that lives in Settings (from search or a link) opens Settings to show where you are.
  const [seen, setSeen] = useState(path);
  if (seen !== path) { setSeen(path); if (inSettings && !settingsOpen) setSettingsOpen(true); }
  const row = (n: NavItem, expandable?: { open: boolean; toggle: () => void }) => {
    const active = isActive(path, n.match, n.exclude);
    const I = n.icon;
    return (
      <div className="relative flex items-center">
        <Link href={n.href} onClick={onNavigate} aria-current={active ? "page" : undefined}
          className={cn("group relative flex h-9 flex-1 items-center gap-2.5 overflow-hidden rounded-[10px] ps-2 pe-2.5 text-[13.5px] transition-all duration-200",
            active ? "bg-panel font-semibold text-ink shadow-[0_0_0_1px_rgba(12,14,20,.06),0_1px_3px_rgba(12,14,20,.08)] dark:shadow-[0_0_0_1px_rgba(255,255,255,.08)]" : "font-medium text-ink-2 hover:bg-ink/[.04] hover:text-ink")}>
          <span className={cn("flex size-6 shrink-0 items-center justify-center rounded-md transition-colors duration-200",
            active ? "bg-accent-soft text-accent" : "text-ink-3 group-hover:text-ink-2")}>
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

  const heading = (title: string) => <p className="px-2.5 pb-1.5 pt-5 text-[10.5px] font-semibold uppercase tracking-[0.12em] text-ink-3">{title}</p>;

  const used = sites.length;
  const full = websiteLimitReached(used, workspace.maxWebsites);
  const pct = Math.min(100, Math.round((used / Math.max(1, workspace.maxWebsites)) * 100));

  return (
    <div className="flex h-full w-full flex-col">
      {/* The website you're working on stays pinned at the top; only the menu scrolls. */}
      <div className="shrink-0 border-b border-line/70 pb-3">
      <div className="flex h-14 items-center justify-between ps-4 pe-2.5">
        <Link href="/app" onClick={onNavigate} aria-label="Maxxe home" className="rounded-lg"><StudioLockup /></Link>
        {props.onToggle && (
          <button onClick={props.onToggle} aria-label="Collapse sidebar" data-tip="Collapse sidebar" data-tip-hint={"Ctrl + \\"} data-tip-side="bottom"
            className="flex size-8 items-center justify-center rounded-lg text-ink-3 transition hover:bg-soft hover:text-ink">
            <PanelLeftClose className="size-[18px]" />
          </button>
        )}
      </div>

      <div className="px-3">
        {/* The website you're working on: pick another, or start a new one, from here. */}
        {!ONE_WEBSITE && sites.length > 0 ? (
          <div className="space-y-2">
            <SitePicker sites={sites} currentId={props.currentSiteId} onNavigate={onNavigate} />
            {props.canCreate && <CreateNew variant="panel" workspaces={props.workspaces} currentWorkspaceId={props.workspace.id} newPlan={props.newWorkspacePlan} sites={sites} currentId={props.currentSiteId} onNavigate={onNavigate} />}
          </div>
        ) : <SiteSwitcher variant="panel" workspaces={props.workspaces} currentWorkspaceId={props.workspace.id} newPlan={props.newWorkspacePlan} sites={sites} currentId={props.currentSiteId} onNavigate={onNavigate} />}
      </div>
      </div>

      <div className="flex min-h-0 flex-1 flex-col overflow-y-auto overscroll-contain [scrollbar-color:rgba(9,9,11,.12)_transparent] [scrollbar-width:thin]">
      <nav aria-label="Main" className="flex-1 px-3 pb-4 pt-2">
        {groups.filter((g) => g.items.some((n) => !n.feature)).map((g, gi) => (
          <div key={gi}>
            {g.title && heading(g.title)}
            <ul className="space-y-0.5">{g.items.map((n) => n.href === "/app/staff" ? (
              <li key={n.href}>
                {row({ ...n, match: path === "/app/staff" ? ["/app/staff"] : [] }, { open: appsOpen, toggle: () => setAppsOpen((o) => !o) })}
                {appsOpen && <SidebarStaffList path={path} working={working} onNavigate={onNavigate} />}
              </li>
            ) : n.feature ? null : <li key={n.href}>{row(n)}</li>)}
            </ul>
          </div>
        ))}
      </nav>
      </div>

      <div className="shrink-0 border-t border-line/70 px-3 pb-3 pt-2">
        <div className="mb-0.5">{row(ALL_SITES)}</div>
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
        {/* The AI team sits at the bottom, always in reach, just above the plan. */}
        {/* Phones keep the Maxxe button (they also have the Maxxe tab); computers get the whole team to pick from. */}
        {chat && (props.mobile
          ? <div className="mt-2"><ChatButton item={chat} active={isActive(path, chat.match, chat.exclude)} onNavigate={onNavigate} /></div>
          : <div className="mt-2"><TeamPicker path={path} working={working} onMaxxe={openMaxxe} onNavigate={onNavigate} /></div>)}
        <Link href="/app/billing" onClick={onNavigate} className="group mt-1.5 block rounded-xl px-2.5 py-2 ring-1 ring-inset ring-line transition hover:bg-soft hover:ring-line-2">
          <div className="flex items-center gap-2 text-[12px]">
            <span className="inline-flex items-center gap-1 rounded-md bg-soft px-1.5 py-px text-[11px] font-semibold capitalize text-ink-2"><Sparkles className="size-3" />{workspace.plan}</span>
            <span className="flex-1 truncate text-ink-3">{ONE_WEBSITE ? "Your plan" : WEBSITE_LIMIT_ENABLED ? `${used} of ${workspace.maxWebsites} websites` : used === 1 ? "1 website" : `${used} websites`}</span>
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
  if (!top) crumbs.push({ label: "Chat with Maxxe" });
  else if (top === "website") crumbs.push({ label: path === "/app/website/new" ? "New website" : ONE_WEBSITE ? "My website" : "Dashboard" });
  else if (top === "calendar") crumbs.push({ label: "Calendar" });
  else if (top === "workflows") crumbs.push({ label: "Workflows" });
  else if (top === "sites") crumbs.push({ label: "All websites" });
  else if (top === "view") crumbs.push({ label: "Website" });
  else if (top === "create") crumbs.push(ONE_WEBSITE ? { label: "My website", href: "/app/website" } : { label: "My websites", href: "/app/sites" }, { label: "New website" });
  else if (top === "edit") crumbs.push({ label: "My website", href: "/app/website" }, { label: "Edit website" });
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
    crumbs.push({ label: "Employees", href: "/app/staff" });
    const app = parts[2] && appById(parts[2]);
    const who = app ? staffOpen(path) : undefined;
    if (who) crumbs.push({ label: who.name, href: staffHref(who.id) });
    if (app) crumbs.push({ label: app.name, href: parts[3] ? `/app/apps/${app.id}` : undefined });
  } else if (top === "staff") {
    crumbs.push({ label: "Employees", href: parts[2] ? "/app/staff" : undefined });
    const who = staffOpen(path);
    if (who) crumbs.push({ label: `${who.name} · ${who.job}` });
  } else if (top === "employees" && parts[2] === "social") crumbs.push({ label: "Social media" });
  else if (top === "employees") {
    crumbs.push({ label: "AI team", href: parts[2] ? "/app/employees" : undefined });
    const em = parts[2] ? employeeById(parts[2]) : undefined;
    if (em) crumbs.push({ label: em.name });
  } else if (top === "morgan") crumbs.push({ label: "Morgan" });
  else if (top === "notes") crumbs.push({ label: "My notes" });
  else if (top === "studio") crumbs.push({ label: "AI Studio", href: parts[2] ? "/app/studio" : undefined }, ...(parts[2] ? [{ label: studioTool(parts[2])?.name ?? "Tool" }] : []));
  else if (top === "leads") crumbs.push({ label: "Enquiries" });
  else if (top === "rewards") crumbs.push({ label: "Maxxe Points" });
  else if (top === "learn") {
    crumbs.push({ label: "Learn", href: parts[2] ? "/app/learn" : undefined });
    const c = parts[2] && findCourse(parts[2]);
    if (c) crumbs.push({ label: c.title });
  }
  else if (top === "analytics") crumbs.push({ label: "Visitors" });
  else if (top === "settings" || top === "billing") {
    crumbs.push({ label: "Settings", href: top === "settings" ? undefined : "/app/settings" });
    crumbs.push({ label: top === "settings" ? "Account" : "Upgrade & plan" });
  }
  return crumbs;
}

/** The business brain, always one click away: a little brain that thinks, with how much it knows. */
function BrainButton({ count, compact }: { count: number; compact?: boolean }) {
  const path = usePathname();
  const on = isActive(path, ["/app/morgan?tab=brain"]);
  const hint = count === 0 ? "Teach it about your business" : count === 1 ? "Knows 1 thing about your business" : `Knows ${count.toLocaleString("en-GB")} things about your business`;
  return (
    <Link href="/app/morgan?tab=brain" aria-label={`My business brain. ${hint}`} aria-current={on ? "page" : undefined}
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

function ContentHeader({ sites, templates, brainCount, demo, user, workspace, currentSiteId, onSearch }: Pick<Props, "sites" | "templates" | "unreadLeads" | "brainCount" | "demo" | "user" | "workspace" | "currentSiteId"> & { onSearch: () => void }) {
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
          {/* The website this page belongs to, quietly; it's picked at the top of the side menu. */}
          {(site || (!ONE_WEBSITE && !NO_WORKSPACES)) && <li className="hidden min-w-0 items-center gap-1 xl:flex">
            <span className={cn("truncate", site ? "font-medium text-ink-2" : "text-ink-3")}>{site ? site.name : workspace.name}</span>
            <span className="px-0.5 text-line-2">/</span>
          </li>}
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
        {BRAIN_ON && <BrainButton count={brainCount} />}
        <AccountMenu user={user} workspace={workspace} demo={demo} onSearch={onSearch} shortcut={shortcut} />
      </div>
    </header>
  );
}

export function AppShell(props: Props) {
  const [rail, setRail] = useState(props.collapsed);
  const [drawer, setDrawer] = useState(false);
  const [more, setMore] = useState(false);
  const closeMore = useCallback(() => setMore(false), []);
  const [palette, setPalette] = useState(false);
  const shortcut = useShortcutLabel();
  const path = usePathname();
  // The editor and the create screen use the whole height: no breadcrumb bar on top (the phone bar stays, for the menu).
  const bare = path.startsWith("/app/edit/") || path === "/app/create";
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
    <div className={cn("app-ui relative isolate min-h-dvh bg-canvas [--app-top:3.5rem]", path.startsWith("/app/edit/") ? "[--app-top:0px]" : bare ? "lg:[--app-top:0px]" : "lg:[--app-top:4rem]")} style={{ "--sb": rail ? "64px" : "256px" } as React.CSSProperties}>
      <HoverPrefetch />
      <MaxxePanel canEdit={props.canCreate} guest={props.user.isGuest} siteId={props.currentSiteId} />
      <ThemeScope />
      {/* Desktop sidebar: the full menu, or collapsed to a slim icon rail. Only one shows at a time. */}
      <aside className={cn("fixed inset-y-0 start-0 z-40 hidden w-[var(--sb)] border-e border-line transition-[width] duration-300 ease-[cubic-bezier(.2,.8,.2,1)] lg:flex", rail ? "bg-panel" : "overflow-hidden bg-bg")}>
        {rail
          ? <Rail {...props} collapsed onToggle={toggleRail} onSearch={() => setPalette(true)} />
          : <div className="h-full w-64 shrink-0 animate-fade-in"><Panel {...props} collapsed={false} onToggle={toggleRail} onSearch={() => setPalette(true)} /></div>}
      </aside>

      {/* Phone and tablet top bar */}
      <header className={cn("sticky top-0 z-40 flex h-14 has-[[data-account-open]]:z-[46] items-center gap-2 border-b border-line bg-canvas/85 px-3 backdrop-blur-xl lg:hidden", path.startsWith("/app/edit/") && "hidden")}>
        {/* The editor has its own header (with a back button), so phones get the whole screen for the page. */}
        <button onClick={() => setDrawer(true)} className="rounded-lg p-2 text-ink-2 hover:bg-soft" aria-label="Open menu" aria-expanded={drawer}><Menu className="size-5" /></button>
        {/* New website lives in the side menu only; with workspaces on, the top bar keeps the workspace switcher. */}
        <div className="min-w-0 flex-1">{NO_WORKSPACES ? <Link href="/app" aria-label="Maxxe home" className="inline-flex rounded-lg"><StudioLockup /></Link> : <SiteSwitcher variant="bar" workspaces={props.workspaces} currentWorkspaceId={props.workspace.id} newPlan={props.newWorkspacePlan} sites={props.sites} currentId={props.currentSiteId} />}</div>
        <div className="ms-auto flex shrink-0 items-center gap-1.5">
          {/* No website picker up here on phones: switch websites from the side menu. */}
          {BRAIN_ON && <BrainButton count={props.brainCount} compact />}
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
          {!bare && <ContentHeader sites={props.sites} currentSiteId={props.currentSiteId} templates={props.templates} unreadLeads={props.unreadLeads} brainCount={props.brainCount} demo={props.demo} user={props.user} workspace={props.workspace} onSearch={() => setPalette(true)} />}
          {/* The website editor fills the space beside the menu, so you never leave the dashboard. */}
          {path.startsWith("/app/edit/") ? <main className="relative">{props.children}</main> : (
            // Chats (Maxxe and the employees) fill the screen edge to edge, so the conversation gets every pixel.
            <main className={cn("relative mx-auto", !TEAM_ON && (path === "/app" || path.startsWith("/app/staff/")) ? "max-w-none pb-[calc(4rem+env(safe-area-inset-bottom))] lg:pb-0" : "max-w-[1160px] px-4 pb-[calc(6rem+env(safe-area-inset-bottom))] pt-6 sm:px-8 lg:px-10 lg:pb-24 lg:pt-10")}>
              {TEAM_ON && props.sites.length > 0 && memberAt(path) === "maxxe" && <WebsiteTabs path={path} edit={websiteEdit(props)[0] ?? null} />}
              {props.children}
            </main>
          )}
        </div>
      </div>

      {!bare && !drawer && <MobileTabs path={path} unread={props.unreadLeads} more={more} onMenu={() => setMore(true)} />}
      {!bare && <MoreSheet open={more} path={path} working={new Set(props.apps.filter((i) => i.on && i.siteId === props.currentSiteId).map((i) => i.id))} onClose={closeMore} onMenu={() => setDrawer(true)} />}
      <FloatingTips />
      <CommandPalette open={palette} onClose={() => setPalette(false)} sites={props.sites} templates={props.templates} isAdmin={props.user.isAdmin} />
      {/* No floating helper: "Chat with Maxxe" in the menu and the Maxxe tab on phones open the chat. */}
      <WelcomeIntro firstVisit={props.firstVisit} />
    </div>
  );
}
