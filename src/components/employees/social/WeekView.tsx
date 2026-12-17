"use client";

import { useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import Link from "next/link";
import { createPortal } from "react-dom";
import { CheckCircle2, ChevronRight, Download, Film, Loader2, Send, Share2, X } from "lucide-react";
import { FORMAT_LABEL, fullCaption, planDay, type BrandKit, type SocialPiece } from "@/lib/employees/social";
import type { Employee } from "@/lib/employees/roster";
import { SIZES, designOf, drawFrame, drawVideoFrame, fileSlug, loadAssets, pieceFiles, saveBlob, videoPhotos } from "./render";
import { cn } from "@/lib/utils";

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
      <canvas ref={ref} width={size.w * k} height={size.h * k} className={cn("size-full object-cover transition-opacity", ready ? "opacity-100" : "opacity-0")} aria-hidden />
      {p.format === "reel" && <Film className="absolute bottom-1 end-1 size-3.5 text-white drop-shadow" />}
    </span>
  );
}

export function dayName(base: string, day: number, style: "long" | "short" = "short") {
  const d = new Date(new Date(base).getTime() + day * 86_400_000);
  return d.toLocaleDateString(undefined, style === "long" ? { weekday: "long", day: "numeric", month: "short" } : { weekday: "short", day: "numeric" });
}

/** The piece to post today, or the next one still waiting. */
export function pickToday(pieces: SocialPiece[], base: string, now: Date): { piece: SocialPiece; when: "today" | "next" | "late" } | null {
  const today = planDay(base, now);
  const waiting = pieces.filter((p) => p.status !== "posted");
  const t = waiting.find((p) => p.day === today);
  if (t) return { piece: t, when: "today" };
  const next = waiting.filter((p) => p.day > today).sort((a, b) => a.day - b.day)[0];
  if (next) return { piece: next, when: "next" };
  const late = waiting.sort((a, b) => b.day - a.day)[0];
  return late ? { piece: late, when: "late" } : null;
}

/* ------------------------------------------------------------------ today */

type Stage = "" | "making" | "ready" | "shared" | "saved";

export function TodayCard({ e, kit, piece: p, index, base, when, locked, onPosted, onOpen }: {
  e: Employee; kit: BrandKit; piece: SocialPiece; index: number; base: string; when: "today" | "next" | "late"; locked: boolean;
  onPosted: () => void; onOpen: () => void;
}) {
  const canShare = useSyncExternalStore(subscribe, canShareFiles, () => false);
  const [stage, setStage] = useState<Stage>("");
  const [files, setFiles] = useState<File[] | null>(null);
  const [progress, setProgress] = useState(0);
  const [note, setNote] = useState("");
  const isVideo = p.format === "reel";
  const name = `${fileSlug(kit.name)}-${fileSlug(p.idea)}`;
  const key = `${p.id}:${p.headline}:${p.caption}:${p.design ?? ""}`;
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

  const label = when === "today" ? "Today" : when === "next" ? `Up next · ${dayName(base, p.day, "long")}` : `Still to post · ${dayName(base, p.day, "long")}`;
  const help = stage === "shared" ? "Did it go up? Tap below so I can keep track."
    : stage === "saved" ? "Saved to your downloads and the caption is copied. Paste it into Instagram, Facebook or TikTok, then tap below."
    : canShare ? "Tap Post it, pick Instagram, Facebook or TikTok, and paste the caption (I copy it for you)."
    : "Tap Post it: I save the design and copy the caption, ready to paste into the app.";

  return (
    <div className="overflow-hidden rounded-[26px] bg-panel shadow-card ring-1 ring-line">
      <div className="flex flex-col gap-5 p-4 sm:flex-row sm:p-5">
        <button type="button" onClick={onOpen} className="mx-auto w-44 shrink-0 overflow-hidden rounded-2xl ring-1 ring-line sm:mx-0 sm:w-48" aria-label="Open this post">
          <PieceThumb kit={kit} piece={p} index={index} />
        </button>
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

/* ------------------------------------------------------------------ the week */

export function WeekList({ e, kit, pieces, base, now, onOpen }: {
  e: Employee; kit: BrandKit; pieces: SocialPiece[]; base: string; now: Date; onOpen: (id: string) => void;
}) {
  const today = planDay(base, now);
  const order = pieces.map((p, i) => ({ p, i })).sort((a, b) => a.p.day - b.p.day || a.i - b.i);
  return (
    <ul className="divide-y divide-line overflow-hidden rounded-[22px] bg-panel shadow-card ring-1 ring-line">
      {order.map(({ p, i }) => {
        const posted = p.status === "posted";
        const isToday = p.day === today;
        return (
          <li key={p.id}>
            <button type="button" onClick={() => onOpen(p.id)} className={cn("flex w-full items-center gap-3 px-3 py-2.5 text-start transition hover:bg-soft/60 sm:px-4", posted && "opacity-70")}>
              <span className="w-12 shrink-0 text-center">
                <span className={cn("block text-[11px] font-semibold uppercase tracking-wide", isToday ? "" : "text-ink-3")} style={isToday ? { color: e.colors.rim } : undefined}>{isToday ? "Today" : new Date(new Date(base).getTime() + p.day * 86_400_000).toLocaleDateString(undefined, { weekday: "short" })}</span>
                <span className="block text-[15px] font-semibold tabular-nums">{new Date(new Date(base).getTime() + p.day * 86_400_000).getDate()}</span>
              </span>
              <PieceThumb kit={kit} piece={p} index={i} className="w-11 shrink-0 rounded-lg ring-1 ring-line" />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[14px] font-semibold">{p.headline}</span>
                <span className="block truncate text-[12.5px] text-ink-3">{FORMAT_LABEL[p.format]}{p.idea ? ` · ${p.idea}` : ""}</span>
              </span>
              {posted ? (
                <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-sky-50 px-2 py-0.5 text-[11.5px] font-semibold text-sky-800"><CheckCircle2 className="size-3.5" />Posted</span>
              ) : (
                <span className="hidden shrink-0 rounded-full bg-emerald-50 px-2 py-0.5 text-[11.5px] font-semibold text-emerald-800 sm:inline">Ready</span>
              )}
              <ChevronRight className="size-4 shrink-0 text-ink-3" />
            </button>
          </li>
        );
      })}
    </ul>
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
