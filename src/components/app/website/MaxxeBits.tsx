"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { Check, Copy, Monitor, Pencil, Smartphone } from "lucide-react";
import { Thumbnail } from "@/components/site/Thumbnail";
import { cn } from "@/lib/utils";

type Device = "desktop" | "phone";

/** The website as visitors see it, on a computer or a phone, with a way into the editor. */
export function SitePreview({ site, address, href, label, cta }: { site: ReactNode; address: string; href: string; label: string; cta: string }) {
  const [device, setDevice] = useState<Device>("desktop");
  const phone = device === "phone";
  const opener = (
    <span className="absolute inset-0 z-10 flex items-center justify-center bg-black/0 opacity-0 transition duration-300 group-hover:bg-black/20 group-hover:opacity-100 group-focus-visible:bg-black/20 group-focus-visible:opacity-100">
      <span className="inline-flex items-center gap-2 rounded-full bg-white px-4 py-2 text-[13px] font-semibold text-zinc-950 shadow-lg"><Pencil className="size-3.5" />{cta}</span>
    </span>
  );
  return (
    <div className="relative flex h-full flex-col">
      <div className="mb-3 flex items-center justify-between gap-3">
        <p className="truncate text-[12.5px] font-semibold uppercase tracking-[.08em] text-ink-3"><span className="sm:hidden">Preview</span><span className="hidden sm:inline">How visitors see it</span></p>
        <div role="group" aria-label="Show it on" className="inline-flex rounded-full bg-soft p-1 ring-1 ring-inset ring-line">
          {([["desktop", Monitor, "Computer"], ["phone", Smartphone, "Phone"]] as const).map(([d, Icon, name]) => (
            <button key={d} type="button" onClick={() => setDevice(d)} aria-pressed={device === d}
              className={cn("inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-[12.5px] font-semibold transition", device === d ? "bg-panel text-ink shadow-sm" : "text-ink-3 hover:text-ink")}>
              <Icon className="size-3.5" />{name}
            </button>
          ))}
        </div>
      </div>
      <div className="relative flex flex-1 items-center justify-center overflow-hidden rounded-[20px] bg-[radial-gradient(120%_90%_at_20%_0%,#dbe8fe,transparent_60%),radial-gradient(90%_80%_at_100%_100%,#e0e7ff,transparent_55%)] p-3 dark:bg-[radial-gradient(120%_90%_at_20%_0%,#172554,transparent_60%),radial-gradient(90%_80%_at_100%_100%,#1e3a8a,transparent_55%)] sm:p-6">
        {phone ? (
          <Link href={href} aria-label={label} className="group relative block w-[min(58vw,232px)] rounded-[34px] bg-zinc-950 p-[7px] shadow-[0_30px_60px_-20px_rgba(15,23,42,.45)] ring-1 ring-white/10">
            <span className="absolute left-1/2 top-[13px] z-20 h-[18px] w-[64px] -translate-x-1/2 rounded-full bg-black" />
            <span className="relative block overflow-hidden rounded-[28px] bg-white">
              <Thumbnail width={390} aspect={844 / 390} scroll auto>{site}</Thumbnail>
              {opener}
            </span>
          </Link>
        ) : (
          <Link href={href} aria-label={label} className="group relative block w-full overflow-hidden rounded-xl bg-white shadow-[0_30px_60px_-24px_rgba(15,23,42,.4)] ring-1 ring-black/[.08]">
            <span className="flex h-8 items-center gap-1.5 border-b border-black/[.06] bg-zinc-50 px-3">
              <span className="size-2.5 rounded-full bg-[#ff5f57]" /><span className="size-2.5 rounded-full bg-[#febc2e]" /><span className="size-2.5 rounded-full bg-[#28c840]" />
              <span className="mx-auto max-w-[60%] truncate rounded-md bg-white px-3 py-0.5 text-[11px] text-zinc-500 ring-1 ring-black/[.06]">{address}</span>
              <span className="w-[42px]" />
            </span>
            <span className="relative block">
              <Thumbnail aspect={0.6} scroll auto>{site}</Thumbnail>
              {opener}
            </span>
          </Link>
        )}
      </div>
    </div>
  );
}

/** Copies the website's address. */
export function CopyLink({ url }: { url: string }) {
  const [done, setDone] = useState(false);
  return (
    <button type="button" aria-label={done ? "Copied" : "Copy link"} title="Copy link"
      onClick={async () => { try { await navigator.clipboard.writeText(url); setDone(true); setTimeout(() => setDone(false), 1600); } catch { /* clipboard blocked */ } }}
      className="inline-flex size-7 shrink-0 items-center justify-center rounded-full text-ink-3 transition hover:bg-soft hover:text-ink">
      {done ? <Check className="size-3.5 text-good" /> : <Copy className="size-3.5" />}
    </button>
  );
}

/** A ring that fills as the steps get done. */
export function ProgressRing({ done, total, color = "#2563eb", size = 64 }: { done: number; total: number; color?: string; size?: number }) {
  const r = 26, c = 2 * Math.PI * r, part = total ? done / total : 0;
  return (
    <span className="relative inline-flex shrink-0 items-center justify-center" style={{ width: size, height: size }} role="img" aria-label={`${done} of ${total} done`}>
      <svg viewBox="0 0 64 64" className="absolute inset-0 -rotate-90">
        <circle cx="32" cy="32" r={r} fill="none" strokeWidth="6" className="stroke-line" />
        <circle cx="32" cy="32" r={r} fill="none" strokeWidth="6" stroke={color} strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c * (1 - part)} className="transition-[stroke-dashoffset] duration-700" />
      </svg>
      <span className="text-[15px] font-bold tabular-nums">{done}<span className="text-ink-3">/{total}</span></span>
    </span>
  );
}
