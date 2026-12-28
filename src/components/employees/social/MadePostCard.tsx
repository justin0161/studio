"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Check, ChevronLeft, ChevronRight, Copy, Download, Loader2, PenLine } from "lucide-react";
import type { BrandKit } from "@/lib/employees/social";
import { MADE_STYLES, type MadeFrame, type MadePost, type MadeStyle } from "@/lib/social/maker";
import { PLATFORM_NAMES, PLATFORM_ORDER, SOCIAL_SIZES, isCarousel, ratioLabel, sizeById, sizesFor } from "@/lib/social/sizes";
import { cn } from "@/lib/utils";
import { fileSlug, loadAssets, saveBlob, type Assets } from "./render";
import { drawMade, madePng } from "./made-render";

/** A finished post from Ziggy, right in the chat: switch the look or size, change the words, save it. */
export function MadePostCard({ post, kit }: { post: MadePost; kit: BrandKit | null }) {
  const [style, setStyle] = useState<MadeStyle>(post.style);
  const [sizeId, setSizeId] = useState(post.size);
  const [frames, setFrames] = useState<MadeFrame[]>(post.frames);
  const [assets, setAssets] = useState<Assets | null>(null);
  const [active, setActive] = useState(0);
  const [editing, setEditing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);
  const size = sizeById(sizeId) ?? SOCIAL_SIZES[0];
  const photoCount = kit?.photos.length ?? 0;

  // A single post made into a carousel size keeps its one frame; a carousel shown at a
  // single-image size shows its first slide.
  const shown = isCarousel(size) || frames.length === 1 ? frames : frames.slice(0, 1);

  useEffect(() => {
    if (!kit) return;
    let live = true;
    loadAssets(kit, Array.from({ length: Math.min(photoCount, 12) }, (_, i) => i)).then((a) => { if (live) setAssets(a); });
    return () => { live = false; };
  }, [kit, photoCount]);

  const photoFor = (i: number) => {
    if (!assets || !photoCount) return null;
    const list = assets.photos.filter(Boolean) as HTMLImageElement[];
    return list.length ? list[i % list.length] : null;
  };

  const caption = `${post.caption}${post.hashtags.length ? `\n\n${post.hashtags.join(" ")}` : ""}`;
  const name = fileSlug(`${kit?.name ?? "post"}-${PLATFORM_NAMES[size.platform]}-${size.name}`);

  async function files(): Promise<File[]> {
    if (!kit || !assets) return [];
    const out: File[] = [];
    for (let i = 0; i < shown.length; i++) {
      const blob = await madePng(kit, assets, size, style, shown[i], i, shown.length, photoFor(i));
      out.push(new File([blob], shown.length > 1 ? `${name}-${i + 1}.png` : `${name}.png`, { type: "image/png" }));
    }
    return out;
  }

  async function save() {
    setBusy(true);
    try {
      const fs = await files();
      const nav = navigator as Navigator & { canShare?: (d: ShareData) => boolean };
      const phone = typeof window !== "undefined" && window.matchMedia("(pointer: coarse)").matches;
      if (phone && nav.canShare?.({ files: fs })) {
        await navigator.share({ files: fs }).catch(() => {});
      } else {
        for (const f of fs) { saveBlob(f, f.name); await new Promise((r) => setTimeout(r, 250)); }
      }
    } finally { setBusy(false); }
  }

  async function copy() {
    await navigator.clipboard.writeText(caption).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  }

  const edit = (k: keyof MadeFrame, v: string) => setFrames((fs) => fs.map((f, i) => (i === active ? { ...f, [k]: v } : f)));
  const current = frames[Math.min(active, frames.length - 1)];

  if (!kit) return <p className="text-[13.5px] text-ink-3">Open this on your website&apos;s page to see the design.</p>;

  return (
    <div className="overflow-hidden rounded-[22px] bg-panel ring-1 ring-line shadow-[0_1px_2px_rgba(12,14,20,.04),0_12px_32px_-20px_rgba(12,14,20,.25)]">
      {/* What it is and where it goes */}
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2 border-b border-line px-4 py-3">
        <div className="min-w-0 flex-1">
          <p className="truncate text-[14px] font-semibold">{PLATFORM_NAMES[size.platform]} · {size.name}</p>
          <p className="text-[12px] tabular-nums text-ink-3">{size.w} × {size.h} px · {ratioLabel(size.w, size.h)}{shown.length > 1 ? ` · ${shown.length} slides` : ""}</p>
        </div>
        <label className="relative">
          <span className="sr-only">Size</span>
          <select value={sizeId} onChange={(e) => { setSizeId(e.target.value); setActive(0); }}
            className="h-9 max-w-[220px] appearance-none rounded-xl bg-soft pe-8 ps-3 text-[13px] font-medium text-ink ring-1 ring-inset ring-line outline-none focus:ring-2 focus:ring-ink">
            {PLATFORM_ORDER.map((p) => (
              <optgroup key={p} label={PLATFORM_NAMES[p]}>
                {sizesFor(p).map((s) => <option key={s.id} value={s.id}>{`${s.name} · ${s.w}×${s.h}`}</option>)}
              </optgroup>
            ))}
          </select>
          <ChevronRight className="pointer-events-none absolute end-2.5 top-1/2 size-3.5 -translate-y-1/2 rotate-90 text-ink-3" />
        </label>
      </div>

      {/* The design */}
      <div className="bg-[color-mix(in_oklab,var(--soft)_70%,var(--panel))] px-4 py-5">
        <div className="flex snap-x snap-mandatory gap-3 overflow-x-auto pb-1 [scrollbar-width:thin]">
          {shown.map((f, i) => (
            <button key={i} type="button" onClick={() => setActive(i)} aria-label={`Slide ${i + 1}`}
              className={cn("relative shrink-0 snap-start overflow-hidden rounded-[10px] transition",
                shown.length > 1 && i === active ? "ring-2 ring-ink ring-offset-2 ring-offset-transparent" : "ring-1 ring-black/5",
                shown.length === 1 && "mx-auto cursor-default")}>
              <Frame kit={kit} assets={assets} size={size} style={style} frame={f} i={i} total={shown.length} photo={photoFor(i)} single={shown.length === 1} />
            </button>
          ))}
        </div>
        {size.note && <p className="mt-3 text-[12px] leading-relaxed text-ink-3">{size.note}</p>}
      </div>

      {/* Look */}
      <div className="flex flex-wrap items-center gap-2 border-t border-line px-4 py-3">
        <span className="me-1 text-[12.5px] font-medium text-ink-3">Look</span>
        {MADE_STYLES.map((s) => (
          <button key={s.id} type="button" onClick={() => setStyle(s.id)} aria-pressed={style === s.id}
            className={cn("inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-[12.5px] font-semibold ring-1 ring-inset transition",
              style === s.id ? "bg-ink text-on-ink ring-ink" : "bg-panel text-ink-2 ring-line hover:text-ink")}>
            <StyleDot style={s.id} kit={kit} />{s.label}
          </button>
        ))}
        {style === "photo" && !photoCount && <span className="text-[12px] text-ink-3">Add photos to your website or Media suite to use this look.</span>}
      </div>

      {/* Words */}
      {editing && current && (
        <div className="grid gap-2.5 border-t border-line px-4 py-4 sm:grid-cols-2">
          {shown.length > 1 && (
            <div className="flex items-center gap-2 sm:col-span-2">
              <button type="button" onClick={() => setActive((a) => Math.max(0, a - 1))} disabled={active === 0} aria-label="Previous slide" className="grid size-7 place-items-center rounded-lg bg-soft disabled:opacity-40"><ChevronLeft className="size-4" /></button>
              <p className="text-[12.5px] font-semibold">Slide {active + 1} of {shown.length}</p>
              <button type="button" onClick={() => setActive((a) => Math.min(shown.length - 1, a + 1))} disabled={active >= shown.length - 1} aria-label="Next slide" className="grid size-7 place-items-center rounded-lg bg-soft disabled:opacity-40"><ChevronRight className="size-4" /></button>
            </div>
          )}
          <Field label="Small line on top" value={current.eyebrow} onChange={(v) => edit("eyebrow", v)} max={60} />
          <Field label="Button" value={current.cta} onChange={(v) => edit("cta", v)} max={36} />
          <Field label="Headline" value={current.headline} onChange={(v) => edit("headline", v)} max={110} wide area />
          <Field label="More words" value={current.body} onChange={(v) => edit("body", v)} max={200} wide area />
        </div>
      )}

      {/* Save */}
      <div className="flex flex-wrap items-center gap-2 border-t border-line px-4 py-3">
        <button type="button" onClick={save} disabled={busy || !assets}
          className="inline-flex h-10 items-center gap-2 rounded-xl bg-ink px-4 text-[13.5px] font-semibold text-on-ink transition hover:bg-ink-hover disabled:opacity-50">
          {busy ? <Loader2 className="size-4 animate-spin" /> : <Download className="size-4" />}
          {shown.length > 1 ? `Save all ${shown.length} slides` : "Save image"}
        </button>
        <button type="button" onClick={() => setEditing((e) => !e)} aria-expanded={editing}
          className="inline-flex h-10 items-center gap-2 rounded-xl px-3.5 text-[13.5px] font-semibold ring-1 ring-inset ring-line transition hover:bg-soft">
          <PenLine className="size-4" />{editing ? "Done editing" : "Edit words"}
        </button>
        {post.blanks > 0 && !editing && <span className="text-[12.5px] text-ink-3">{`${post.blanks} slide${post.blanks === 1 ? "" : "s"} need your own words.`}</span>}
      </div>

      {/* Caption */}
      {post.caption && (
        <div className="border-t border-line px-4 py-3.5">
          <div className="flex items-center justify-between gap-2">
            <p className="text-[12.5px] font-semibold text-ink-3">Caption</p>
            <button type="button" onClick={copy} className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-[12.5px] font-semibold text-ink-2 transition hover:bg-soft hover:text-ink">
              {copied ? <Check className="size-3.5" /> : <Copy className="size-3.5" />}{copied ? "Copied" : "Copy"}
            </button>
          </div>
          <p className="mt-1.5 whitespace-pre-line text-[13.5px] leading-relaxed text-ink-2">{caption}</p>
        </div>
      )}
    </div>
  );
}

function Frame({ kit, assets, size, style, frame, i, total, photo, single }: {
  kit: BrandKit; assets: Assets | null; size: ReturnType<typeof sizeById> & object; style: MadeStyle; frame: MadeFrame; i: number; total: number; photo: HTMLImageElement | null; single: boolean;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = ref.current;
    if (!c || !assets) return;
    c.width = size.w; c.height = size.h;
    drawMade(c.getContext("2d")!, kit, assets, size, style, frame, i, total, photo);
  }, [kit, assets, size, style, frame, i, total, photo]);
  // Fit the preview on screen: tall designs by height, wide ones by width.
  const box = useMemo(() => {
    const maxH = single ? 440 : 300, maxW = single ? 560 : 300;
    const s = Math.min(maxH / size.h, maxW / size.w);
    return { width: Math.round(size.w * s), height: Math.round(size.h * s) };
  }, [size, single]);
  return (
    <span className="relative block bg-soft" style={box}>
      {!assets && <span className="absolute inset-0 grid place-items-center"><Loader2 className="size-5 animate-spin text-ink-3" /></span>}
      <canvas ref={ref} className="block size-full" />
      {size.kind === "profile" && <span aria-hidden className="pointer-events-none absolute inset-0 rounded-full ring-[999px] ring-black/25" />}
    </span>
  );
}

function StyleDot({ style, kit }: { style: MadeStyle; kit: BrandKit }) {
  const bg = style === "brand" ? kit.primary : style === "bold" ? "#0f0f13" : style === "clean" ? "#fafaf8" : "linear-gradient(135deg,#c9b8a6,#6b5a4c)";
  return <span aria-hidden className="size-3 rounded-full ring-1 ring-inset ring-black/10" style={{ background: bg }} />;
}

function Field({ label, value, onChange, max, wide, area }: { label: string; value: string; onChange: (v: string) => void; max: number; wide?: boolean; area?: boolean }) {
  const cls = "w-full rounded-xl bg-soft px-3 py-2 text-[13.5px] ring-1 ring-inset ring-line outline-none transition focus:bg-panel focus:ring-2 focus:ring-ink";
  return (
    <label className={cn("block", wide && "sm:col-span-2")}>
      <span className="mb-1 block text-[12px] font-medium text-ink-3">{label}</span>
      {area ? <textarea value={value} maxLength={max} rows={2} onChange={(e) => onChange(e.target.value)} className={cn(cls, "resize-none")} />
        : <input value={value} maxLength={max} onChange={(e) => onChange(e.target.value)} className={cn(cls, "h-10")} />}
    </label>
  );
}
