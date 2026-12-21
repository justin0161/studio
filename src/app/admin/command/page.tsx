import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, FileText, Globe2, KeyRound, Lock, MonitorSmartphone, MousePointerClick, Radar, Users } from "lucide-react";
import { ADMIN_PAGE_OPEN, adminPageAccess } from "@/lib/admin/page-access";
import { lockAdminPage, unlockAdminPage } from "./actions";
import { COUNTRY, flag } from "@/lib/admin/geo";
import { HoloScene, type DayPoint } from "./HoloScene";
import { MediaVault, type MediaRow } from "./MediaVault";
import { Live } from "./Live";

export const metadata: Metadata = { title: "Admin page", robots: { index: false, follow: false } };

type Stats = {
  days: number; visits: number; visitors: number; visits_today: number; visits_hour: number; per_day: DayPoint[];
  top_pages: { label: string; n: number }[]; top_referrers: { label: string; n: number }[]; countries: { code: string; n: number }[];
  devices: Record<string, number>; site_views: number; users: number; new_users: number; websites: number; published: number; leads: number;
  recent: { path: string; country: string | null; device: string; at: string }[];
};
const RANGES = [7, 30, 90] as const;
const fmt = (n: number) => n.toLocaleString("en-GB");

function Bars({ rows, empty }: { rows: { label: string; n: number }[]; empty: string }) {
  const max = Math.max(1, ...rows.map((r) => r.n));
  if (!rows.length) return <p className="py-3 text-[13px] text-[#5f8799]">{empty}</p>;
  return (
    <ul className="space-y-2">
      {rows.map((r) => (
        <li key={r.label} className="text-[13px]">
          <div className="flex justify-between gap-3"><span className="truncate text-[#d7f6ff]">{r.label}</span><span className="font-mono tabular-nums text-[#38e1ff]">{fmt(r.n)}</span></div>
          <div className="mt-1 h-[3px] rounded-full bg-[#38e1ff]/10"><div className="h-full rounded-full bg-gradient-to-r from-[#38e1ff] to-[#9d8cff] shadow-[0_0_8px_#38e1ff]" style={{ width: `${(r.n / max) * 100}%` }} /></div>
        </li>
      ))}
    </ul>
  );
}

function Readout({ label, value, sub, icon: Icon }: { label: string; value: string; sub?: string; icon: typeof Users }) {
  return (
    <div className="holo-panel p-4">
      <div className="flex items-center justify-between"><p className="holo-label">{label}</p><Icon className="size-4 text-[#38e1ff]/70" /></div>
      <p className="mt-2 font-mono text-[30px] font-semibold leading-none tracking-tight text-white [text-shadow:0_0_18px_rgba(56,225,255,.55)]">{value}</p>
      {sub && <p className="mt-2 text-[12px] text-[#6f97a8]">{sub}</p>}
    </div>
  );
}

function LockScreen({ wrong, setup }: { wrong: boolean; setup: { password: boolean; serviceKey: boolean } }) {
  const ready = setup.password && setup.serviceKey;
  return (
    <div className="relative grid min-h-dvh place-items-center overflow-hidden bg-[#02050c] px-4 text-[#d7f6ff]">
      <div aria-hidden className="holo-grid pointer-events-none fixed inset-0" />
      <div aria-hidden className="pointer-events-none fixed inset-0 bg-[radial-gradient(50%_40%_at_50%_40%,rgba(56,225,255,.14),transparent_70%)]" />
      {ADMIN_PAGE_OPEN && <div className="absolute end-4 top-4"><Link href="/admin/command/prospects" className="inline-flex items-center gap-1.5 rounded-lg border border-[#38e1ff]/25 px-3 py-1.5 text-[12.5px] font-semibold text-[#8fd9ee] hover:border-[#38e1ff]/70 hover:text-white"><FileText className="size-3.5" />Prospect reports</Link></div>}
      <div className="holo-panel relative w-full max-w-sm p-7 text-center">
        <span className="mx-auto grid size-14 place-items-center rounded-2xl bg-[#38e1ff]/10 text-[#38e1ff] ring-1 ring-[#38e1ff]/40"><Radar className="size-7" /></span>
        <p className="holo-label mt-5">Work Office App</p>
        <h1 className="mt-1 text-[22px] font-semibold text-white">Admin page</h1>
        {ready ? (
          <form action={unlockAdminPage} className="mt-6 space-y-3 text-start">
            <label className="block text-[12.5px] font-medium text-[#8fd9ee]" htmlFor="admin-pw">Password</label>
            <div className="relative">
              <KeyRound className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-[#5fd8f5]" />
              <input id="admin-pw" name="password" type="password" required autoFocus autoComplete="current-password"
                className="h-11 w-full rounded-lg border border-[#38e1ff]/30 bg-[#020a14] ps-9 pe-3 text-white outline-none focus:border-[#38e1ff]" />
            </div>
            {wrong && <p role="alert" className="text-[13px] text-[#fca5a5]">That password isn&apos;t right.</p>}
            <button className="h-11 w-full rounded-lg bg-[#38e1ff] font-bold text-[#021019] transition hover:bg-[#7fe7ff]">Open admin page</button>
          </form>
        ) : (
          <div className="mt-5 space-y-2 text-start text-[13.5px] leading-relaxed text-[#9fc3d2]">
            <p>The admin page isn&apos;t set up yet. In Vercel, open the project&apos;s <strong className="text-white">Settings → Environment Variables</strong> and add:</p>
            <ul className="space-y-1 font-mono text-[12.5px]">
              <li className={setup.password ? "text-[#4ade80]" : "text-[#ffcf7a]"}>{setup.password ? "✓" : "•"} ADMIN_PAGE_PASSWORD</li>
              <li className={setup.serviceKey ? "text-[#4ade80]" : "text-[#ffcf7a]"}>{setup.serviceKey ? "✓" : "•"} SUPABASE_SERVICE_ROLE_KEY</li>
            </ul>
            <p>Then redeploy. Signed-in platform admins can already open this page.</p>
          </div>
        )}
      </div>
    </div>
  );
}

export default async function AdminCommandPage({ searchParams }: { searchParams: Promise<{ days?: string; wrong?: string }> }) {
  const sp = await searchParams;
  const access = await adminPageAccess();
  if (!access.ok) return <LockScreen wrong={sp.wrong === "1"} setup={access.setup} />;
  const requested = Number(sp.days);
  const days = (RANGES as readonly number[]).includes(requested) ? requested : 30;
  const supabase = access.db;
  const [{ data: raw, error }, { data: media }] = await Promise.all([
    supabase.rpc("admin_command_stats", { p_days: days }),
    supabase.from("admin_media").select("id,path,name,mime,size,tags,width,height,duration,created_at").order("created_at", { ascending: false }).limit(500),
  ]);
  const s = (raw ?? null) as Stats | null;
  const devices = s?.devices ?? {};
  const devTotal = Math.max(1, Object.values(devices).reduce((a, b) => a + b, 0));

  return (
    <div className="holo-root relative min-h-dvh overflow-x-hidden bg-[#02050c] text-[#d7f6ff]">
      <div aria-hidden className="pointer-events-none fixed inset-0 bg-[radial-gradient(60%_50%_at_50%_0%,rgba(56,225,255,.12),transparent_70%),radial-gradient(40%_40%_at_100%_100%,rgba(157,140,255,.10),transparent_70%)]" />
      <div aria-hidden className="holo-grid pointer-events-none fixed inset-0" />
      <div aria-hidden className="holo-scan pointer-events-none fixed inset-0" />

      <div className="relative mx-auto max-w-[1600px] px-4 pb-16 sm:px-6">
        <header className="flex flex-wrap items-center gap-x-6 gap-y-3 border-b border-[#38e1ff]/15 py-4">
          {access.via !== "password" && <Link href="/admin" className="inline-flex items-center gap-1.5 text-[13px] text-[#8fd9ee] hover:text-white"><ArrowLeft className="size-4" />Admin</Link>}
          <p className="flex items-center gap-2 font-mono text-[13px] font-semibold uppercase tracking-[0.3em] text-white"><Radar className="size-5 text-[#38e1ff]" />Work Office App · Admin page</p>
          <Link href="/admin/command/prospects" className="inline-flex items-center gap-1.5 rounded-lg border border-[#38e1ff]/25 px-3 py-1.5 text-[12.5px] font-semibold text-[#8fd9ee] hover:border-[#38e1ff]/70 hover:text-white"><FileText className="size-3.5" />Prospect reports</Link>
          <nav aria-label="Time range" className="ms-auto flex gap-1 rounded-lg border border-[#38e1ff]/20 p-1">
            {RANGES.map((r) => (
              <Link key={r} href={`/admin/command?days=${r}`} aria-current={r === days ? "page" : undefined}
                className={`rounded-md px-3 py-1 font-mono text-[12px] font-semibold ${r === days ? "bg-[#38e1ff] text-[#021019]" : "text-[#8fd9ee] hover:text-white"}`}>{r}D</Link>
            ))}
          </nav>
          <Live />
          {access.via === "password" && (
            <form action={lockAdminPage}><button className="inline-flex items-center gap-1.5 rounded-lg border border-[#38e1ff]/25 px-3 py-1.5 text-[12.5px] text-[#8fd9ee] hover:border-[#38e1ff]/70 hover:text-white"><Lock className="size-3.5" />Lock</button></form>
          )}
        </header>

        {error || !s ? (
          <p className="holo-panel mt-6 p-5 text-[14px] text-[#ffcf7a]">The stats couldn&apos;t be loaded. Refresh the page to try again.</p>
        ) : (
          <>
            <div className="mt-6 grid grid-cols-2 gap-3 md:grid-cols-4 xl:grid-cols-6">
              <Readout label="Visits · our site" value={fmt(s.visits)} sub={`Last ${s.days} days`} icon={MousePointerClick} />
              <Readout label="Visitors" value={fmt(s.visitors)} sub="Unique per day, cookie-free" icon={Users} />
              <Readout label="Today" value={fmt(s.visits_today)} sub={`${fmt(s.visits_hour)} in the last hour`} icon={Radar} />
              <Readout label="Customer site views" value={fmt(s.site_views)} sub={`Across ${fmt(s.published)} live websites`} icon={Globe2} />
              <Readout label="Users" value={fmt(s.users)} sub={`${fmt(s.new_users)} new in ${s.days} days`} icon={Users} />
              <Readout label="Websites" value={fmt(s.websites)} sub={`${fmt(s.leads)} enquiries in ${s.days} days`} icon={MonitorSmartphone} />
            </div>

            <div className="mt-4 grid gap-4 xl:grid-cols-[300px_1fr_300px]">
              <div className="space-y-4">
                <div className="holo-panel p-4"><p className="holo-label mb-3">Top pages</p><Bars rows={s.top_pages} empty="No visits recorded yet." /></div>
                <div className="holo-panel p-4"><p className="holo-label mb-3">Where they came from</p><Bars rows={s.top_referrers} empty="No other websites have sent visitors yet." /></div>
              </div>

              <div className="holo-panel relative min-h-[440px] overflow-hidden sm:min-h-[560px]">
                <div className="absolute start-4 top-4 z-10">
                  <p className="holo-label">Module 01 · Global traffic</p>
                  <p className="mt-1 text-[12px] text-[#6f97a8]">Drag to spin. Beams: visitor countries. Ring: each day, <span className="text-[#38e1ff]">our site</span> and <span className="text-[#b3a6ff]">customer sites</span>.</p>
                </div>
                <HoloScene countries={s.countries} perDay={s.per_day} className="absolute inset-0" />
                <span aria-hidden className="holo-corner start-2 top-2" /><span aria-hidden className="holo-corner end-2 top-2 rotate-90" />
                <span aria-hidden className="holo-corner bottom-2 end-2 rotate-180" /><span aria-hidden className="holo-corner bottom-2 start-2 -rotate-90" />
              </div>

              <div className="space-y-4">
                <div className="holo-panel p-4">
                  <p className="holo-label mb-3">Countries</p>
                  {s.countries.length ? (
                    <ul className="space-y-1.5 text-[13px]">
                      {s.countries.slice(0, 8).map((c) => (
                        <li key={c.code} className="flex items-center gap-2"><span>{flag(c.code)}</span><span className="flex-1 truncate">{COUNTRY[c.code]?.name ?? c.code}</span><span className="font-mono tabular-nums text-[#ffb547]">{fmt(c.n)}</span></li>
                      ))}
                    </ul>
                  ) : <p className="text-[13px] text-[#5f8799]">Countries appear once the site runs on Vercel, which tells us each visitor&apos;s country.</p>}
                </div>
                <div className="holo-panel p-4">
                  <p className="holo-label mb-3">Devices</p>
                  {(["desktop", "mobile", "tablet"] as const).map((d) => (
                    <div key={d} className="mb-2 text-[13px] capitalize">
                      <div className="flex justify-between"><span>{d}</span><span className="font-mono text-[#38e1ff]">{Math.round(((devices[d] ?? 0) / devTotal) * 100)}%</span></div>
                      <div className="mt-1 h-[3px] rounded-full bg-[#38e1ff]/10"><div className="h-full rounded-full bg-[#38e1ff] shadow-[0_0_8px_#38e1ff]" style={{ width: `${((devices[d] ?? 0) / devTotal) * 100}%` }} /></div>
                    </div>
                  ))}
                </div>
                <div className="holo-panel p-4">
                  <p className="holo-label mb-3">Live feed</p>
                  {s.recent.length ? (
                    <ul className="space-y-1.5 font-mono text-[12px]">
                      {s.recent.map((r, i) => (
                        <li key={i} className="flex gap-2 text-[#9fd8ea]"><span className="text-[#4f7a8c]">{new Date(r.at).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })}</span><span>{r.country ? flag(r.country) : "·"}</span><span className="truncate text-white">{r.path}</span></li>
                      ))}
                    </ul>
                  ) : <p className="text-[13px] text-[#5f8799]">Waiting for the first visit.</p>}
                </div>
              </div>
            </div>
          </>
        )}

        <div className="mt-6"><MediaVault initial={(media ?? []) as MediaRow[]} /></div>
      </div>
    </div>
  );
}
