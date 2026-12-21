"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { ArrowUpRight, BarChart3, CheckCircle2, Crown, Eye, Heart, Lightbulb, Loader2, MessageCircle, MoreHorizontal, Play, Plus, RefreshCw, Repeat2, Sparkles, Trophy, Unplug, Users } from "lucide-react";
import { PlatformIcon, platformBg } from "./PlatformIcon";
import { PROVIDERS, compact, engagementRate, growth, platformInfo, totals, type AccountPlatform, type AccountPost, type Provider, type SocialAccount, type StatDay } from "@/lib/social/platforms";
import { tips, topPost } from "@/lib/social/insights";
import { AI_TEAM_PLAN } from "@/lib/employees/roster";
import { cn, timeAgo } from "@/lib/utils";

type Props = {
  accounts: SocialAccount[];
  /** The platforms the business posts on: shown first when connecting. */
  platforms: AccountPlatform[];
  days: StatDay[];
  ready: Provider[];
  canEdit: boolean; locked: boolean;
  /** Back from signing in: how many accounts were connected, or what went wrong. */
  connected?: number; error?: string;
  onCreate: () => void;
};

const fmt = (v: number | undefined) => (v == null ? "–" : compact(v));

export function AccountsHome(props: Props) {
  const [accounts, setAccounts] = useState(props.accounts);
  const [sel, setSel] = useState<string>("all");
  const [syncing, setSyncing] = useState(false);
  const [problem, setProblem] = useState("");
  const [adding, setAdding] = useState(props.accounts.length === 0);
  const asked = useRef(false);

  async function sync(ids?: string[]) {
    setSyncing(true); setProblem("");
    try {
      const res = await fetch("/api/social/accounts", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ action: "sync", ids }) });
      const j = await res.json().catch(() => ({}));
      if (!res.ok) setProblem(j.error || "Couldn't update the numbers. Try again.");
      else if (Array.isArray(j.accounts)) setAccounts(j.accounts);
    } catch { setProblem("You seem to be offline."); }
    finally { setSyncing(false); }
  }

  // Numbers older than an hour are fetched again when the page opens.
  useEffect(() => {
    if (asked.current || !props.canEdit || props.locked) return;
    asked.current = true;
    const stale = props.accounts.filter((a) => a.status !== "expired" && (!a.synced_at || Date.now() - Date.parse(a.synced_at) > 3_600_000)).map((a) => a.id);
    if (stale.length) {
      const t = setTimeout(() => sync(stale), 0);
      return () => clearTimeout(t);
    }
  }, [props.accounts, props.canEdit, props.locked]);

  async function disconnect(a: SocialAccount) {
    if (!window.confirm(`Disconnect ${a.name || a.handle} (${platformInfo(a.platform)?.label})? Ziggy stops reading its numbers. Nothing on ${platformInfo(a.platform)?.label} changes.`)) return;
    const res = await fetch("/api/social/accounts", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ action: "disconnect", id: a.id }) });
    if (res.ok) { setAccounts((x) => x.filter((y) => y.id !== a.id)); setSel("all"); }
    else setProblem("Couldn't disconnect it. Try again.");
  }

  const one = accounts.find((a) => a.id === sel) ?? null;
  const shown = one ? [one] : accounts;

  return (
    <div className="space-y-6">
      {props.connected ? (
        <p role="status" className="flex items-center gap-2 rounded-2xl bg-emerald-50 px-4 py-3 text-[14px] font-medium text-emerald-900 ring-1 ring-emerald-200">
          <CheckCircle2 className="size-5 shrink-0" />{props.connected === 1 ? "Connected! Ziggy is reading your numbers." : `${props.connected} accounts connected! Ziggy is reading your numbers.`}
        </p>
      ) : null}
      {(props.error || problem) && <p role="alert" className="rounded-2xl bg-red-50 px-4 py-3 text-[14px] text-red-800 ring-1 ring-red-200">{problem || props.error}</p>}

      {accounts.length > 0 && (
        <>
          {/* Your accounts, like stories at the top of a feed */}
          <div className="-mx-1 flex items-start gap-3 overflow-x-auto px-1 pb-1 [scrollbar-width:none]" role="tablist" aria-label="Your accounts">
            <button type="button" role="tab" aria-selected={sel === "all"} onClick={() => setSel("all")} className="flex w-[72px] shrink-0 flex-col items-center gap-1.5">
              <span className={cn("flex size-16 items-center justify-center rounded-full p-[3px] transition", sel === "all" ? "bg-[conic-gradient(from_200deg,#db2777,#f59e0b,#8b5cf6,#db2777)]" : "bg-line")}>
                <span className="flex size-full items-center justify-center rounded-full bg-panel"><Users className="size-6 text-ink-2" /></span>
              </span>
              <span className={cn("w-full truncate text-center text-[12px]", sel === "all" ? "font-semibold" : "text-ink-3")}>All</span>
            </button>
            {accounts.map((a) => (
              <button key={a.id} type="button" role="tab" aria-selected={sel === a.id} onClick={() => setSel(a.id)} className="flex w-[72px] shrink-0 flex-col items-center gap-1.5" title={`${a.name} · ${platformInfo(a.platform)?.label}`}>
                <span className="relative">
                  <span className="flex size-16 items-center justify-center rounded-full p-[3px] transition" style={{ background: sel === a.id ? platformBg(a.platform) : "var(--color-line, #e5e7eb)" }}>
                    <Avatar a={a} className="size-full ring-2 ring-panel" />
                  </span>
                  <PlatformIcon platform={a.platform} tile className="absolute -bottom-0.5 -end-0.5 size-6 text-[14px] ring-2 ring-panel" />
                  {a.status !== "ok" && <span className="absolute -top-0.5 -end-0.5 size-3.5 rounded-full bg-amber-500 ring-2 ring-panel" aria-label="Needs attention" />}
                </span>
                <span className={cn("w-full truncate text-center text-[12px]", sel === a.id ? "font-semibold" : "text-ink-3")}>{a.handle || a.name}</span>
              </button>
            ))}
            {props.canEdit && !props.locked && (
              <button type="button" onClick={() => setAdding(true)} className="flex w-[72px] shrink-0 flex-col items-center gap-1.5">
                <span className="flex size-16 items-center justify-center rounded-full border-2 border-dashed border-line text-ink-3 transition hover:border-accent hover:text-accent"><Plus className="size-6" /></span>
                <span className="text-[12px] text-ink-3">Add</span>
              </button>
            )}
          </div>

          {one ? <Profile a={one} canEdit={props.canEdit} syncing={syncing} onSync={() => sync([one.id])} onDisconnect={() => disconnect(one)} onCreate={props.onCreate} />
            : <Overview accounts={accounts} days={props.days} syncing={syncing} canEdit={props.canEdit} onSync={() => sync()} onPick={setSel} />}

          <Posts accounts={shown} single={!!one} />
        </>
      )}

      {(adding || accounts.length === 0) && <Connect ready={props.ready} platforms={props.platforms} accounts={accounts} canEdit={props.canEdit} locked={props.locked} empty={accounts.length === 0} />}
    </div>
  );
}

/* ------------------------------------------------------------------ pieces */

function Avatar({ a, className }: { a: SocialAccount; className?: string }) {
  return a.avatar_url
    // eslint-disable-next-line @next/next/no-img-element -- the account's own picture, from the platform
    ? <img src={a.avatar_url} alt="" referrerPolicy="no-referrer" className={cn("rounded-full bg-soft object-cover", className)} />
    : <span className={cn("flex items-center justify-center rounded-full bg-soft text-[18px] font-semibold text-ink-2", className)}>{(a.name || a.handle || "?").charAt(0).toUpperCase()}</span>;
}

function Stat({ label, value, icon: Icon, hint }: { label: string; value: string; icon: typeof Heart; hint?: string }) {
  return (
    <div className="rounded-2xl bg-panel p-4 shadow-card ring-1 ring-line">
      <p className="flex items-center gap-1.5 text-[12.5px] font-medium text-ink-3"><Icon className="size-3.5" />{label}</p>
      <p className="mt-1.5 text-[26px] font-semibold leading-none tracking-[-0.03em] tabular-nums">{value}</p>
      {hint && <p className="mt-1.5 text-[12px] text-ink-3">{hint}</p>}
    </div>
  );
}

function Overview({ accounts, days, syncing, canEdit, onSync, onPick }: { accounts: SocialAccount[]; days: StatDay[]; syncing: boolean; canEdit: boolean; onSync: () => void; onPick: (id: string) => void }) {
  const t = totals(accounts);
  const g = growth(days, accounts.map((a) => a.id));
  const rates = accounts.map(engagementRate).filter((r): r is number => r != null);
  const rate = rates.length ? Math.round((rates.reduce((a, b) => a + b, 0) / rates.length) * 10) / 10 : null;
  const best = topPost(accounts);
  const tipList = tips(accounts);
  const last = accounts.map((a) => a.synced_at).filter(Boolean).sort().at(-1);
  return (
    <section aria-label="All your accounts" className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-[13px] text-ink-3">{last ? `Updated ${timeAgo(last)}` : "Not updated yet"}</p>
        {canEdit && <button type="button" onClick={onSync} disabled={syncing} className="inline-flex items-center gap-1.5 rounded-full bg-soft px-3 py-1.5 text-[12.5px] font-semibold text-ink-2 transition hover:text-ink disabled:opacity-60">
          <RefreshCw className={cn("size-3.5", syncing && "animate-spin")} />{syncing ? "Updating…" : "Update numbers"}
        </button>}
      </div>
      <div className="grid grid-cols-[repeat(2,minmax(0,1fr))] gap-3 lg:grid-cols-4">
        <Stat label="Followers" icon={Users} value={t.has.followers ? compact(t.followers) : "–"} hint={g ? `${g.to >= g.from ? "+" : "-"}${compact(Math.abs(g.to - g.from))} since ${new Date(g.series[0].day).toLocaleDateString(undefined, { day: "numeric", month: "short" })}` : `Across ${accounts.length === 1 ? "1 account" : `${accounts.length} accounts`}`} />
        <Stat label="Likes" icon={Heart} value={t.has.likes ? compact(t.likes) : "–"} hint="On your recent posts" />
        <Stat label="Views" icon={Eye} value={t.has.views ? compact(t.views) : "–"} hint={t.has.views ? "Where the platform shares them" : "Not shared by these platforms"} />
        <Stat label="Engagement" icon={BarChart3} value={rate == null ? "–" : `${rate}%`} hint="Likes, comments and shares per post, per follower" />
      </div>

      <div className="grid gap-4 grid-cols-[minmax(0,1fr)] lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <div className="rounded-[22px] bg-panel p-5 shadow-card ring-1 ring-line">
          <h3 className="text-[15px] font-semibold">Followers over time</h3>
          {g ? <GrowthChart series={g.series} /> : (
            <p className="mt-3 rounded-xl bg-soft px-4 py-6 text-center text-[13.5px] text-ink-3">Ziggy keeps your numbers every day. Your growth chart appears from tomorrow.</p>
          )}
          <ul className="mt-4 divide-y divide-line">
            {accounts.map((a) => (
              <li key={a.id}>
                <button type="button" onClick={() => onPick(a.id)} className="flex w-full items-center gap-3 py-2.5 text-start transition hover:opacity-80">
                  <span className="relative"><Avatar a={a} className="size-9" /><PlatformIcon platform={a.platform} tile className="absolute -bottom-1 -end-1 size-4 text-[10px] ring-2 ring-panel" /></span>
                  <span className="min-w-0 flex-1"><span className="block truncate text-[14px] font-semibold">{a.name || a.handle}</span><span className="block truncate text-[12px] text-ink-3">{platformInfo(a.platform)?.label}{a.handle ? ` · @${a.handle}` : ""}</span></span>
                  <span className="text-end"><span className="block text-[14px] font-semibold tabular-nums">{fmt(a.stats.followers)}</span><span className="block text-[11.5px] text-ink-3">{platformInfo(a.platform)?.followers.toLowerCase()}</span></span>
                </button>
              </li>
            ))}
          </ul>
        </div>
        <div className="space-y-4">
          <div className="rounded-[22px] p-5 ring-1 ring-[#db2777]/15" style={{ background: "linear-gradient(160deg,#fff0f7,var(--color-panel,#fff) 70%)" }}>
            <h3 className="flex items-center gap-2 text-[15px] font-semibold"><Lightbulb className="size-4 text-[#db2777]" />What Ziggy noticed</h3>
            {tipList.length ? (
              <ul className="mt-3 space-y-3">
                {tipList.map((t) => <li key={t.key}><p className="text-[14px] font-semibold">{t.title}</p><p className="text-[13px] leading-snug text-ink-2">{t.text}</p></li>)}
              </ul>
            ) : <p className="mt-2 text-[13.5px] text-ink-2">Once you have a few more posts with likes and comments, Ziggy will tell you what works best for your business: the best days, times and kinds of post.</p>}
          </div>
          {best && (
            <a href={best.post.url || undefined} target="_blank" rel="noopener" className="group flex gap-3 rounded-[22px] bg-panel p-4 shadow-card ring-1 ring-line transition hover:-translate-y-0.5">
              {best.post.image && /* eslint-disable-next-line @next/next/no-img-element */ <img src={best.post.image} alt="" referrerPolicy="no-referrer" className="size-20 shrink-0 rounded-xl object-cover" />}
              <span className="min-w-0">
                <span className="flex items-center gap-1.5 text-[12px] font-semibold text-amber-600"><Trophy className="size-3.5" />Your best recent post</span>
                <span className="mt-1 line-clamp-2 block text-[13.5px]">{best.post.text || "(no caption)"}</span>
                <span className="mt-1.5 flex items-center gap-3 text-[12px] text-ink-3"><PlatformIcon platform={best.account.platform} className="size-3.5" />
                  {best.post.likes != null && <span className="inline-flex items-center gap-1"><Heart className="size-3" />{compact(best.post.likes)}</span>}
                  {best.post.comments != null && <span className="inline-flex items-center gap-1"><MessageCircle className="size-3" />{compact(best.post.comments)}</span>}
                </span>
              </span>
            </a>
          )}
        </div>
      </div>
    </section>
  );
}

/** A simple line of followers over time, with the value under the pointer. */
function GrowthChart({ series }: { series: { day: string; value: number }[] }) {
  const [hover, setHover] = useState<number | null>(null);
  const W = 600, H = 160, P = 8;
  const min = Math.min(...series.map((s) => s.value)), max = Math.max(...series.map((s) => s.value));
  const span = max - min || 1;
  const pts = series.map((s, i) => [P + (i / (series.length - 1)) * (W - 2 * P), H - P - ((s.value - min) / span) * (H - 2 * P - 16)] as const);
  const line = pts.map(([x, y], i) => `${i ? "L" : "M"}${x.toFixed(1)},${y.toFixed(1)}`).join(" ");
  const h = hover != null ? series[hover] : series.at(-1)!;
  return (
    <div className="mt-2">
      <p className="text-[13px] text-ink-3"><span className="text-[20px] font-semibold tabular-nums text-ink">{compact(h.value)}</span> · {new Date(h.day).toLocaleDateString(undefined, { day: "numeric", month: "short" })}</p>
      <svg viewBox={`0 0 ${W} ${H}`} className="mt-1 h-40 w-full touch-none" role="img" aria-label="Followers over time"
        onPointerMove={(ev) => { const r = ev.currentTarget.getBoundingClientRect(); setHover(Math.max(0, Math.min(series.length - 1, Math.round(((ev.clientX - r.left) / r.width) * (series.length - 1))))); }}
        onPointerLeave={() => setHover(null)}>
        <defs><linearGradient id="zg" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="#db2777" stopOpacity=".22" /><stop offset="1" stopColor="#db2777" stopOpacity="0" /></linearGradient></defs>
        <path d={`${line} L${pts.at(-1)![0]},${H} L${pts[0][0]},${H} Z`} fill="url(#zg)" />
        <path d={line} fill="none" stroke="#db2777" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
        {hover != null && <><line x1={pts[hover][0]} x2={pts[hover][0]} y1="0" y2={H} stroke="currentColor" strokeOpacity=".15" /><circle cx={pts[hover][0]} cy={pts[hover][1]} r="5" fill="#db2777" stroke="white" strokeWidth="2" /></>}
      </svg>
    </div>
  );
}

/** One account, laid out like its profile page on the platform. */
function Profile({ a, canEdit, syncing, onSync, onDisconnect, onCreate }: { a: SocialAccount; canEdit: boolean; syncing: boolean; onSync: () => void; onDisconnect: () => void; onCreate: () => void }) {
  const info = platformInfo(a.platform)!;
  const [menu, setMenu] = useState(false);
  const rate = engagementRate(a);
  const cells: [string, number | undefined][] = [["Posts", a.stats.posts], [info.followers, a.stats.followers], ["Following", a.stats.following], ["Likes", a.stats.likes], ["Views", a.stats.views]];
  return (
    <section aria-label={`${a.name} on ${info.label}`} className="overflow-hidden rounded-[24px] bg-panel shadow-card ring-1 ring-line">
      <div className="h-20 sm:h-24" style={{ background: platformBg(a.platform), opacity: 0.9 }} />
      <div className="px-5 pb-5 sm:px-6">
        <div className="-mt-10 flex flex-wrap items-end gap-4">
          <span className="rounded-full bg-panel p-1"><Avatar a={a} className="size-20 sm:size-24" /></span>
          <div className="min-w-0 flex-1 pb-1">
            <p className="flex items-center gap-2 truncate text-[20px] font-bold tracking-tight">{a.name || a.handle}<PlatformIcon platform={a.platform} tile className="size-5 text-[12px]" /></p>
            <p className="truncate text-[13.5px] text-ink-3">{a.handle ? `@${a.handle}` : info.label}</p>
          </div>
          <div className="relative flex gap-2 pb-1">
            {canEdit && <button type="button" onClick={onCreate} className="inline-flex h-9 items-center gap-1.5 rounded-full bg-ink px-4 text-[13px] font-semibold text-on-ink"><Sparkles className="size-4" />Create a post</button>}
            {a.url && <a href={a.url} target="_blank" rel="noopener" className="inline-flex h-9 items-center gap-1.5 rounded-full bg-soft px-4 text-[13px] font-semibold">Open<ArrowUpRight className="size-3.5" /></a>}
            {canEdit && <button type="button" onClick={() => setMenu((m) => !m)} aria-label="More" aria-expanded={menu} className="flex size-9 items-center justify-center rounded-full bg-soft"><MoreHorizontal className="size-4" /></button>}
            {menu && (
              <div className="absolute end-0 top-11 z-10 w-56 overflow-hidden rounded-2xl bg-panel p-1.5 shadow-pop ring-1 ring-line">
                <button type="button" onClick={() => { setMenu(false); onSync(); }} className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-start text-[13.5px] hover:bg-soft"><RefreshCw className="size-4" />Update numbers</button>
                <button type="button" onClick={() => { setMenu(false); onDisconnect(); }} className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-start text-[13.5px] text-red-700 hover:bg-red-50"><Unplug className="size-4" />Disconnect</button>
              </div>
            )}
          </div>
        </div>
        {a.status !== "ok" && (
          <p className="mt-4 rounded-xl bg-amber-50 px-3 py-2 text-[13px] text-amber-900 ring-1 ring-amber-200">
            {a.status === "expired" ? `${info.label} signed Ziggy out. ` : "Ziggy couldn't read the latest numbers. "}{a.error}{" "}
            <a href={`/api/social/connect/${info.provider}`} className="font-semibold underline">Sign in again</a>
          </p>
        )}
        <dl className="mt-5 grid grid-cols-3 gap-2 sm:grid-cols-6">
          {cells.filter(([, v]) => v != null).map(([k, v]) => (
            <div key={k} className="rounded-xl bg-soft/70 px-3 py-2.5 text-center"><dt className="text-[11.5px] text-ink-3">{k}</dt><dd className="text-[18px] font-semibold tabular-nums">{fmt(v)}</dd></div>
          ))}
          {rate != null && <div className="rounded-xl bg-soft/70 px-3 py-2.5 text-center"><dt className="text-[11.5px] text-ink-3">Engagement</dt><dd className="text-[18px] font-semibold tabular-nums">{rate}%</dd></div>}
        </dl>
        {!cells.some(([, v]) => v != null) && <p className="mt-4 text-[13px] text-ink-3">{a.platform === "linkedin" ? "LinkedIn doesn't share a personal profile's numbers with other apps, but Ziggy can still post for you." : "No numbers yet. Press Update numbers."}</p>}
        <p className="mt-3 flex items-center gap-1.5 text-[12px] text-ink-3">{syncing ? <><Loader2 className="size-3 animate-spin" />Updating…</> : a.synced_at ? `Updated ${timeAgo(a.synced_at)}` : "Not updated yet"}</p>
      </div>
    </section>
  );
}

/** Recent posts, shown the way each platform shows them. */
function Posts({ accounts, single }: { accounts: SocialAccount[]; single: boolean }) {
  const list = useMemo(() => accounts.flatMap((a) => a.posts.map((p) => ({ a, p }))).sort((x, y) => (y.p.at || "").localeCompare(x.p.at || "")).slice(0, single ? 12 : 18), [accounts, single]);
  if (!list.length) return null;
  const platform = single ? accounts[0].platform : null;
  const feed = platform === "facebook" || platform === "x" || platform === "linkedin";
  return (
    <section aria-label="Recent posts">
      <h3 className="mb-3 text-[15px] font-semibold">Recent posts</h3>
      {feed ? (
        <ul className="mx-auto max-w-xl space-y-3">
          {list.map(({ a, p }) => (
            <li key={`${a.id}-${p.id}`} className="rounded-2xl bg-panel p-4 shadow-card ring-1 ring-line">
              <div className="flex items-center gap-2.5"><Avatar a={a} className="size-9" /><span className="min-w-0"><span className="block truncate text-[14px] font-semibold">{a.name}</span><span className="block text-[12px] text-ink-3">{p.at ? timeAgo(p.at) : ""}</span></span></div>
              {p.text && <p className="mt-2.5 line-clamp-5 whitespace-pre-line text-[14px] leading-relaxed">{p.text}</p>}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {p.image && <img src={p.image} alt="" referrerPolicy="no-referrer" className="mt-3 max-h-80 w-full rounded-xl object-cover" />}
              <div className="mt-3 flex items-center gap-5 text-[12.5px] text-ink-3">
                {p.likes != null && <span className="inline-flex items-center gap-1"><Heart className="size-3.5" />{compact(p.likes)}</span>}
                {p.comments != null && <span className="inline-flex items-center gap-1"><MessageCircle className="size-3.5" />{compact(p.comments)}</span>}
                {p.shares != null && <span className="inline-flex items-center gap-1"><Repeat2 className="size-3.5" />{compact(p.shares)}</span>}
                {p.views != null && <span className="inline-flex items-center gap-1"><Eye className="size-3.5" />{compact(p.views)}</span>}
                {p.url && <a href={p.url} target="_blank" rel="noopener" className="ms-auto inline-flex items-center gap-1 font-semibold text-ink-2 hover:text-ink">Open<ArrowUpRight className="size-3" /></a>}
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <ul className={cn("grid gap-1 sm:gap-1.5", platform === "youtube" ? "grid-cols-2 sm:grid-cols-3" : "grid-cols-3 sm:grid-cols-4 lg:grid-cols-6")}>
          {list.map(({ a, p }) => <GridPost key={`${a.id}-${p.id}`} a={a} p={p} showBadge={!single} tall={platform === "tiktok"} wide={platform === "youtube"} />)}
        </ul>
      )}
    </section>
  );
}

function GridPost({ a, p, showBadge, tall, wide }: { a: SocialAccount; p: AccountPost; showBadge: boolean; tall: boolean; wide: boolean }) {
  return (
    <li>
      <a href={p.url || undefined} target="_blank" rel="noopener" className={cn("group relative block overflow-hidden rounded-md bg-soft sm:rounded-lg", tall ? "aspect-[9/16]" : wide ? "aspect-video" : "aspect-square")} title={p.text.slice(0, 140)}>
        {p.image
          // eslint-disable-next-line @next/next/no-img-element -- the post's own picture, from the platform
          ? <img src={p.image} alt="" referrerPolicy="no-referrer" loading="lazy" className="size-full object-cover transition duration-500 group-hover:scale-105" />
          : <span className="flex size-full items-center p-3 text-[12px] leading-snug text-ink-2"><span className="line-clamp-6">{p.text}</span></span>}
        {p.video && <Play className="absolute end-1.5 top-1.5 size-4 fill-white text-white drop-shadow" />}
        {showBadge && <PlatformIcon platform={a.platform} tile className="absolute start-1.5 top-1.5 size-5 text-[12px] shadow" />}
        {tall && p.views != null && <span className="absolute bottom-1.5 start-1.5 inline-flex items-center gap-1 text-[12px] font-semibold text-white drop-shadow"><Play className="size-3 fill-white" />{compact(p.views)}</span>}
        <span className="absolute inset-0 flex items-center justify-center gap-4 bg-black/45 text-[13px] font-semibold text-white opacity-0 transition group-hover:opacity-100">
          {p.likes != null && <span className="inline-flex items-center gap-1"><Heart className="size-4 fill-white" />{compact(p.likes)}</span>}
          {p.comments != null && <span className="inline-flex items-center gap-1"><MessageCircle className="size-4 fill-white" />{compact(p.comments)}</span>}
          {p.views != null && !tall && <span className="inline-flex items-center gap-1"><Eye className="size-4" />{compact(p.views)}</span>}
        </span>
      </a>
    </li>
  );
}

/** Connect a platform. Only platforms whose sign-in is set up can be connected; the rest are coming soon. */
function Connect({ ready, platforms, accounts, canEdit, locked, empty }: { ready: Provider[]; platforms: AccountPlatform[]; accounts: SocialAccount[]; canEdit: boolean; locked: boolean; empty: boolean }) {
  // The platforms the business uses come first; the rest wait behind "Other platforms".
  const yours = PROVIDERS.filter((pv) => pv.platforms.some((p) => platforms.includes(p)) || accounts.some((a) => pv.platforms.includes(a.platform)));
  const others = PROVIDERS.filter((pv) => !yours.includes(pv));
  const card = (pv: (typeof PROVIDERS)[number]) => {
    const on = ready.includes(pv.id);
    const n = accounts.filter((a) => pv.platforms.includes(a.platform)).length;
    const icons = (
      <span className="flex -space-x-1.5">{pv.platforms.map((p) => <PlatformIcon key={p} platform={p} tile className="size-10 text-[22px] ring-2 ring-panel" />)}</span>
    );
    const body = (
      <>
        {icons}
        <span className="min-w-0 flex-1">
          <span className="block truncate text-[14.5px] font-semibold">{pv.label}</span>
          <span className="block truncate text-[12.5px] text-ink-3">{n ? (n === 1 ? "1 connected" : `${n} connected`) : on ? (pv.id === "meta" ? "Pages and business accounts" : "Sign in to connect") : "Coming soon"}</span>
        </span>
        {on && canEdit && !locked ? <span className="rounded-full bg-ink px-3 py-1.5 text-[12.5px] font-semibold text-on-ink">{n ? "Add" : "Connect"}</span>
          : !on ? <span className="rounded-full bg-soft px-2.5 py-1 text-[11.5px] font-semibold text-ink-3">Coming soon</span> : null}
      </>
    );
    return (
      <li key={pv.id}>
        {on && canEdit && !locked
          ? <a href={`/api/social/connect/${pv.id}`} className="flex items-center gap-3 rounded-2xl bg-panel p-3 ring-1 ring-line transition hover:-translate-y-0.5 hover:shadow-card">{body}</a>
          : <div className="flex items-center gap-3 rounded-2xl bg-panel/70 p-3 ring-1 ring-line">{body}</div>}
      </li>
    );
  };
  return (
    <section aria-label="Connect your social media" className={cn("rounded-[24px] p-5 sm:p-6", empty ? "bg-[radial-gradient(120%_120%_at_0%_0%,#fff0f7,var(--color-panel,#fff)_60%)] shadow-card ring-1 ring-[#db2777]/15" : "bg-panel shadow-card ring-1 ring-line")}>
      {empty ? (
        <>
          <h2 className="text-[clamp(1.3rem,2.5vw,1.6rem)] font-semibold tracking-[-0.03em]">All your social media in one place</h2>
          <p className="mt-1.5 max-w-2xl text-[14.5px] leading-relaxed text-ink-2">Connect your accounts and Ziggy shows your followers, likes and views together, works out what your customers love, and posts for you. Connect as many accounts as you like.</p>
        </>
      ) : <h2 className="text-[16px] font-semibold">Add another account</h2>}
      {locked && <Link href="/app/billing#plans" className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-ink px-4 py-2 text-[13.5px] font-semibold text-on-ink"><Crown className="size-4" />{`Connect accounts with the ${AI_TEAM_PLAN} plan`}</Link>}
      <ul className="mt-4 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">{(yours.length ? yours : PROVIDERS).map(card)}</ul>
      {yours.length > 0 && others.length > 0 && (
        <details className="group mt-3">
          <summary className="inline-flex cursor-pointer list-none items-center gap-1 text-[13px] font-semibold text-ink-2 hover:text-ink [&::-webkit-details-marker]:hidden">
            Other platforms<span aria-hidden className="transition group-open:rotate-180">⌄</span>
          </summary>
          <ul className="mt-2.5 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">{others.map(card)}</ul>
        </details>
      )}
      <p className="mt-4 text-[12.5px] text-ink-3">You sign in on the platform itself; Work Office App never sees your password. You can disconnect at any time.</p>
    </section>
  );
}
