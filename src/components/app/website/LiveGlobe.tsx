"use client";

import { useEffect, useRef, useState } from "react";
import createGlobe, { type Marker } from "cobe";
import { Monitor, Smartphone, Tablet } from "lucide-react";
import { liveVisitors } from "@/app/actions/live";
import { flag, type LiveSnapshot } from "@/lib/analytics/live";
import { cn } from "@/lib/utils";

const POLL_MS = 15_000;
// The UK faces you when the globe first appears.
const START: [number, number] = [54, -2];
const toAngles = (lat: number, lng: number) => [Math.PI - ((lng * Math.PI) / 180 - Math.PI / 2), (lat * Math.PI) / 180 * 0.5] as const;

function ago(at: string, now: number) {
  const s = Math.max(0, Math.round((now - new Date(at).getTime()) / 1000));
  if (s < 45) return "just now";
  const m = Math.round(s / 60);
  return m === 1 ? "1 min ago" : `${m} mins ago`;
}

function pageName(path: string) {
  if (!path || path === "/") return "Home page";
  const last = path.split("?")[0].split("/").filter(Boolean).pop() ?? "";
  return last ? last.replace(/[-_]+/g, " ").replace(/^\w/, (c) => c.toUpperCase()) : "Home page";
}

const DEVICE = { mobile: Smartphone, tablet: Tablet } as Record<string, typeof Monitor>;

/** The spinning 3D globe: today's visitors as soft blue dots, people on the website right now as bright pulsing green ones. */
function Globe({ data }: { data: LiveSnapshot | null }) {
  const wrap = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const markers = useRef<{ live: Marker[]; today: Marker[] }>({ live: [], today: [] });
  const drag = useRef<{ x: number; phi: number } | null>(null);
  const [size, setSize] = useState(0);

  // Keep the dots current without restarting the globe.
  useEffect(() => {
    markers.current = {
      today: (data?.today ?? []).map((p) => ({ location: [p.lat, p.lng] as [number, number], size: Math.min(0.09, 0.035 + p.count * 0.008), color: [0.38, 0.6, 1] as [number, number, number] })),
      live: (data?.people ?? []).filter((p) => p.lat != null && p.lng != null).map((p) => ({ location: [p.lat!, p.lng!] as [number, number], size: 0.09, color: [0.2, 0.95, 0.55] as [number, number, number] })),
    };
  }, [data]);

  useEffect(() => {
    const el = wrap.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setSize(Math.round(el.clientWidth)));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    const c = canvas.current;
    if (!c || !size) return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const [startPhi, theta] = toAngles(...START);
    let phi = startPhi, frame = 0, t = 0;
    const globe = createGlobe(c, {
      devicePixelRatio: Math.min(2, window.devicePixelRatio || 1), width: size, height: size,
      phi, theta, dark: 1, diffuse: 2.2, mapSamples: 24000, mapBrightness: 9, mapBaseBrightness: 0.03,
      baseColor: [0.32, 0.42, 0.75], markerColor: [0.38, 0.6, 1], glowColor: [0.18, 0.32, 0.95],
      markers: [], markerElevation: 0.01, opacity: 0.95,
    });
    const loop = () => {
      t += 1;
      if (!drag.current && !still) phi += 0.0022;
      // Live dots breathe so they catch the eye.
      const pulse = 0.75 + Math.sin(t / 14) * 0.25;
      globe.update({ phi, markers: [...markers.current.today, ...markers.current.live.map((m) => ({ ...m, size: m.size * pulse }))] });
      frame = requestAnimationFrame(loop);
    };
    frame = requestAnimationFrame(loop);
    const down = (e: PointerEvent) => { drag.current = { x: e.clientX, phi }; c.setPointerCapture(e.pointerId); c.style.cursor = "grabbing"; };
    const move = (e: PointerEvent) => { if (drag.current) phi = drag.current.phi + (e.clientX - drag.current.x) / 180; };
    const up = () => { drag.current = null; c.style.cursor = "grab"; };
    c.addEventListener("pointerdown", down); c.addEventListener("pointermove", move);
    c.addEventListener("pointerup", up); c.addEventListener("pointercancel", up);
    requestAnimationFrame(() => { c.style.opacity = "1"; });
    return () => {
      cancelAnimationFrame(frame); globe.destroy();
      c.removeEventListener("pointerdown", down); c.removeEventListener("pointermove", move);
      c.removeEventListener("pointerup", up); c.removeEventListener("pointercancel", up);
    };
  }, [size]);

  return (
    <div ref={wrap} className="relative aspect-square w-full">
      <div aria-hidden className="absolute inset-[12%] rounded-full bg-[radial-gradient(closest-side,rgba(143,117,255,.35),transparent)] blur-2xl" />
      <canvas ref={canvas} role="img" aria-label="A globe showing where your visitors are" className="relative size-full cursor-grab touch-pan-y opacity-0 transition-opacity duration-1000" style={{ width: size || undefined, height: size || undefined }} />
    </div>
  );
}

/**
 * Live on the dashboard: how many people are on the website right now, where they
 * are on a spinning globe, and what they're looking at. Checks again every 15 seconds.
 */
export function LiveGlobe({ siteId, live, initial }: { siteId: string; live: boolean; initial: LiveSnapshot | null }) {
  const [data, setData] = useState<LiveSnapshot | null>(initial);
  const [now, setNow] = useState(() => (initial ? new Date(initial.checkedAt).getTime() : 0));

  useEffect(() => {
    if (!live) return;
    let stop = false;
    const tick = async () => {
      if (document.hidden) return;
      const next = await liveVisitors(siteId).catch(() => null);
      if (!stop && next) { setData(next); setNow(new Date(next.checkedAt).getTime()); }
    };
    const id = setInterval(tick, POLL_MS);
    const vis = () => { if (!document.hidden) tick(); };
    document.addEventListener("visibilitychange", vis);
    return () => { stop = true; clearInterval(id); document.removeEventListener("visibilitychange", vis); };
  }, [siteId, live]);

  const online = data?.online ?? 0;
  const people = data?.people ?? [];
  const places = data?.today.length ?? 0;

  return (
    <section aria-label="Live visitors" className="relative overflow-hidden rounded-[26px] bg-[#070b1a] text-white shadow-[0_30px_60px_-30px_rgba(15,23,42,.7)] ring-1 ring-white/10">
      <div aria-hidden className="pointer-events-none absolute inset-0 bg-[radial-gradient(70%_60%_at_85%_40%,rgba(108,71,255,.28),transparent_70%),radial-gradient(50%_50%_at_0%_100%,rgba(124,58,237,.2),transparent_70%)]" />
      <div aria-hidden className="pointer-events-none absolute inset-0 bg-[radial-gradient(rgba(255,255,255,.08)_1px,transparent_1px)] [background-size:22px_22px] [mask-image:linear-gradient(to_right,#000,transparent_60%)]" />
      <div className="relative grid min-h-[440px] items-center gap-2 p-5 sm:p-6 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <div className="min-w-0">
          <p className="inline-flex items-center gap-2 rounded-full bg-white/[.07] px-3 py-1 text-[12px] font-semibold uppercase tracking-[.1em] text-white/80 ring-1 ring-inset ring-white/10">
            <span className="relative flex size-2">
              {live && <span className="absolute inline-flex size-full animate-ping rounded-full bg-[#34d399] opacity-75" />}
              <span className={cn("relative inline-flex size-2 rounded-full", live ? "bg-[#34d399]" : "bg-white/40")} />
            </span>
            Live now
          </p>
          <p className="mt-4 flex items-baseline gap-3">
            <span aria-live="polite" className="text-[56px] font-bold leading-none tracking-[-0.04em] tabular-nums sm:text-[64px]">{online}</span>
            <span className="text-[15px] leading-snug text-white/70">{online === 1 ? "person on your website" : "people on your website"}<br />right now</span>
          </p>

          {!live ? (
            <p className="mt-5 max-w-sm text-[14px] leading-relaxed text-white/60">Once your website is online, you&apos;ll see visitors appear on the globe the moment they arrive.</p>
          ) : people.length ? (
            <ul className="mt-5 space-y-1.5">
              {people.slice(0, 4).map((p) => {
                const Icon = DEVICE[p.device] ?? Monitor;
                return (
                  <li key={p.id} className="flex items-center gap-3 rounded-2xl bg-white/[.05] px-3 py-2 ring-1 ring-inset ring-white/[.06] animate-fade-up">
                    <span className="grid size-8 shrink-0 place-items-center rounded-full bg-white/[.08] text-[15px]">{flag(p.country) || <Icon className="size-4 text-white/70" />}</span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[13.5px] font-semibold">{p.city ?? (p.country ? "Visitor" : "Somewhere nearby")}</span>
                      <span className="flex items-center gap-1.5 truncate text-[12px] text-white/55"><Icon className="size-3 shrink-0" />Looking at {pageName(p.path)}</span>
                    </span>
                    <span className="shrink-0 text-[11.5px] text-[#6ee7b7]">{ago(p.at, now)}</span>
                  </li>
                );
              })}
              {people.length > 4 && <li className="ps-1 text-[12.5px] text-white/50">and {people.length - 4} more</li>}
            </ul>
          ) : (
            <p className="mt-5 max-w-sm text-[14px] leading-relaxed text-white/60">No one&apos;s on your website this minute. When someone arrives, they&apos;ll light up green on the globe.</p>
          )}

          <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[12.5px] text-white/55">
            <span className="inline-flex items-center gap-1.5"><span className="size-2 rounded-full bg-[#34d399] shadow-[0_0_8px_#34d399]" />Online now</span>
            <span className="inline-flex items-center gap-1.5"><span className="size-2 rounded-full bg-[#a594ff]" />{data?.todayVisitors ? `${data.todayVisitors} today${places ? ` · ${places} ${places === 1 ? "place" : "places"}` : ""}` : "Earlier today"}</span>
          </div>
        </div>
        <div className="mx-auto -mb-24 w-full max-w-[440px] md:-my-16 md:-me-20 md:w-[calc(100%+5rem)] md:max-w-none">
          <Globe data={data} />
        </div>
      </div>
    </section>
  );
}
