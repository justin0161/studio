"use client";

import { useCallback, useState, type ComponentProps } from "react";
import Link from "next/link";
import { ArrowLeft, CalendarRange, LayoutDashboard, PenSquare } from "lucide-react";
import { EmployeeAvatar } from "@/components/employees/EmployeeAvatar";
import { SocialStudio } from "../SocialStudio";
import { AccountsHome } from "./AccountsHome";
import { Composer, type Added } from "./Composer";
import { PlatformIcon } from "./PlatformIcon";
import { employeeById } from "@/lib/employees/roster";
import type { HubTab, Provider, SocialAccount, StatDay } from "@/lib/social/platforms";
import type { WorkRow } from "@/lib/employees/briefing";
import { setQuery } from "@/lib/url-state";
import { cn } from "@/lib/utils";


type Props = ComponentProps<typeof SocialStudio> & {
  accounts: SocialAccount[];
  days: StatDay[];
  ready: Provider[];
  tab: HubTab;
  connected?: number;
  socialError?: string;
};

const TABS: { id: HubTab; label: string; icon: typeof LayoutDashboard }[] = [
  { id: "accounts", label: "Overview", icon: LayoutDashboard },
  { id: "create", label: "Create", icon: PenSquare },
  { id: "plan", label: "Calendar", icon: CalendarRange },
];

/** Ziggy's place: all your social media accounts and their numbers, a composer, and the calendar of posts. */
export function ZiggyHub(props: Props) {
  const e = employeeById("social")!;
  const { accounts, days, ready, tab: initialTab, connected, socialError, ...studio } = props;
  const [tab, setTabState] = useState<HubTab>(initialTab);
  // A sidebar link to another tab moves straight there.
  const [seen, setSeen] = useState(initialTab);
  if (seen !== initialTab) { setSeen(initialTab); setTabState(initialTab); }
  const setTab = useCallback((t: HubTab) => {
    setTabState(t);
    setQuery("tab", t === "accounts" ? null : t);
    for (const k of ["connected", "social_error", ...(t === "plan" ? [] : ["view", "more", "panel"])]) setQuery(k, null);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, []);

  // Posts written in the composer join the calendar straight away.
  const [added, setAdded] = useState<WorkRow[]>([]);
  const onAdded = useCallback((r: Added) => {
    const row: WorkRow = { id: r.id, site_id: props.siteId, employee: "social", source: null, source_id: null, title: r.plan.title, result: r.plan, live: false, status: "ready", created_at: r.created_at };
    setAdded((a) => [row, ...a]);
  }, [props.siteId]);

  const ok = accounts.filter((a) => a.status === "ok");
  return (
    <div className="animate-fade-up">
      <Link href="/app/employees" className="mb-4 inline-flex items-center gap-1.5 text-[13px] font-medium text-ink-3 hover:text-ink"><ArrowLeft className="size-4" />AI team</Link>

      <header className="relative mb-5 overflow-hidden rounded-[26px] px-4 pb-3 pt-4 ring-1 ring-line sm:px-6" style={{ background: `radial-gradient(120% 160% at 0% 0%, ${e.colors.soft}, var(--color-panel, #fff) 62%)` }}>
        <div aria-hidden className="pointer-events-none absolute -end-16 -top-24 size-72 rounded-full blur-3xl" style={{ background: `${e.colors.from}2e` }} />
        <div className="relative flex flex-wrap items-center gap-3 sm:gap-4">
          <EmployeeAvatar id={e.member} className="size-14 shrink-0 sm:size-16" />
          <div className="min-w-0 flex-1">
            <h1 className="text-[1.45rem] font-semibold leading-tight tracking-[-0.03em] sm:text-[1.7rem]">{e.name}</h1>
            <p className="text-[13px] font-semibold" style={{ color: e.colors.rim }}>{e.role}</p>
          </div>
          {ok.length > 0 && (
            <button type="button" onClick={() => setTab("accounts")} className="hidden items-center gap-2 rounded-full bg-panel/80 py-1 pe-3 ps-1 text-[12.5px] font-semibold text-ink-2 ring-1 ring-line sm:flex" title="Your connected accounts">
              <span className="flex -space-x-2">{ok.slice(0, 5).map((a) => <PlatformIcon key={a.id} platform={a.platform} tile className="size-7 text-[15px] ring-2 ring-panel" />)}</span>
              {ok.length === 1 ? "1 account" : `${ok.length} accounts`}
            </button>
          )}
          {!studio.locked && studio.canEdit && tab !== "create" && (
            <button type="button" onClick={() => setTab("create")} className="inline-flex h-10 items-center gap-1.5 rounded-full px-4 text-[13.5px] font-semibold text-white shadow-lg transition hover:brightness-105" style={{ background: `linear-gradient(180deg, ${e.colors.from}, ${e.colors.to})` }}>
              <PenSquare className="size-4" />Create a post
            </button>
          )}
        </div>
        <nav aria-label="Ziggy" className="relative -mx-1 mt-4 flex gap-1 overflow-x-auto px-1 [scrollbar-width:none]">
          {TABS.map((t) => (
            <button key={t.id} type="button" onClick={() => setTab(t.id)} aria-current={tab === t.id ? "page" : undefined}
              className={cn("inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full px-4 text-[13.5px] font-semibold transition", tab === t.id ? "bg-ink text-on-ink" : "text-ink-2 hover:bg-panel/70 hover:text-ink")}>
              <t.icon className="size-4" />{t.label}
            </button>
          ))}
        </nav>
      </header>

      {tab === "accounts" && (
        <AccountsHome accounts={accounts} days={days} ready={ready} canEdit={studio.canEdit} locked={studio.locked} connected={connected} error={socialError} onCreate={() => setTab("create")} />
      )}
      {tab === "create" && (
        <Composer accounts={accounts} kit={studio.kit} siteId={studio.siteId} workspaceId={studio.workspaceId} canEdit={studio.canEdit} locked={studio.locked} live={studio.live}
          onAdded={onAdded} onOpenAccounts={() => setTab("accounts")} />
      )}
      {/* The calendar stays open in the background, so nothing in it is lost when you switch tabs. */}
      <div hidden={tab !== "plan"}><SocialStudio {...studio} incoming={added} embedded /></div>
    </div>
  );
}
