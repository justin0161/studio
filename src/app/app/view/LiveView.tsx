"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowUpRight, Lock, Monitor, Pencil, RotateCw, Smartphone } from "lucide-react";
import { cn } from "@/lib/utils";

type Props = { name: string; live: boolean; external: string | null; address: string; frame: string | null; open: string; editHref: string; photo: string | null };

/** The website filling the page, in a browser frame, on a computer or a phone. */
export function LiveView({ name, live, external, address, frame, open, editHref, photo }: Props) {
  const [phone, setPhone] = useState(false);
  const [reload, setReload] = useState(0);
  const btn = "inline-flex h-9 items-center gap-1.5 rounded-xl px-3 text-[13px] font-semibold transition";
  return (
    <div className="flex h-[calc(100dvh-8.5rem)] min-h-[520px] flex-col animate-fade-up">
      <h1 className="sr-only">{name}</h1>
      {/* Toolbar */}
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <span className={cn("inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[12px] font-semibold", live ? "bg-good-soft text-good" : "bg-warn-soft text-warn")}>
          <span className={cn("size-1.5 rounded-full", live ? "bg-good animate-pulse" : "bg-[#f59e0b]")} />
          {external ? (live ? "Connected" : "Not connected") : live ? "Online" : "Not online yet"}
        </span>
        {!live && !external && <span className="text-[12.5px] text-ink-3">This is how it will look once you publish it.</span>}
        <div className="ms-auto flex items-center gap-2">
          {frame && (
            <div role="group" aria-label="Show it on" className="inline-flex rounded-full bg-soft p-1 ring-1 ring-inset ring-line">
              {([[false, Monitor, "Computer"], [true, Smartphone, "Phone"]] as const).map(([p, Icon, label]) => (
                <button key={label} type="button" onClick={() => setPhone(p)} aria-pressed={phone === p}
                  className={cn("inline-flex h-7 items-center gap-1.5 rounded-full px-3 text-[12.5px] font-semibold transition", phone === p ? "bg-panel text-ink shadow-sm" : "text-ink-3 hover:text-ink")}>
                  <Icon className="size-3.5" /><span className="hidden sm:inline">{label}</span>
                </button>
              ))}
            </div>
          )}
          <Link href={editHref} className={cn(btn, "bg-ink text-on-ink hover:bg-ink-hover")}><Pencil className="size-3.5" />Edit</Link>
          <a href={open} target="_blank" rel="noopener" className={cn(btn, "ring-1 ring-inset ring-line hover:bg-soft")}><ArrowUpRight className="size-4" /><span className="hidden sm:inline">Open in new tab</span></a>
        </div>
      </div>

      {/* The website */}
      <div className={cn("flex min-h-0 flex-1 justify-center overflow-hidden rounded-[22px] bg-[radial-gradient(120%_90%_at_20%_0%,#ddf1eb,transparent_60%),radial-gradient(90%_80%_at_100%_100%,#e0e7ff,transparent_55%)] dark:bg-soft", phone ? "p-4 sm:p-6" : "p-0 sm:p-3")}>
        <div className={cn("flex min-h-0 flex-col overflow-hidden bg-white shadow-[0_30px_70px_-30px_rgba(15,23,42,.45)] ring-1 ring-black/[.08] transition-all duration-300",
          phone ? "aspect-[390/844] h-full max-w-full rounded-[38px] border-[8px] border-zinc-950" : "w-full rounded-none sm:rounded-2xl")}>
          {!phone && (
            <div className="flex h-10 shrink-0 items-center gap-2 border-b border-black/[.06] bg-zinc-50 px-3">
              <span className="flex gap-1.5"><span className="size-2.5 rounded-full bg-[#ff5f57]" /><span className="size-2.5 rounded-full bg-[#febc2e]" /><span className="size-2.5 rounded-full bg-[#28c840]" /></span>
              <span className="mx-auto flex max-w-[60%] items-center gap-1.5 truncate rounded-lg bg-white px-3 py-1 text-[12px] text-zinc-500 ring-1 ring-black/[.06]">
                <Lock className="size-3 shrink-0" /><span className="truncate">{address}</span>
              </span>
              {frame && <button type="button" onClick={() => setReload((n) => n + 1)} aria-label="Reload" title="Reload" className="flex size-7 items-center justify-center rounded-md text-zinc-500 transition hover:bg-zinc-200/70"><RotateCw className="size-3.5" /></button>}
            </div>
          )}
          {frame ? (
            <iframe key={reload} src={frame} title={`${name}, as visitors see it`} className="min-h-0 w-full flex-1 bg-white" />
          ) : (
            // A connected website lives on its own address, which usually can't be shown inside another page.
            <a href={open} target="_blank" rel="noopener" className="group relative flex min-h-0 flex-1 items-center justify-center overflow-hidden bg-zinc-100">
              {/* eslint-disable-next-line @next/next/no-img-element -- a picture from the owner's own website */}
              {photo && <img src={photo} alt="" referrerPolicy="no-referrer" className="absolute inset-0 size-full object-cover opacity-60" />}
              <span className="relative inline-flex items-center gap-2 rounded-full bg-white px-5 py-2.5 text-[14px] font-semibold text-zinc-950 shadow-lg">Open {address}<ArrowUpRight className="size-4" /></span>
            </a>
          )}
        </div>
      </div>
    </div>
  );
}
