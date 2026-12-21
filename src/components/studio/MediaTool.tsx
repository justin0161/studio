"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Crown, Download, FolderOpen, Loader2, RectangleHorizontal, RectangleVertical, Smartphone, Sparkles, Square } from "lucide-react";
import type { SocialPhoto } from "@/lib/social/library";
import { cn } from "@/lib/utils";

type Shape = "square" | "portrait" | "landscape" | "tall";
const SHAPES: { id: Shape; label: string; icon: typeof Square; ratio: string }[] = [
  { id: "square", label: "Square", icon: Square, ratio: "1 / 1" },
  { id: "portrait", label: "Portrait", icon: RectangleVertical, ratio: "4 / 5" },
  { id: "tall", label: "Story", icon: Smartphone, ratio: "9 / 16" },
  { id: "landscape", label: "Wide", icon: RectangleHorizontal, ratio: "16 / 9" },
];
const IDEAS: Record<"image" | "video", string[]> = {
  image: ["A cosy café counter with fresh pastries in morning light", "A flat-lay of our new spring products on a marble table", "A friendly team photo style shot of a bright, modern salon"],
  video: ["Slow pan across fresh bread coming out of the oven", "Coffee being poured into a cup, close up, warm light", "A calm walk through a bright, plant-filled studio"],
};
type Job = { id: string; status: "running" | "done" | "failed"; error: string | null };

/** Describe a picture or a short video; it's made and kept in the content library. */
export function MediaTool({ kind, color, ready, unlocked, canEdit }: { kind: "image" | "video"; color: string; ready: boolean; unlocked: boolean; canEdit: boolean }) {
  const video = kind === "video";
  const [prompt, setPrompt] = useState("");
  const [shape, setShape] = useState<Shape>(video ? "landscape" : "square");
  const [job, setJob] = useState<Job | null>(null);
  const [photo, setPhoto] = useState<SocialPhoto | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const started = useRef(0);
  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);

  function take(j: { job?: Job; photo?: SocialPhoto | null; error?: string }) {
    if (j.photo) setPhoto(j.photo);
    if (j.job) setJob(j.job);
    if (j.job?.status === "failed") setError(j.job.error || "That one didn't work. Try describing it differently.");
    if (j.job?.status === "running") poll(j.job.id); else setBusy(false);
  }
  function poll(id: string) {
    if (new Date().getTime() - started.current > 12 * 60_000) { setBusy(false); setError("This is taking longer than usual. It will appear in your content library when it's ready."); return; }
    timer.current = setTimeout(async () => {
      try {
        const res = await fetch(`/api/studio/media?job=${id}`, { cache: "no-store" });
        const j = await res.json().catch(() => ({}));
        if (!res.ok) { poll(id); return; }
        take(j);
      } catch { poll(id); }
    }, video ? 6000 : 3000);
  }
  async function make() {
    if (busy || prompt.trim().length < 3) return;
    setBusy(true); setError(""); setPhoto(null); setJob(null); started.current = new Date().getTime();
    try {
      const res = await fetch("/api/studio/media", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ kind, prompt, shape }) });
      const j = await res.json().catch(() => ({}));
      if (!res.ok) { setBusy(false); setError(j.error || "Something went wrong. Please try again."); return; }
      take(j);
    } catch { setBusy(false); setError("You seem to be offline. Check your connection and try again."); }
  }

  const blocked = !unlocked ? (
    <p className="flex flex-wrap items-center gap-2 rounded-xl bg-soft px-4 py-3 text-[13.5px] text-ink-2">{video ? "Making videos is part of the Business plan." : "Making pictures is part of the Business plan."}
      <Link href="/app/billing" className="inline-flex items-center gap-1 font-semibold text-ink underline-offset-2 hover:underline"><Crown className="size-4" />See plans</Link></p>
  ) : !ready ? <p className="rounded-xl bg-soft px-4 py-3 text-[13.5px] text-ink-2">Coming soon. You can write your description now; the button switches on as soon as it&apos;s ready.</p>
    : !canEdit ? <p className="rounded-xl bg-soft px-4 py-3 text-[13.5px] text-ink-2">You have view-only access to this workspace.</p> : null;
  const ratio = SHAPES.find((s) => s.id === shape)!.ratio;

  return (
    <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)]">
      <form onSubmit={(e) => { e.preventDefault(); make(); }} className="rounded-[24px] bg-panel p-5 shadow-card ring-1 ring-line sm:p-6">
        <label className="block">
          <span className="text-[13px] font-semibold">{video ? "Describe your video" : "Describe your picture"}</span>
          <textarea value={prompt} onChange={(e) => setPrompt(e.target.value)} rows={5} maxLength={1000}
            placeholder={video ? "What happens in it, where, and the mood" : "What's in it, where, the style and the light"}
            className="mt-1.5 w-full resize-y rounded-xl border border-line bg-panel px-3.5 py-2.5 text-[14px] text-ink outline-none transition placeholder:text-ink-3 focus:border-ink/40 focus:ring-4 focus:ring-ink/5" />
        </label>
        <p className="mt-2 text-[12.5px] font-semibold text-ink-3">Ideas</p>
        <div className="mt-1.5 flex flex-wrap gap-1.5">
          {IDEAS[kind].map((x) => <button key={x} type="button" onClick={() => setPrompt(x)} className="rounded-full bg-soft px-3 py-1.5 text-start text-[12.5px] text-ink-2 ring-1 ring-inset ring-line transition hover:text-ink">{x}</button>)}
        </div>
        {!video && (
          <>
            <p className="mt-4 text-[13px] font-semibold">Shape</p>
            <div className="mt-1.5 grid grid-cols-4 gap-1.5">
              {SHAPES.map((s) => (
                <button key={s.id} type="button" onClick={() => setShape(s.id)} aria-pressed={shape === s.id}
                  className={cn("flex flex-col items-center gap-1 rounded-xl py-2.5 text-[12px] font-semibold transition", shape === s.id ? "bg-ink text-on-ink" : "bg-soft text-ink-2 ring-1 ring-inset ring-line hover:text-ink")}>
                  <s.icon className="size-4" />{s.label}
                </button>
              ))}
            </div>
          </>
        )}
        <div className="mt-5 grid gap-3">
          {blocked}
          <button type="submit" disabled={busy || !!blocked || prompt.trim().length < 3}
            className="inline-flex h-12 items-center justify-center gap-2 rounded-2xl px-5 text-[15px] font-semibold text-white shadow-sm transition hover:brightness-110 disabled:opacity-50" style={{ background: color }}>
            {busy ? <Loader2 className="size-5 animate-spin" /> : <Sparkles className="size-5" />}{busy ? "Making it…" : photo ? "Make another" : video ? "Make my video" : "Make my picture"}
          </button>
          {error && <p role="alert" className="text-[13px] text-bad">{error}</p>}
          <p className="text-[12px] text-ink-3">Everything you make is kept in your content library, ready for posts and your website.</p>
        </div>
      </form>

      <section aria-label="Result" aria-live="polite" className="flex min-h-[320px] flex-col items-center justify-center rounded-[24px] bg-panel p-4 shadow-card ring-1 ring-line sm:p-6">
        {photo ? (
          <div className="flex w-full flex-col items-center gap-4">
            <div className="w-full max-w-[520px] overflow-hidden rounded-2xl bg-soft ring-1 ring-line" style={{ aspectRatio: video ? undefined : ratio }}>
              {photo.kind === "video"
                ? <video src={photo.url} controls playsInline className="w-full" />
                // eslint-disable-next-line @next/next/no-img-element -- the picture just made, from our own storage
                : <img src={photo.url} alt={photo.note} className="size-full object-cover" />}
            </div>
            <div className="flex flex-wrap justify-center gap-2">
              <a href={photo.url} download className="inline-flex h-10 items-center gap-1.5 rounded-full bg-ink px-4 text-[13.5px] font-semibold text-on-ink"><Download className="size-4" />Download</a>
              <Link href="/app/employees/social?tab=library" className="inline-flex h-10 items-center gap-1.5 rounded-full px-4 text-[13.5px] font-semibold ring-1 ring-inset ring-line hover:bg-soft"><FolderOpen className="size-4" />Content library</Link>
            </div>
          </div>
        ) : (
          <div className="flex flex-col items-center gap-3 px-4 py-8 text-center">
            <span className="relative flex w-40 items-center justify-center overflow-hidden rounded-2xl" style={{ aspectRatio: ratio, background: `${color}1a`, color }}>
              {busy && <span aria-hidden className="absolute inset-0 animate-pulse" style={{ background: `linear-gradient(120deg, transparent 20%, ${color}33 50%, transparent 80%)` }} />}
              {busy ? <Loader2 className="relative size-7 animate-spin" /> : <Sparkles className="size-7" />}
            </span>
            <p className="text-[15px] font-semibold">{busy ? (video ? "Making your video…" : "Making your picture…") : video ? "Your video appears here" : "Your picture appears here"}</p>
            <p className="max-w-xs text-[13px] text-ink-3">{busy ? (video ? "Videos take a few minutes. You can leave this page: it will be in your content library." : "This usually takes under a minute.") : "Describe it in your own words. The more detail, the better."}</p>
            {job?.status === "running" && <p className="sr-only">Still working</p>}
          </div>
        )}
      </section>
    </div>
  );
}
