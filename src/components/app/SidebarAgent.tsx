"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import type { ComponentType, ReactNode } from "react";
import {
  ArrowLeft, BarChart3, Brain, Binoculars, Blocks, CalendarDays, Globe, LayoutTemplate, Link2, Pencil, Server, CalendarRange, Camera, ChartColumn, Gift, Heart, History, Inbox, LayoutList, Mail, MapPin,
  Megaphone, MessageCircle, MessageSquareReply, Newspaper, PartyPopper, PhoneMissed, Plus, RefreshCw, Search, Send, Settings2, Sparkles, Star, Users, Workflow,
} from "lucide-react";
import { EmployeeAvatar } from "@/components/employees/EmployeeAvatar";
import { TEAM, type Member, type MemberId } from "@/lib/employees/roster";
import { DESK, chatFor, deskFor } from "@/lib/employees/desks";
import { cn } from "@/lib/utils";

type Icon = ComponentType<{ className?: string }>;
/** One place in a teammate's work. Active when the page is `base` with these query values, and none of `absent`. */
type Place = { label: string; icon: Icon; base: string; q?: Record<string, string>; absent?: string[]; /** Also active on pages under it. */ under?: boolean };
/** The website parts of Maxxe's corner that depend on the website you're on. */
export type WebsiteNav = { edit: { label: string; href: string } | null; apps: ReactNode };
type Group = { title: string; places: Place[] };

/** The order the team sits in the sidebar, under Ghozio. */
export const SIDEBAR_ORDER: MemberId[] = ["dot", "pip", "ziggy", "penny", "millie", "bruno", "ace", "maxxe"];

/** The team in the sidebar's order, without anyone who's been let go. */
export const teamInOrder = (fired: string[] = []) => {
  const rank = (m: Member) => { const i = SIDEBAR_ORDER.indexOf(m.id); return i < 0 ? 99 : i; };
  return TEAM.filter((m) => !fired.includes(m.id)).sort((a, b) => rank(a) - rank(b));
};

export { deskFor };

/** Everything about your website is Maxxe's. */
const WEBSITE_PATHS = ["/app/website", "/app/sites", "/app/connect", "/app/hosting", "/app/domains", "/app/analytics", "/app/templates", "/app/apps", "/app/create"];

/** The teammate whose work this page is, if any. */
export const memberAt = (path: string): MemberId | null => {
  for (const [id, base] of Object.entries(DESK)) if (path === base || path.startsWith(base + "/")) return id as MemberId;
  if (WEBSITE_PATHS.some((b) => path === b || path.startsWith(b + "/"))) return "maxxe";
  return null;
};

const hrefOf = (p: Place) => (p.q ? `${p.base}?${new URLSearchParams(p.q)}` : p.base);

/** Everything each teammate looks after, so the sidebar can take you straight there. */
function groupsFor(id: MemberId, website?: WebsiteNav): Group[] {
  const d = DESK[id] ?? "/app/employees";
  const history = (label: string): Place => ({ label, icon: History, base: d, q: { show: "history" } });
  switch (id) {
    case "dot": return [{ title: "Dot's work", places: [
      { label: "Missed calls and texts", icon: PhoneMissed, base: d, absent: ["show"] },
      history("Texts she's drafted"),
      { label: "Opening hours", icon: CalendarDays, base: "/app/calendar" },
    ] }];
    case "pip": return [{ title: "Pip's work", places: [
      { label: "Reply to enquiries", icon: MessageSquareReply, base: d, absent: ["show"] },
      history("Past replies"),
      { label: "All enquiries", icon: Inbox, base: "/app/leads" },
    ] }];
    case "ziggy": return [
      { title: "Your accounts", places: [
        { label: "Overview", icon: Users, base: d, absent: ["tab", "view", "more", "panel"] },
        { label: "Create a post", icon: Pencil, base: d, q: { tab: "create" } },
      ] },
      { title: "Your posts", places: [
        { label: "This week", icon: LayoutList, base: d, q: { tab: "plan" }, absent: ["view", "more", "panel"] },
        { label: "Calendar", icon: CalendarRange, base: d, q: { view: "calendar" } },
      ] },
      { title: "Help Ziggy", places: [
        { label: "Your photos and videos", icon: Camera, base: d, q: { more: "photos" } },
        { label: "Reviews to share", icon: Star, base: d, q: { more: "reviews" } },
        { label: "Results", icon: ChartColumn, base: d, q: { more: "results" } },
        { label: "Ziggy's settings", icon: Settings2, base: d, q: { panel: "settings" } },
      ] },
    ];
    case "penny": return [
      { title: "One email", places: [
        { label: "Newsletter", icon: Newspaper, base: d, q: { goal: "newsletter" } },
        { label: "Special offer", icon: Gift, base: d, q: { goal: "offer" } },
        { label: "Event invite", icon: PartyPopper, base: d, q: { goal: "event" } },
        { label: "Big news", icon: Megaphone, base: d, q: { goal: "announcement" } },
      ] },
      { title: "Emails that send themselves", places: [
        { label: "Welcome series", icon: Mail, base: d, q: { goal: "welcome" } },
        { label: "After-visit series", icon: Heart, base: d, q: { goal: "thanks" } },
        { label: "Win-back series", icon: RefreshCw, base: d, q: { goal: "winback" } },
      ] },
      { title: "Penny's work", places: [history("Past emails")] },
    ];
    case "millie": return [{ title: "Millie's work", places: [
      { label: "Reviews to answer", icon: Star, base: d, absent: ["show"] },
      history("Past replies"),
      { label: "Get more reviews", icon: Send, base: DESK.ace!, q: { tab: "reviews" } },
    ] }];
    case "bruno": return [{ title: "Bruno's work", places: [
      { label: "Your workflows", icon: Workflow, base: d },
      { label: "New workflow", icon: Plus, base: "/app/workflows/new" },
    ] }];
    case "ace": return [{ title: "Your marketing", places: [
      { label: "Get found online", icon: Search, base: d, q: { tab: "seo" } },
      { label: "Be a local hero", icon: MapPin, base: d, q: { tab: "local" } },
      { label: "Build brand trust", icon: Star, base: d, q: { tab: "reviews" } },
      { label: "Grow your reach", icon: Sparkles, base: d, q: { tab: "reach" } },
      { label: "Create powerful ads", icon: Megaphone, base: d, q: { tab: "ads" } },
      { label: "Track your competitors", icon: Binoculars, base: d, q: { tab: "competitors" } },
    ] }];
    case "caspa": return [{ title: "Ghozio", places: [
      { label: "Chat with Ghozio", icon: MessageCircle, base: d, absent: ["tab"] },
      { label: "What Ghozio knows", icon: Brain, base: d, q: { tab: "brain" } },
      { label: "Everyone on the team", icon: Users, base: "/app/employees" },
    ] }];
    case "maxxe": return [
      { title: "Your website", places: [
        { label: "My website", icon: Globe, base: d },
        ...(website?.edit && website.edit.href !== "/app/create" ? [{ label: website.edit.label, icon: Pencil, base: website.edit.href }] : []),
        { label: "Visitors", icon: BarChart3, base: "/app/analytics" },
        { label: "Themes", icon: LayoutTemplate, base: "/app/templates", under: true },
        { label: "Web address", icon: Server, base: "/app/hosting", under: true },
      ] },
      { title: "Apps on your website", places: [{ label: "Apps", icon: Blocks, base: "/app/apps" }] },
      { title: "More websites", places: [
        { label: "All your websites", icon: LayoutList, base: "/app/sites" },
        { label: "Make a new website", icon: Plus, base: "/app/create" },
        { label: "Connect a website you have", icon: Link2, base: "/app/connect", under: true },
      ] },
    ];
    default: return [];
  }
}

/**
 * A teammate's own corner of the sidebar: who they are, a chat with them, and a link
 * to every part of their work. Opens when you pick them from the team.
 */
export function SidebarAgent({ member: m, team, path, onBack, onNavigate, onPick, website }: {
  member: Member; team: Member[]; path: string; onBack: () => void; onNavigate?: () => void; onPick: (id: MemberId, desk: string) => void;
  /** For Maxxe: editing the website you're on, and the apps on it. */
  website?: WebsiteNav;
}) {
  const sp = useSearchParams();
  const on = (p: Place) => (path === p.base || (!!p.under && path.startsWith(p.base + "/"))) && Object.entries(p.q ?? {}).every(([k, v]) => sp.get(k) === v) && (p.absent ?? []).every((k) => !sp.get(k));
  const c = m.colors;
  return (
    <div className="sb-slide px-3 pb-4 pt-2">
      <button type="button" onClick={onBack} className="group flex h-8 w-full items-center gap-1.5 rounded-lg ps-1.5 pe-2 text-[13px] font-medium text-ink-3 transition hover:bg-soft/70 hover:text-ink">
        <ArrowLeft className="size-4 transition-transform group-hover:-translate-x-0.5 rtl:rotate-180 rtl:group-hover:translate-x-0.5" />
        <span className="flex-1 text-start">Main menu</span>
        <Users className="size-3.5" />
      </button>

      {/* Who they are */}
      <div className="relative mt-2 overflow-hidden rounded-2xl p-3 ring-1 ring-inset" style={{ background: `radial-gradient(130% 120% at 0% 0%, ${c.soft}, var(--color-panel, #fff) 70%)`, ["--tw-ring-color" as string]: `${c.rim}26` }}>
        <div aria-hidden className="pointer-events-none absolute -end-6 -top-8 size-24 rounded-full blur-2xl" style={{ background: `${c.from}40` }} />
        <div className="relative flex items-center gap-3">
          <EmployeeAvatar id={m.id} className="size-14 shrink-0" />
          <div className="min-w-0 leading-tight">
            <p className="truncate text-[16px] font-semibold text-ink">{m.name}</p>
            <p className="truncate text-[12px] font-semibold" style={{ color: c.rim }}>{m.title}</p>
            <p className="mt-0.5 line-clamp-2 text-[11.5px] text-ink-3">{m.short}</p>
          </div>
        </div>
        <Link href={chatFor(m.id)} onClick={onNavigate}
          className="relative mt-3 flex h-8 items-center justify-center gap-1.5 rounded-full text-[12.5px] font-semibold text-white shadow-sm transition hover:brightness-105"
          style={{ background: `linear-gradient(180deg, ${c.from}, ${c.to})` }}>
          <MessageCircle className="size-3.5" />{`Chat with ${m.name}`}
        </Link>
      </div>

      {/* Every part of their work */}
      {groupsFor(m.id, website).map((g) => (
        <div key={g.title}>
          <p className="px-2.5 pb-1 pt-4 text-[11px] font-medium text-ink-3">{g.title}</p>
          <ul className="space-y-0.5">
            {g.places.map((p) => {
              const active = on(p), I = p.icon;
              return (
                <li key={p.label}>
                  <Link href={hrefOf(p)} onClick={onNavigate} aria-current={active ? "page" : undefined}
                    className={cn("group relative flex h-8 items-center gap-2 rounded-lg ps-1.5 pe-2.5 text-[13.5px] transition", active ? "bg-soft font-semibold text-ink" : "font-medium text-ink-2 hover:bg-soft/70 hover:text-ink")}>
                    {active && <span aria-hidden className="absolute inset-y-1.5 start-0 w-[3px] rounded-full" style={{ background: c.rim }} />}
                    <span className="flex size-6 shrink-0 items-center justify-center" style={active ? { color: c.rim } : undefined}>
                      <I className={cn("size-[15px]", !active && "text-ink-3 group-hover:text-ink-2")} />
                    </span>
                    <span className="flex-1 truncate">{p.label}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
          {/* The apps on your website, under Apps */}
          {m.id === "maxxe" && g.places.some((p) => p.base === "/app/apps") && website?.apps}
        </div>
      ))}

      {/* Hop straight to another teammate */}
      <p className="px-2.5 pb-1.5 pt-5 text-[11px] font-medium text-ink-3">The rest of the team</p>
      <div className="grid grid-cols-6 gap-0.5 px-1">
        {team.filter((t) => t.id !== m.id).map((t) => (
          <Link key={t.id} href={deskFor(t.id)} onClick={() => onPick(t.id, deskFor(t.id))} aria-label={`${t.name}, ${t.title}`} data-tip={t.name} data-tip-hint={t.title}
            className="group flex aspect-square items-center justify-center rounded-xl transition hover:bg-soft">
            <EmployeeAvatar id={t.id} still className="size-[30px] transition-transform duration-200 group-hover:scale-110" />
          </Link>
        ))}
      </div>

      <Link href="/app/employees" onClick={onNavigate} className="mt-3 flex h-8 items-center gap-2 rounded-lg ps-1.5 pe-2.5 text-[12.5px] font-medium text-ink-3 transition hover:bg-soft/70 hover:text-ink">
        <span className="flex size-6 items-center justify-center"><Users className="size-[15px]" /></span>The whole team
      </Link>
    </div>
  );
}
