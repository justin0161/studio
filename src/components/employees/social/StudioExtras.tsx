"use client";

import { useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { ArrowRight, BarChart3, Camera, Check, CheckCircle2, Copy, ImagePlus, Loader2, Plug, Quote, Send, Star, Trash2, Trophy } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { addSocialPhoto, deleteSocialPhoto, setSocialPhotoNote, type SocialPhoto } from "@/app/actions/social";
import { FORMAT_LABEL, LEARN_MIN, MAX_OWNER_PHOTOS, fullCaption, type Learnings, type ReviewQuote, type SocialPiece } from "@/lib/employees/social";
import type { Employee } from "@/lib/employees/roster";
import { cn } from "@/lib/utils";

function Box({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn("rounded-[22px] bg-panel shadow-card ring-1 ring-line", className)}>{children}</div>;
}

function Head({ e, icon, title, text, children }: { e: Employee; icon: ReactNode; title: string; text: string; children?: ReactNode }) {
  return (
    <div className="flex items-start gap-3">
      <span className="flex size-10 shrink-0 items-center justify-center rounded-xl" style={{ background: e.colors.soft, color: e.colors.face }}>{icon}</span>
      <div className="min-w-0 flex-1">
        <h2 className="text-[16px] font-semibold">{title}</h2>
        <p className="text-[13.5px] text-ink-3">{text}</p>
      </div>
      {children}
    </div>
  );
}

const TYPES = /^image\/(png|jpeg|webp|gif|avif)$/;
const MAX_BYTES = 5 * 1024 * 1024;

/** Phone photos are often huge: shrink to at most 2000px as a JPEG before uploading. */
async function shrink(file: File): Promise<Blob | null> {
  try {
    const bmp = await createImageBitmap(file);
    const k = Math.min(1, 2000 / Math.max(bmp.width, bmp.height));
    const c = document.createElement("canvas");
    c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
    c.getContext("2d")!.drawImage(bmp, 0, 0, c.width, c.height);
    bmp.close();
    return await new Promise((r) => c.toBlob((b) => r(b), "image/jpeg", 0.86));
  } catch { return null; }
}

/* ------------------------------------------------------------------ your photos */

export function PhotoLibrary({ e, siteId, workspaceId, photos, setPhotos, firstIndex, busy, canEdit, onMake }: {
  e: Employee; siteId: string; workspaceId: string; photos: SocialPhoto[]; setPhotos: (fn: (p: SocialPhoto[]) => SocialPhoto[]) => void;
  /** Where the owner's photos start in the brand kit. */
  firstIndex: number; busy: boolean; canEdit: boolean; onMake: (index: number) => void;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(0);
  const [error, setError] = useState("");

  async function upload(files: FileList | null) {
    if (!files?.length) return;
    setError("");
    const list = [...files].slice(0, Math.max(0, MAX_OWNER_PHOTOS - photos.length));
    if (!list.length) return setError(`You can keep up to ${MAX_OWNER_PHOTOS} photos. Remove one first.`);
    const supabase = createClient();
    for (const file of list) {
      setUploading((n) => n + 1);
      try {
        let blob: Blob | null = file;
        if (!TYPES.test(file.type) || file.size > MAX_BYTES / 2 || file.type === "image/jpeg") blob = await shrink(file);
        if (!blob && TYPES.test(file.type) && file.size <= MAX_BYTES) blob = file;
        if (!blob || blob.size > MAX_BYTES) { setError("That photo couldn't be used. Try a JPG or PNG under 5 MB."); continue; }
        const ext = blob.type.split("/")[1]?.replace("jpeg", "jpg") ?? "jpg";
        const path = `${workspaceId}/${siteId}/social/${crypto.randomUUID()}.${ext}`;
        const { error: up } = await supabase.storage.from("site-assets").upload(path, blob, { contentType: blob.type, cacheControl: "31536000" });
        if (up) { setError("The upload didn't work. Check your connection and try again."); continue; }
        const r = await addSocialPhoto(siteId, path, "");
        if (!r.ok) { setError(r.error); continue; }
        setPhotos((p) => [...p, r.photo]);
      } finally { setUploading((n) => n - 1); }
    }
    if (input.current) input.current.value = "";
  }

  async function saveNote(id: string, note: string) {
    const r = await setSocialPhotoNote(siteId, id, note);
    if (!r.ok) setError(r.error);
  }

  async function remove(id: string) {
    const r = await deleteSocialPhoto(siteId, id);
    if (!r.ok) return setError(r.error);
    setPhotos((p) => p.filter((x) => x.id !== id));
  }

  return (
    <Box className="p-5">
      <Head e={e} icon={<Camera className="size-5" />} title="Your photos" text="Add photos from your phone and say what's in them. I'll turn any of them into a post in your brand.">
        {canEdit && (
          <>
            <input ref={input} type="file" accept="image/*" multiple className="sr-only" id="zig-photos" onChange={(ev) => upload(ev.target.files)} />
            <label htmlFor="zig-photos" className={cn("inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-full px-3.5 py-2 text-[13px] font-semibold text-white", uploading && "pointer-events-none opacity-60")} style={{ background: e.colors.rim }}>
              {uploading ? <Loader2 className="size-4 animate-spin" /> : <ImagePlus className="size-4" />}{uploading ? "Uploading…" : "Add photos"}
            </label>
          </>
        )}
      </Head>
      {error && <p role="alert" className="mt-3 rounded-xl bg-red-50 px-3 py-2 text-[12.5px] text-red-800 ring-1 ring-red-200">{error}</p>}
      {photos.length === 0 ? (
        <p className="mt-4 rounded-xl bg-soft px-4 py-3 text-[13px] text-ink-3">Snap something real: today&apos;s work, a happy moment, a before and after. On your phone, “Add photos” opens your camera roll.</p>
      ) : (
        <ul className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {photos.map((ph, i) => (
            <li key={ph.id} className="overflow-hidden rounded-2xl bg-soft ring-1 ring-line">
              <div className="relative aspect-square">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={ph.url} alt={ph.note || "Your photo"} className="size-full object-cover" loading="lazy" />
                {canEdit && <button type="button" onClick={() => remove(ph.id)} aria-label="Remove photo" title="Remove photo" className="absolute end-1.5 top-1.5 flex size-8 items-center justify-center rounded-full bg-white/90 text-ink-2 shadow hover:text-red-600"><Trash2 className="size-4" /></button>}
              </div>
              <div className="space-y-1.5 p-2">
                <input defaultValue={ph.note} maxLength={200} disabled={!canEdit} aria-label="What's in this photo?" placeholder="What's in this photo?"
                  onBlur={(ev) => { const v = ev.target.value.trim(); if (v !== ph.note) { setPhotos((p) => p.map((x) => (x.id === ph.id ? { ...x, note: v } : x))); saveNote(ph.id, v); } }}
                  className="w-full rounded-lg border border-line bg-panel px-2 py-1.5 text-[12.5px] outline-none focus:border-accent" />
                <button type="button" onClick={() => onMake(firstIndex + i)} disabled={busy || !canEdit}
                  className="inline-flex w-full items-center justify-center gap-1 rounded-full px-2 py-1.5 text-[12px] font-semibold text-white disabled:opacity-60" style={{ background: e.colors.rim }}>Make a post<ArrowRight className="size-3.5" /></button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </Box>
  );
}

/* ------------------------------------------------------------------ reviews */

export function ReviewPicks({ e, reviews, busy, canEdit, onMake }: { e: Employee; reviews: ReviewQuote[]; busy: boolean; canEdit: boolean; onMake: (index: number) => void }) {
  return (
    <Box className="p-5">
      <Head e={e} icon={<Quote className="size-5" />} title="From your reviews" text="Real words from happy customers make the best posts. I quote them exactly, with their first name only." />
      {reviews.length === 0 ? (
        <p className="mt-4 rounded-xl bg-soft px-4 py-3 text-[13px] text-ink-3">
          No 4 or 5 star reviews to share yet. When customers leave reviews on your website and you approve them, they&apos;ll show up here.{" "}
          <Link href="/app/apps/reviews" className="font-semibold text-ink underline-offset-2 hover:underline">Open Reviews</Link>
        </p>
      ) : (
        <ul className="mt-3 divide-y divide-line">
          {reviews.map((r, i) => (
            <li key={`${r.name}-${i}`} className="flex items-start gap-3 py-3">
              <div className="min-w-0 flex-1">
                <p className="flex items-center gap-0.5" aria-label={`${r.rating} stars`}>{Array.from({ length: r.rating }, (_, k) => <Star key={k} className="size-3.5 fill-amber-400 text-amber-400" />)}</p>
                <p className="mt-1 text-[13.5px] text-ink-2">“{r.body}”</p>
                <p className="mt-0.5 text-[12.5px] font-semibold text-ink-3">{r.name || "A customer"}</p>
              </div>
              <button type="button" onClick={() => onMake(i)} disabled={busy || !canEdit}
                className="inline-flex shrink-0 items-center gap-1 rounded-full px-3 py-1.5 text-[12.5px] font-semibold text-white disabled:opacity-60" style={{ background: e.colors.rim }}>Make a post<ArrowRight className="size-3.5" /></button>
            </li>
          ))}
        </ul>
      )}
    </Box>
  );
}

/* ------------------------------------------------------------------ ready to post */

export function ReadyQueue({ e, pieces, label, onPosted, onShow }: {
  e: Employee; pieces: SocialPiece[]; label: (p: SocialPiece) => string; onPosted: (p: SocialPiece) => void; onShow: (p: SocialPiece) => void;
}) {
  const [copied, setCopied] = useState("");
  if (!pieces.length) return null;
  async function copy(p: SocialPiece) {
    try { await navigator.clipboard.writeText(fullCaption(p)); setCopied(p.id); setTimeout(() => setCopied(""), 1800); } catch { /* the card has its own copy button */ }
  }
  return (
    <Box className="mb-4 p-5">
      <Head e={e} icon={<Send className="size-5" />} title={`Ready to post (${pieces.length})`} text="You approved these. Download each one, copy the caption, post it in the app, then mark it as posted." />
      <ul className="mt-3 divide-y divide-line">
        {pieces.map((p) => (
          <li key={p.id} className="flex flex-wrap items-center gap-2 py-2.5">
            <button type="button" onClick={() => onShow(p)} className="min-w-0 flex-1 text-start">
              <span className="block truncate text-[14px] font-semibold hover:underline">{p.headline}</span>
              <span className="block text-[12.5px] text-ink-3">{`${label(p)} · ${FORMAT_LABEL[p.format]}`}</span>
            </button>
            <button type="button" onClick={() => copy(p)} className="inline-flex items-center gap-1.5 rounded-full bg-soft px-3 py-1.5 text-[12.5px] font-semibold hover:bg-black/[.06]">
              {copied === p.id ? <Check className="size-3.5 text-emerald-600" /> : <Copy className="size-3.5" />}{copied === p.id ? "Copied" : "Copy caption"}
            </button>
            <button type="button" onClick={() => onPosted(p)} className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[12.5px] font-semibold text-white" style={{ background: e.colors.rim }}>
              <CheckCircle2 className="size-3.5" />Mark as posted
            </button>
          </li>
        ))}
      </ul>
    </Box>
  );
}

/* ------------------------------------------------------------------ what's working */

export function WhatWorks({ e, learn }: { e: Employee; learn: Learnings }) {
  const enough = learn.measured >= LEARN_MIN;
  const top = Math.max(1, ...learn.byFormat.map((x) => x.avg));
  return (
    <Box className="p-5">
      <Head e={e} icon={<BarChart3 className="size-5" />} title="What's working" text="After you post, add the likes, comments and shares. I learn from them and plan more of what works for you." />
      {!enough ? (
        <p className="mt-4 rounded-xl bg-soft px-4 py-3 text-[13px] text-ink-3">
          {learn.posted === 0
            ? `Mark a post as posted, then add its numbers a day or two later. After ${LEARN_MIN} posts, I'll show you what works best.`
            : `Results added for ${learn.measured} of ${learn.posted} posted. Add numbers for ${LEARN_MIN - learn.measured} more and I'll show you what works best.`}
        </p>
      ) : (
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <div>
            <p className="text-[12.5px] font-semibold uppercase tracking-[0.08em] text-ink-3">By format</p>
            <ul className="mt-2 space-y-2">
              {learn.byFormat.map((x) => (
                <li key={x.format}>
                  <div className="flex justify-between text-[13px]"><span className="font-semibold">{FORMAT_LABEL[x.format]}</span><span className="tabular-nums text-ink-3">{`${x.avg} avg · ${x.n === 1 ? "1 post" : `${x.n} posts`}`}</span></div>
                  <div className="mt-1 h-2 overflow-hidden rounded-full bg-soft"><div className="h-full rounded-full" style={{ width: `${(x.avg / top) * 100}%`, background: e.colors.rim }} /></div>
                </li>
              ))}
            </ul>
            <p className="mt-2 text-[11.5px] text-ink-3">Score: likes, plus comments counted twice and shares three times.</p>
          </div>
          <div>
            <p className="text-[12.5px] font-semibold uppercase tracking-[0.08em] text-ink-3">Your best posts</p>
            <ul className="mt-2 space-y-2">
              {learn.best.map((b, i) => (
                <li key={`${b.idea}-${i}`} className="flex items-start gap-2 text-[13px]">
                  <Trophy className="mt-0.5 size-4 shrink-0" style={{ color: i === 0 ? "#d4a017" : e.colors.rim }} />
                  <span className="min-w-0"><span className="font-semibold">{b.idea}</span><span className="text-ink-3">{` · ${FORMAT_LABEL[b.format]} · score ${b.score}`}</span></span>
                </li>
              ))}
            </ul>
            <p className="mt-2 text-[12px] text-ink-3">I use this when I plan your next week.</p>
          </div>
        </div>
      )}
    </Box>
  );
}

/* ------------------------------------------------------------------ coming soon */

export function AutoComingSoon() {
  return (
    <Box className="flex items-start gap-3 p-5">
      <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-soft text-ink-3"><Plug className="size-5" /></span>
      <div className="min-w-0 flex-1">
        <p className="flex flex-wrap items-center gap-2 text-[15px] font-semibold">Posting for you and reading your numbers automatically <span className="rounded-full bg-soft px-2 py-0.5 text-[11px] font-semibold text-ink-3">Coming soon</span></p>
        <p className="mt-0.5 text-[13.5px] text-ink-3">This needs your Instagram and Facebook accounts connected to Ghozio, which isn&apos;t available yet. Until then, you post with one tap from your phone and add the numbers yourself.</p>
      </div>
    </Box>
  );
}
