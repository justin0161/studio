"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { Loader2, Search, X } from "lucide-react";
import { cn } from "@/lib/utils";

type Option = { key: string; label: string; count?: number };

/** Search box and filters for the template library. State lives in the URL, so results can be shared and the back button works. */
export function TemplateFilters({ categories, pages, looks, motions, total }: { categories: Option[]; pages: Option[]; looks: Option[]; motions: Option[]; total: number }) {
  const router = useRouter();
  const path = usePathname();
  const params = useSearchParams();
  const [pending, start] = useTransition();
  const [q, setQ] = useState(params.get("q") ?? "");
  const first = useRef(true);

  const set = (patch: Record<string, string | null>) => {
    const next = new URLSearchParams(params.toString());
    for (const [k, v] of Object.entries(patch)) { if (v) next.set(k, v); else next.delete(k); }
    next.delete("show");
    const s = next.toString();
    start(() => router.replace(s ? `${path}?${s}` : path, { scroll: false }));
  };

  // Search as you type, after a short pause.
  useEffect(() => {
    if (first.current) { first.current = false; return; }
    const t = setTimeout(() => set({ q: q.trim() || null }), 250);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q]);

  const category = params.get("category");
  const pageKey = params.get("pages");
  const look = params.get("look");
  const motion = params.get("motion");
  const active = !!(params.get("q") || category || pageKey || look || motion);

  const chip = (on: boolean) => cn("inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full border px-3 text-[13px] font-medium transition",
    on ? "border-ink bg-ink text-white" : "border-line-2 bg-panel text-ink-2 hover:border-ink-3 hover:text-ink");

  return (
    <div className="sticky top-[var(--app-top)] z-20 -mx-4 border-b border-line/70 bg-canvas/85 px-4 pb-4 pt-3 backdrop-blur-xl sm:-mx-8 sm:px-8 lg:-mx-10 lg:px-10">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
        <label className="relative flex-1">
          <span className="sr-only">Search templates</span>
          {pending ? <Loader2 className="absolute left-4 top-1/2 size-[18px] -translate-y-1/2 animate-spin text-ink-3" /> : <Search className="absolute left-4 top-1/2 size-[18px] -translate-y-1/2 text-ink-3" />}
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search by business, style or feature, e.g. bakery, dark, one page…"
            className="h-10 w-full rounded-xl border border-line-2 bg-panel pl-11 pr-10 text-[14px] outline-none transition placeholder:text-ink-3 focus:border-accent focus:ring-4 focus:ring-accent/10" />
          {q && <button type="button" onClick={() => setQ("")} aria-label="Clear search" className="absolute right-3 top-1/2 flex size-7 -translate-y-1/2 items-center justify-center rounded-full text-ink-3 hover:bg-soft hover:text-ink"><X className="size-4" /></button>}
        </label>
        <div className="flex flex-wrap items-center gap-2">
          <select aria-label="Number of pages" value={pageKey ?? ""} onChange={(e) => set({ pages: e.target.value || null })}
            className="h-10 rounded-xl border border-line-2 bg-panel px-3 text-[13.5px] font-medium outline-none focus:border-ink">
            <option value="">Any number of pages</option>
            {pages.map((p) => <option key={p.key} value={p.key}>{p.label} ({p.count})</option>)}
          </select>
          <select aria-label="Animation" value={motion ?? ""} onChange={(e) => set({ motion: e.target.value || null })}
            className="h-10 rounded-xl border border-line-2 bg-panel px-3 text-[13.5px] font-medium outline-none focus:border-ink">
            <option value="">Any animation</option>
            {motions.map((m) => <option key={m.key} value={m.key}>{m.label} ({m.count})</option>)}
          </select>
          <div className="flex h-10 items-center rounded-xl border border-line-2 bg-panel p-1" role="group" aria-label="Style">
            {[{ key: "", label: "All styles" }, ...looks].map((l) => (
              <button key={l.key || "all"} type="button" aria-pressed={(look ?? "") === l.key} onClick={() => set({ look: l.key || null })}
                className={cn("h-full rounded-lg px-2.5 text-[13px] font-medium transition", (look ?? "") === l.key ? "bg-soft text-ink shadow-[inset_0_0_0_1px_rgba(9,9,11,.06)]" : "text-ink-3 hover:text-ink")}>{l.label}</button>
            ))}
          </div>
        </div>
      </div>
      <div className="mt-3 flex gap-2 overflow-x-auto pb-0.5 [scrollbar-width:none]" role="group" aria-label="Category">
        <button type="button" className={chip(!category)} onClick={() => set({ category: null })} aria-pressed={!category}>All <span className="opacity-60">{total}</span></button>
        {categories.map((c) => (
          <button key={c.key} type="button" className={chip(category === c.key)} aria-pressed={category === c.key} onClick={() => set({ category: category === c.key ? null : c.key })}>
            {c.label} <span className="opacity-60">{c.count}</span>
          </button>
        ))}
      </div>
      {active && (
        <button type="button" onClick={() => { setQ(""); start(() => router.replace(path, { scroll: false })); }} className="mt-2 text-[13px] font-medium text-ink-3 underline-offset-2 hover:text-ink hover:underline">Clear all filters</button>
      )}
    </div>
  );
}
