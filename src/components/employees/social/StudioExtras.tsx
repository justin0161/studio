"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { Film, ImagePlus, Loader2, Plug, Star, Trash2, Trophy, Wand2 } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { addSocialPhoto, deleteSocialPhoto, setSocialPhotoNote, type SocialPhoto } from "@/app/actions/social";
import { FORMAT_LABEL, LEARN_MIN, MAX_OWNER_PHOTOS, MAX_OWNER_VIDEOS, type Learnings, type ReviewQuote } from "@/lib/employees/social";
import type { Employee } from "@/lib/employees/roster";
import { cn } from "@/lib/utils";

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

/* ------------------------------------------------------------------ your photos and videos */

const VIDEO_TYPES = /^video\/(mp4|quicktime|webm)$/;
const MAX_VIDEO_BYTES = 50 * 1024 * 1024;
const VIDEO_EXT: Record<string, string> = { "video/mp4": "mp4", "video/quicktime": "mov", "video/webm": "webm" };

export function PhotoLibrary({ e, siteId, workspaceId, photos, setPhotos, videos, setVideos, firstIndex, busy, canEdit, mine, onMake, onMakeVideo }: {
  e: Employee; siteId: string; workspaceId: string;
  photos: SocialPhoto[]; setPhotos: (fn: (p: SocialPhoto[]) => SocialPhoto[]) => void;
  videos: SocialPhoto[]; setVideos: (fn: (p: SocialPhoto[]) => SocialPhoto[]) => void;
  /** Where the owner's photos start in the brand kit. */
  firstIndex: number; busy: boolean; canEdit: boolean;
  /** The owner chose to use only their own photos and videos. */
  mine: boolean;
  onMake: (index: number) => void; onMakeVideo: (v: SocialPhoto) => void;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(0);
  const [error, setError] = useState("");

  async function uploadVideo(file: File) {
    if (!VIDEO_TYPES.test(file.type)) return setError("That video couldn't be used. Try an MP4 or MOV from your phone.");
    if (file.size > MAX_VIDEO_BYTES) return setError("That video is over 50 MB. Trim it to under a minute and try again.");
    if (videos.length >= MAX_OWNER_VIDEOS) return setError(`You can keep up to ${MAX_OWNER_VIDEOS} videos. Remove one first.`);
    const path = `${workspaceId}/${siteId}/social/${crypto.randomUUID()}.${VIDEO_EXT[file.type]}`;
    const { error: up } = await createClient().storage.from("social-videos").upload(path, file, { contentType: file.type, cacheControl: "31536000" });
    if (up) return setError("The upload didn't work. Check your connection and try again.");
    const r = await addSocialPhoto(siteId, path, "", "video");
    if (!r.ok) return setError(r.error);
    setVideos((v) => [...v, r.photo]);
  }

  async function uploadPhoto(file: File) {
    if (photos.length >= MAX_OWNER_PHOTOS) return setError(`You can keep up to ${MAX_OWNER_PHOTOS} photos. Remove one first.`);
    let blob: Blob | null = file;
    if (!TYPES.test(file.type) || file.size > MAX_BYTES / 2 || file.type === "image/jpeg") blob = await shrink(file);
    if (!blob && TYPES.test(file.type) && file.size <= MAX_BYTES) blob = file;
    if (!blob || blob.size > MAX_BYTES) return setError("That photo couldn't be used. Try a JPG or PNG under 5 MB.");
    const ext = blob.type.split("/")[1]?.replace("jpeg", "jpg") ?? "jpg";
    const path = `${workspaceId}/${siteId}/social/${crypto.randomUUID()}.${ext}`;
    const { error: up } = await createClient().storage.from("site-assets").upload(path, blob, { contentType: blob.type, cacheControl: "31536000" });
    if (up) return setError("The upload didn't work. Check your connection and try again.");
    const r = await addSocialPhoto(siteId, path, "");
    if (!r.ok) return setError(r.error);
    setPhotos((p) => [...p, r.photo]);
  }

  async function upload(files: FileList | null) {
    if (!files?.length) return;
    setError("");
    for (const file of [...files]) {
      setUploading((n) => n + 1);
      try { await (file.type.startsWith("video/") ? uploadVideo(file) : uploadPhoto(file)); }
      finally { setUploading((n) => n - 1); }
    }
    if (input.current) input.current.value = "";
  }

  async function saveNote(item: SocialPhoto, note: string) {
    const set = item.kind === "video" ? setVideos : setPhotos;
    set((p) => p.map((x) => (x.id === item.id ? { ...x, note } : x)));
    const r = await setSocialPhotoNote(siteId, item.id, note);
    if (!r.ok) setError(r.error);
  }

  async function remove(item: SocialPhoto) {
    const r = await deleteSocialPhoto(siteId, item.id);
    if (!r.ok) return setError(r.error);
    (item.kind === "video" ? setVideos : setPhotos)((p) => p.filter((x) => x.id !== item.id));
  }

  const all = [...photos.map((p, i) => ({ p, i })), ...videos.map((p) => ({ p, i: -1 }))];
  return (
    <div>
      <div className="flex flex-wrap items-center gap-3">
        <p className="min-w-0 flex-1 text-[13.5px] text-ink-3">{mine
          ? "Your posts use only these. Add photos and short videos from your phone and say what's in them: I design every post around them."
          : "Real photos do better than anything. Add photos and short videos from your phone and say what's in them: I'll use them in your posts."}</p>
        {canEdit && (
          <>
            <input ref={input} type="file" accept="image/*,video/mp4,video/quicktime,video/webm" multiple className="sr-only" id="zig-photos" onChange={(ev) => upload(ev.target.files)} />
            <label htmlFor="zig-photos" className={cn("inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-full px-3.5 py-2 text-[13px] font-semibold text-white", uploading && "pointer-events-none opacity-60")} style={{ background: e.colors.rim }}>
              {uploading ? <Loader2 className="size-4 animate-spin" /> : <ImagePlus className="size-4" />}{uploading ? "Uploading…" : "Add photos or videos"}
            </label>
          </>
        )}
      </div>
      {error && <p role="alert" className="mt-3 rounded-xl bg-red-50 px-3 py-2 text-[12.5px] text-red-800 ring-1 ring-red-200">{error}</p>}
      {all.length > 0 && (
        <ul className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {all.map(({ p: ph, i }) => {
            const video = ph.kind === "video";
            return (
              <li key={ph.id} className="overflow-hidden rounded-2xl bg-soft ring-1 ring-line">
                <div className="relative aspect-square">
                  {video
                    ? <video src={`${ph.url}#t=0.5`} muted playsInline preload="metadata" className="size-full object-cover" aria-label={ph.note || "Your video"} />
                    // eslint-disable-next-line @next/next/no-img-element
                    : <img src={ph.url} alt={ph.note || "Your photo"} className="size-full object-cover" loading="lazy" />}
                  {video && <span className="absolute start-1.5 top-1.5 inline-flex items-center gap-1 rounded-full bg-black/60 px-2 py-0.5 text-[11px] font-semibold text-white"><Film className="size-3" />Video</span>}
                  {canEdit && <button type="button" onClick={() => remove(ph)} aria-label={video ? "Remove video" : "Remove photo"} title={video ? "Remove video" : "Remove photo"} className="absolute end-1.5 top-1.5 flex size-8 items-center justify-center rounded-full bg-white/90 text-ink-2 shadow hover:text-red-600"><Trash2 className="size-4" /></button>}
                  <button type="button" onClick={() => (video ? onMakeVideo(ph) : onMake(firstIndex + i))} disabled={busy || !canEdit}
                    className="absolute bottom-1.5 start-1.5 inline-flex items-center gap-1 rounded-full bg-white/95 px-2.5 py-1 text-[11.5px] font-semibold text-ink shadow disabled:opacity-60"><Wand2 className="size-3.5" style={{ color: e.colors.rim }} />Post this</button>
                </div>
                <input defaultValue={ph.note} maxLength={200} disabled={!canEdit} aria-label={video ? "What's in this video?" : "What's in this photo?"} placeholder={video ? "What's in this video?" : "What's in this photo?"}
                  onBlur={(ev) => { const v = ev.target.value.trim(); if (v !== ph.note) saveNote(ph, v); }}
                  className="w-full border-0 border-t border-line bg-panel px-2.5 py-2 text-[12.5px] outline-none focus:bg-soft" />
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ reviews */

export function ReviewPicks({ e, reviews, busy, canEdit, onMake }: { e: Employee; reviews: ReviewQuote[]; busy: boolean; canEdit: boolean; onMake: (index: number) => void }) {
  return (
    <div>
      <p className="text-[13.5px] text-ink-3">I quote happy customers word for word in your posts, with their first name only. You don&apos;t need to do anything.</p>
      {reviews.length === 0 ? (
        <p className="mt-3 rounded-xl bg-soft px-4 py-3 text-[13px] text-ink-3">
          No 4 or 5 star reviews yet. When customers review you on your website and you approve them, I&apos;ll start using them.{" "}
          <Link href="/app/apps/reviews" className="font-semibold text-ink underline-offset-2 hover:underline">Open Reviews</Link>
        </p>
      ) : (
        <ul className="mt-2 divide-y divide-line">
          {reviews.map((r, i) => (
            <li key={`${r.name}-${i}`} className="flex items-start gap-3 py-3">
              <div className="min-w-0 flex-1">
                <p className="flex items-center gap-0.5" aria-label={`${r.rating} stars`}>{Array.from({ length: r.rating }, (_, k) => <Star key={k} className="size-3.5 fill-amber-400 text-amber-400" />)}</p>
                <p className="mt-1 text-[13.5px] text-ink-2">“{r.body}”</p>
                <p className="mt-0.5 text-[12.5px] font-semibold text-ink-3">{r.name || "A customer"}</p>
              </div>
              <button type="button" onClick={() => onMake(i)} disabled={busy || !canEdit}
                className="inline-flex shrink-0 items-center gap-1 rounded-full bg-soft px-3 py-1.5 text-[12.5px] font-semibold text-ink hover:bg-black/[.06] disabled:opacity-60"><Wand2 className="size-3.5" style={{ color: e.colors.rim }} />Post this</button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ what's working */

export function WhatWorks({ e, learn }: { e: Employee; learn: Learnings }) {
  const enough = learn.measured >= LEARN_MIN;
  const top = Math.max(1, ...learn.byFormat.map((x) => x.avg));
  return (
    <div>
      <p className="text-[13.5px] text-ink-3">After you post, add the likes, comments and shares. I learn from them and plan more of what works for you.</p>
      {!enough ? (
        <p className="mt-3 rounded-xl bg-soft px-4 py-3 text-[13px] text-ink-3">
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
    </div>
  );
}

/* ------------------------------------------------------------------ coming soon */

export function AutoComingSoon() {
  return (
    <p className="flex items-start gap-2 px-1 text-[12.5px] leading-snug text-ink-3">
      <Plug className="mt-0.5 size-3.5 shrink-0" />
      <span><span className="font-semibold text-ink-2">Coming soon: </span>posting for you and reading your numbers automatically, once Instagram and Facebook can be connected to Ghozio. Until then, posting takes one tap from your phone.</span>
    </p>
  );
}
