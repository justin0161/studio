"use client";

import { useCallback, useMemo, useState, type ComponentProps } from "react";
import Link from "next/link";
import { ArrowLeft, CalendarRange, ChevronDown, Images, LayoutDashboard, PenSquare } from "lucide-react";
import { EmployeeAvatar } from "@/components/employees/EmployeeAvatar";
import { SocialStudio } from "../SocialStudio";
import { AccountsHome } from "./AccountsHome";
import { Composer, type Added } from "./Composer";
import { ContentLibrary } from "./ContentLibrary";
import { PlatformIcon } from "./PlatformIcon";
import { PlatformPicker } from "./PlatformPicker";
import { saveSocialPlatforms } from "@/app/actions/social";
import { employeeById } from "@/lib/employees/roster";
import { platformInfo, type AccountPlatform, type HubTab, type Provider, type SocialAccount, type StatDay } from "@/lib/social/platforms";
import type { WorkRow } from "@/lib/employees/briefing";
import { usageOf, type SocialPhoto } from "@/lib/social/library";
import { setQuery } from "@/lib/url-state";
import { cn } from "@/lib/utils";


type Props = ComponentProps<typeof SocialStudio> & {
  accounts: SocialAccount[];
  days: StatDay[];
  ready: Provider[];
  tab: HubTab;
  connected?: number;
  socialError?: string;
  /** Whether the owner has chosen their platforms yet. */
  platformsSet: boolean;
  /** Designs Ziggy made that the owner kept in the library. */
  designs: SocialPhoto[];
};

const TABS: { id: HubTab; label: string; short?: string; icon: typeof LayoutDashboard }[] = [
  { id: "accounts", label: "Overview", icon: LayoutDashboard },
  { id: "create", label: "Create", icon: PenSquare },
  { id: "plan", label: "Calendar", icon: CalendarRange },
  { id: "library", label: "Content library", short: "Library", icon: Images },
];

/** Ziggy's place: all your social media accounts and their numbers, a composer, and the calendar of posts. */
export function ZiggyHub(props: Props) {
  const e = employeeById("social")!;
  const { accounts, days, ready, tab: initialTab, connected, socialError, platformsSet, designs, photos: initialPhotos, videos: initialVideos, ...studio } = props;
  const canChoose = studio.canEdit && !studio.locked && !!studio.siteId;
  // The platforms the business posts on: everything Ziggy does follows them.
  const [platforms, setPlatforms] = useState<AccountPlatform[]>(studio.settings.platforms);
  const [chosen, setChosen] = useState(platformsSet);
  const [picking, setPicking] = useState(!platformsSet && canChoose);
  // The first time, it's a welcome step that stays until the owner says they're done.
  const [firstRun, setFirstRun] = useState(!platformsSet && canChoose);
  const [pickError, setPickError] = useState("");
  const choosePlatforms = useCallback(async (next: AccountPlatform[]) => {
    if (!next.length || !studio.siteId) return;
    setPlatforms(next); setPickError("");
    const r = await saveSocialPlatforms(studio.siteId, next);
    if (!r.ok) setPickError(r.error);
  }, [studio.siteId]);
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

  // Everything in the content library. Photos stay in the order they were added, which the brand kit relies on.
  const [media, setMedia] = useState<SocialPhoto[]>(() => [...initialPhotos, ...initialVideos, ...designs]);
  const photos = useMemo(() => media.filter((x) => x.kind === "photo" && x.source !== "design").sort((a, b) => a.created_at.localeCompare(b.created_at)), [media]);
  const videos = useMemo(() => media.filter((x) => x.kind === "video"), [media]);
  const [work, setWork] = useState<WorkRow[]>(studio.work);
  const usage = useMemo(() => {
    const siteCount = studio.kit ? studio.kit.photos.length - (studio.kit.owned ?? 0) : 0;
    return usageOf(work.map((w) => w.result), photos.map((p) => p.url), siteCount);
  }, [work, photos, studio.kit]);
  const [make, setMake] = useState<{ nonce: number; item: SocialPhoto } | null>(null);
  const [useItem, setUseItem] = useState<SocialPhoto | null>(null);
  const onSaved = useCallback((item: SocialPhoto) => setMedia((m) => [...m, item]), []);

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
            <button type="button" onClick={() => { setUseItem(null); setTab("create"); }} className="inline-flex h-10 items-center gap-1.5 rounded-full px-4 text-[13.5px] font-semibold text-white shadow-lg transition hover:brightness-105" style={{ background: `linear-gradient(180deg, ${e.colors.from}, ${e.colors.to})` }}>
              <PenSquare className="size-4" />Create a post
            </button>
          )}
        </div>
        <div className="relative mt-4 flex flex-wrap items-center gap-2">
          <nav aria-label="Ziggy" className="-mx-1 flex min-w-0 flex-1 basis-full gap-1 overflow-x-auto px-1 [scrollbar-width:none] sm:basis-auto">
            {TABS.map((t) => (
              <button key={t.id} type="button" onClick={() => setTab(t.id)} aria-current={tab === t.id ? "page" : undefined}
                className={cn("inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full px-4 text-[13.5px] font-semibold transition", tab === t.id ? "bg-ink text-on-ink" : "text-ink-2 hover:bg-panel/70 hover:text-ink")}>
                <t.icon className="size-4" />{t.short ? <><span className="sm:hidden">{t.short}</span><span className="max-sm:hidden">{t.label}</span></> : t.label}
              </button>
            ))}
          </nav>
          <button type="button" onClick={() => setPicking((v) => !v)} aria-expanded={picking} aria-controls="your-platforms"
            title={platforms.map((p) => platformInfo(p)?.label).join(", ")}
            className="inline-flex h-9 shrink-0 items-center gap-2 rounded-full bg-panel/80 pe-2.5 ps-1.5 text-[12.5px] font-semibold text-ink-2 ring-1 ring-line transition hover:text-ink">
            <span className="flex -space-x-1.5">{platforms.slice(0, 7).map((p) => <PlatformIcon key={p} platform={p} tile className="size-6 text-[13px] ring-2 ring-panel" />)}</span>
            Your platforms<ChevronDown className={cn("size-3.5 transition", picking && "rotate-180")} />
          </button>
        </div>
      </header>

      {picking && (
        <section id="your-platforms" aria-label="Your platforms" className="mb-5 rounded-[24px] bg-panel p-4 shadow-card ring-1 ring-line sm:p-5">
          <div className="mb-3 flex flex-wrap items-start gap-3">
            <div className="min-w-0 flex-1">
              <h2 className="text-[17px] font-semibold tracking-[-0.02em]">{firstRun ? "Where do you post?" : "Your platforms"}</h2>
              <p className="mt-0.5 text-[13.5px] text-ink-3">{firstRun ? "Pick every platform your business uses. Ziggy plans, writes and sizes posts for each one, and you can change them any time." : "Ziggy plans, writes and sizes posts for each one you pick. Change them any time."}</p>
            </div>
            <button type="button" onClick={() => { setPicking(false); setFirstRun(false); if (!chosen && canChoose) { setChosen(true); void choosePlatforms(platforms); } }}
              className="inline-flex h-9 shrink-0 items-center rounded-full bg-ink px-4 text-[13px] font-semibold text-on-ink">{firstRun ? "That's all of them" : "Done"}</button>
          </div>
          <PlatformPicker value={platforms} onChange={(next) => { setChosen(true); void choosePlatforms(next); }} disabled={!canChoose} />
          {!canChoose && <p className="mt-3 text-[12.5px] text-ink-3">{studio.locked ? "Pick your platforms once Ziggy is on your plan." : "Only people who can edit this website can change these."}</p>}
          {pickError && <p role="alert" className="mt-3 text-[13px] text-red-700">{pickError}</p>}
        </section>
      )}

      {tab === "accounts" && (
        <AccountsHome platforms={platforms} accounts={accounts} days={days} ready={ready} canEdit={studio.canEdit} locked={studio.locked} connected={connected} error={socialError} onCreate={() => { setUseItem(null); setTab("create"); }} />
      )}
      {tab === "create" && (
        <Composer key={useItem?.id ?? "new"} autoReady={studio.autoReady} initialMedia={useItem} library={media} onSaved={onSaved} platforms={platforms} accounts={accounts} kit={studio.kit} siteId={studio.siteId} workspaceId={studio.workspaceId} canEdit={studio.canEdit} locked={studio.locked} live={studio.live}
          onAdded={onAdded} onOpenAccounts={() => setTab("accounts")} onOpenLibrary={() => setTab("library")} />
      )}
      {tab === "library" && (
        <ContentLibrary items={media} setItems={setMedia} siteId={studio.siteId} workspaceId={studio.workspaceId} canEdit={studio.canEdit} locked={studio.locked} usage={usage}
          onUse={(item) => { setUseItem(item); setTab("create"); }}
          onMake={(item) => { setMake((m) => ({ nonce: (m?.nonce ?? 0) + 1, item })); setTab("plan"); }} />
      )}
      {/* The calendar stays open in the background, so nothing in it is lost when you switch tabs. */}
      <div hidden={tab !== "plan"}><SocialStudio {...studio} accounts={accounts} photos={photos} videos={videos} make={make} onOpenLibrary={() => setTab("library")} onWork={setWork} platforms={platforms} onPlatforms={canChoose ? choosePlatforms : undefined} incoming={added} embedded /></div>
    </div>
  );
}
