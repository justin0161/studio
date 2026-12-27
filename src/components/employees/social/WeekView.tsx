"use client";

import { useEffect, useRef, useState, useSyncExternalStore, type DragEvent, type ReactNode } from "react";
import Link from "next/link";
import { createPortal } from "react-dom";
import { CheckCircle2, ChevronLeft, ChevronRight, Download, GripVertical, Plus, Film, Loader2, Send, Share2, X } from "lucide-react";
import { FORMAT_LABEL, fullCaption, type BrandKit, type SocialPiece } from "@/lib/employees/social";
import { addDays, monthGrid, parseKey, type CalItem } from "@/lib/employees/social-calendar";
import type { Employee } from "@/lib/employees/roster";
import { SIZES, designOf, drawFrame, drawVideoFrame, fileSlug, loadAssets, pieceFiles, saveBlob, videoPhotos } from "./render";
import { cn } from "@/lib/utils";
import { ZiggyFace } from "./ZiggyChat";

const subscribe = () => () => {};
const canShareFiles = () => {
  if (typeof navigator === "undefined" || typeof navigator.canShare !== "function") return false;
  try { return navigator.canShare({ files: [new File([""], "x.png", { type: "image/png" })] }); } catch { return false; }
};

/** A small drawing of the piece, in its own design. */
export function PieceThumb({ kit, piece: p, index, className }: { kit: BrandKit; piece: SocialPiece; index: number; className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const [ready, setReady] = useState(false);
  const size = SIZES[p.format];
  const k = 0.25;
  useEffect(() => {
    if (p.video || p.image) return;
    let alive = true;
    const isVideo = p.format === "reel";
    loadAssets(kit, [p.photo, ...(isVideo ? videoPhotos(p, kit) : [])]).then((a) => {
      const c = ref.current?.getContext("2d");
      if (!alive || !c) return;
      c.setTransform(k, 0, 0, k, 0, 0);
      if (isVideo) drawVideoFrame(c, kit, a, p, Math.min(1.4, p.scenes[0]?.seconds ?? 1.4), videoPhotos(p, kit));
      else drawFrame(c, kit, a, p, designOf(p, index), 0);
      setReady(true);
    });
    return () => { alive = false; };
  }, [kit, p, index]);
  return (
    <span className={cn("relative block overflow-hidden bg-soft", className)} style={{ aspectRatio: `${size.w} / ${size.h}` }}>
      {p.video && <video src={`${p.video}#t=0.5`} muted playsInline preload="metadata" className="absolute inset-0 size-full object-cover" aria-hidden />}
      {/* eslint-disable-next-line @next/next/no-img-element -- the owner's own picture */}
      {p.image && !p.video && <img src={p.image} alt="" className="absolute inset-0 size-full object-cover" />}
      {!p.video && !p.image && <canvas ref={ref} width={size.w * k} height={size.h * k} className={cn("size-full object-cover transition-opacity", ready ? "opacity-100" : "opacity-0")} aria-hidden />}
      {p.format === "reel" && <Film className="absolute bottom-1 end-1 size-3.5 text-white drop-shadow" />}
    </span>
  );
}

/** "Thursday 17 Dec" (long) or "Thu 17" (short) for a YYYY-MM-DD date. */
export function dayLabel(date: string, style: "long" | "short" = "long") {
  return parseKey(date).toLocaleDateString(undefined, style === "long" ? { weekday: "long", day: "numeric", month: "short" } : { weekday: "short", day: "numeric" });
}

/* ------------------------------------------------------------------ today */

type Stage = "" | "making" | "ready" | "shared" | "saved";

export function TodayCard({ e, kit, piece: p, index, date, when, locked, onPosted, onOpen, onChat }: {
  e: Employee; kit: BrandKit; piece: SocialPiece; index: number; date: string; when: "today" | "next" | "late"; locked: boolean;
  onPosted: () => void; onOpen: () => void; onChat?: () => void;
}) {
  const canShare = useSyncExternalStore(subscribe, canShareFiles, () => false);
  const [stage, setStage] = useState<Stage>("");
  const [files, setFiles] = useState<File[] | null>(null);
  const [progress, setProgress] = useState(0);
  const [note, setNote] = useState("");
  // Only Ziggy's animated videos take time to make; the owner's own video is ready to go.
  const isVideo = p.format === "reel" && !p.video;
  const name = `${fileSlug(kit.name)}-${fileSlug(p.idea)}`;
  const key = `${p.id}:${p.headline}:${p.caption}:${p.design ?? ""}:${p.video ?? ""}`;
  const [made, setMade] = useState(key);
  if (made !== key) { setMade(key); setFiles(null); setStage(""); }

  // Images are quick to make, so have them ready before the owner taps (sharing needs the tap).
  useEffect(() => {
    if (locked || isVideo || !canShare) return;
    let alive = true;
    pieceFiles(kit, p, designOf(p, index), name).then((f) => { if (alive) setFiles(f); }).catch(() => {});
    return () => { alive = false; };
  }, [locked, isVideo, canShare, kit, p, index, name]);

  async function copyCaption() {
    try { await navigator.clipboard.writeText(fullCaption(p)); return true; } catch { return false; }
  }

  async function make(): Promise<File[] | null> {
    if (files) return files;
    setStage("making"); setProgress(0); setNote("");
    try {
      const f = await pieceFiles(kit, p, designOf(p, index), name, setProgress);
      setFiles(f); setStage("ready");
      return f;
    } catch (err) {
      setStage(""); setNote(err instanceof Error ? err.message : "Couldn't make it. Open it and try another design.");
      return null;
    }
  }

  async function post() {
    if (locked || stage === "making") return;
    setNote("");
    const copied = copyCaption();
    if (canShare && files) {
      try {
        await navigator.share({ files, text: fullCaption(p) });
        setStage("shared");
      } catch (err) {
        if ((err as Error)?.name !== "AbortError") setNote("Sharing didn't work here. Use Download instead.");
      }
      return;
    }
    if (canShare && isVideo) { await make(); return; } // the tap is used up making the video; the next tap shares it
    const f = await make();
    if (!f) return;
    for (const file of f) { saveBlob(file, file.name); await new Promise((r) => setTimeout(r, 300)); }
    setStage("saved");
    if (!(await copied)) setNote("Couldn't copy the caption. Open the post to copy it.");
  }

  const label = when === "today" ? "Today" : when === "next" ? `Up next · ${dayLabel(date)}` : `Still to post · ${dayLabel(date)}`;
  const help = stage === "shared" ? "Did it go up? Tap below so I can keep track."
    : stage === "saved" ? "Saved to your downloads and the caption is copied. Paste it into Instagram, Facebook or TikTok, then tap below."
    : canShare ? "Tap Post it, pick Instagram, Facebook or TikTok, and paste the caption (I copy it for you)."
    : "Tap Post it: I save the design and copy the caption, ready to paste into the app.";

  return (
    <div className="overflow-hidden rounded-[26px] bg-panel shadow-card ring-1 ring-line">
      <div className="flex flex-col gap-5 p-4 sm:flex-row sm:p-5">
        <div className="relative mx-auto w-44 shrink-0 sm:mx-0 sm:w-48">
          <button type="button" onClick={onOpen} className="block w-full overflow-hidden rounded-2xl ring-1 ring-line" aria-label="Open this post">
            <PieceThumb kit={kit} piece={p} index={index} />
          </button>
          {onChat && <ZiggyFace onClick={onChat} className="absolute -bottom-3 -end-3 size-12" />}
        </div>
        <div className="flex min-w-0 flex-1 flex-col">
          <p className="flex flex-wrap items-center gap-2">
            <span className="rounded-full px-2.5 py-0.5 text-[12px] font-semibold text-white" style={{ background: e.colors.rim }}>{label}</span>
            <span className="rounded-full bg-soft px-2.5 py-0.5 text-[11.5px] font-semibold text-ink-2">{FORMAT_LABEL[p.format]}</span>
          </p>
          <h3 className="mt-2.5 text-[1.2rem] font-semibold leading-snug tracking-[-0.02em]">{p.headline}</h3>
          <p className={cn("mt-1.5 line-clamp-3 whitespace-pre-line text-[14px] leading-relaxed text-ink-2", locked && "select-none")}>{p.caption}</p>
          <button type="button" onClick={onOpen} className="mt-1 inline-flex w-fit items-center gap-0.5 text-[13px] font-semibold text-ink-3 hover:text-ink">See it all, edit or change the design<ChevronRight className="size-4" /></button>

          {locked ? null : (
            <div className="mt-auto pt-4">
              {stage === "making" && (
                <div className="mb-3">
                  <p className="text-[12.5px] font-semibold text-ink-2">{isVideo ? `Making your video… ${Math.round(progress * 100)}%` : "Getting it ready…"}</p>
                  <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-soft"><div className="h-full rounded-full transition-[width]" style={{ width: `${Math.max(4, progress * 100)}%`, background: e.colors.rim }} /></div>
                </div>
              )}
              <div className="flex flex-wrap items-center gap-2">
                {stage === "shared" || stage === "saved" ? (
                  <button type="button" onClick={onPosted} className="inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-[15px] font-semibold text-white shadow-md" style={{ background: e.colors.rim }}>
                    <CheckCircle2 className="size-5" />Yes, it&apos;s posted
                  </button>
                ) : (
                  <button type="button" onClick={post} disabled={stage === "making" || (canShare && !isVideo && !files)}
                    className="inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-[15px] font-semibold text-white shadow-md disabled:opacity-60" style={{ background: e.colors.rim }}>
                    {stage === "making" || (canShare && !isVideo && !files) ? <Loader2 className="size-5 animate-spin" /> : canShare ? <Share2 className="size-5" /> : <Send className="size-5" />}
                    {canShare && isVideo && !files ? "Make the video" : "Post it"}
                  </button>
                )}
                {(stage === "shared" || stage === "saved") && (
                  <button type="button" onClick={post} className="inline-flex items-center gap-1.5 rounded-full bg-soft px-3.5 py-2.5 text-[13.5px] font-semibold hover:bg-black/[.06]">
                    {canShare ? <Share2 className="size-4" /> : <Download className="size-4" />}Again
                  </button>
                )}
                {stage !== "shared" && stage !== "saved" && (
                  <button type="button" onClick={onPosted} className="rounded-full px-3 py-2.5 text-[13px] font-semibold text-ink-3 hover:bg-soft hover:text-ink">Already posted</button>
                )}
              </div>
              <p className="mt-2 text-[12.5px] text-ink-3">{help}</p>
              {note && <p role="status" className="mt-2 rounded-xl bg-amber-50 px-3 py-2 text-[12.5px] text-amber-900 ring-1 ring-amber-200">{note}</p>}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ drag and drop */

const DRAG = "application/x-ziggy-post";
const keyOf = (x: CalItem) => `${x.row.id}|${x.piece.id}`;
/** Drag a post onto another day to move it there (posted ones stay where they went out). */
function useDrop(items: CalItem[], today: string, onMoveItem?: (x: CalItem, date: string) => void) {
  const [over, setOver] = useState("");
  const [dragging, setDragging] = useState("");
  const drag = (x: CalItem) => (onMoveItem && x.piece.status !== "posted" ? {
    draggable: true,
    onDragStart: (ev: DragEvent) => { ev.dataTransfer.setData(DRAG, keyOf(x)); ev.dataTransfer.effectAllowed = "move"; setDragging(keyOf(x)); },
    onDragEnd: () => { setDragging(""); setOver(""); },
  } : {});
  const drop = (d: string) => (onMoveItem && d >= today ? {
    onDragOver: (ev: DragEvent) => { if (ev.dataTransfer.types.includes(DRAG)) { ev.preventDefault(); ev.dataTransfer.dropEffect = "move"; if (over !== d) setOver(d); } },
    onDragLeave: (ev: DragEvent) => { if (!ev.currentTarget.contains(ev.relatedTarget as Node)) setOver((o) => (o === d ? "" : o)); },
    onDrop: (ev: DragEvent) => {
      ev.preventDefault(); setOver(""); setDragging("");
      const k = ev.dataTransfer.getData(DRAG);
      const x = items.find((y) => keyOf(y) === k);
      if (x && x.date !== d) onMoveItem(x, d);
    },
  } : {});
  return { over, dragging, drag, drop };
}

/* ------------------------------------------------------------------ the week */

const STATUS = {
  posted: { label: "Posted", cls: "bg-violet-50 text-violet-800", dot: "#0284c7" },
  ready: { label: "Ready", cls: "bg-emerald-50 text-emerald-800", dot: "#10b981" },
  missed: { label: "Not posted", cls: "bg-amber-50 text-amber-900", dot: "#f59e0b" },
} as const;
const statusOf = (x: CalItem, today: string) => (x.piece.status === "posted" ? STATUS.posted : x.date < today ? STATUS.missed : STATUS.ready);

function ItemRow({ e, kitFor, x, today, onOpen, onChat, dragProps, lifted }: { e: Employee; kitFor: (x: CalItem) => BrandKit; x: CalItem; today: string; onOpen: (x: CalItem) => void; onChat?: (x: CalItem) => void; dragProps?: Record<string, unknown>; lifted?: boolean }) {
  const st = statusOf(x, today);
  return (
    <div className={cn("flex items-center gap-1.5", dragProps?.draggable ? "cursor-grab active:cursor-grabbing" : "", lifted && "opacity-40")} {...dragProps}>
      {!!dragProps?.draggable && <GripVertical aria-hidden className="hidden size-4 shrink-0 text-ink-3/60 sm:block" />}
    <button type="button" onClick={() => onOpen(x)} className={cn("flex min-w-0 flex-1 items-center gap-3 rounded-xl px-2 py-1.5 text-start transition hover:bg-soft/70", x.piece.status === "posted" && "opacity-75")}>
      <PieceThumb kit={kitFor(x)} piece={x.piece} index={x.index} className="w-11 shrink-0 rounded-lg ring-1 ring-line" />
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[14px] font-semibold">{x.piece.headline}</span>
        <span className="block truncate text-[12.5px] text-ink-3">{FORMAT_LABEL[x.piece.format]}{x.piece.video ? " · your video" : ""}</span>
      </span>
      {x.piece.time && <span className="hidden shrink-0 text-[12px] tabular-nums text-ink-3 sm:inline">{x.piece.time}</span>}
      <span className={cn("inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 text-[11.5px] font-semibold", st.cls)}>{x.piece.status === "posted" && <CheckCircle2 className="size-3.5" />}{st.label}</span>
      <ChevronRight className="size-4 shrink-0 text-ink-3" />
    </button>
    {onChat && <ZiggyFace onClick={() => onChat(x)} className="size-9" />}
    </div>
  );
}

/** The next seven days, one row per day. Empty days can have a post added in a tap. */
export function WeekAgenda({ e, kitFor, items, today, canAdd, busy, onOpen, onAdd, onChat, onMoveItem }: {
  e: Employee; kitFor: (x: CalItem) => BrandKit; items: CalItem[]; today: string; canAdd: boolean; busy: boolean;
  onOpen: (x: CalItem) => void; onAdd: (date: string) => void; onChat?: (x: CalItem) => void; onMoveItem?: (x: CalItem, date: string) => void;
}) {
  const days = Array.from({ length: 7 }, (_, i) => addDays(today, i));
  const dnd = useDrop(items, today, onMoveItem);
  return (
    <ul className="divide-y divide-line overflow-hidden rounded-[22px] bg-panel shadow-card ring-1 ring-line">
      {days.map((d) => {
        const list = items.filter((x) => x.date === d);
        const isToday = d === today;
        return (
          <li key={d} {...dnd.drop(d)} className={cn("flex gap-2 px-2 py-2 transition-colors sm:px-3", dnd.over === d && "bg-[#fff0f7] ring-2 ring-inset ring-[#db2777]/40 dark:bg-[#db2777]/10")}>
            <span className="w-12 shrink-0 pt-1.5 text-center">
              <span className={cn("block text-[11px] font-semibold uppercase tracking-wide", !isToday && "text-ink-3")} style={isToday ? { color: e.colors.rim } : undefined}>{isToday ? "Today" : parseKey(d).toLocaleDateString(undefined, { weekday: "short" })}</span>
              <span className="block text-[16px] font-semibold tabular-nums">{parseKey(d).getDate()}</span>
            </span>
            <div className="min-w-0 flex-1">
              {list.map((x) => <ItemRow key={`${x.row.id}-${x.piece.id}`} e={e} kitFor={kitFor} x={x} today={today} onOpen={onOpen} onChat={onChat} dragProps={dnd.drag(x)} lifted={dnd.dragging === keyOf(x)} />)}
              {!list.length && (
                <div className="flex min-h-14 items-center gap-2 px-2">
                  <span className="flex-1 text-[13px] text-ink-3">{dnd.over === d ? "Drop it here" : "Nothing planned"}</span>
                  {canAdd && <button type="button" onClick={() => onAdd(d)} disabled={busy} className="inline-flex items-center gap-1 rounded-full bg-soft px-3 py-1.5 text-[12.5px] font-semibold hover:bg-black/[.06] disabled:opacity-60"><Plus className="size-3.5" />Add a post</button>}
                </div>
              )}
            </div>
          </li>
        );
      })}
    </ul>
  );
}

/* ------------------------------------------------------------------ the calendar */

const WEEKDAYS = [1, 2, 3, 4, 5, 6, 7].map((d) => new Date(2024, 0, d).toLocaleDateString(undefined, { weekday: "short" })); // 1 Jan 2024 was a Monday

/** A month at a glance: what's ready, posted or missed on every day. Pick a day to see its posts. */
export function CalendarView({ e, kitFor, items, today, canAdd, busy, onOpen, onAdd, onChat, onMoveItem }: {
  e: Employee; kitFor: (x: CalItem) => BrandKit; items: CalItem[]; today: string; canAdd: boolean; busy: boolean;
  onOpen: (x: CalItem) => void; onAdd: (date: string) => void; onChat?: (x: CalItem) => void; onMoveItem?: (x: CalItem, date: string) => void;
}) {
  const dnd = useDrop(items, today, onMoveItem);
  const t = parseKey(today);
  const [month, setMonth] = useState({ y: t.getFullYear(), m: t.getMonth() });
  const [picked, setPicked] = useState(today);
  const weeks = monthGrid(month.y, month.m);
  const byDay = new Map<string, CalItem[]>();
  for (const x of items) byDay.set(x.date, [...(byDay.get(x.date) ?? []), x]);
  const move = (n: number) => setMonth(({ y, m }) => ({ y: new Date(y, m + n, 1).getFullYear(), m: new Date(y, m + n, 1).getMonth() }));
  const title = new Date(month.y, month.m, 1).toLocaleDateString(undefined, { month: "long", year: "numeric" });
  const list = byDay.get(picked) ?? [];
  const inMonth = items.filter((x) => parseKey(x.date).getMonth() === month.m && parseKey(x.date).getFullYear() === month.y);

  return (
    <div className="overflow-hidden rounded-[22px] bg-panel shadow-card ring-1 ring-line">
      <div className="flex items-center gap-2 px-4 pb-2 pt-4">
        <p className="min-w-0 flex-1 text-[16px] font-semibold">{title}</p>
        <button type="button" onClick={() => { setMonth({ y: t.getFullYear(), m: t.getMonth() }); setPicked(today); }} className="rounded-full px-3 py-1.5 text-[12.5px] font-semibold text-ink-2 ring-1 ring-line hover:bg-soft">Today</button>
        <button type="button" onClick={() => move(-1)} aria-label="Previous month" className="flex size-8 items-center justify-center rounded-full ring-1 ring-line hover:bg-soft"><ChevronLeft className="size-4" /></button>
        <button type="button" onClick={() => move(1)} aria-label="Next month" className="flex size-8 items-center justify-center rounded-full ring-1 ring-line hover:bg-soft"><ChevronRight className="size-4" /></button>
      </div>
      <p className="px-4 pb-3 text-[12.5px] text-ink-3">{`${inMonth.filter((x) => x.piece.status === "posted").length} posted · ${inMonth.filter((x) => x.piece.status !== "posted" && x.date >= today).length} ready · ${inMonth.filter((x) => x.piece.status !== "posted" && x.date < today).length} not posted`}</p>

      <div className="grid grid-cols-7 border-t border-line text-center text-[11px] font-semibold uppercase tracking-wide text-ink-3">
        {WEEKDAYS.map((w) => <span key={w} className="py-1.5">{w}</span>)}
      </div>
      <div role="grid" aria-label={title} className="grid grid-cols-7 border-t border-line">
        {weeks.flat().map((d) => {
          const day = parseKey(d);
          const here = byDay.get(d) ?? [];
          const other = day.getMonth() !== month.m;
          const isToday = d === today;
          const on = d === picked;
          return (
            <div key={d} role="gridcell" tabIndex={0} aria-selected={on} onClick={() => setPicked(d)} onKeyDown={(ev) => { if (ev.key === "Enter" || ev.key === " ") { ev.preventDefault(); setPicked(d); } }}
              aria-label={`${dayLabel(d)}: ${here.length === 1 ? "1 post" : `${here.length} posts`}`} {...dnd.drop(d)}
              className={cn("relative flex min-h-16 cursor-pointer flex-col items-stretch gap-1 border-b border-e border-line p-1 text-start outline-none transition focus-visible:ring-2 focus-visible:ring-inset sm:min-h-28 sm:p-1.5", other ? "bg-soft/40" : "bg-panel hover:bg-soft/50", on && "ring-2 ring-inset", dnd.over === d && "bg-[#fff0f7] ring-2 ring-inset dark:bg-[#db2777]/10")}
              style={on || dnd.over === d ? { ["--tw-ring-color" as string]: dnd.over === d ? "#db2777" : e.colors.rim } : undefined}>
              <span className={cn("flex size-6 items-center justify-center rounded-full text-[12px] font-semibold tabular-nums", other && "text-ink-3/60", isToday && "text-white")} style={isToday ? { background: e.colors.rim } : undefined}>{day.getDate()}</span>
              {/* Phones: coloured dots. Bigger screens: little previews. */}
              <span className="flex flex-wrap gap-0.5 px-0.5 sm:hidden">{here.slice(0, 4).map((x) => <span key={x.piece.id} className="size-1.5 rounded-full" style={{ background: statusOf(x, today).dot }} />)}</span>
              <span className="hidden flex-col gap-1 sm:flex">
                {here.slice(0, 3).map((x) => (
                  <span key={x.piece.id} {...dnd.drag(x)} onClick={(ev) => { ev.stopPropagation(); onOpen(x); }} title={x.piece.status === "posted" ? x.piece.headline : `${x.piece.headline}. Drag to move it to another day.`}
                    className={cn("flex items-center gap-1.5 rounded-md bg-soft/80 p-0.5 pe-1.5 transition hover:bg-soft", x.piece.status !== "posted" && onMoveItem && "cursor-grab active:cursor-grabbing", dnd.dragging === keyOf(x) && "opacity-40")}>
                    <PieceThumb kit={kitFor(x)} piece={x.piece} index={x.index} className="w-5 shrink-0 rounded-[3px]" />
                    <span className="min-w-0 flex-1 truncate text-[11px] font-medium">{x.piece.headline}</span>
                    <span className="size-1.5 shrink-0 rounded-full" style={{ background: statusOf(x, today).dot }} />
                  </span>
                ))}
                {here.length > 3 && <span className="px-1 text-[11px] font-semibold text-ink-3">{`+${here.length - 3} more`}</span>}
              </span>
            </div>
          );
        })}
      </div>

      {/* The day you picked */}
      <div className="p-3 sm:p-4">
        <p className="px-1 text-[14px] font-semibold">{picked === today ? `Today · ${dayLabel(picked)}` : dayLabel(picked)}</p>
        <div className="mt-1.5">
          {list.map((x) => <ItemRow key={`${x.row.id}-${x.piece.id}`} e={e} kitFor={kitFor} x={x} today={today} onOpen={onOpen} onChat={onChat} dragProps={dnd.drag(x)} lifted={dnd.dragging === keyOf(x)} />)}
          {!list.length && <p className="px-1 py-2 text-[13px] text-ink-3">{picked < today ? "Nothing was planned for this day." : "Nothing planned for this day yet."}</p>}
          {canAdd && picked >= today && (
            <button type="button" onClick={() => onAdd(picked)} disabled={busy} className="mt-1 inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-[13px] font-semibold text-white disabled:opacity-60" style={{ background: e.colors.rim }}>
              <Plus className="size-4" />{list.length ? "Add another post" : "Add a post for this day"}
            </button>
          )}
        </div>
        {onMoveItem && <p className="mt-3 hidden px-1 text-[12px] text-ink-3 sm:block">Tip: drag a post onto another day to move it.</p>}
        <p className="mt-3 flex flex-wrap gap-x-4 gap-y-1 px-1 text-[12px] text-ink-3">
          {Object.values(STATUS).map((st) => <span key={st.label} className="inline-flex items-center gap-1.5"><span className="size-2 rounded-full" style={{ background: st.dot }} />{st.label}</span>)}
        </p>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ sheet */

/** A panel that slides in from the side (from the bottom on phones). */
export function Sheet({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  const panel = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const key = (ev: KeyboardEvent) => { if (ev.key === "Escape") onClose(); };
    document.addEventListener("keydown", key);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    panel.current?.focus();
    return () => { document.removeEventListener("keydown", key); document.body.style.overflow = prev; };
  }, [onClose]);
  return createPortal(
    <div className="fixed inset-0 z-[90] flex items-end justify-center sm:items-stretch sm:justify-end" role="dialog" aria-modal="true" aria-label={title}>
      <button type="button" aria-label="Close" onClick={onClose} className="absolute inset-0 bg-black/40 backdrop-blur-[2px]" />
      <div ref={panel} tabIndex={-1} className="relative flex max-h-[92dvh] w-full flex-col overflow-hidden rounded-t-[26px] bg-panel shadow-2xl outline-none sm:max-h-none sm:max-w-[30rem] sm:rounded-none sm:rounded-s-[26px]">
        <div className="flex items-center gap-2 border-b border-line px-4 py-3">
          <p className="min-w-0 flex-1 truncate text-[15px] font-semibold">{title}</p>
          <button type="button" onClick={onClose} aria-label="Close" className="flex size-9 items-center justify-center rounded-full text-ink-3 hover:bg-soft hover:text-ink"><X className="size-5" /></button>
        </div>
        <div className="flex-1 overflow-y-auto pb-[env(safe-area-inset-bottom)]">{children}</div>
      </div>
    </div>,
    document.body,
  );
}

export function UpgradeLink({ e, plan }: { e: Employee; plan: string }) {
  return <Link href="/app/billing#plans" className="inline-flex items-center gap-1.5 rounded-full px-5 py-2.5 text-[14.5px] font-semibold text-white" style={{ background: `linear-gradient(180deg, ${e.colors.from}, ${e.colors.to})` }}>{`Try the ${plan} plan`}</Link>;
}
