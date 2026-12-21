"use client";

import { ONE_WEBSITE } from "@/lib/features";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { Archive, BarChart3, Code2, Handshake, Copy, ExternalLink, Eye, Globe, MoreHorizontal, Pencil, Rocket, Trash2, Type, Undo2, CloudOff } from "lucide-react";
import { archiveSite, deleteSite, duplicateSite, publishSite, renameSite, unpublishSite } from "@/app/actions/sites";
import { cn } from "@/lib/utils";
import { PublishAddressDialog } from "@/components/app/SiteAddress";
import { siteHref } from "@/lib/domains";

export type SiteRow = { id: string; name: string; slug: string; status: "draft" | "published" | "archived"; /** A connected website (built elsewhere): its own address. */ external?: string | null };

export function SiteActions({ site, canManage, compact }: { site: SiteRow; canManage: boolean; compact?: boolean }) {
  const [open, setOpen] = useState(false);
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<string | null>(null);
  const [pickAddress, setPickAddress] = useState(false);
  const router = useRouter();
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => { if (!ref.current?.contains(e.target as Node)) setOpen(false); };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, [open]);

  function run(fn: () => Promise<{ ok: boolean; error?: string } & Record<string, unknown>>, after?: (r: Record<string, unknown>) => void) {
    setOpen(false);
    start(async () => {
      const r = await fn();
      if (!r.ok) setMsg(r.error ?? "Something went wrong");
      else { setMsg(null); after?.(r); router.refresh(); }
    });
  }

  const item = "flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-start text-[13px] text-ink-2 hover:bg-soft hover:text-ink";
  return (
    <div className="relative" ref={ref}>
      {pickAddress && <PublishAddressDialog siteId={site.id} slug={site.slug} onClose={() => setPickAddress(false)}
        publish={async () => { const r = await publishSite(site.id); if (r.ok) { setPickAddress(false); setMsg(null); router.refresh(); window.open(r.url, "_blank", "noopener"); } return r; }} />}
      <div className="flex items-center gap-1.5">
        {!compact && site.status !== "archived" && !site.external && (
          <Link href={`/app/edit/${site.id}`} className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-ink px-3 text-[13px] font-medium text-on-ink hover:bg-ink-hover"><Pencil className="size-3.5" /> Edit</Link>
        )}
        <button onClick={() => setOpen((o) => !o)} disabled={pending} className={cn("inline-flex size-8 items-center justify-center rounded-lg border border-line-2 bg-panel text-ink-2 hover:bg-soft", pending && "animate-pulse")} aria-label="Website actions">
          <MoreHorizontal className="size-4" />
        </button>
      </div>
      {open && (
        <div className="absolute end-0 z-40 mt-1.5 w-52 rounded-xl bg-panel p-1.5 shadow-pop animate-fade-up">
          {site.external ? <>
            {site.status !== "archived" && <Link className={item} href={`/app/connect/${site.id}`}><Code2 className="size-4" />Install code</Link>}
            <a className={item} href={site.external} target="_blank" rel="noopener"><ExternalLink className="size-4" />Visit website</a>
            <button className={item} onClick={() => { const n = prompt("Rename website", site.name); if (n && n !== site.name) run(() => renameSite(site.id, n)); }}><Type className="size-4" />Rename</button>
            <Link className={item} href={`/app/analytics?site=${site.id}`}><BarChart3 className="size-4" />View analytics</Link>
          </> : <>
          {site.status !== "archived" && <Link className={item} href={`/app/edit/${site.id}`}><Pencil className="size-4" />Open editor</Link>}
          <a className={item} href={`/preview/${site.id}`} target="_blank" rel="noopener"><Eye className="size-4" />Preview draft</a>
          {site.status === "published" && <a className={item} href={siteHref(site.slug)} target="_blank" rel="noopener"><ExternalLink className="size-4" />View live site</a>}
          <div className="my-1 border-t border-line" />
          {site.status === "draft" && <button className={item} onClick={() => { setOpen(false); setPickAddress(true); }}><Rocket className="size-4" />Publish</button>}
          {site.status === "published" && <>
            <button className={item} onClick={() => run(() => publishSite(site.id))}><Rocket className="size-4" />Publish latest draft</button>
            <button className={item} onClick={() => { if (confirm("Take this website offline? Visitors will no longer be able to see it.")) run(() => unpublishSite(site.id)); }}><CloudOff className="size-4" />Unpublish</button>
          </>}
          <button className={item} onClick={() => { const n = prompt("Rename website", site.name); if (n && n !== site.name) run(() => renameSite(site.id, n)); }}><Type className="size-4" />Rename</button>
          {!ONE_WEBSITE && <button className={item} onClick={() => run(() => duplicateSite(site.id), (r) => router.push(`/app/edit/${r.siteId}`))}><Copy className="size-4" />Duplicate</button>}
          <Link className={item} href={`/app/hosting/${site.id}`}><Globe className="size-4" />Server &amp; domain</Link>
          <Link className={item} href={`/app/analytics?site=${site.id}`}><BarChart3 className="size-4" />View analytics</Link>
          {canManage && site.status !== "archived" && <Link className={item} href={`/app/hosting/${site.id}?tab=handover`}><Handshake className="size-4" />Hand over to a client</Link>}
          </>}
          <div className="my-1 border-t border-line" />
          {site.status !== "archived"
            ? <button className={item} onClick={() => { if (confirm("Archive this website? It will be unpublished and won't count towards your plan limit.")) run(() => archiveSite(site.id, true)); }}><Archive className="size-4" />Archive</button>
            : <button className={item} onClick={() => run(() => archiveSite(site.id, false))}><Undo2 className="size-4" />Restore from archive</button>}
          {canManage && <button className={cn(item, "text-bad hover:bg-bad-soft hover:text-bad")} onClick={() => { if (confirm(`Permanently delete "${site.name}"? This deletes all pages, versions, enquiries and analytics for this website and cannot be undone.`)) run(() => deleteSite(site.id)); }}><Trash2 className="size-4" />Delete</button>}
        </div>
      )}
      {msg && <div role="alert" className="absolute end-0 top-10 z-30 w-64 rounded-lg border border-bad/20 bg-bad-soft p-2.5 text-xs text-bad shadow-lg">{msg} <button onClick={() => setMsg(null)} className="ms-1 underline">Dismiss</button></div>}
    </div>
  );
}
