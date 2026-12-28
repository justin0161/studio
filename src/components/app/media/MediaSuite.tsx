"use client";

import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  Check, Copy, Download, Film, Heart, Loader2, Plus, Search, Send, Trash2, Undo2, UploadCloud, X,
} from "lucide-react";
import { deleteSocialMedia, updateSocialMedia } from "@/app/actions/social";
import { placeMediaOnSite, undoMediaOnSite } from "@/app/actions/media";
import { bytesText, cleanMediaTags, durationText, popularTags, SHAPE_LABEL, shapeOf, shownMedia, type LibraryFilter, type SocialPhoto } from "@/lib/social/library";
import { MEDIA_SPOTS, type MediaSpot } from "@/lib/site/media-place";
import { isPhotoFile, isVideoFile, uploadToLibrary } from "@/lib/social/upload";
import { EmployeeAvatar } from "@/components/employees/EmployeeAvatar";
import { PhotoStackGlyph, SpotGlyph } from "@/components/app/Glyphs";
import { cn } from "@/lib/utils";

type Props = {
  items: SocialPhoto[]; siteId: string; workspaceId: string; siteName: string;
  canEdit: boolean; external: boolean; limits: { photos: number; videos: number };
};

const FILTERS: { id: LibraryFilter; label: string }[] = [
  { id: "all", label: "All" }, { id: "photos", label: "Photos" }, { id: "videos", label: "Videos" }, { id: "favourites", label: "Favourites" },
];
/** Things to ask Maxxe about the chosen photo, ready to send. */
const ASKS: { label: string; text: string }[] = [
  { label: "Banner", text: "Use this photo from my Media suite as my banner photo" },
  { label: "Gallery", text: "Add this photo from my Media suite to my gallery" },
  { label: "About", text: "Use this photo from my Media suite as my about photo" },
];

export function MediaSuite(props: Props) {
  const router = useRouter();
  const [items, setItems] = useState(props.items);
  const [filter, setFilter] = useState<LibraryFilter>("all");
  const [q, setQ] = useState("");
  const [openId, setOpenId] = useState<string | null>(null);
  const [uploads, setUploads] = useState<{ name: string; done: boolean }[]>([]);
  const [drag, setDrag] = useState(false);
  const [error, setError] = useState("");
  const [toast, setToast] = useState<{ text: string; undo?: string } | null>(null);
  const [busy, start] = useTransition();
  const file = useRef<HTMLInputElement>(null);

  const shown = useMemo(() => shownMedia(items, { filter, q, sort: "newest" }), [items, filter, q]);
  const open = items.find((x) => x.id === openId) ?? null;
  const used = { photos: items.filter((x) => x.kind === "photo" && x.source !== "design").length, videos: items.filter((x) => x.kind === "video").length };
  const tags = useMemo(() => popularTags(items, 8), [items]);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), toast.undo ? 9000 : 4000);
    return () => clearTimeout(t);
  }, [toast]);

  // Several files at once, one after another, newest first in the grid as each one lands.
  async function upload(list: FileList | File[]) {
    if (!props.canEdit) return;
    setError("");
    const files = [...list].filter((f) => isPhotoFile(f) || isVideoFile(f));
    if (!files.length) { setError("Choose photos (JPG, PNG, WebP) or videos (MP4, MOV)."); return; }
    setUploads(files.map((f) => ({ name: f.name, done: false })));
    for (const [i, f] of files.entries()) {
      try {
        const item = await uploadToLibrary(f, { siteId: props.siteId, workspaceId: props.workspaceId, note: f.name.replace(/\.[a-z0-9]+$/i, "").replace(/[-_]+/g, " ").slice(0, 120) });
        setItems((xs) => [item, ...xs]);
      } catch (e) {
        setError(e instanceof Error ? e.message : "That upload didn't work. Try again.");
      }
      setUploads((u) => u.map((x, k) => (k === i ? { ...x, done: true } : x)));
    }
    setTimeout(() => setUploads([]), 1200);
  }

  const patch = (id: string, p: { note?: string; tags?: string[]; favourite?: boolean }) => {
    setItems((xs) => xs.map((x) => (x.id === id ? { ...x, ...p } : x)));
    start(async () => { const r = await updateSocialMedia(props.siteId, id, p); if (!r.ok) setError(r.error); });
  };
  const remove = (id: string) => {
    if (!confirm("Remove this from your Media suite? If it's on your website, it stays there.")) return;
    setOpenId(null);
    setItems((xs) => xs.filter((x) => x.id !== id));
    start(async () => { const r = await deleteSocialMedia(props.siteId, [id]); if (!r.ok) setError(r.error); });
  };
  const place = (id: string, spot: MediaSpot) => start(async () => {
    setError("");
    const r = await placeMediaOnSite(props.siteId, id, spot);
    if (!r.ok) { setError(r.error); return; }
    setToast({ text: `${r.change}. It's saved as a draft until you publish.`, undo: r.undo });
  });
  const undo = (v: string) => start(async () => {
    const r = await undoMediaOnSite(props.siteId, v);
    setToast(r.ok ? { text: "Put back how it was." } : null);
    if (!r.ok) setError(r.error);
  });
  const ask = (item: SocialPhoto, text: string) => router.push(`/app?ask=${encodeURIComponent(`${text}: ${item.url}`)}`);

  return (
    <div className="animate-fade-up"
      onDragOver={(e) => { if (props.canEdit && e.dataTransfer.types.includes("Files")) { e.preventDefault(); setDrag(true); } }}
      onDragLeave={(e) => { if (e.currentTarget === e.target) setDrag(false); }}
      onDrop={(e) => { e.preventDefault(); setDrag(false); if (e.dataTransfer.files.length) upload(e.dataTransfer.files); }}>

      {/* Title, what fits, and the big upload button */}
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="group flex items-center gap-4">
          <span className="group"><PhotoStackGlyph size={58} /></span>
          <div>
            <h1 className="text-[1.6rem] font-bold leading-tight tracking-[-0.03em] sm:text-[1.9rem]">Media suite</h1>
            <p className="mt-0.5 text-[14px] text-ink-3 sm:text-[15px]">{`Every photo and video for ${props.siteName}. Put them on your website, or ask Maxxe to.`}</p>
          </div>
        </div>
        {props.canEdit && (
          <button type="button" onClick={() => file.current?.click()} className="inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-xl bg-ink px-5 text-[14px] font-semibold text-on-ink shadow-card transition hover:bg-ink-hover active:scale-[.98]">
            <UploadCloud className="size-[18px]" />Upload
          </button>
        )}
        <input ref={file} type="file" multiple accept="image/png,image/jpeg,image/webp,image/gif,image/avif,image/heic,video/mp4,video/quicktime,video/webm" className="hidden"
          onChange={(e) => { if (e.target.files?.length) upload(e.target.files); e.target.value = ""; }} />
      </header>

      {/* Filters and search */}
      <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center">
        <div role="tablist" aria-label="Show" className="flex w-fit gap-0.5 rounded-xl bg-soft p-1">
          {FILTERS.map((f) => (
            <button key={f.id} role="tab" aria-selected={filter === f.id} type="button" onClick={() => setFilter(f.id)}
              className={cn("h-8 rounded-lg px-3 text-[13px] font-medium transition", filter === f.id ? "bg-panel text-ink shadow-card" : "text-ink-3 hover:text-ink")}>{f.label}</button>
          ))}
        </div>
        <label className="flex h-10 min-w-0 flex-1 items-center gap-2 rounded-xl bg-panel px-3 shadow-card ring-1 ring-line focus-within:ring-accent/40 sm:max-w-sm">
          <Search className="size-4 shrink-0 text-ink-3" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search by description or tag" aria-label="Search your media" className="min-w-0 flex-1 bg-transparent text-[14px] outline-none placeholder:text-ink-3" />
          {q && <button type="button" onClick={() => setQ("")} aria-label="Clear search" className="text-ink-3 hover:text-ink"><X className="size-4" /></button>}
        </label>
        <div className="flex gap-4 sm:ms-auto">
          <Meter label="Photos" used={used.photos} max={props.limits.photos} />
          <Meter label="Videos" used={used.videos} max={props.limits.videos} />
        </div>
      </div>
      {tags.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-1.5">
          {tags.map((t) => (
            <button key={t} type="button" onClick={() => setQ(q === t ? "" : t)} className={cn("rounded-full px-2.5 py-1 text-[12px] font-medium ring-1 ring-inset transition", q === t ? "bg-accent text-white ring-accent" : "bg-panel text-ink-2 ring-line hover:ring-accent/40")}>{`#${t}`}</button>
          ))}
        </div>
      )}

      {error && <p role="alert" className="mt-4 rounded-xl bg-bad/10 px-3.5 py-2.5 text-[13.5px] text-bad">{error}</p>}
      {uploads.length > 0 && (
        <div className="mt-4 flex items-center gap-3 rounded-xl bg-accent-soft px-4 py-3 text-[13.5px] font-medium text-accent">
          <Loader2 className={cn("size-4", uploads.some((u) => !u.done) && "animate-spin")} />
          {uploads.every((u) => u.done) ? "All uploaded" : `Uploading ${uploads.filter((u) => u.done).length + 1} of ${uploads.length}…`}
          <span className="ms-auto h-1.5 w-32 overflow-hidden rounded-full bg-accent/15"><span className="block h-full rounded-full bg-accent transition-all" style={{ width: `${(uploads.filter((u) => u.done).length / uploads.length) * 100}%` }} /></span>
        </div>
      )}

      <div className={cn("mt-5 grid gap-5", open && "lg:grid-cols-[minmax(0,1fr)_360px]")}>
        {/* The grid */}
        <section aria-label="Your media" className="min-w-0">
          {!items.length ? (
            <button type="button" disabled={!props.canEdit} onClick={() => file.current?.click()}
              className={cn("group flex w-full flex-col items-center rounded-[28px] border-2 border-dashed px-6 py-16 text-center transition", drag ? "border-accent bg-accent-soft/50" : "border-line bg-panel/60 hover:border-accent/50")}>
              <span className="relative"><PhotoStackGlyph size={112} /><span className="absolute -bottom-1 -end-1 z-20 grid size-9 place-items-center rounded-full bg-ink text-on-ink shadow-lg ring-4 ring-panel transition duration-300 group-hover:-translate-y-1 group-hover:bg-accent group-hover:text-white"><UploadCloud className="size-4" /></span></span>
              <span className="mt-6 text-[17px] font-bold tracking-[-0.02em]">Drop your photos and videos here</span>
              <span className="mt-1.5 max-w-sm text-[14px] leading-relaxed text-ink-3">Your shop, your team, your work, your logo. Keep them all here and Maxxe can use any of them on your website.</span>
              <span className="mt-5 inline-flex h-10 items-center gap-1.5 rounded-xl bg-ink px-4 text-[13.5px] font-semibold text-on-ink"><Plus className="size-4" />Choose files</span>
            </button>
          ) : !shown.length ? (
            <p className="rounded-2xl bg-panel px-6 py-12 text-center text-[14px] text-ink-3 shadow-card ring-1 ring-line">Nothing matches. Try another word, or show everything.</p>
          ) : (
            <ul className={cn("grid grid-cols-2 gap-3 sm:grid-cols-3", open ? "xl:grid-cols-4" : "lg:grid-cols-4 xl:grid-cols-5")}>
              {props.canEdit && (
                <li>
                  <button type="button" onClick={() => file.current?.click()} className={cn("group flex aspect-square w-full flex-col items-center justify-center gap-2.5 rounded-2xl border-2 border-dashed text-[13px] font-semibold text-ink-3 transition hover:border-accent/50 hover:text-accent", drag ? "border-accent bg-accent-soft/50 text-accent" : "border-line")}>
                    <span className="grid size-10 place-items-center rounded-full bg-ink text-on-ink transition duration-300 group-hover:rotate-90 group-hover:bg-accent group-hover:text-white"><Plus className="size-5" /></span>{drag ? "Drop to upload" : "Add more"}
                  </button>
                </li>
              )}
              {shown.map((x) => (
                <li key={x.id}>
                  <button type="button" onClick={() => setOpenId(openId === x.id ? null : x.id)} aria-label={x.note || (x.kind === "video" ? "Video" : "Photo")}
                    className={cn("group relative block aspect-square w-full overflow-hidden rounded-2xl bg-soft shadow-card ring-1 transition duration-300 hover:-translate-y-0.5 hover:shadow-lift", openId === x.id ? "ring-2 ring-accent" : "ring-line")}>
                    {x.kind === "video"
                      ? <video src={`${x.url}#t=0.5`} muted playsInline preload="metadata" className="size-full object-cover" />
                      // eslint-disable-next-line @next/next/no-img-element -- the owner's own upload
                      : <img src={x.url} alt="" loading="lazy" className="size-full object-cover transition duration-500 group-hover:scale-[1.04]" />}
                    <span className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-black/55 to-transparent opacity-0 transition group-hover:opacity-100" />
                    {x.note && <span className="pointer-events-none absolute inset-x-2.5 bottom-2 truncate text-start text-[12px] font-medium text-white opacity-0 transition group-hover:opacity-100">{x.note}</span>}
                    {x.kind === "video" && <span className="absolute start-2 top-2 inline-flex items-center gap-1 rounded-full bg-black/60 px-2 py-0.5 text-[11px] font-semibold text-white backdrop-blur"><Film className="size-3" />{durationText(x.duration) || "Video"}</span>}
                    {x.favourite && <span className="absolute end-2 top-2 grid size-6 place-items-center rounded-full bg-white/90 text-[#e11d48] shadow"><Heart className="size-3.5 fill-current" /></span>}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* The chosen item: everything you can do with it */}
        {open && (
          <aside aria-label="Selected item" className="fixed inset-x-0 bottom-0 z-40 max-h-[85dvh] overflow-y-auto rounded-t-[28px] bg-panel p-4 shadow-2xl ring-1 ring-line animate-fade-up lg:sticky lg:top-20 lg:z-auto lg:max-h-[calc(100dvh-6rem)] lg:rounded-[24px] lg:shadow-card">
            <div className="flex items-center justify-between gap-2">
              <p className="text-[13px] font-semibold text-ink-3">{open.kind === "video" ? "Video" : "Photo"}{shapeOf(open.width, open.height) ? ` · ${SHAPE_LABEL[shapeOf(open.width, open.height)!]}` : ""}{open.bytes ? ` · ${bytesText(open.bytes)}` : ""}</p>
              <div className="flex items-center gap-1">
                {props.canEdit && <button type="button" onClick={() => patch(open.id, { favourite: !open.favourite })} aria-pressed={!!open.favourite} aria-label="Favourite" title="Favourite" className={cn("grid size-8 place-items-center rounded-full transition hover:bg-soft", open.favourite ? "text-[#e11d48]" : "text-ink-3")}><Heart className={cn("size-4", open.favourite && "fill-current")} /></button>}
                <button type="button" onClick={() => setOpenId(null)} aria-label="Close" className="grid size-8 place-items-center rounded-full text-ink-3 transition hover:bg-soft hover:text-ink"><X className="size-4" /></button>
              </div>
            </div>
            <div className="mt-2 overflow-hidden rounded-2xl bg-soft ring-1 ring-line">
              {open.kind === "video"
                ? <video src={open.url} controls playsInline className="max-h-72 w-full bg-black object-contain" />
                // eslint-disable-next-line @next/next/no-img-element -- the owner's own upload
                : <img src={open.url} alt={open.note} className="max-h-72 w-full object-contain" />}
            </div>

            <label className="mt-4 block text-[12px] font-semibold text-ink-3" htmlFor="media-note">What it shows</label>
            <input id="media-note" key={open.id} defaultValue={open.note} disabled={!props.canEdit} maxLength={200} placeholder="e.g. Our shop on a sunny morning"
              onBlur={(e) => { if (e.target.value !== open.note) patch(open.id, { note: e.target.value }); }}
              className="mt-1 h-10 w-full rounded-xl bg-soft px-3 text-[14px] outline-none ring-1 ring-inset ring-line focus:ring-accent/40" />
            <TagEditor key={`t-${open.id}`} tags={open.tags ?? []} disabled={!props.canEdit} onChange={(t) => patch(open.id, { tags: t })} />

            {open.kind === "photo" && props.canEdit && !props.external && (
              <>
                <p className="mt-5 text-[12px] font-semibold text-ink-3">Put it on your website</p>
                <div className="mt-1.5 grid grid-cols-2 gap-2">
                  {MEDIA_SPOTS.map((s) => {
                    return (
                      <button key={s.id} type="button" disabled={busy} onClick={() => place(open.id, s.id)} title={s.hint}
                        className="group flex items-center gap-2.5 rounded-xl bg-panel p-2 text-start text-[13px] font-semibold ring-1 ring-inset ring-line transition hover:-translate-y-px hover:ring-accent/40 hover:shadow-[0_8px_18px_-12px_rgba(12,14,20,.35)] disabled:opacity-60">
                        <SpotGlyph spot={s.id} />{s.label}
                      </button>
                    );
                  })}
                </div>
              </>
            )}

            {props.canEdit && !props.external && (
              <AskMaxxe onSend={(t) => ask(open, t)} photo={open.kind === "photo"} />
            )}

            <div className="mt-4 flex flex-wrap gap-1.5 border-t border-line pt-4">
              <CopyLink url={open.url} />
              <a href={open.url} download target="_blank" rel="noopener" className="inline-flex h-9 items-center gap-1.5 rounded-full px-3 text-[13px] font-medium text-ink-2 ring-1 ring-inset ring-line transition hover:bg-soft"><Download className="size-3.5" />Download</a>
              {props.canEdit && <button type="button" onClick={() => remove(open.id)} className="ms-auto inline-flex h-9 items-center gap-1.5 rounded-full px-3 text-[13px] font-medium text-bad transition hover:bg-bad/10"><Trash2 className="size-3.5" />Remove</button>}
            </div>
          </aside>
        )}
      </div>

      {/* "Done" with one tap to undo */}
      {toast && (
        <div role="status" className="fixed inset-x-3 bottom-[calc(5rem+env(safe-area-inset-bottom))] z-50 mx-auto flex max-w-md items-center gap-3 rounded-2xl bg-ink px-4 py-3 text-[13.5px] text-on-ink shadow-2xl animate-fade-up lg:bottom-6">
          <Check className="size-4 shrink-0 text-[#4ade80]" />
          <span className="min-w-0 flex-1">{toast.text}</span>
          {toast.undo && <button type="button" onClick={() => undo(toast.undo!)} className="inline-flex shrink-0 items-center gap-1 rounded-full bg-white/15 px-3 py-1 text-[12.5px] font-semibold hover:bg-white/25"><Undo2 className="size-3.5" />Undo</button>}
        </div>
      )}
    </div>
  );
}

function TagEditor({ tags, disabled, onChange }: { tags: string[]; disabled: boolean; onChange: (t: string[]) => void }) {
  const [v, setV] = useState("");
  const add = () => { const next = cleanMediaTags([...tags, v]); if (next.length !== tags.length) onChange(next); setV(""); };
  return (
    <div className="mt-3">
      <p className="text-[12px] font-semibold text-ink-3">Tags</p>
      <div className="mt-1 flex flex-wrap items-center gap-1.5">
        {tags.map((t) => (
          <span key={t} className="inline-flex items-center gap-1 rounded-full bg-accent-soft px-2.5 py-1 text-[12px] font-medium text-accent">
            {`#${t}`}{!disabled && <button type="button" onClick={() => onChange(tags.filter((x) => x !== t))} aria-label={`Remove ${t}`}><X className="size-3" /></button>}
          </span>
        ))}
        {!disabled && (
          <input value={v} onChange={(e) => setV(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter" || e.key === ",") { e.preventDefault(); add(); } }} onBlur={() => v.trim() && add()}
            placeholder={tags.length ? "Add a tag" : "Add tags, like shop or team"} aria-label="Add a tag" className="h-7 min-w-28 flex-1 bg-transparent text-[13px] outline-none placeholder:text-ink-3" />
        )}
      </div>
    </div>
  );
}

function AskMaxxe({ onSend, photo }: { onSend: (text: string) => void; photo: boolean }) {
  const [v, setV] = useState("");
  return (
    <div className="mt-5 rounded-2xl bg-soft/70 p-3 ring-1 ring-inset ring-line">
      <p className="flex items-center gap-2 text-[13px] font-semibold"><EmployeeAvatar id="maxxe" still className="size-10" />Ask Maxxe to use it</p>
      {photo && (
        <div className="mt-2 flex flex-wrap gap-1.5">
          {ASKS.map((a) => <button key={a.label} type="button" onClick={() => onSend(a.text)} className="rounded-full bg-panel px-2.5 py-1 text-[12px] font-semibold text-ink-2 shadow-card transition hover:text-accent">{a.label}</button>)}
        </div>
      )}
      <form onSubmit={(e) => { e.preventDefault(); if (v.trim()) onSend(v.trim()); }} className="mt-2 flex items-center gap-1.5 rounded-xl bg-panel p-1 ring-1 ring-line focus-within:ring-accent/40">
        <input value={v} onChange={(e) => setV(e.target.value)} maxLength={400} placeholder={photo ? "e.g. Put this on my services page" : "e.g. Use this video on my home page"} aria-label="Ask Maxxe" className="min-w-0 flex-1 bg-transparent px-2 text-[13.5px] outline-none placeholder:text-ink-3" />
        <button type="submit" disabled={!v.trim()} aria-label="Send to Maxxe" className="grid size-8 shrink-0 place-items-center rounded-lg bg-accent text-white transition disabled:opacity-40"><Send className="size-3.5" /></button>
      </form>
    </div>
  );
}

function CopyLink({ url }: { url: string }) {
  const [done, setDone] = useState(false);
  return (
    <button type="button" onClick={() => { navigator.clipboard?.writeText(url).then(() => { setDone(true); setTimeout(() => setDone(false), 1500); }); }}
      className="inline-flex h-9 items-center gap-1.5 rounded-full px-3 text-[13px] font-medium text-ink-2 ring-1 ring-inset ring-line transition hover:bg-soft">
      {done ? <Check className="size-3.5 text-good" /> : <Copy className="size-3.5" />}{done ? "Copied" : "Copy link"}
    </button>
  );
}

/** How much of the plan's room is used, as a small bar. */
function Meter({ label, used, max }: { label: string; used: number; max: number }) {
  const pct = Math.min(100, Math.round((used / Math.max(1, max)) * 100));
  return (
    <div className="w-28">
      <p className="flex justify-between text-[11.5px] text-ink-3"><span className="font-medium text-ink-2">{label}</span><span className="tabular-nums">{used} of {max}</span></p>
      <span className="mt-1 block h-1.5 overflow-hidden rounded-full bg-soft ring-1 ring-inset ring-line"><span className={cn("block h-full rounded-full transition-all", pct >= 90 ? "bg-bad" : "bg-accent")} style={{ width: `${Math.max(pct, used ? 4 : 0)}%` }} /></span>
    </div>
  );
}
