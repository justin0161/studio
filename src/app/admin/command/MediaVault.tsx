"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Copy, Download, File as FileIcon, Film, Image as ImageIcon, Loader2, Search, Tag, Trash2, UploadCloud, X } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";

export type MediaRow = { id: string; path: string; name: string; mime: string; size: number; tags: string[]; width: number | null; height: number | null; duration: number | null; created_at: string };
type Kind = "all" | "image" | "video" | "other";
type Upload = { key: string; name: string; state: "uploading" | "done" | "error"; error?: string };

const BUCKET = "admin-media";
const kindOf = (mime: string): Exclude<Kind, "all"> => (mime.startsWith("image/") ? "image" : mime.startsWith("video/") ? "video" : "other");
const bytes = (n: number) => (n < 1024 ? `${n} B` : n < 1048576 ? `${(n / 1024).toFixed(0)} KB` : n < 1073741824 ? `${(n / 1048576).toFixed(1)} MB` : `${(n / 1073741824).toFixed(2)} GB`);
const secs = (s: number) => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, "0")}`;
const safeName = (n: string) => n.normalize("NFKD").replace(/[^\w.\-]+/g, "-").replace(/-+/g, "-").slice(-120) || "file";

/** Reads an image's size or a video's size and length before upload, so the library can show them. */
function measure(file: File): Promise<{ width?: number; height?: number; duration?: number }> {
  const url = URL.createObjectURL(file);
  const done = <T,>(v: T) => { URL.revokeObjectURL(url); return v; };
  if (file.type.startsWith("image/")) return new Promise((res) => { const i = new Image(); i.onload = () => res(done({ width: i.naturalWidth, height: i.naturalHeight })); i.onerror = () => res(done({})); i.src = url; });
  if (file.type.startsWith("video/")) return new Promise((res) => { const v = document.createElement("video"); v.preload = "metadata"; v.onloadedmetadata = () => res(done({ width: v.videoWidth, height: v.videoHeight, duration: v.duration })); v.onerror = () => res(done({})); v.src = url; });
  return Promise.resolve(done({}));
}

/** The private media library: upload, search, view and download images, videos and files. Admins only (database rules). */
export function MediaVault({ initial }: { initial: MediaRow[] }) {
  const supabase = useMemo(() => createClient(), []);
  const [items, setItems] = useState(initial);
  const [urls, setUrls] = useState<Record<string, string>>({});
  const [q, setQ] = useState("");
  const [kind, setKind] = useState<Kind>("all");
  const [sort, setSort] = useState<"new" | "name" | "size">("new");
  const [uploads, setUploads] = useState<Upload[]>([]);
  const [tags, setTags] = useState("");
  const [drag, setDrag] = useState(false);
  const [open, setOpen] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const input = useRef<HTMLInputElement>(null);

  // Short-lived private links for previews (the bucket itself is never public).
  useEffect(() => {
    const missing = items.filter((m) => !urls[m.path] && kindOf(m.mime) !== "other").map((m) => m.path);
    if (!missing.length) return;
    supabase.storage.from(BUCKET).createSignedUrls(missing, 3600).then(({ data }) => {
      if (!data) return;
      setUrls((u) => ({ ...u, ...Object.fromEntries(data.filter((d) => d.signedUrl && d.path).map((d) => [d.path as string, d.signedUrl as string])) }));
    });
  }, [items, urls, supabase]);

  const shown = useMemo(() => {
    const words = q.toLowerCase().split(/\s+/).filter(Boolean);
    const list = items.filter((m) => (kind === "all" || kindOf(m.mime) === kind) && words.every((w) => m.name.toLowerCase().includes(w) || m.tags.some((t) => t.toLowerCase().includes(w)) || m.mime.includes(w)));
    return list.sort((a, b) => (sort === "name" ? a.name.localeCompare(b.name) : sort === "size" ? b.size - a.size : b.created_at.localeCompare(a.created_at)));
  }, [items, q, kind, sort]);
  const counts = useMemo(() => ({ all: items.length, image: items.filter((m) => kindOf(m.mime) === "image").length, video: items.filter((m) => kindOf(m.mime) === "video").length, other: items.filter((m) => kindOf(m.mime) === "other").length }), [items]);
  const total = items.reduce((s, m) => s + m.size, 0);

  const upload = useCallback(async (files: File[]) => {
    setError(null);
    const tagList = tags.split(",").map((t) => t.trim().toLowerCase()).filter(Boolean).slice(0, 12);
    for (const file of files) {
      const key = `${Date.now()}-${Math.random().toString(36).slice(2)}`;
      setUploads((u) => [{ key, name: file.name, state: "uploading" }, ...u]);
      const now = new Date();
      const path = `${now.getUTCFullYear()}/${String(now.getUTCMonth() + 1).padStart(2, "0")}/${crypto.randomUUID()}-${safeName(file.name)}`;
      const meta = await measure(file);
      const { error: upErr } = await supabase.storage.from(BUCKET).upload(path, file, { contentType: file.type || "application/octet-stream", upsert: false });
      if (upErr) { setUploads((u) => u.map((x) => (x.key === key ? { ...x, state: "error", error: upErr.message } : x))); continue; }
      const { data, error: dbErr } = await supabase.from("admin_media").insert({
        path, name: file.name.slice(0, 300), mime: file.type || "application/octet-stream", size: file.size, tags: tagList,
        width: meta.width ?? null, height: meta.height ?? null, duration: meta.duration && isFinite(meta.duration) ? meta.duration : null,
      }).select("*").single();
      if (dbErr || !data) { await supabase.storage.from(BUCKET).remove([path]); setUploads((u) => u.map((x) => (x.key === key ? { ...x, state: "error", error: "Couldn't save it to the library." } : x))); continue; }
      setItems((list) => [data as MediaRow, ...list]);
      setUploads((u) => u.map((x) => (x.key === key ? { ...x, state: "done" } : x)));
    }
  }, [supabase, tags]);

  const download = async (m: MediaRow) => {
    const { data, error: e } = await supabase.storage.from(BUCKET).createSignedUrl(m.path, 120, { download: m.name });
    if (e || !data) return setError("Couldn't create a download link.");
    const a = document.createElement("a"); a.href = data.signedUrl; a.rel = "noopener"; document.body.appendChild(a); a.click(); a.remove();
  };
  const copyLink = async (m: MediaRow) => {
    const { data } = await supabase.storage.from(BUCKET).createSignedUrl(m.path, 7 * 24 * 3600);
    if (data) { await navigator.clipboard.writeText(data.signedUrl).catch(() => {}); setError("Private link copied. It works for 7 days."); }
  };
  const remove = async (m: MediaRow) => {
    if (!confirm(`Delete “${m.name}” for good?`)) return;
    const { error: e1 } = await supabase.storage.from(BUCKET).remove([m.path]);
    const { error: e2 } = await supabase.from("admin_media").delete().eq("id", m.id);
    if (e1 || e2) return setError("Couldn't delete it. Please try again.");
    setItems((list) => list.filter((x) => x.id !== m.id));
    setOpen(null);
  };
  const saveTags = async (m: MediaRow, raw: string) => {
    const next = raw.split(",").map((t) => t.trim().toLowerCase()).filter(Boolean).slice(0, 12);
    const { error: e } = await supabase.from("admin_media").update({ tags: next }).eq("id", m.id);
    if (e) return setError("Couldn't save the tags.");
    setItems((list) => list.map((x) => (x.id === m.id ? { ...x, tags: next } : x)));
  };

  // Keyboard: arrows move through the viewer, Esc closes it.
  useEffect(() => {
    if (open === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(null);
      if (e.key === "ArrowRight") setOpen((i) => (i === null ? i : (i + 1) % shown.length));
      if (e.key === "ArrowLeft") setOpen((i) => (i === null ? i : (i - 1 + shown.length) % shown.length));
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, shown.length]);
  const current = open !== null ? shown[open] : null;

  return (
    <section aria-labelledby="vault-title" className="holo-panel p-4 sm:p-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="holo-label">Module 02 · Media vault</p>
          <h2 id="vault-title" className="mt-1 text-[22px] font-semibold tracking-[-0.01em] text-white">Images, videos and files</h2>
          <p className="mt-1 text-[13px] text-[#8fb6c8]">{`${items.length} items · ${bytes(total)} · private to admins`}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <label className="relative">
            <Search className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-[#5fd8f5]" />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search names and tags…" aria-label="Search the media vault"
              className="h-10 w-64 max-w-full rounded-lg border border-[#38e1ff]/25 bg-[#020a14] ps-9 pe-3 text-[14px] text-white outline-none placeholder:text-[#4f7a8c] focus:border-[#38e1ff]/70" />
          </label>
          <select value={sort} onChange={(e) => setSort(e.target.value as typeof sort)} aria-label="Sort" className="h-10 rounded-lg border border-[#38e1ff]/25 bg-[#020a14] px-2 text-[13px] text-[#bfefff] outline-none">
            <option value="new">Newest</option><option value="name">Name</option><option value="size">Largest</option>
          </select>
        </div>
      </div>

      <div role="group" aria-label="Filter by type" className="mt-4 flex flex-wrap gap-1.5">
        {([["all", "All"], ["image", "Images"], ["video", "Videos"], ["other", "Other files"]] as const).map(([k, l]) => (
          <button key={k} onClick={() => setKind(k)} aria-pressed={kind === k}
            className={cn("h-8 rounded-full px-3.5 text-[12.5px] font-semibold tracking-wide transition", kind === k ? "bg-[#38e1ff] text-[#021019]" : "border border-[#38e1ff]/25 text-[#8fd9ee] hover:border-[#38e1ff]/60")}>
            {l} <span className="opacity-60">{counts[k]}</span>
          </button>
        ))}
      </div>

      {/* Drop zone */}
      <div
        onDragOver={(e) => { e.preventDefault(); setDrag(true); }} onDragLeave={() => setDrag(false)}
        onDrop={(e) => { e.preventDefault(); setDrag(false); const f = [...e.dataTransfer.files]; if (f.length) upload(f); }}
        className={cn("mt-5 grid gap-4 rounded-xl border border-dashed p-5 transition sm:grid-cols-[1fr_auto] sm:items-center", drag ? "border-[#38e1ff] bg-[#38e1ff]/10" : "border-[#38e1ff]/30 bg-[#031220]/60")}>
        <div className="flex items-center gap-4">
          <span className="grid size-12 shrink-0 place-items-center rounded-xl bg-[#38e1ff]/10 text-[#38e1ff] ring-1 ring-[#38e1ff]/40"><UploadCloud className="size-6" /></span>
          <div className="min-w-0">
            <p className="font-semibold text-white">Drop images, videos or files here</p>
            <p className="text-[13px] text-[#8fb6c8]">Or choose them. Add tags first to find them easily later.</p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <label className="relative">
            <Tag className="pointer-events-none absolute start-3 top-1/2 size-3.5 -translate-y-1/2 text-[#5fd8f5]" />
            <input value={tags} onChange={(e) => setTags(e.target.value)} placeholder="Tags, comma separated" aria-label="Tags for new uploads"
              className="h-10 w-56 rounded-lg border border-[#38e1ff]/25 bg-[#020a14] ps-8 pe-3 text-[13px] text-white outline-none placeholder:text-[#4f7a8c] focus:border-[#38e1ff]/70" />
          </label>
          <button onClick={() => input.current?.click()} className="h-10 rounded-lg bg-[#38e1ff] px-4 text-[13.5px] font-bold text-[#021019] transition hover:bg-[#7fe7ff]">Choose files</button>
          <input ref={input} type="file" multiple hidden onChange={(e) => { const f = [...(e.target.files ?? [])]; e.target.value = ""; if (f.length) upload(f); }} />
        </div>
      </div>

      {uploads.length > 0 && (
        <ul className="mt-3 space-y-1.5 text-[13px]">
          {uploads.slice(0, 6).map((u) => (
            <li key={u.key} className="flex items-center gap-2 text-[#bfefff]">
              {u.state === "uploading" ? <Loader2 className="size-3.5 animate-spin text-[#38e1ff]" /> : <span className={cn("size-2 rounded-full", u.state === "done" ? "bg-[#4ade80]" : "bg-[#f87171]")} />}
              <span className="truncate">{u.name}</span>
              <span className="shrink-0 text-[#6f97a8]">{u.state === "uploading" ? "Uploading…" : u.state === "done" ? "Saved" : u.error}</span>
            </li>
          ))}
        </ul>
      )}
      {error && <p role="status" className="mt-3 text-[13px] text-[#ffcf7a]">{error}</p>}

      {/* Grid */}
      {shown.length === 0 ? (
        <p className="mt-10 pb-6 text-center text-[14px] text-[#6f97a8]">{items.length ? "Nothing matches that search." : "The vault is empty. Upload your first file above."}</p>
      ) : (
        <ul className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
          {shown.map((m, i) => {
            const k = kindOf(m.mime), url = urls[m.path];
            return (
              <li key={m.id} className="group relative overflow-hidden rounded-xl border border-[#38e1ff]/15 bg-[#020a14] transition hover:border-[#38e1ff]/60 hover:shadow-[0_0_24px_-6px_rgba(56,225,255,.5)]">
                <button onClick={() => setOpen(i)} className="block w-full text-start" aria-label={`Open ${m.name}`}>
                  <div className="relative aspect-[4/3] overflow-hidden bg-[#031220]">
                    {k === "image" && url ? <img src={url} alt="" loading="lazy" className="size-full object-cover transition duration-500 group-hover:scale-105" />
                      : k === "video" && url ? <video src={url} muted playsInline preload="metadata" className="size-full object-cover" />
                      : <div className="grid size-full place-items-center text-[#38e1ff]/70"><FileIcon className="size-9" /></div>}
                    <span className="absolute start-2 top-2 inline-flex items-center gap-1 rounded-md bg-black/60 px-1.5 py-0.5 text-[10.5px] font-semibold uppercase tracking-wider text-[#bfefff] backdrop-blur">
                      {k === "image" ? <ImageIcon className="size-3" /> : k === "video" ? <Film className="size-3" /> : <FileIcon className="size-3" />}
                      {k === "video" && m.duration ? secs(m.duration) : (m.mime.split("/")[1] ?? "file").slice(0, 6)}
                    </span>
                  </div>
                  <div className="p-2.5">
                    <p className="truncate text-[13px] font-medium text-white">{m.name}</p>
                    <p className="truncate text-[11.5px] text-[#6f97a8]">{bytes(m.size)}{m.width ? ` · ${m.width}×${m.height}` : ""}{m.tags.length ? ` · ${m.tags.join(", ")}` : ""}</p>
                  </div>
                </button>
                <button onClick={() => download(m)} aria-label={`Download ${m.name}`} className="absolute end-2 top-2 grid size-8 place-items-center rounded-lg bg-black/60 text-white opacity-0 backdrop-blur transition hover:bg-[#38e1ff] hover:text-[#021019] focus-visible:opacity-100 group-hover:opacity-100"><Download className="size-4" /></button>
              </li>
            );
          })}
        </ul>
      )}

      {/* Viewer */}
      {current && (
        <div role="dialog" aria-modal="true" aria-label={current.name} className="fixed inset-0 z-[80] flex flex-col bg-[#01040a]/95 backdrop-blur-md">
          <div className="flex items-center gap-3 border-b border-[#38e1ff]/20 px-4 py-3 text-white">
            <p className="min-w-0 flex-1 truncate font-semibold">{current.name}</p>
            <span className="hidden text-[12.5px] text-[#8fb6c8] sm:inline">{`${(open ?? 0) + 1} / ${shown.length}`}</span>
            <button onClick={() => download(current)} className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#38e1ff] px-3 text-[13px] font-bold text-[#021019]"><Download className="size-4" />Download</button>
            <button onClick={() => copyLink(current)} aria-label="Copy a private link" title="Copy a private link (7 days)" className="grid size-9 place-items-center rounded-lg border border-[#38e1ff]/30 text-[#bfefff] hover:border-[#38e1ff]"><Copy className="size-4" /></button>
            <button onClick={() => remove(current)} aria-label="Delete" className="grid size-9 place-items-center rounded-lg border border-[#f87171]/40 text-[#fca5a5] hover:bg-[#f87171]/15"><Trash2 className="size-4" /></button>
            <button onClick={() => setOpen(null)} aria-label="Close" className="grid size-9 place-items-center rounded-lg text-[#bfefff] hover:bg-white/10"><X className="size-5" /></button>
          </div>
          <div className="relative flex min-h-0 flex-1 items-center justify-center p-4">
            {shown.length > 1 && <button onClick={() => setOpen((i) => ((i ?? 0) - 1 + shown.length) % shown.length)} aria-label="Previous" className="absolute start-3 z-10 grid size-11 place-items-center rounded-full bg-black/50 text-white hover:bg-[#38e1ff] hover:text-[#021019]"><ChevronLeft className="size-6" /></button>}
            {kindOf(current.mime) === "image" && urls[current.path] ? <img src={urls[current.path]} alt={current.name} className="max-h-full max-w-full rounded-lg object-contain shadow-[0_0_60px_-10px_rgba(56,225,255,.45)]" />
              : kindOf(current.mime) === "video" && urls[current.path] ? <video key={current.id} src={urls[current.path]} controls autoPlay playsInline className="max-h-full max-w-full rounded-lg" />
              : <div className="text-center text-[#bfefff]"><FileIcon className="mx-auto size-16 text-[#38e1ff]" /><p className="mt-3">No preview for this type of file.</p><button onClick={() => download(current)} className="mt-4 inline-flex h-10 items-center gap-2 rounded-lg bg-[#38e1ff] px-4 font-bold text-[#021019]"><Download className="size-4" />Download</button></div>}
            {shown.length > 1 && <button onClick={() => setOpen((i) => ((i ?? 0) + 1) % shown.length)} aria-label="Next" className="absolute end-3 z-10 grid size-11 place-items-center rounded-full bg-black/50 text-white hover:bg-[#38e1ff] hover:text-[#021019]"><ChevronRight className="size-6" /></button>}
          </div>
          <div className="flex flex-wrap items-center gap-x-6 gap-y-2 border-t border-[#38e1ff]/20 px-4 py-3 text-[12.5px] text-[#8fb6c8]">
            <span>{bytes(current.size)}</span>
            {current.width ? <span>{`${current.width}×${current.height}`}</span> : null}
            {current.duration ? <span>{secs(current.duration)}</span> : null}
            <span>{current.mime}</span>
            <span>{new Date(current.created_at).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" })}</span>
            <label className="ms-auto flex items-center gap-2">
              <Tag className="size-3.5 text-[#38e1ff]" />
              <input key={current.id} defaultValue={current.tags.join(", ")} onBlur={(e) => e.target.value !== current.tags.join(", ") && saveTags(current, e.target.value)} placeholder="Add tags" aria-label="Tags"
                className="h-8 w-56 rounded-md border border-[#38e1ff]/25 bg-[#020a14] px-2 text-white outline-none focus:border-[#38e1ff]/70" />
            </label>
          </div>
        </div>
      )}
    </section>
  );
}
