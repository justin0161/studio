"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowUpDown, Check, CheckSquare, ChevronLeft, ChevronRight, Clapperboard, Download, Film, Heart, ImageIcon, Images, Loader2, Palette, PenSquare,
  Play, Plus, Search, Sparkles, Star, Tag, Trash2, Upload, Wand2, X,
} from "lucide-react";
import { deleteSocialMedia, updateSocialMedia } from "@/app/actions/social";
import { MAX_OWNER_PHOTOS, MAX_OWNER_VIDEOS, MAX_SAVED_DESIGNS } from "@/lib/employees/social";
import {
  SHAPE_LABEL, bestFor, bytesText, cleanMediaTags, durationText, inFilter, popularTags, shapeOf, shownMedia,
  type LibraryFilter, type LibrarySort, type SocialPhoto,
} from "@/lib/social/library";
import { isPhotoFile, isVideoFile, uploadToLibrary } from "@/lib/social/upload";
import { AI_TEAM_PLAN } from "@/lib/employees/roster";
import { cn } from "@/lib/utils";

const PINK = "#db2777";

type Props = {
  items: SocialPhoto[];
  setItems: (fn: (items: SocialPhoto[]) => SocialPhoto[]) => void;
  siteId: string | null; workspaceId: string;
  canEdit: boolean; locked: boolean;
  /** How many saved posts use each item, by address. */
  usage: Map<string, number>;
  /** Start a post in the composer with this picture. */
  onUse: (item: SocialPhoto) => void;
  /** Ziggy makes a post from this photo or video. */
  onMake: (item: SocialPhoto) => void;
};

type Pending = { id: string; name: string; preview: string; video: boolean; error?: string };

const FILTERS: { id: LibraryFilter; label: string; icon: typeof Images }[] = [
  { id: "all", label: "All", icon: Images },
  { id: "photos", label: "Photos", icon: ImageIcon },
  { id: "videos", label: "Videos", icon: Film },
  { id: "designs", label: "Designs", icon: Palette },
  { id: "favourites", label: "Favourites", icon: Star },
];

/** Every photo, video and design for posts, in one place: add, find, describe and use them. */
export function ContentLibrary(props: Props) {
  const { items, setItems } = props;
  const blocked = props.locked || !props.canEdit || !props.siteId;
  const [filter, setFilter] = useState<LibraryFilter>("all");
  const [q, setQ] = useState("");
  const [sort, setSort] = useState<LibrarySort>("newest");
  const [pending, setPending] = useState<Pending[]>([]);
  const [error, setError] = useState("");
  const [dragging, setDragging] = useState(false);
  const [selecting, setSelecting] = useState(false);
  const [picked, setPicked] = useState<string[]>([]);
  const [open, setOpen] = useState<string | null>(null);
  const input = useRef<HTMLInputElement>(null);
  const depth = useRef(0);

  const shown = useMemo(() => shownMedia(items, { filter, q, sort }), [items, filter, q, sort]);
  const counts = useMemo(() => Object.fromEntries(FILTERS.map((f) => [f.id, items.filter((x) => inFilter(x, f.id)).length])) as Record<LibraryFilter, number>, [items]);
  const used = {
    photos: items.filter((x) => x.kind === "photo" && x.source !== "design").length,
    videos: items.filter((x) => x.kind === "video").length,
    designs: items.filter((x) => x.source === "design").length,
  };

  /* ---------------------------------------------------------------- adding */
  const add = useCallback(async (files: File[]) => {
    if (blocked || !props.siteId) return;
    setError("");
    const ok = files.filter((f) => isPhotoFile(f) || isVideoFile(f));
    if (ok.length < files.length) setError("Some files were skipped. Use photos (JPG, PNG, WebP) or videos (MP4, MOV).");
    let photosLeft = MAX_OWNER_PHOTOS - used.photos, videosLeft = MAX_OWNER_VIDEOS - used.videos;
    const queue = ok.filter((f) => (isVideoFile(f) ? videosLeft-- > 0 : photosLeft-- > 0));
    if (queue.length < ok.length) setError(`Your library holds ${MAX_OWNER_PHOTOS} photos and ${MAX_OWNER_VIDEOS} videos. Remove some to add more.`);
    const jobs: Pending[] = queue.map((f) => ({ id: crypto.randomUUID(), name: f.name, preview: URL.createObjectURL(f), video: isVideoFile(f) }));
    setPending((p) => [...jobs, ...p]);
    // Two at a time: quick, without choking a phone connection.
    let next = 0;
    const worker = async () => {
      while (next < queue.length) {
        const i = next++;
        try {
          const item = await uploadToLibrary(queue[i], { siteId: props.siteId!, workspaceId: props.workspaceId });
          setItems((xs) => [...xs, item]);
          setPending((p) => p.filter((x) => x.id !== jobs[i].id));
          URL.revokeObjectURL(jobs[i].preview);
        } catch (e) {
          setPending((p) => p.map((x) => (x.id === jobs[i].id ? { ...x, error: e instanceof Error ? e.message : "The upload didn't work." } : x)));
        }
      }
    };
    await Promise.all([worker(), worker()]);
  }, [blocked, props.siteId, props.workspaceId, setItems, used.photos, used.videos]);

  // Paste a picture straight in (Ctrl+V / ⌘V), unless typing in a box.
  useEffect(() => {
    if (blocked) return;
    const onPaste = (ev: ClipboardEvent) => {
      const t = ev.target as HTMLElement | null;
      if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.isContentEditable)) return;
      const files = [...(ev.clipboardData?.files ?? [])];
      if (files.length) { ev.preventDefault(); void add(files); }
    };
    window.addEventListener("paste", onPaste);
    return () => window.removeEventListener("paste", onPaste);
  }, [add, blocked]);

  /* ---------------------------------------------------------------- changing */
  async function patch(item: SocialPhoto, change: { note?: string; tags?: string[]; favourite?: boolean }) {
    setItems((xs) => xs.map((x) => (x.id === item.id ? { ...x, ...change } : x)));
    if (!props.siteId) return;
    const r = await updateSocialMedia(props.siteId, item.id, change);
    if (!r.ok) setError(r.error);
  }
  async function remove(ids: string[]) {
    if (!props.siteId || !ids.length) return;
    const names = ids.length === 1 ? "this item" : `these ${ids.length} items`;
    if (!window.confirm(`Remove ${names} from your library? Posts already made with them keep their pictures.`)) return;
    const r = await deleteSocialMedia(props.siteId, ids);
    if (!r.ok) return setError(r.error);
    setItems((xs) => xs.filter((x) => !r.removed.includes(x.id)));
    setPicked([]); setSelecting(false);
    if (open && r.removed.includes(open)) setOpen(null);
  }
  async function favouriteAll(ids: string[]) {
    const all = ids.every((id) => items.find((x) => x.id === id)?.favourite);
    for (const id of ids) { const it = items.find((x) => x.id === id); if (it) await patch(it, { favourite: !all }); }
    setPicked([]); setSelecting(false);
  }

  /* ---------------------------------------------------------------- dropping */
  const dropProps = blocked ? {} : {
    onDragEnter: (ev: React.DragEvent) => { if (!ev.dataTransfer.types.includes("Files")) return; ev.preventDefault(); depth.current++; setDragging(true); },
    onDragOver: (ev: React.DragEvent) => { if (ev.dataTransfer.types.includes("Files")) ev.preventDefault(); },
    onDragLeave: () => { depth.current = Math.max(0, depth.current - 1); if (!depth.current) setDragging(false); },
    onDrop: (ev: React.DragEvent) => { ev.preventDefault(); depth.current = 0; setDragging(false); void add([...ev.dataTransfer.files]); },
  };

  if (props.locked) return (
    <section aria-label="Content library" className="rounded-[24px] bg-panel p-6 text-center shadow-card ring-1 ring-line">
      <Images className="mx-auto size-8" style={{ color: PINK }} />
      <p className="mt-2 text-[16px] font-semibold">Your content library</p>
      <p className="mx-auto mt-1 max-w-md text-[14px] text-ink-3">Keep every photo, video and design for your posts in one place, ready for Ziggy to use.</p>
      <a href="/app/billing#plans" className="mt-4 inline-flex rounded-full bg-ink px-4 py-2 text-[13.5px] font-semibold text-on-ink">{`See the ${AI_TEAM_PLAN} plan`}</a>
    </section>
  );

  const openIndex = open ? shown.findIndex((x) => x.id === open) : -1;
  const empty = items.length === 0 && pending.length === 0;
  return (
    <section aria-label="Content library" className="relative space-y-4" {...dropProps}>
      {/* Header */}
      <div className="flex flex-wrap items-end gap-3">
        <div className="min-w-0 basis-full sm:basis-0 sm:flex-1">
          <h2 className="text-[clamp(1.25rem,2.4vw,1.5rem)] font-semibold tracking-[-0.03em]">Content library</h2>
          <p className="mt-0.5 text-[13.5px] text-ink-3">Every photo, video and design for your posts, in one place. Ziggy uses your photos and videos when he plans and designs.</p>
        </div>
        {!blocked && (
          <div className="ms-auto flex gap-2">
            {items.length > 0 && (
              <button type="button" onClick={() => { setSelecting((v) => !v); setPicked([]); }} aria-pressed={selecting}
                className={cn("inline-flex h-10 items-center gap-1.5 rounded-full px-4 text-[13.5px] font-semibold ring-1 transition", selecting ? "bg-ink text-on-ink ring-ink" : "bg-panel text-ink-2 ring-line hover:text-ink")}>
                <CheckSquare className="size-4" />{selecting ? "Done" : "Select"}
              </button>
            )}
            <input ref={input} type="file" multiple accept="image/*,video/mp4,video/quicktime,video/webm" className="sr-only" id="library-upload" onChange={(ev) => { void add([...(ev.target.files ?? [])]); ev.target.value = ""; }} />
            <label htmlFor="library-upload" className="inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-full px-4 text-[13.5px] font-semibold text-white shadow-lg transition hover:brightness-105" style={{ background: "linear-gradient(135deg,#f472b6,#db2777)" }}>
              <Upload className="size-4" />Upload
            </label>
          </div>
        )}
      </div>

      {/* How full it is */}
      {!empty && (
        <ul className="grid grid-cols-[repeat(3,minmax(0,1fr))] gap-2">
          {([["Photos", used.photos, MAX_OWNER_PHOTOS, ImageIcon], ["Videos", used.videos, MAX_OWNER_VIDEOS, Film], ["Designs", used.designs, MAX_SAVED_DESIGNS, Palette]] as const).map(([label, n, max, Icon]) => (
            <li key={label} className="rounded-2xl bg-panel px-3 py-2.5 ring-1 ring-line">
              <p className="flex items-center gap-1.5 text-[12px] font-medium text-ink-3"><Icon className="size-3.5" />{label}</p>
              <p className="mt-0.5 text-[15px] font-semibold tabular-nums">{n}<span className="text-[12px] font-normal text-ink-3">{` / ${max}`}</span></p>
              <div className="mt-1.5 h-1 overflow-hidden rounded-full bg-soft"><div className="h-full rounded-full transition-all" style={{ width: `${Math.min(100, (n / max) * 100)}%`, background: n >= max ? "#dc2626" : PINK }} /></div>
            </li>
          ))}
        </ul>
      )}

      {error && <p role="alert" className="flex items-start gap-2 rounded-xl bg-red-50 px-3 py-2 text-[13px] text-red-800 ring-1 ring-red-200"><span className="flex-1">{error}</span><button type="button" onClick={() => setError("")} aria-label="Dismiss"><X className="size-4" /></button></p>}

      {empty ? (
        /* The first visit: one big, friendly place to drop things */
        <label htmlFor={blocked ? undefined : "library-upload"} className={cn("block rounded-[28px] border-2 border-dashed px-6 py-12 text-center transition", blocked ? "border-line" : "cursor-pointer border-[#db2777]/30 bg-[radial-gradient(120%_100%_at_50%_0%,#fff0f7,transparent_70%)] hover:border-[#db2777]/60")}>
          <span className="mx-auto flex size-16 items-center justify-center rounded-[22px] text-white shadow-lg" style={{ background: "linear-gradient(135deg,#f472b6,#db2777)" }}><Upload className="size-7" /></span>
          <span className="mt-4 block text-[18px] font-semibold tracking-[-0.02em]">Add your photos and videos</span>
          <span className="mx-auto mt-1 block max-w-md text-[14px] text-ink-3">{blocked ? "Only people who can edit this website can add to the library." : "Drag them here, tap to choose from your phone or computer, or paste a picture."}</span>
          <span className="mx-auto mt-6 grid max-w-2xl gap-2 text-start sm:grid-cols-3">
            {([[Sparkles, "Your real work", "Photos of your work, your place and your people make posts feel like you."], [Clapperboard, "Tall videos", "Upright clips are perfect for Reels and TikTok."], [PenSquare, "Say what's in it", "A few words help Ziggy write the right post."]] as const).map(([Icon, t, d]) => (
              <span key={t} className="flex gap-2.5 rounded-2xl bg-panel p-3 ring-1 ring-line"><Icon className="mt-0.5 size-4 shrink-0" style={{ color: PINK }} /><span><span className="block text-[13px] font-semibold">{t}</span><span className="block text-[12px] text-ink-3">{d}</span></span></span>
            ))}
          </span>
        </label>
      ) : (
        <>
          {/* Find things */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="-mx-1 flex min-w-0 basis-full gap-1.5 overflow-x-auto px-1 pb-1 [scrollbar-width:none] md:basis-auto md:flex-1" role="tablist" aria-label="Show">
              {FILTERS.map((f) => (
                <button key={f.id} type="button" role="tab" aria-selected={filter === f.id} onClick={() => setFilter(f.id)}
                  className={cn("inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full px-3.5 text-[13px] font-semibold ring-1 transition", filter === f.id ? "bg-ink text-on-ink ring-ink" : "bg-panel text-ink-2 ring-line hover:text-ink")}>
                  <f.icon className="size-3.5" />{f.label}<span className={cn("tabular-nums", filter === f.id ? "text-on-ink/70" : "text-ink-3")}>{counts[f.id]}</span>
                </button>
              ))}
            </div>
            <label className="relative min-w-[10rem] flex-1 md:max-w-xs">
              <span className="sr-only">Search your library</span>
              <Search className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-ink-3" />
              <input value={q} onChange={(ev) => setQ(ev.target.value)} type="search" placeholder="Search by what's in it or a tag" className="h-9 w-full rounded-full bg-panel pe-3 ps-9 text-[13.5px] outline-none ring-1 ring-line focus:ring-ink/30" />
            </label>
            <button type="button" onClick={() => setSort((s) => (s === "newest" ? "oldest" : "newest"))} className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full bg-panel px-3 text-[13px] font-semibold text-ink-2 ring-1 ring-line hover:text-ink">
              <ArrowUpDown className="size-3.5" />{sort === "newest" ? "Newest" : "Oldest"}
            </button>
          </div>

          {/* The grid */}
          {shown.length === 0 && pending.length === 0 ? (
            <div className="rounded-[24px] bg-panel px-6 py-10 text-center ring-1 ring-line">
              <p className="text-[15px] font-semibold">{q ? "Nothing matches that" : filter === "favourites" ? "No favourites yet" : filter === "designs" ? "No saved designs yet" : filter === "videos" ? "No videos yet" : "Nothing here yet"}</p>
              <p className="mt-1 text-[13.5px] text-ink-3">{q ? "Try another word, or clear the search." : filter === "favourites" ? "Tap the star on anything you love to find it here fast." : filter === "designs" ? "In Create, press Save to library on any design Ziggy makes." : "Upload some, or drag them onto this page."}</p>
            </div>
          ) : (
            <ul className="grid grid-cols-[repeat(2,minmax(0,1fr))] gap-2.5 sm:grid-cols-[repeat(3,minmax(0,1fr))] lg:grid-cols-[repeat(4,minmax(0,1fr))] xl:grid-cols-[repeat(5,minmax(0,1fr))]">
              {pending.map((p) => (
                <li key={p.id} className="relative aspect-square overflow-hidden rounded-2xl bg-soft ring-1 ring-line">
                  {p.video
                    ? <video src={p.preview} muted playsInline className="size-full object-cover opacity-50" />
                    // eslint-disable-next-line @next/next/no-img-element
                    : <img src={p.preview} alt="" className="size-full object-cover opacity-50" />}
                  <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 p-3 text-center">
                    {p.error
                      ? <><X className="size-6 text-red-600" /><p className="text-[12px] font-medium text-red-800">{p.error}</p><button type="button" onClick={() => setPending((xs) => xs.filter((x) => x.id !== p.id))} className="rounded-full bg-panel px-2.5 py-1 text-[11.5px] font-semibold ring-1 ring-line">Dismiss</button></>
                      : <><Loader2 className="size-6 animate-spin" style={{ color: PINK }} /><p className="max-w-full truncate rounded-full bg-panel/90 px-2 py-0.5 text-[11.5px] font-semibold">Adding…</p></>}
                  </div>
                </li>
              ))}
              {shown.map((x) => {
                const sel = picked.includes(x.id);
                const n = props.usage.get(x.url) ?? 0;
                const video = x.kind === "video";
                return (
                  <li key={x.id} className="group relative">
                    <button type="button" onClick={() => (selecting ? setPicked((p) => (sel ? p.filter((y) => y !== x.id) : [...p, x.id])) : setOpen(x.id))}
                      aria-label={x.note || (video ? "Video" : x.source === "design" ? "Design" : "Photo")} aria-pressed={selecting ? sel : undefined}
                      className={cn("relative block aspect-square w-full overflow-hidden rounded-2xl bg-soft ring-1 transition", sel ? "ring-[3px] ring-[#db2777]" : "ring-line hover:ring-ink/20")}>
                      {video
                        ? <video src={`${x.url}#t=0.5`} muted playsInline preload="metadata" className="size-full object-cover transition duration-300 group-hover:scale-[1.03]" />
                        // eslint-disable-next-line @next/next/no-img-element
                        : <img src={x.url} alt="" loading="lazy" className="size-full object-cover transition duration-300 group-hover:scale-[1.03]" />}
                      <span className="pointer-events-none absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-black/60 to-transparent opacity-0 transition group-hover:opacity-100" />
                      {x.note && <span className="pointer-events-none absolute inset-x-2 bottom-2 line-clamp-2 text-start text-[12px] font-medium leading-snug text-white opacity-0 transition group-hover:opacity-100">{x.note}</span>}
                      <span className="absolute start-2 top-2 flex gap-1">
                        {video && <span className="inline-flex items-center gap-1 rounded-full bg-black/65 px-2 py-0.5 text-[11px] font-semibold text-white"><Play className="size-3 fill-current" />{durationText(x.duration) || "Video"}</span>}
                        {x.source === "design" && <span className="inline-flex items-center gap-1 rounded-full bg-white/90 px-2 py-0.5 text-[11px] font-semibold text-ink"><Palette className="size-3" style={{ color: PINK }} />Design</span>}
                        {x.source === "ai" && <span className="inline-flex items-center gap-1 rounded-full bg-white/90 px-2 py-0.5 text-[11px] font-semibold text-ink"><Sparkles className="size-3" style={{ color: PINK }} />AI</span>}
                      </span>
                      {n > 0 && <span className="absolute bottom-2 end-2 rounded-full bg-white/90 px-2 py-0.5 text-[11px] font-semibold text-ink group-hover:opacity-0">{n === 1 ? "In 1 post" : `In ${n} posts`}</span>}
                      {!x.note && x.source !== "design" && !n && <span className="absolute bottom-2 end-2 size-2.5 rounded-full bg-amber-400 ring-2 ring-white" title="Add a description so Ziggy knows what's in it" />}
                      {selecting && <span className={cn("absolute end-2 top-2 flex size-6 items-center justify-center rounded-full ring-2 ring-white", sel ? "bg-[#db2777] text-white" : "bg-black/30")}>{sel && <Check className="size-4" strokeWidth={3} />}</span>}
                    </button>
                    {!selecting && !blocked && (
                      <button type="button" onClick={() => patch(x, { favourite: !x.favourite })} aria-pressed={!!x.favourite} aria-label={x.favourite ? "Remove from favourites" : "Add to favourites"}
                        className={cn("absolute end-2 top-2 flex size-8 items-center justify-center rounded-full bg-white/90 shadow transition", x.favourite ? "text-amber-500" : "text-ink-3 opacity-0 hover:text-ink group-hover:opacity-100 focus-visible:opacity-100 max-sm:opacity-100")}>
                        <Star className={cn("size-4", x.favourite && "fill-current")} />
                      </button>
                    )}
                  </li>
                );
              })}
              {!blocked && filter !== "designs" && filter !== "favourites" && !q && (
                <li>
                  <label htmlFor="library-upload" className="flex aspect-square cursor-pointer flex-col items-center justify-center gap-1.5 rounded-2xl border-2 border-dashed border-line text-ink-3 transition hover:border-[#db2777]/50 hover:text-[#db2777]">
                    <Plus className="size-6" /><span className="text-[12.5px] font-semibold">Add more</span>
                  </label>
                </li>
              )}
            </ul>
          )}
          {!blocked && <p className="text-center text-[12px] text-ink-3">Tip: drag photos and videos anywhere on this page, or paste a picture.</p>}
        </>
      )}

      {/* Several at once */}
      {selecting && picked.length > 0 && (
        <div className="sticky bottom-4 z-20 mx-auto flex w-fit max-w-full flex-wrap items-center gap-2 rounded-full bg-ink px-2 py-1.5 text-on-ink shadow-2xl">
          <span className="ps-2 text-[13px] font-semibold">{picked.length === 1 ? "1 selected" : `${picked.length} selected`}</span>
          <button type="button" onClick={() => favouriteAll(picked)} className="inline-flex h-8 items-center gap-1.5 rounded-full bg-white/10 px-3 text-[12.5px] font-semibold hover:bg-white/20"><Star className="size-3.5" />Favourite</button>
          <button type="button" onClick={() => remove(picked)} className="inline-flex h-8 items-center gap-1.5 rounded-full bg-red-500 px-3 text-[12.5px] font-semibold hover:bg-red-600"><Trash2 className="size-3.5" />Remove</button>
          <button type="button" onClick={() => setPicked([])} aria-label="Clear selection" className="flex size-8 items-center justify-center rounded-full hover:bg-white/10"><X className="size-4" /></button>
        </div>
      )}

      {/* Dropping files */}
      {dragging && (
        <div className="pointer-events-none fixed inset-3 z-50 flex items-center justify-center rounded-[32px] border-[3px] border-dashed border-[#db2777] bg-[#fff0f7]/90 backdrop-blur-sm dark:bg-[#3b1530]/90">
          <div className="text-center"><Upload className="mx-auto size-10" style={{ color: PINK }} /><p className="mt-2 text-[18px] font-semibold">Drop to add to your library</p></div>
        </div>
      )}

      {openIndex >= 0 && (
        <Viewer item={shown[openIndex]} all={items} usage={props.usage.get(shown[openIndex].url) ?? 0} blocked={blocked}
          onClose={() => setOpen(null)} onPrev={openIndex > 0 ? () => setOpen(shown[openIndex - 1].id) : undefined} onNext={openIndex < shown.length - 1 ? () => setOpen(shown[openIndex + 1].id) : undefined}
          onPatch={(c) => patch(shown[openIndex], c)} onRemove={() => remove([shown[openIndex].id])}
          onUse={() => { const it = shown[openIndex]; setOpen(null); props.onUse(it); }} onMake={() => { const it = shown[openIndex]; setOpen(null); props.onMake(it); }} />
      )}
    </section>
  );
}

/** A big look at one item, with everything you can do with it. */
function Viewer({ item, all, usage, blocked, onClose, onPrev, onNext, onPatch, onRemove, onUse, onMake }: {
  item: SocialPhoto; all: SocialPhoto[]; usage: number; blocked: boolean;
  onClose: () => void; onPrev?: () => void; onNext?: () => void;
  onPatch: (c: { note?: string; tags?: string[]; favourite?: boolean }) => void; onRemove: () => void; onUse: () => void; onMake: () => void;
}) {
  const [note, setNote] = useState(item.note);
  const [tag, setTag] = useState("");
  const [saved, setSaved] = useState(false);
  const [seen, setSeen] = useState(item.id);
  if (seen !== item.id) { setSeen(item.id); setNote(item.note); setTag(""); setSaved(false); }
  const closeRef = useRef<HTMLButtonElement>(null);
  const video = item.kind === "video";
  const design = item.source === "design";
  const tags = item.tags ?? [];
  const suggestions = popularTags(all).filter((t) => !tags.includes(t)).slice(0, 6);
  const shape = shapeOf(item.width, item.height);

  useEffect(() => {
    closeRef.current?.focus();
    const onKey = (ev: KeyboardEvent) => {
      const typing = (ev.target as HTMLElement | null)?.tagName === "TEXTAREA" || (ev.target as HTMLElement | null)?.tagName === "INPUT";
      if (ev.key === "Escape") onClose();
      else if (!typing && ev.key === "ArrowLeft") onPrev?.();
      else if (!typing && ev.key === "ArrowRight") onNext?.();
    };
    window.addEventListener("keydown", onKey);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { window.removeEventListener("keydown", onKey); document.body.style.overflow = overflow; };
  }, [onClose, onPrev, onNext]);

  const saveNote = () => { if (note.trim() !== item.note) { onPatch({ note: note.trim() }); setSaved(true); setTimeout(() => setSaved(false), 1500); } };
  const addTag = (t: string) => { const next = cleanMediaTags([...tags, t]); if (next.length !== tags.length) onPatch({ tags: next }); setTag(""); };

  return (
    <div role="dialog" aria-modal="true" aria-label={video ? "Video" : design ? "Design" : "Photo"} className="fixed inset-0 z-50 flex items-stretch justify-center bg-black/80 backdrop-blur-sm sm:items-center sm:p-6" onClick={(ev) => { if (ev.target === ev.currentTarget) onClose(); }}>
      <div className="flex w-full max-w-5xl flex-col overflow-hidden bg-panel shadow-2xl sm:max-h-[90vh] sm:rounded-[28px] md:flex-row">
        {/* The picture or video */}
        <div className="relative flex min-h-[40vh] flex-1 items-center justify-center bg-[#0b0b0c] md:min-h-0">
          {video
            ? <video key={item.id} src={item.url} controls playsInline autoPlay muted className="max-h-[60vh] w-full object-contain md:max-h-[90vh]" />
            // eslint-disable-next-line @next/next/no-img-element
            : <img src={item.url} alt={item.note || ""} className="max-h-[60vh] w-full object-contain md:max-h-[90vh]" />}
          {onPrev && <button type="button" onClick={onPrev} aria-label="Previous" className="absolute start-3 top-1/2 flex size-10 -translate-y-1/2 items-center justify-center rounded-full bg-white/15 text-white backdrop-blur hover:bg-white/25"><ChevronLeft className="size-5" /></button>}
          {onNext && <button type="button" onClick={onNext} aria-label="Next" className="absolute end-3 top-1/2 flex size-10 -translate-y-1/2 items-center justify-center rounded-full bg-white/15 text-white backdrop-blur hover:bg-white/25"><ChevronRight className="size-5" /></button>}
          <button ref={closeRef} type="button" onClick={onClose} aria-label="Close" className="absolute end-3 top-3 flex size-10 items-center justify-center rounded-full bg-white/15 text-white backdrop-blur hover:bg-white/25 md:hidden"><X className="size-5" /></button>
        </div>

        {/* Everything about it */}
        <div className="flex w-full flex-col overflow-y-auto md:w-[360px]">
          <div className="flex items-center gap-2 border-b border-line px-5 py-3">
            <p className="flex-1 text-[15px] font-semibold">{video ? "Video" : design ? "Ziggy design" : "Photo"}</p>
            {!blocked && <button type="button" onClick={() => onPatch({ favourite: !item.favourite })} aria-pressed={!!item.favourite} aria-label={item.favourite ? "Remove from favourites" : "Add to favourites"} className={cn("flex size-9 items-center justify-center rounded-full hover:bg-soft", item.favourite ? "text-amber-500" : "text-ink-3")}><Star className={cn("size-5", item.favourite && "fill-current")} /></button>}
            <button type="button" onClick={onClose} aria-label="Close" className="hidden size-9 items-center justify-center rounded-full text-ink-3 hover:bg-soft hover:text-ink md:flex"><X className="size-5" /></button>
          </div>

          <div className="space-y-5 px-5 py-4">
            {/* Do something with it */}
            {!blocked && (
              <div className="grid gap-2">
                {!video && <button type="button" onClick={onUse} className="inline-flex h-11 items-center justify-center gap-2 rounded-full text-[14px] font-semibold text-white shadow-lg" style={{ background: "linear-gradient(135deg,#f472b6,#db2777)" }}><PenSquare className="size-4" />Use in a post</button>}
                {!design && <button type="button" onClick={onMake} className={cn("inline-flex h-11 items-center justify-center gap-2 rounded-full text-[14px] font-semibold", video ? "text-white shadow-lg" : "bg-soft text-ink")} style={video ? { background: "linear-gradient(135deg,#f472b6,#db2777)" } : undefined}><Wand2 className="size-4" />{video ? "Ziggy makes a video post" : "Ziggy makes a post from it"}</button>}
              </div>
            )}

            <label className="block">
              <span className="flex items-center justify-between text-[12.5px] font-semibold text-ink-3">What&apos;s in it?{saved && <span className="inline-flex items-center gap-1 text-emerald-600"><Check className="size-3.5" />Saved</span>}</span>
              <textarea value={note} onChange={(ev) => setNote(ev.target.value)} onBlur={saveNote} disabled={blocked} maxLength={200} rows={3}
                placeholder={video ? "e.g. Making our sourdough at 6am" : "e.g. Our new spring bouquets in the shop window"}
                className="mt-1.5 w-full resize-none rounded-xl bg-soft px-3 py-2.5 text-[14px] leading-snug outline-none ring-1 ring-transparent focus:bg-panel focus:ring-line" />
              {!design && <span className="mt-1 block text-[12px] text-ink-3">Ziggy reads this when he writes posts with it.</span>}
            </label>

            <div>
              <p className="flex items-center gap-1.5 text-[12.5px] font-semibold text-ink-3"><Tag className="size-3.5" />Tags</p>
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {tags.map((t) => (
                  <span key={t} className="inline-flex items-center gap-1 rounded-full bg-[#fff0f7] py-1 pe-1.5 ps-2.5 text-[12.5px] font-medium text-[#be185d] dark:bg-[#db2777]/15">{t}
                    {!blocked && <button type="button" onClick={() => onPatch({ tags: tags.filter((x) => x !== t) })} aria-label={`Remove tag ${t}`} className="rounded-full p-0.5 hover:bg-[#db2777]/15"><X className="size-3" /></button>}
                  </span>
                ))}
                {!blocked && tags.length < 12 && (
                  <form onSubmit={(ev) => { ev.preventDefault(); if (tag.trim()) addTag(tag); }} className="inline-flex">
                    <input value={tag} onChange={(ev) => setTag(ev.target.value)} placeholder="Add a tag" aria-label="Add a tag" maxLength={30} className="h-7 w-28 rounded-full bg-soft px-2.5 text-[12.5px] outline-none focus:ring-1 focus:ring-line" />
                  </form>
                )}
              </div>
              {!blocked && suggestions.length > 0 && (
                <div className="mt-2 flex flex-wrap gap-1">
                  {suggestions.map((t) => <button key={t} type="button" onClick={() => addTag(t)} className="rounded-full px-2 py-0.5 text-[12px] text-ink-3 ring-1 ring-line hover:text-ink">+ {t}</button>)}
                </div>
              )}
            </div>

            <div>
              <p className="text-[12.5px] font-semibold text-ink-3">Looks best on</p>
              <div className="mt-1.5 flex flex-wrap gap-1.5">{bestFor(item).map((b) => <span key={b} className="rounded-full bg-soft px-2.5 py-1 text-[12.5px] font-medium">{b}</span>)}</div>
            </div>

            <dl className="grid grid-cols-2 gap-x-3 gap-y-2.5 rounded-2xl bg-soft p-3 text-[12.5px]">
              {shape && <><dt className="text-ink-3">Shape</dt><dd className="text-end font-medium">{`${SHAPE_LABEL[shape]} · ${item.width}×${item.height}`}</dd></>}
              {video && item.duration ? <><dt className="text-ink-3">Length</dt><dd className="text-end font-medium">{durationText(item.duration)}</dd></> : null}
              {item.bytes ? <><dt className="text-ink-3">Size</dt><dd className="text-end font-medium">{bytesText(item.bytes)}</dd></> : null}
              <dt className="text-ink-3">Added</dt><dd className="text-end font-medium">{new Date(item.created_at).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" })}</dd>
              <dt className="text-ink-3">Used</dt><dd className="text-end font-medium">{usage ? (usage === 1 ? "In 1 post" : `In ${usage} posts`) : "Not yet"}</dd>
            </dl>

            <div className="flex gap-2">
              <a href={item.url} download target="_blank" rel="noopener" className="inline-flex h-9 flex-1 items-center justify-center gap-1.5 rounded-full bg-soft text-[13px] font-semibold text-ink-2 hover:text-ink"><Download className="size-4" />Download</a>
              {!blocked && <button type="button" onClick={onRemove} className="inline-flex h-9 flex-1 items-center justify-center gap-1.5 rounded-full bg-soft text-[13px] font-semibold text-ink-2 hover:text-red-600"><Trash2 className="size-4" />Remove</button>}
            </div>
            {usage > 0 && <p className="flex items-start gap-1.5 text-[12px] text-ink-3"><Heart className="mt-0.5 size-3.5 shrink-0" />Posts already made with it keep their picture if you remove it.</p>}
          </div>
        </div>
      </div>
    </div>
  );
}
