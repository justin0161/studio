"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition, type ReactNode } from "react";
import { ArrowRight, Globe, Loader2, Pencil, Plus } from "lucide-react";
import { switchSite } from "@/app/actions/current-site";
import { createWorkspace, switchWorkspace } from "@/app/actions/workspace";
import { cn } from "@/lib/utils";

export type GalleryWebsite = {
  id: string;
  name: string;
  workspaceId: string;
  workspaceName: string;
  address: string;
  /** "Live", "Draft", "Connected" or "Not connected". */
  status: string;
  live: boolean;
  /** Where its own work happens: the editor, or the connect page for a website built elsewhere. */
  editHref: string;
  /** A picture of the website (rendered on the server). */
  preview: ReactNode;
};

/**
 * Website overview: every website you've made, big, as cards you can click. The one you're on says so
 * and opens its editor; any other one becomes the website the dashboard shows (switching workspace if
 * it lives in another one).
 */
export function WebsitesGallery({ sites, currentId, currentWorkspaceId, canCreate }: { sites: GalleryWebsite[]; currentId: string; currentWorkspaceId: string; canCreate: boolean }) {
  const router = useRouter();
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [, start] = useTransition();

  const open = (s: GalleryWebsite) => {
    setBusy(s.id); setError("");
    start(async () => {
      if (s.workspaceId !== currentWorkspaceId) {
        const w = await switchWorkspace(s.workspaceId);
        if (!w.ok) { setBusy(null); setError(w.error); return; }
      }
      const r = await switchSite(s.id);
      if (!r.ok) { setBusy(null); setError(r.error); return; }
      // Switching website opens its dashboard.
      router.push("/app/website");
      router.refresh();
      setBusy(null);
    });
  };

  return (
    <section aria-labelledby="your-websites" className="mb-9">
      <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-1">
        <div>
          <h2 id="your-websites" className="text-[1.35rem] font-semibold tracking-[-0.02em]">
            Your websites <span className="ms-1 font-normal tabular-nums text-ink-3">{sites.length}</span>
          </h2>
          <p className="mt-0.5 text-[13.5px] text-ink-3">Click a website to work on it.</p>
        </div>
        <Link href="/app/sites" className="inline-flex items-center gap-1 text-[13px] font-medium text-ink-3 hover:text-ink">See them all<ArrowRight className="size-3.5 rtl:rotate-180" /></Link>
      </div>
      {error && <p role="alert" className="mt-3 rounded-xl bg-bad-soft px-3 py-2 text-[13px] text-bad">{error}</p>}

      <ul className="mt-4 grid gap-5 sm:grid-cols-2 2xl:grid-cols-3">
        {sites.map((s) => {
          const here = s.id === currentId;
          const loading = busy === s.id;
          const body = (
            <>
              {/* The website, in a browser window */}
              <div className="relative m-2 mb-0 overflow-hidden rounded-[16px] bg-soft ring-1 ring-ink/[.06]">
                <div className="flex items-center gap-1.5 border-b border-ink/[.06] bg-panel px-3 py-2">
                  <span className="size-2 rounded-full bg-[#ff5f57]" /><span className="size-2 rounded-full bg-[#febc2e]" /><span className="size-2 rounded-full bg-[#28c840]" />
                  <span className="ms-2 flex min-w-0 flex-1 items-center justify-center gap-1 truncate rounded-md bg-soft px-2 py-0.5 text-[11px] text-ink-3">
                    <Globe className="size-3 shrink-0" /><span className="truncate">{s.address}</span>
                  </span>
                </div>
                <div className="relative aspect-[16/10] overflow-hidden">
                  <div className="absolute inset-0 transition duration-700 group-hover:scale-[1.03]">{s.preview}</div>
                  <span className="absolute inset-0 z-10 flex items-center justify-center bg-black/0 opacity-0 transition duration-300 group-hover:bg-black/30 group-hover:opacity-100 group-focus-visible:bg-black/30 group-focus-visible:opacity-100">
                    <span className="inline-flex items-center gap-2 rounded-full bg-white px-4 py-2 text-[13px] font-semibold text-zinc-950 shadow-lg">
                      {here ? <><Pencil className="size-3.5" />Open editor</> : <>Work on this website<ArrowRight className="size-3.5 rtl:rotate-180" /></>}
                    </span>
                  </span>
                  {loading && <span className="absolute inset-0 z-20 flex items-center justify-center bg-panel/70 backdrop-blur-sm"><Loader2 className="size-6 animate-spin text-ink-2" /></span>}
                  {here && <span className="absolute start-3 top-3 z-10 inline-flex items-center gap-1.5 rounded-full bg-accent px-2.5 py-1 text-[11.5px] font-semibold text-white shadow-lg">You&apos;re working on this</span>}
                </div>
              </div>
              <div className="flex items-center gap-3 px-4 pb-4 pt-3">
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[16px] font-semibold tracking-[-0.01em]">{s.name}</p>
                  <p className="truncate text-[12.5px] text-ink-3">{s.workspaceName}</p>
                </div>
                <span className={cn("inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-[12px] font-semibold", s.live ? "bg-good-soft text-good" : "bg-warn-soft text-warn")}>
                  <span className="relative flex size-1.5">
                    {s.live && <span className="absolute inset-0 animate-ping rounded-full bg-good opacity-60" />}
                    <span className={cn("relative size-1.5 rounded-full", s.live ? "bg-good" : "bg-[#f59e0b]")} />
                  </span>
                  {s.status}
                </span>
              </div>
            </>
          );
          const card = cn("group block h-full overflow-hidden rounded-[22px] bg-panel text-start shadow-card transition duration-300 hover:-translate-y-0.5 hover:shadow-lift focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent",
            here ? "ring-2 ring-inset ring-accent/60" : "ring-1 ring-inset ring-line/60");
          return (
            <li key={s.id}>
              {here
                ? <Link href={s.editHref} aria-label={`${s.name}: you're working on this website. Open the editor`} className={card}>{body}</Link>
                : <button type="button" onClick={() => open(s)} disabled={!!busy} aria-label={`Work on ${s.name}`} className={cn(card, "w-full disabled:cursor-wait")}>{body}</button>}
            </li>
          );
        })}
        {canCreate && <AddWebsite />}
      </ul>
    </section>
  );
}

/** A new website gets its own workspace, so everything about it stays separate. Name it, then choose to build or connect. */
function AddWebsite() {
  const router = useRouter();
  const [making, setMaking] = useState(false);
  const [name, setName] = useState("");
  const [error, setError] = useState("");
  const [pending, start] = useTransition();
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = name.trim();
    if (!clean) { setError("Please enter a name."); return; }
    setError("");
    start(async () => {
      const r = await createWorkspace(clean);
      if (!r.ok) { setError(r.error); return; }
      router.push("/app");
      router.refresh();
    });
  };
  const tile = "flex h-full min-h-[260px] flex-col items-center justify-center gap-3 rounded-[22px] border-2 border-dashed border-line-2 p-6 text-center transition";
  if (!making) {
    return (
      <li>
        <button type="button" onClick={() => setMaking(true)} className={cn(tile, "group w-full hover:border-accent/50 hover:bg-accent/[.03]")}>
          <span className="flex size-14 items-center justify-center rounded-2xl bg-accent/10 text-accent transition group-hover:scale-105"><Plus className="size-6" strokeWidth={2.5} /></span>
          <span className="text-[15px] font-semibold">Add another website</span>
          <span className="max-w-[16rem] text-[13px] text-ink-3">It gets its own workspace, so its enquiries, apps and AI team stay separate.</span>
        </button>
      </li>
    );
  }
  return (
    <li>
      <form onSubmit={submit} className={cn(tile, "border-accent/50 bg-accent/[.03]")}>
        <label htmlFor="new-website-name" className="text-[15px] font-semibold">What&apos;s it called?</label>
        <input id="new-website-name" autoFocus value={name} onChange={(e) => setName(e.target.value)} maxLength={80} placeholder="e.g. Bloom Florist"
          className="h-11 w-full max-w-[18rem] rounded-xl bg-panel px-3.5 text-[14px] ring-1 ring-inset ring-line outline-none transition focus:ring-2 focus:ring-accent" />
        {error && <p role="alert" className="text-[12.5px] text-bad">{error}</p>}
        <div className="flex gap-2">
          <button type="button" onClick={() => { setMaking(false); setError(""); }} className="h-10 rounded-full px-4 text-[13.5px] font-medium text-ink-3 transition hover:text-ink">Cancel</button>
          <button type="submit" disabled={pending} className="inline-flex h-10 items-center gap-1.5 rounded-full bg-ink px-4 text-[13.5px] font-semibold text-on-ink transition hover:bg-ink-hover disabled:opacity-70">
            {pending ? <Loader2 className="size-4 animate-spin" /> : <Plus className="size-4" />}Create
          </button>
        </div>
      </form>
    </li>
  );
}
