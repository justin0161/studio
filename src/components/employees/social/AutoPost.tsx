"use client";

import { useState } from "react";
import { AlertTriangle, ArrowUpRight, CalendarClock, Check, Clock, Loader2, Send, X } from "lucide-react";
import { PlatformIcon } from "./hub/PlatformIcon";
import { createClient } from "@/lib/supabase/client";
import { platformInfo, type SocialAccount } from "@/lib/social/platforms";
import type { SocialPiece } from "@/lib/employees/social";
import type { QueueItem } from "@/lib/social/queue";
import type { Employee } from "@/lib/employees/roster";
import { DEFAULT_TIME } from "@/lib/social/schedule";
import { cn } from "@/lib/utils";

/** Everything Ziggy needs to post a calendar post by himself. */
export type AutoCtx = {
  accounts: SocialAccount[];
  /** Automatic posting is switched on for the app. */
  ready: boolean;
  siteId: string; workspaceId: string;
  /** Its place in the posting queue, if it has one. */
  queued?: QueueItem;
  /** The day it's planned for (YYYY-MM-DD). */
  date: string;
};

/** Pictures Ziggy rendered for posting; removed again when the owner cancels. */
const RENDERED = "/social/post-";

/**
 * "Ziggy posts it for you": pick the accounts and the time, and the design is turned into a
 * picture and kept, so it can go out at that time even when nobody is here.
 */
export function AutoPost({ e, p, auto, isVideo, slides, render, set }: {
  e: Employee; p: SocialPiece; auto: AutoCtx; isVideo: boolean; slides: number;
  /** The design as a JPEG, ready to post. */
  render: () => Promise<Blob | null>;
  set: (patch: Partial<SocialPiece>) => void;
}) {
  const usable = auto.accounts.filter((a) => a.status === "ok" && platformInfo(a.platform)!.canPost);
  const scheduled = p.status === "approved" && !!p.accounts?.length;
  const [open, setOpen] = useState(false);
  const [picked, setPicked] = useState<string[]>(() => p.accounts?.length ? p.accounts : usable.filter((a) => p.platforms.includes(a.platform as never)).map((a) => a.id));
  const [time, setTime] = useState(p.time ?? DEFAULT_TIME);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const when = new Date(`${auto.date}T${p.time ?? time}`);
  const whenText = `${when.toLocaleDateString(undefined, { weekday: "short", day: "numeric", month: "short" })}, ${when.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" })}`;
  const box = "mt-3 rounded-2xl bg-soft/70 p-3";

  // Posted by Ziggy: where it went.
  const published = p.published ?? [];
  const links = published.length > 0 && (
    <ul className="mt-2 flex flex-wrap gap-1.5">
      {published.map((x) => {
        const a = auto.accounts.find((y) => y.id === x.account);
        return (
          <li key={x.account + x.url}>
            <a href={x.url} target="_blank" rel="noopener" className="inline-flex items-center gap-1.5 rounded-full bg-panel px-2.5 py-1 text-[12px] font-semibold ring-1 ring-line hover:bg-soft">
              {a && <PlatformIcon platform={a.platform} className="size-3.5" />}{a ? platformInfo(a.platform)!.label : "See it"}<ArrowUpRight className="size-3" />
            </a>
          </li>
        );
      })}
    </ul>
  );

  if (isVideo) return (
    <p className={cn(box, "text-[12.5px] text-ink-3")}>Videos can&apos;t be posted for you yet: make the video, then post it in the app.</p>
  );
  if (!usable.length && !scheduled) return (
    <p className={cn(box, "text-[12.5px] text-ink-3")}>Connect Instagram, Facebook, LinkedIn, X or Pinterest and Ziggy can post this for you at the time you pick.</p>
  );

  async function schedule() {
    if (busy) return;
    const chosen = usable.filter((a) => picked.includes(a.id));
    if (!chosen.length) { setError("Tick at least one account."); return; }
    const at = new Date(`${auto.date}T${time}`);
    if (at.getTime() < Date.now() - 60_000) { setError("That time has already passed. Pick a later time, or move the post to another day."); return; }
    setBusy(true); setError("");
    try {
      let image = p.image;
      if (!image) {
        const blob = await render();
        if (!blob) throw new Error("The picture isn't ready yet. Try again in a moment.");
        const path = `${auto.workspaceId}/${auto.siteId}/social/post-${crypto.randomUUID()}.jpg`;
        const sb = createClient();
        const { error: up } = await sb.storage.from("site-assets").upload(path, blob, { contentType: "image/jpeg", cacheControl: "31536000" });
        if (up) throw new Error("The picture didn't upload. Check your connection and try again.");
        image = sb.storage.from("site-assets").getPublicUrl(path).data.publicUrl;
      }
      set({ status: "approved", accounts: chosen.map((a) => a.id), time, image });
      setOpen(false);
    } catch (x) {
      setError(x instanceof Error ? x.message : "Couldn't schedule it. One of the photos may not allow it: try another design.");
    } finally { setBusy(false); }
  }
  function cancel() {
    set({ accounts: undefined, ...(p.image?.includes(RENDERED) && !p.published?.length ? { image: undefined } : {}) });
  }

  if (scheduled && !open) {
    const failed = auto.queued?.status === "failed";
    const retrying = auto.queued?.status === "pending" && !!auto.queued.error;
    const names = (p.accounts ?? []).map((id) => auto.accounts.find((a) => a.id === id)).filter(Boolean) as SocialAccount[];
    return (
      <div className={cn(box, failed && "bg-amber-50 ring-1 ring-amber-200")}>
        <div className="flex flex-wrap items-center gap-2">
          <span className={cn("inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[12.5px] font-semibold", failed ? "bg-amber-100 text-amber-900" : "bg-emerald-50 text-emerald-800")}>
            {failed ? <AlertTriangle className="size-4" /> : <CalendarClock className="size-4" />}{failed ? "Didn't go out" : auto.ready ? `Ziggy posts it ${whenText}` : `Scheduled for ${whenText}`}
          </span>
          <span className="flex -space-x-1">{names.map((a) => <PlatformIcon key={a.id} platform={a.platform} tile className="size-6 text-[13px] ring-2 ring-panel" />)}</span>
          <span className="ms-auto flex gap-1">
            <button type="button" onClick={() => setOpen(true)} className="rounded-full px-2.5 py-1 text-[12px] font-semibold text-ink-2 hover:bg-panel">Change</button>
            <button type="button" onClick={cancel} className="rounded-full px-2.5 py-1 text-[12px] font-semibold text-ink-3 hover:bg-panel hover:text-red-600">Don&apos;t post it</button>
          </span>
        </div>
        {(failed || retrying) && <p className="mt-2 text-[12.5px] text-amber-900">{auto.queued!.error}{retrying ? " Ziggy will try again shortly." : ""}</p>}
        {!auto.ready && <p className="mt-2 text-[12px] text-ink-3">Automatic posting isn&apos;t switched on for this app yet, so it waits in your calendar. Post it with Post now in Create, or download it.</p>}
        {links}
      </div>
    );
  }

  return (
    <div className={box}>
      {!open ? (
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" onClick={() => setOpen(true)} className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[12.5px] font-semibold text-white" style={{ background: e.colors.rim }}><Send className="size-4" />Ziggy posts it for you</button>
          <span className="text-[12px] text-ink-3">Pick the accounts and the time. Ziggy does the rest.</span>
          {links}
        </div>
      ) : (
        <div>
          <div className="flex items-center gap-2">
            <p className="flex-1 text-[13px] font-semibold">Where should it go?</p>
            <button type="button" onClick={() => { setOpen(false); setError(""); }} aria-label="Close" className="flex size-7 items-center justify-center rounded-full text-ink-3 hover:bg-panel"><X className="size-4" /></button>
          </div>
          <ul className="mt-2 flex flex-wrap gap-1.5">
            {usable.map((a) => {
              const on = picked.includes(a.id);
              return (
                <li key={a.id}>
                  <button type="button" onClick={() => setPicked((xs) => (on ? xs.filter((x) => x !== a.id) : [...xs, a.id]))} aria-pressed={on}
                    className={cn("inline-flex items-center gap-1.5 rounded-full py-1 pe-3 ps-1 text-[12.5px] font-semibold ring-1 transition", on ? "bg-panel ring-ink/40" : "bg-panel/60 text-ink-3 ring-line")}>
                    <PlatformIcon platform={a.platform} tile className="size-6 text-[13px]" />{a.name || a.handle}{on && <Check className="size-3.5 text-emerald-600" />}
                  </button>
                </li>
              );
            })}
          </ul>
          <div className="mt-3 flex flex-wrap items-end gap-2">
            <label className="text-[12px] font-semibold text-ink-3">Time
              <span className="relative mt-1 block">
                <Clock className="pointer-events-none absolute start-2.5 top-1/2 size-3.5 -translate-y-1/2 text-ink-3" />
                <input type="time" value={time} onChange={(ev) => ev.target.value && setTime(ev.target.value)} className="h-9 rounded-xl border border-line bg-panel pe-2 ps-8 text-[13.5px] font-normal text-ink outline-none focus:border-accent" />
              </span>
            </label>
            <button type="button" onClick={schedule} disabled={busy || !picked.length} className="ms-auto inline-flex h-9 items-center gap-1.5 rounded-full px-4 text-[13px] font-semibold text-white disabled:opacity-50" style={{ background: e.colors.rim }}>
              {busy ? <Loader2 className="size-4 animate-spin" /> : <CalendarClock className="size-4" />}Schedule it
            </button>
          </div>
          {slides > 1 && <p className="mt-2 text-[12px] text-ink-3">Ziggy posts the first slide. For all {slides} slides, download them and post them in the app.</p>}
          {!auto.ready && <p className="mt-2 text-[12px] text-ink-3">Automatic posting isn&apos;t switched on for this app yet. It will be kept in your calendar until it is.</p>}
          {error && <p role="alert" className="mt-2 text-[12.5px] text-red-700">{error}</p>}
        </div>
      )}
    </div>
  );
}
