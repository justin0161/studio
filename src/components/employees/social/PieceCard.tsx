"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { CalendarDays, Check, CheckCircle2, ChevronLeft, ChevronRight, Copy, Download, Film, Lightbulb, Loader2, Palette, Pause, Pencil, Play, RefreshCw, Share2, Trash2, Undo2 } from "lucide-react";
import { FORMAT_LABEL, SOCIAL_PLATFORMS, fullCaption, type BrandKit, type PieceResults, type SocialPiece } from "@/lib/employees/social";
import type { Employee } from "@/lib/employees/roster";
import { AutoPost, type AutoCtx } from "./AutoPost";
import { DESIGNS, SIZES, canvasBlob, designOf, drawFrame, drawVideoFrame, fileSlug, frameCount, loadAssets, ownVideoFile, recordVideo, renderPng, saveBlob, videoLength, videoPhotos, type Assets, type Design } from "./render";
import { cn } from "@/lib/utils";

const PLATFORM_BG: Record<string, string> = { instagram: "#d62976", facebook: "#1877f2", linkedin: "#0a66c2", tiktok: "#111111", youtube: "#ff0000", x: "#000000", pinterest: "#e60023" };
const subscribe = () => () => {};

/** The words Ziggy made for each platform: open one to read it, copy it to post it. */
function Versions({ versions }: { versions: Partial<Record<string, string>> }) {
  const [copied, setCopied] = useState("");
  const entries = SOCIAL_PLATFORMS.filter((x) => versions[x.value]);
  return (
    <div className="mt-3 rounded-xl bg-soft p-2">
      <p className="px-1 pb-1.5 text-[12px] font-semibold text-ink-3">A version for each platform</p>
      <ul className="space-y-1">
        {entries.map((x) => (
          <li key={x.value}>
            <details className="group rounded-lg bg-panel ring-1 ring-line">
              <summary className="flex cursor-pointer list-none items-center gap-2 px-2.5 py-1.5 text-[12.5px] font-semibold [&::-webkit-details-marker]:hidden">
                <span className="rounded-full px-2 py-0.5 text-[11px] text-white" style={{ background: PLATFORM_BG[x.value] }}>{x.label}</span>
                <span className="min-w-0 flex-1 truncate font-normal text-ink-3">{versions[x.value]}</span>
                <button type="button" onClick={async (ev) => { ev.preventDefault(); try { await navigator.clipboard.writeText(versions[x.value] ?? ""); setCopied(x.value); setTimeout(() => setCopied(""), 1600); } catch { /* blocked */ } }}
                  aria-label={`Copy the ${x.label} version`} className="inline-flex shrink-0 items-center gap-1 rounded-full bg-soft px-2 py-1 text-[11.5px] text-ink-2 hover:text-ink">
                  {copied === x.value ? <Check className="size-3 text-emerald-600" /> : <Copy className="size-3" />}{copied === x.value ? "Copied" : "Copy"}
                </button>
              </summary>
              <p className="whitespace-pre-line border-t border-line px-2.5 py-2 text-[13px] leading-relaxed text-ink-2">{versions[x.value]}</p>
            </details>
          </li>
        ))}
      </ul>
    </div>
  );
}
const canShareNow = () => typeof navigator !== "undefined" && typeof navigator.share === "function";

const REMIXES = [
  { label: "Try another version", ask: "" },
  { label: "Make it funnier", ask: "Make it funnier and more playful." },
  { label: "Make it shorter", ask: "Make the caption much shorter and punchier." },
  { label: "Make it sell more", ask: "Make it more persuasive, with a stronger call to action. Don't invent offers." },
];

type Props = {
  e: Employee; kit: BrandKit; piece: SocialPiece; index: number; dayLabel: string;
  /** Preview only (no Business plan): no downloads, copying or rewrites. */
  locked: boolean; canRemix: boolean;
  /** Approve it, mark it as posted and add its results (needs a saved plan). */
  canTrack?: boolean;
  /** Shown inside a sheet: no card frame of its own. */
  bare?: boolean;
  /** The owner's videos, to use one in a reel instead of Ziggy's animation. */
  videos?: { id: string; url: string; note: string }[];
  /** The day it's planned for (YYYY-MM-DD), the earliest it can move to, and moving it. */
  date?: string; minDate?: string; onMove?: (date: string) => void;
  onChange: (p: SocialPiece) => void; onRemove: () => void; onRemix: (ask: string) => Promise<string | null>;
  /** Ziggy posting it by himself to connected accounts. */
  auto?: AutoCtx;
};

export function PieceCard({ e, kit, piece: p, index, dayLabel, locked, canRemix, canTrack = false, bare = false, videos = [], date, minDate, onMove, onChange, onRemove, onRemix, auto }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [assets, setAssets] = useState<Assets | null>(null);
  const design: Design = designOf(p, index);
  const setDesign = (d: Design) => onChange({ ...p, design: DESIGNS.indexOf(d) });
  const [slide, setSlide] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [editing, setEditing] = useState(false);
  const [copied, setCopied] = useState(false);
  const [busy, setBusy] = useState<"" | "download" | "video" | "remix" | "share">("");
  const [progress, setProgress] = useState(0);
  const [note, setNote] = useState("");
  const [menu, setMenu] = useState(false);
  const canShare = useSyncExternalStore(subscribe, canShareNow, () => false);
  const isVideo = p.format === "reel";
  const size = SIZES[p.format];
  const frames = frameCount(p);
  const shown = Math.min(slide, frames - 1);

  // Fonts, logo and photos for this piece
  const photoKey = [p.photo, ...(isVideo ? videoPhotos(p, kit) : [])].join(",");
  useEffect(() => {
    let alive = true;
    loadAssets(kit, photoKey.split(",").map(Number)).then((a) => { if (alive) setAssets(a); });
    return () => { alive = false; };
  }, [kit, photoKey]);

  // Draw the preview (or play the video)
  useEffect(() => {
    const c = canvas.current?.getContext("2d");
    if (!c || !assets) return;
    if (!isVideo) { drawFrame(c, kit, assets, p, design, shown); return; }
    const order = videoPhotos(p, kit);
    if (!playing) { drawVideoFrame(c, kit, assets, p, Math.min(1.4, p.scenes[0]?.seconds ?? 1.4), order); return; }
    const total = videoLength(p), t0 = performance.now();
    let raf = 0;
    const tick = () => {
      const t = ((performance.now() - t0) / 1000) % total;
      drawVideoFrame(c, kit, assets, p, t, order);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [assets, kit, p, design, shown, playing, isVideo]);

  const name = `${fileSlug(kit.name)}-${index + 1}-${fileSlug(p.idea)}`;

  async function files(): Promise<File[]> {
    if (p.image) {
      const res = await fetch(p.image);
      const blob = await res.blob();
      return [new File([blob], `${name}.jpg`, { type: blob.type || "image/jpeg" })];
    }
    if (!assets) return [];
    const out: File[] = [];
    for (let i = 0; i < (isVideo ? 1 : frames); i++) {
      const blob = await renderPng(kit, assets, p, design, i);
      out.push(new File([blob], `${name}${frames > 1 ? `-${i + 1}` : isVideo ? "-cover" : ""}.png`, { type: "image/png" }));
    }
    return out;
  }

  async function download() {
    if (locked || busy) return;
    setBusy("download"); setNote("");
    try { for (const f of await files()) { saveBlob(f, f.name); await new Promise((r) => setTimeout(r, 350)); } }
    catch { setNote("Couldn't make the image. One of the photos may not allow downloads, so try another design."); }
    finally { setBusy(""); }
  }

  async function makeVideo() {
    if (p.video) {
      if (locked || busy) return;
      setBusy("video"); setNote("");
      try { const f = await ownVideoFile(p.video, name); saveBlob(f, f.name); }
      catch (err) { setNote(err instanceof Error ? err.message : "Couldn't save your video."); }
      finally { setBusy(""); }
      return;
    }
    if (locked || busy || !assets) return;
    setBusy("video"); setProgress(0); setNote(""); setPlaying(false);
    try {
      const { blob, ext } = await recordVideo(kit, assets, p, setProgress);
      saveBlob(blob, `${name}.${ext}`);
      setNote(ext === "mp4" ? "Video saved. Add a trending sound in the app when you post it." : "Video saved as WebM. Most apps accept it; if one doesn't, open this page in Safari or Chrome on a computer to save an MP4.");
    } catch (err) {
      setNote(err instanceof Error ? err.message : "Couldn't make the video.");
    } finally { setBusy(""); }
  }

  async function share() {
    if (locked || busy) return;
    setBusy("share");
    try {
      const fs = p.video ? [await ownVideoFile(p.video, name)] : await files();
      const data: ShareData = { text: fullCaption(p), files: fs };
      if (fs.length && navigator.canShare?.(data)) await navigator.share(data);
      else await navigator.share({ text: fullCaption(p) });
    } catch { /* the owner closed the share sheet */ }
    finally { setBusy(""); }
  }

  async function copy() {
    if (locked) return;
    try { await navigator.clipboard.writeText(fullCaption(p)); setCopied(true); setTimeout(() => setCopied(false), 1800); } catch { setNote("Couldn't copy. Select the caption and copy it yourself."); }
  }

  async function remix(ask: string) {
    setMenu(false);
    if (busy) return;
    setBusy("remix"); setNote("");
    const err = await onRemix(ask);
    if (err) setNote(err);
    setBusy("");
  }

  const set = (patch: Partial<SocialPiece>) => onChange({ ...p, ...patch });
  const field = "w-full rounded-xl border border-line bg-panel px-3 py-2 text-[14px] outline-none focus:border-accent focus:ring-4 focus:ring-accent/10";

  return (
    <article id={`piece-${p.id}`} className={cn("flex flex-col overflow-hidden", bare ? "" : "rounded-[22px] bg-panel shadow-card ring-1 ring-line")}>
      {/* Day, format and platforms */}
      <div className="flex flex-wrap items-center gap-1.5 px-4 pt-4">
        <span className="me-auto text-[13px] font-semibold text-ink">{dayLabel}</span>
        <span className="rounded-full px-2.5 py-0.5 text-[11.5px] font-semibold" style={{ background: e.colors.soft, color: e.colors.face }}>{FORMAT_LABEL[p.format]}</span>
        {p.platforms.map((x) => <span key={x} className="rounded-full px-2 py-0.5 text-[11px] font-semibold text-white" style={{ background: PLATFORM_BG[x] }}>{SOCIAL_PLATFORMS.find((s) => s.value === x)?.label}</span>)}
      </div>

      {/* The design */}
      <div className="relative mx-4 mt-3 overflow-hidden rounded-2xl bg-soft" style={{ aspectRatio: `${size.w} / ${size.h}`, maxHeight: isVideo || p.format === "story" ? 520 : undefined }}>
        {/* eslint-disable-next-line @next/next/no-img-element -- the owner's own picture */}
        {p.image && !p.video ? <img src={p.image} alt={p.headline} className="mx-auto block h-full w-auto max-w-full object-contain" />
          : p.video
          ? <video src={p.video} controls playsInline preload="metadata" className="mx-auto block h-full w-auto max-w-full bg-black" aria-label={`Your video: ${p.headline}`} />
          : <canvas ref={canvas} width={size.w} height={size.h} className={cn("mx-auto block h-full w-auto max-w-full transition-opacity", assets ? "opacity-100" : "opacity-0")} aria-label={`${FORMAT_LABEL[p.format]}: ${p.headline}`} role="img" />}
        {!assets && !p.video && !p.image && <div className="absolute inset-0 flex items-center justify-center"><Loader2 className="size-6 animate-spin text-ink-3" /></div>}
        {frames > 1 && (
          <>
            <button type="button" aria-label="Previous slide" disabled={shown === 0} onClick={() => setSlide(shown - 1)} className="absolute start-2 top-1/2 flex size-9 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-ink shadow disabled:opacity-0"><ChevronLeft className="size-5" /></button>
            <button type="button" aria-label="Next slide" disabled={shown >= frames - 1} onClick={() => setSlide(shown + 1)} className="absolute end-2 top-1/2 flex size-9 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-ink shadow disabled:opacity-0"><ChevronRight className="size-5" /></button>
            <span className="absolute bottom-2 end-2 rounded-full bg-black/60 px-2 py-0.5 text-[11.5px] font-semibold text-white">{shown + 1}/{frames}</span>
          </>
        )}
        {isVideo && !p.video && assets && busy !== "video" && (
          <button type="button" onClick={() => setPlaying(!playing)} aria-label={playing ? "Pause" : "Play"} className="absolute bottom-3 start-3 flex size-11 items-center justify-center rounded-full bg-white/95 text-ink shadow-lg">
            {playing ? <Pause className="size-5" /> : <Play className="ms-0.5 size-5" />}
          </button>
        )}
        {busy === "video" && (
          <div className="absolute inset-x-3 bottom-3 rounded-xl bg-black/70 p-3 text-white">
            <p className="text-[12.5px] font-semibold">Making your video… {Math.round(progress * 100)}%</p>
            <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/25"><div className="h-full rounded-full bg-white transition-[width]" style={{ width: `${progress * 100}%` }} /></div>
          </div>
        )}
      </div>

      {/* The owner's own video, for a reel */}
      {isVideo && !locked && (videos.length > 0 || p.video) && (
        <label className="mx-4 mt-2 flex items-center gap-2 text-[12.5px] font-semibold text-ink-2">
          <Film className="size-3.5 text-ink-3" />Video
          <select value={p.video ?? ""} onChange={(ev) => onChange({ ...p, video: ev.target.value || undefined })}
            className="min-w-0 flex-1 rounded-lg border border-line bg-panel px-2 py-1.5 text-[12.5px] font-medium outline-none focus:border-accent">
            <option value="">{"Ziggy's animated video"}</option>
            {videos.map((v, i) => <option key={v.id} value={v.url}>{v.note || `Your video ${i + 1}`}</option>)}
            {p.video && !videos.some((v) => v.url === p.video) && <option value={p.video}>Your video</option>}
          </select>
        </label>
      )}

      {/* When it goes out */}
      {date && onMove && !locked && (
        <label className="mx-4 mt-2 flex items-center gap-2 text-[12.5px] font-semibold text-ink-2">
          <CalendarDays className="size-3.5 text-ink-3" />Post on
          <input type="date" value={date} min={minDate} onChange={(ev) => ev.target.value && onMove(ev.target.value)}
            className="rounded-lg border border-line bg-panel px-2 py-1 text-[12.5px] font-medium outline-none focus:border-accent" />
        </label>
      )}

      {/* Design switcher (the owner's own picture is posted as it is) */}
      {!isVideo && !p.image && (
        <div className="mx-4 mt-2 flex items-center gap-1.5">
          <Palette className="size-3.5 text-ink-3" />
          {DESIGNS.map((d, i) => (
            <button key={d} type="button" onClick={() => setDesign(d)} aria-pressed={design === d}
              className={cn("rounded-full px-2.5 py-1 text-[12px] font-medium transition", design === d ? "bg-ink text-white" : "bg-soft text-ink-2 hover:text-ink")}>{`Design ${i + 1}`}</button>
          ))}
        </div>
      )}

      {/* Words */}
      <div className="flex flex-1 flex-col px-4 pb-4 pt-3">
        {editing ? (
          <div className="space-y-2">
            <label className="block text-[12px] font-semibold text-ink-3">Words on the image
              <input className={cn(field, "mt-1")} value={p.headline} maxLength={90} onChange={(ev) => set({ headline: ev.target.value })} />
            </label>
            <input className={field} value={p.sub} maxLength={140} placeholder="Second line (optional)" aria-label="Second line" onChange={(ev) => set({ sub: ev.target.value })} />
            <input className={field} value={p.cta} maxLength={40} placeholder="Button, e.g. Book today" aria-label="Button words" onChange={(ev) => set({ cta: ev.target.value })} />
            <label className="block text-[12px] font-semibold text-ink-3">Caption
              <textarea className={cn(field, "mt-1 min-h-40 leading-relaxed")} value={p.caption} maxLength={2200} onChange={(ev) => set({ caption: ev.target.value })} />
            </label>
            <label className="block text-[12px] font-semibold text-ink-3">Hashtags
              <input className={cn(field, "mt-1")} value={p.hashtags.map((h) => `#${h}`).join(" ")} onChange={(ev) => set({ hashtags: ev.target.value.split(/[\s,]+/).map((h) => h.replace(/^#+/, "").replace(/[^\p{L}\p{N}_]/gu, "")).filter(Boolean).slice(0, 15) })} />
            </label>
            <button type="button" onClick={() => setEditing(false)} className="inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[13px] font-semibold text-white" style={{ background: e.colors.rim }}><Check className="size-4" />Done</button>
          </div>
        ) : (
          <>
            <p className={cn("whitespace-pre-line text-[14px] leading-relaxed text-ink-2", locked && "select-none")}>{p.caption}</p>
            {p.hashtags.length > 0 && <p className="mt-2 text-[13px] font-medium text-[#1877f2]">{p.hashtags.map((h) => `#${h}`).join(" ")}</p>}
            {p.versions && Object.keys(p.versions).length > 0 && <Versions versions={p.versions} />}
            {p.why && <p className="mt-3 flex gap-2 rounded-xl bg-soft px-3 py-2 text-[12.5px] leading-snug text-ink-2"><Lightbulb className="mt-0.5 size-3.5 shrink-0" style={{ color: e.colors.rim }} /><span><span className="font-semibold">Why this works: </span>{p.why}</span></p>}
          </>
        )}
        {note && <p role="status" className="mt-3 rounded-xl bg-amber-50 px-3 py-2 text-[12.5px] text-amber-900 ring-1 ring-amber-200">{note}</p>}

        {canTrack && auto && p.status !== "posted" && !locked && (
          <AutoPost e={e} p={p} auto={auto} isVideo={isVideo && !p.image} slides={frames} set={set} render={async () => {
            if (!assets) return null;
            // Platforms want a JPEG: draw the design's first slide onto white and save it as one.
            const png = await renderPng(kit, assets, p, design, 0);
            const bmp = await createImageBitmap(png);
            const c = document.createElement("canvas");
            c.width = bmp.width; c.height = bmp.height;
            const x = c.getContext("2d")!;
            x.fillStyle = "#fff"; x.fillRect(0, 0, c.width, c.height); x.drawImage(bmp, 0, 0); bmp.close();
            return canvasBlob(c, "image/jpeg", 0.9);
          }} />
        )}
        {canTrack && <Progress e={e} p={p} set={set} />}

        {/* Actions */}
        {!locked && (
          <div className="mt-auto flex flex-wrap items-center gap-1.5 pt-4">
            {isVideo ? (
              <button type="button" onClick={makeVideo} disabled={!!busy || !assets} className="inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-[13px] font-semibold text-white disabled:opacity-60" style={{ background: e.colors.rim }}>
                {busy === "video" ? <Loader2 className="size-4 animate-spin" /> : p.video ? <Download className="size-4" /> : <Film className="size-4" />}{p.video ? "Download video" : "Make video"}
              </button>
            ) : (
              <button type="button" onClick={download} disabled={!!busy || (!assets && !p.image)} className="inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-[13px] font-semibold text-white disabled:opacity-60" style={{ background: e.colors.rim }}>
                {busy === "download" ? <Loader2 className="size-4 animate-spin" /> : <Download className="size-4" />}{frames > 1 ? `Download ${frames} slides` : "Download"}
              </button>
            )}
            <button type="button" onClick={copy} className="inline-flex items-center gap-1.5 rounded-full bg-soft px-3 py-2 text-[13px] font-semibold text-ink hover:bg-black/[.06]">
              {copied ? <Check className="size-4 text-emerald-600" /> : <Copy className="size-4" />}{copied ? "Copied" : "Copy caption"}
            </button>
            {canShare && (
              <button type="button" onClick={share} disabled={!!busy} className="inline-flex items-center gap-1.5 rounded-full bg-soft px-3 py-2 text-[13px] font-semibold text-ink hover:bg-black/[.06]"><Share2 className="size-4" />Share</button>
            )}
            <span className="ms-auto flex items-center gap-1">
              {isVideo && !p.video && <button type="button" onClick={download} disabled={!!busy || !assets} title="Download the cover image" aria-label="Download the cover image" className="flex size-9 items-center justify-center rounded-full text-ink-3 hover:bg-soft hover:text-ink"><Download className="size-4" /></button>}
              <button type="button" onClick={() => setEditing(!editing)} title="Edit the words" aria-label="Edit the words" className="flex size-9 items-center justify-center rounded-full text-ink-3 hover:bg-soft hover:text-ink"><Pencil className="size-4" /></button>
              {canRemix && (
                <span className="relative">
                  <button type="button" onClick={() => setMenu(!menu)} disabled={!!busy} title="Rewrite" aria-label="Rewrite" aria-expanded={menu} className="flex size-9 items-center justify-center rounded-full text-ink-3 hover:bg-soft hover:text-ink">
                    <RefreshCw className={cn("size-4", busy === "remix" && "animate-spin")} />
                  </button>
                  {menu && (
                    <span className="absolute bottom-11 end-0 z-10 w-52 rounded-2xl bg-panel p-1.5 shadow-xl ring-1 ring-line">
                      {REMIXES.map((r) => <button key={r.label} type="button" onClick={() => remix(r.ask)} className="block w-full rounded-xl px-3 py-2 text-start text-[13px] font-medium hover:bg-soft">{r.label}</button>)}
                    </span>
                  )}
                </span>
              )}
              <button type="button" onClick={onRemove} title="Remove" aria-label="Remove" className="flex size-9 items-center justify-center rounded-full text-ink-3 hover:bg-soft hover:text-red-600"><Trash2 className="size-4" /></button>
            </span>
          </div>
        )}
      </div>
    </article>
  );
}

const NUMBERS: { key: keyof PieceResults; label: string }[] = [
  { key: "likes", label: "Likes" }, { key: "comments", label: "Comments" }, { key: "shares", label: "Shares" }, { key: "views", label: "Views" },
];

/** Ready to post, or posted with how it did. */
function Progress({ e, p, set }: { e: Employee; p: SocialPiece; set: (patch: Partial<SocialPiece>) => void }) {
  const r: PieceResults = p.results ?? { likes: 0, comments: 0, shares: 0, views: 0 };
  const pill = "inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[12.5px] font-semibold";
  if (p.status !== "posted") return (
    <div className="mt-3 flex flex-wrap items-center gap-2 rounded-2xl bg-soft/70 p-3">
      <button type="button" onClick={() => set({ status: "posted", postedAt: new Date().toISOString() })} className={cn(pill, "text-white")} style={{ background: e.colors.rim }}><CheckCircle2 className="size-4" />I&apos;ve posted this</button>
      <span className="text-[12px] text-ink-3">Then tell me how it did, and I&apos;ll learn from it.</span>
    </div>
  );
  return (
    <div className="mt-3 rounded-2xl bg-soft/70 p-3">
      <div className="flex flex-wrap items-center gap-2">
        <span className={cn(pill, "bg-violet-50 text-violet-800")}><CheckCircle2 className="size-4" />{p.postedAt ? `Posted ${new Date(p.postedAt).toLocaleDateString(undefined, { day: "numeric", month: "short" })}` : "Posted"}</span>
        <button type="button" onClick={() => set({ status: undefined, postedAt: undefined })} title="Not posted yet" aria-label="Not posted yet" className="ms-auto flex size-8 items-center justify-center rounded-full text-ink-3 hover:bg-soft hover:text-ink"><Undo2 className="size-4" /></button>
      </div>
      <p className="mt-2.5 text-[12px] font-semibold text-ink-2">How did it do? <span className="font-normal text-ink-3">(add these a day or two later)</span></p>
      <div className="mt-1.5 grid grid-cols-4 gap-1.5">
        {NUMBERS.map((n) => (
          <label key={n.key} className="block text-[11px] text-ink-3">{n.label}
            <input type="number" inputMode="numeric" min={0} max={1000000000} value={r[n.key] || ""} placeholder="0"
              onChange={(ev) => set({ results: { ...r, [n.key]: Math.max(0, Math.min(1e9, Math.round(Number(ev.target.value) || 0))) } })}
              className="mt-0.5 w-full rounded-lg border border-line bg-panel px-2 py-1.5 text-[13px] tabular-nums text-ink outline-none focus:border-accent" />
          </label>
        ))}
      </div>
    </div>
  );
}
