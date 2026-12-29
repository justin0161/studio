"use client";

import Link from "next/link";
import { useEffect, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { liveVisitors } from "@/app/actions/live";
import { cn } from "@/lib/utils";

type Stat = { label: string; value: number; delta?: number | null; href: string };
type Props = { siteId: string; live: boolean; online: number; stats: Stat[] };

const POLL_MS = 15_000;
const noop = () => () => {};
const nf = (n: number) => n.toLocaleString("en-GB");

/**
 * The dashboard's numbers, up in the black top bar: who's on the website right now (checked
 * every 15 seconds) and how it's done lately. Drawn into the bar's slot from the page, so the
 * bar keeps its place while the numbers come from the server.
 */
export function TopStats({ siteId, live, online: first, stats }: Props) {
  const [online, setOnline] = useState(first);
  // The bar's slots only exist in the browser, once the page has mounted.
  const mounted = useSyncExternalStore(noop, () => true, () => false);
  // After moving here from another page the bar may render in the same pass, so look again once it's on screen.
  const [, bump] = useState(0);
  useEffect(() => { const r = requestAnimationFrame(() => bump((n) => n + 1)); return () => cancelAnimationFrame(r); }, []);
  const slots = mounted ? { wide: document.getElementById("app-top-stats"), narrow: document.getElementById("app-top-stats-m") } : { wide: null, narrow: null };

  useEffect(() => {
    if (!live) return;
    let stop = false;
    const tick = async () => {
      if (document.hidden) return;
      const next = await liveVisitors(siteId).catch(() => null);
      if (!stop && next) setOnline(next.online);
    };
    const id = setInterval(tick, POLL_MS);
    return () => { stop = true; clearInterval(id); };
  }, [siteId, live]);

  const now = (
    <span className="inline-flex items-center gap-2 whitespace-nowrap" aria-live="polite">
      <span className="relative flex size-2">
        {live && online > 0 && <span className="absolute inset-0 animate-ping rounded-full bg-[#34d399] opacity-60" />}
        <span className={cn("relative size-2 rounded-full", live ? "bg-[#34d399]" : "bg-white/30")} />
      </span>
      {live
        ? <><span className="text-[15px] font-semibold tabular-nums tracking-[-0.01em] text-white">{nf(online)}</span><span className="text-[12px] text-white/55">online now</span></>
        : <span className="text-[12.5px] font-medium text-white/70">Not online yet</span>}
    </span>
  );

  const wide = (
    <div className="flex min-w-0 items-center">
      <Link href="/app/analytics" className="rounded-full px-3 py-1.5 transition hover:bg-white/[.07]">{now}</Link>
      {stats.map((s) => (
        <Link key={s.label} href={s.href} className="group flex items-baseline gap-1.5 whitespace-nowrap border-s border-white/10 px-4 py-1 transition hover:bg-white/[.05] max-xl:[&:nth-child(n+4)]:hidden">
          <span className="text-[15px] font-semibold tabular-nums tracking-[-0.01em] text-white">{nf(s.value)}</span>
          <span className="text-[12px] text-white/55 group-hover:text-white/75">{s.label}</span>
          {s.delta != null && s.delta !== 0 && (
            <span className={cn("text-[11px] font-semibold tabular-nums", s.delta > 0 ? "text-[#34d399]" : "text-[#fb7185]")}>{s.delta > 0 ? "▲" : "▼"} {Math.abs(s.delta)}%</span>
          )}
        </Link>
      ))}
    </div>
  );

  return (
    <>
      {slots.wide && createPortal(wide, slots.wide)}
      {slots.narrow && createPortal(<Link href="/app/analytics" className="flex items-center rounded-full bg-white/[.07] px-3 py-1.5">{now}</Link>, slots.narrow)}
    </>
  );
}
