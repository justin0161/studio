"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { ExternalLink, LayoutTemplate, Monitor, Pencil, Smartphone, Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";

type Device = "desktop" | "phone";

/** The website drawn at its real width and shrunk to fit, so it can be scrolled like the real thing. */
function Scaled({ width, children }: { width: number; children: ReactNode }) {
  const box = useRef<HTMLDivElement>(null);
  const inner = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0);
  const [h, setH] = useState(0);
  useEffect(() => {
    const el = box.current, content = inner.current;
    if (!el || !content) return;
    const measure = () => { const s = el.clientWidth / width; setScale(s); setH(content.scrollHeight * s); };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el); ro.observe(content);
    return () => ro.disconnect();
  }, [width]);
  return (
    <div ref={box} translate="no" dir="ltr" className="theme-light relative w-full" style={{ height: h || undefined }}>
      <div ref={inner} className="absolute left-0 top-0 origin-top-left select-none" style={{ width, transform: `scale(${scale || 0.0001})`, visibility: scale ? "visible" : "hidden" }} inert>
        {children}
      </div>
    </div>
  );
}

/**
 * The website beside the chat, on big screens: it redraws as Maxxe makes changes,
 * so you see every edit land. Computer or phone, scroll it like the real thing.
 */
export function LiveCanvas({ site, name, address, live, stamp, editHref, visitHref }: {
  site: ReactNode | null; name: string; address: string; live: boolean; stamp: string; editHref: string | null; visitHref: string | null;
}) {
  const [device, setDevice] = useState<Device>("phone");
  const [fresh, setFresh] = useState(false);
  const first = useRef(stamp);
  // When the website changes (Maxxe just edited it), flash "Updated" for a moment.
  useEffect(() => {
    if (stamp === first.current) return;
    first.current = stamp;
    setFresh(true);
    const t = setTimeout(() => setFresh(false), 3200);
    return () => clearTimeout(t);
  }, [stamp]);

  if (!site) {
    return (
      <aside aria-label="Your website" className="flex h-full flex-col items-center justify-center rounded-[28px] bg-[radial-gradient(110%_80%_at_20%_0%,color-mix(in_srgb,var(--color-accent)_10%,transparent),transparent_60%)] p-8 text-center ring-1 ring-line">
        <div className="w-full max-w-sm rounded-2xl border-2 border-dashed border-line bg-panel/70 p-3">
          <div className="flex gap-1.5 pb-3"><span className="size-2 rounded-full bg-line" /><span className="size-2 rounded-full bg-line" /><span className="size-2 rounded-full bg-line" /></div>
          <div className="space-y-2.5">
            <div className="h-24 animate-pulse rounded-xl bg-soft" />
            <div className="h-3 w-2/3 animate-pulse rounded-full bg-soft" />
            <div className="h-3 w-1/2 animate-pulse rounded-full bg-soft" />
            <div className="grid grid-cols-3 gap-2 pt-1"><div className="h-14 animate-pulse rounded-lg bg-soft" /><div className="h-14 animate-pulse rounded-lg bg-soft" /><div className="h-14 animate-pulse rounded-lg bg-soft" /></div>
          </div>
        </div>
        <p className="mt-6 text-[17px] font-bold tracking-[-0.02em]">Your website appears here</p>
        <p className="mt-1.5 max-w-xs text-[14px] leading-relaxed text-ink-3">Tell Maxxe about your business and watch it being built, page by page.</p>
        <Link href="/app/templates" className="mt-4 inline-flex h-9 items-center gap-1.5 rounded-full bg-panel px-4 text-[13px] font-semibold text-ink-2 shadow-card ring-1 ring-line transition hover:text-ink"><LayoutTemplate className="size-3.5" />Browse themes</Link>
      </aside>
    );
  }

  const phone = device === "phone";
  return (
    <aside aria-label={`${name}, as visitors see it`} className="flex h-full min-h-0 flex-col overflow-hidden rounded-[28px] bg-panel shadow-card ring-1 ring-line">
      <div className="flex items-center gap-2.5 border-b border-line/70 px-4 py-2.5">
        <div className="min-w-0 flex-1">
          <p className="flex items-center gap-2 truncate text-[14px] font-semibold">
            {name}
            <span className={cn("inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold", live ? "bg-good-soft text-good" : "bg-warn-soft text-warn")}>
              <span className={cn("size-1.5 rounded-full", live ? "bg-good" : "bg-[#f59e0b]")} />{live ? "Live" : "Draft"}
            </span>
            <span aria-live="polite" className={cn("inline-flex shrink-0 items-center gap-1 rounded-full bg-accent-soft px-2 py-0.5 text-[11px] font-semibold text-accent transition-all duration-300", fresh ? "scale-100 opacity-100" : "pointer-events-none scale-90 opacity-0")}>
              {fresh && <><Sparkles className="size-3" />Updated</>}
            </span>
          </p>
        </div>
        <div role="group" aria-label="Show it on" className="inline-flex shrink-0 rounded-full bg-soft p-0.5 ring-1 ring-inset ring-line">
          {([["desktop", Monitor, "Computer"], ["phone", Smartphone, "Phone"]] as const).map(([d, Icon, label]) => (
            <button key={d} type="button" onClick={() => setDevice(d)} aria-pressed={device === d} title={label} aria-label={label}
              className={cn("grid size-7 place-items-center rounded-full transition", device === d ? "bg-panel text-ink shadow-sm" : "text-ink-3 hover:text-ink")}>
              <Icon className="size-3.5" />
            </button>
          ))}
        </div>
        {visitHref && <a href={visitHref} target="_blank" rel="noopener" title="Visit website" aria-label="Visit website" className="grid size-8 shrink-0 place-items-center rounded-full text-ink-3 transition hover:bg-soft hover:text-ink"><ExternalLink className="size-4" /></a>}
        {editHref && <Link href={editHref} className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full bg-ink px-3 text-[12.5px] font-semibold text-on-ink transition hover:bg-ink-hover"><Pencil className="size-3.5" />Edit</Link>}
      </div>

      <div className="relative min-h-0 flex-1 bg-[radial-gradient(120%_80%_at_15%_0%,color-mix(in_srgb,var(--color-accent)_9%,transparent),transparent_60%)] bg-soft/40">
        {phone ? (
          <div className="flex h-full items-center justify-center overflow-hidden px-5 py-6">
            {/* The phone grows with the screen: as tall as the panel allows, real phone proportions. */}
            <div className="relative flex aspect-[9/19] h-full max-h-[860px] max-w-full flex-col rounded-[44px] bg-zinc-950 p-[9px] shadow-[0_30px_60px_-20px_rgba(15,23,42,.45)] ring-1 ring-white/10">
              <span className="absolute left-1/2 top-[18px] z-20 h-[22px] w-[30%] -translate-x-1/2 rounded-full bg-black" />
              <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain rounded-[35px] bg-white [clip-path:inset(0_round_35px)] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                <Scaled width={390}>{site}</Scaled>
              </div>
            </div>
          </div>
        ) : (
          <div className="flex h-full flex-col p-4">
            <div className={cn("flex min-h-0 flex-1 flex-col overflow-hidden rounded-xl bg-white shadow-[0_24px_50px_-24px_rgba(15,23,42,.35)] ring-1 ring-black/[.08] transition duration-500", fresh && "ring-2 ring-accent/50")}>
              <div className="flex h-8 shrink-0 items-center gap-1.5 border-b border-black/[.06] bg-zinc-50 px-3">
                <span className="size-2.5 rounded-full bg-[#ff5f57]" /><span className="size-2.5 rounded-full bg-[#febc2e]" /><span className="size-2.5 rounded-full bg-[#28c840]" />
                <span className="mx-auto max-w-[60%] truncate rounded-md bg-white px-3 py-0.5 text-[11px] text-zinc-500 ring-1 ring-black/[.06]">{address}</span>
                <span className="w-[42px]" />
              </div>
              <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain [clip-path:inset(0)]">
                <Scaled width={1280}>{site}</Scaled>
              </div>
            </div>
          </div>
        )}
      </div>
    </aside>
  );
}
