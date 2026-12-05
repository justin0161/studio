"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useId, useMemo, useRef, useState, useTransition } from "react";
import { ArrowUpRight, Clock, LayoutTemplate, Loader2, Palette, Search, SlidersHorizontal, Sparkles, Star, Store, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { suggest, type Suggestion } from "@/lib/site/template-suggest";

type Option = { key: string; label: string; count?: number };
type Colour = Option & { swatch: string };

const RECENT_KEY = "caspa.templateSearches";
function readRecent(): string[] {
  try { const v = JSON.parse(localStorage.getItem(RECENT_KEY) ?? "[]"); return Array.isArray(v) ? v.filter((x) => typeof x === "string").slice(0, 5) : []; } catch { return []; }
}
function saveRecent(q: string) {
  try { localStorage.setItem(RECENT_KEY, JSON.stringify([q, ...readRecent().filter((x) => x.toLowerCase() !== q.toLowerCase())].slice(0, 5))); } catch { /* private mode */ }
}

// The address the filters are heading to while a navigation is still in flight, so quick
// successive changes (typing, then picking a category) build on each other instead of
// one overwriting the other.
let heading: string | null = null;
const current = () => new URLSearchParams(heading ?? window.location.search);

const KIND_ICON = { business: Store, category: LayoutTemplate, colour: Palette, template: ArrowUpRight };

/** Search box and filters for the template library. State lives in the URL, so results can be shared and the back button works. */
export function TemplateFilters({ categories, pages, looks, motions, colours, sorts, total, topCount, suggestions, popular }: {
  categories: Option[]; pages: Option[]; looks: Option[]; motions: Option[]; colours: Colour[]; sorts: Option[]; total: number;
  /** How many top picks match the other filters. */
  topCount: number;
  suggestions: Suggestion[]; popular: string[];
}) {
  const router = useRouter();
  const path = usePathname();
  const params = useSearchParams();
  const [pending, start] = useTransition();
  const [q, setQ] = useState(params.get("q") ?? "");
  const [open, setOpen] = useState(false);
  const [hi, setHi] = useState(-1);
  const [recent, setRecent] = useState<string[]>([]);
  const [more, setMore] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const listId = useId();

  const set = (patch: Record<string, string | null>) => {
    const next = current();
    for (const [k, v] of Object.entries(patch)) { if (v) next.set(k, v); else next.delete(k); }
    next.delete("show");
    const s = next.toString();
    heading = s;
    start(() => router.replace(s ? `${path}?${s}` : path, { scroll: false }));
  };

  // Search as you type, after a short pause.
  useEffect(() => {
    if ((params.get("q") ?? "") === q.trim()) return;
    const t = setTimeout(() => { if ((current().get("q") ?? "") !== q.trim()) set({ q: q.trim() || null }); }, 220);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q]);

  // Once the page has caught up, the address bar is the source of truth again.
  useEffect(() => { if (heading !== null && params.toString() === heading) heading = null; }, [params]);
  useEffect(() => () => { heading = null; }, []);

  // "/" jumps to the search box, like most search pages.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (e.key === "/" && !e.metaKey && !e.ctrlKey && !/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName) && !t.isContentEditable) { e.preventDefault(); input.current?.focus(); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  // Close the suggestions when clicking elsewhere.
  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => { if (!box.current?.contains(e.target as Node)) setOpen(false); };
    document.addEventListener("pointerdown", onDown);
    return () => document.removeEventListener("pointerdown", onDown);
  }, [open]);

  const category = params.get("category");
  const pageKey = params.get("pages");
  const look = params.get("look");
  const motion = params.get("motion");
  const colour = params.get("colour");
  const top = params.get("top") === "1";
  const sort = params.get("sort") ?? "best";

  const typed = q.trim();
  const items = useMemo(() => suggest(suggestions, typed), [suggestions, typed]);

  const choose = (s: Suggestion) => {
    setOpen(false); setHi(-1);
    if (s.kind === "template" && s.id) { router.push(`/app/templates/${s.id}`); return; }
    if (s.kind === "category") { setQ(""); set({ q: null, category: s.category ?? null }); return; }
    if (s.kind === "colour") { setQ(""); set({ q: null, colour: s.colour ?? null }); return; }
    const text = s.q ?? s.label;
    saveRecent(text); setQ(text);
  };
  const runSearch = (text: string) => { setOpen(false); setHi(-1); setQ(text); if (text.trim()) saveRecent(text.trim()); };

  const emptyList = [...recent.map((r) => ({ kind: "recent" as const, label: r })), ...popular.filter((p) => !recent.includes(p)).slice(0, 8 - Math.min(recent.length, 3)).map((p) => ({ kind: "popular" as const, label: p }))];
  const count = typed ? items.length : emptyList.length;

  const onKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "ArrowDown") { e.preventDefault(); setOpen(true); setHi((h) => Math.min(count - 1, h + 1)); }
    else if (e.key === "ArrowUp") { e.preventDefault(); setHi((h) => Math.max(-1, h - 1)); }
    else if (e.key === "Escape") { if (open) { setOpen(false); setHi(-1); } else if (q) setQ(""); }
    else if (e.key === "Enter") {
      e.preventDefault();
      if (hi >= 0 && typed && items[hi]) choose(items[hi]);
      else if (hi >= 0 && !typed && emptyList[hi]) runSearch(emptyList[hi].label);
      else runSearch(q);
    }
  };

  const filtersOn = [pageKey, motion, look, colour].filter(Boolean).length;
  const pills: { label: string; clear: () => void }[] = [
    ...(params.get("q") ? [{ label: `“${params.get("q")}”`, clear: () => { setQ(""); } }] : []),
    ...(top ? [{ label: "Top picks", clear: () => set({ top: null }) }] : []),
    ...(category ? [{ label: categories.find((c) => c.key === category)?.label ?? category, clear: () => set({ category: null }) }] : []),
    ...(colour ? [{ label: colours.find((c) => c.key === colour)?.label ?? colour, clear: () => set({ colour: null }) }] : []),
    ...(look ? [{ label: looks.find((c) => c.key === look)?.label ?? look, clear: () => set({ look: null }) }] : []),
    ...(pageKey ? [{ label: pages.find((c) => c.key === pageKey)?.label ?? pageKey, clear: () => set({ pages: null }) }] : []),
    ...(motion ? [{ label: motions.find((c) => c.key === motion)?.label ?? motion, clear: () => set({ motion: null }) }] : []),
  ];

  const chip = (on: boolean) => cn("inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full border px-3 text-[13px] font-medium transition",
    on ? "border-ink bg-ink text-on-ink" : "border-line-2 bg-panel text-ink-2 hover:border-ink-3 hover:text-ink");
  const select = "h-9 rounded-[10px] border border-line-2 bg-panel ps-3 pe-8 text-[13px] font-medium text-ink-2 outline-none transition hover:border-ink-3 focus:border-accent focus:ring-4 focus:ring-accent/10";

  return (
    <div className="sticky top-[var(--app-top)] z-20 -mx-4 border-b border-line/70 bg-canvas/90 px-4 pb-3 pt-3 backdrop-blur-xl sm:-mx-8 sm:px-8 lg:-mx-10 lg:px-10">
      <div className="flex items-center gap-2">
        <div ref={box} className="relative flex-1">
          <label className="relative block">
            <span className="sr-only">Search themes</span>
            {pending ? <Loader2 className="pointer-events-none absolute start-4 top-1/2 size-[19px] -translate-y-1/2 animate-spin text-accent" /> : <Search className="pointer-events-none absolute start-4 top-1/2 size-[19px] -translate-y-1/2 text-ink-3" />}
            <input ref={input} value={q} role="combobox" aria-expanded={open && count > 0} aria-controls={listId} aria-autocomplete="list"
              aria-activedescendant={hi >= 0 ? `${listId}-${hi}` : undefined} autoComplete="off" spellCheck={false}
              onChange={(e) => { setQ(e.target.value); setOpen(true); setHi(-1); }}
              onFocus={() => { setRecent(readRecent()); setOpen(true); }}
              onKeyDown={onKeyDown}
              placeholder="Search themes, e.g. bakery, dark green, one page wedding"
              className="h-12 w-full rounded-2xl border border-line-2 bg-panel ps-12 pe-20 text-[15px] shadow-[0_1px_2px_rgba(17,17,24,.04)] outline-none transition placeholder:text-ink-3 hover:border-ink-3/60 focus:border-accent focus:shadow-[0_10px_30px_-14px_rgba(91,76,255,.45)] focus:ring-4 focus:ring-accent/10" />
            <span className="absolute end-3 top-1/2 flex -translate-y-1/2 items-center gap-1.5">
              {q ? (
                <button type="button" onClick={() => { setQ(""); input.current?.focus(); }} aria-label="Clear search" className="flex size-7 items-center justify-center rounded-full text-ink-3 hover:bg-soft hover:text-ink"><X className="size-4" /></button>
              ) : (
                <kbd aria-hidden className="hidden h-6 min-w-6 items-center justify-center rounded-md border border-line-2 bg-soft px-1.5 font-sans text-[11.5px] font-medium text-ink-3 sm:inline-flex">/</kbd>
              )}
            </span>
          </label>

          {open && count > 0 && (
            <div className="absolute inset-x-0 top-[calc(100%+6px)] z-30 overflow-hidden rounded-2xl border border-line bg-panel p-1.5 shadow-[0_24px_60px_-20px_rgba(17,17,24,.35)] animate-fade-in">
              {!typed && <p className="px-3 pb-1 pt-2 text-[11.5px] font-semibold text-ink-3">{recent.length ? "Recent and popular" : "Popular searches"}</p>}
              <ul id={listId} role="listbox" aria-label="Suggestions" className="max-h-[min(60vh,420px)] overflow-y-auto">
                {typed ? items.map((s, i) => {
                  const I = KIND_ICON[s.kind];
                  return (
                    <li key={`${s.kind}-${s.id ?? s.label}`} id={`${listId}-${i}`} role="option" aria-selected={hi === i}
                      onPointerDown={(e) => e.preventDefault()} onClick={() => choose(s)} onPointerMove={() => setHi(i)}
                      className={cn("flex cursor-pointer items-center gap-3 rounded-xl px-3 py-2 text-[14px]", hi === i ? "bg-soft" : "")}>
                      <span className={cn("flex size-8 shrink-0 items-center justify-center rounded-lg", s.kind === "template" ? "bg-accent-soft text-accent" : "bg-soft text-ink-2")}>
                        {s.kind === "colour" ? <span className="size-4 rounded-full ring-1 ring-black/10" style={{ background: colours.find((c) => c.key === s.colour)?.swatch }} /> : <I className="size-4" />}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate font-medium text-ink">{s.label}</span>
                        <span className="block truncate text-[12px] text-ink-3">
                          {s.kind === "template" ? `Theme · ${s.hint}` : s.kind === "category" ? "Category" : s.kind === "colour" ? "Colour" : "Business type"}
                        </span>
                      </span>
                      {s.count != null && <span className="rounded-md bg-soft px-1.5 py-0.5 text-[11.5px] tabular-nums text-ink-3">{s.count}</span>}
                    </li>
                  );
                }) : emptyList.map((s, i) => (
                  <li key={`${s.kind}-${s.label}`} id={`${listId}-${i}`} role="option" aria-selected={hi === i}
                    onPointerDown={(e) => e.preventDefault()} onClick={() => runSearch(s.label)} onPointerMove={() => setHi(i)}
                    className={cn("flex cursor-pointer items-center gap-3 rounded-xl px-3 py-2 text-[14px] text-ink-2", hi === i ? "bg-soft text-ink" : "")}>
                    {s.kind === "recent" ? <Clock className="size-4 shrink-0 text-ink-3" /> : <Search className="size-4 shrink-0 text-ink-3" />}
                    <span className="flex-1 truncate">{s.label}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
        <button type="button" onClick={() => setMore((m) => !m)} aria-expanded={more} aria-controls="template-more-filters" aria-label={filtersOn ? `Filters (${filtersOn} on)` : "Filters"}
          className={cn("relative flex h-12 shrink-0 items-center gap-2 rounded-2xl border px-3.5 text-[13.5px] font-semibold transition lg:hidden", more || filtersOn ? "border-ink bg-ink text-on-ink" : "border-line-2 bg-panel text-ink-2")}>
          <SlidersHorizontal className="size-4" /><span className="hidden sm:inline">Filters</span>
          {filtersOn > 0 && <span className="flex size-5 items-center justify-center rounded-full bg-on-ink text-[11px] font-bold text-ink">{filtersOn}</span>}
        </button>
      </div>

      <div id="template-more-filters" className={cn("mt-3 flex-wrap items-center gap-2", more ? "flex" : "hidden lg:flex")}>
        <select aria-label="Number of pages" value={pageKey ?? ""} onChange={(e) => set({ pages: e.target.value || null })} className={select}>
          <option value="">Any pages</option>
          {pages.map((p) => <option key={p.key} value={p.key}>{p.label} ({p.count})</option>)}
        </select>
        <select aria-label="Animation" value={motion ?? ""} onChange={(e) => set({ motion: e.target.value || null })} className={select}>
          <option value="">Any animation</option>
          {motions.map((m) => <option key={m.key} value={m.key}>{m.label} ({m.count})</option>)}
        </select>
        <div className="flex h-9 items-center rounded-[10px] border border-line-2 bg-panel p-0.5" role="group" aria-label="Style">
          {[{ key: "", label: "All styles" }, ...looks].map((l) => (
            <button key={l.key || "all"} type="button" aria-pressed={(look ?? "") === l.key} onClick={() => set({ look: l.key || null })}
              className={cn("h-full rounded-lg px-2.5 text-[13px] font-medium transition", (look ?? "") === l.key ? "bg-soft text-ink shadow-[inset_0_0_0_1px_rgba(9,9,11,.06)]" : "text-ink-3 hover:text-ink")}>{l.label}</button>
          ))}
        </div>
        <div className="flex h-9 items-center gap-1 rounded-[10px] border border-line-2 bg-panel px-2" role="group" aria-label="Colour">
          <Palette className="me-0.5 size-4 text-ink-3" aria-hidden />
          {colours.map((c) => {
            const on = colour === c.key;
            return (
              <button key={c.key} type="button" aria-pressed={on} aria-label={`${c.label} (${c.count})`} title={`${c.label} · ${c.count}`} disabled={!c.count && !on}
                onClick={() => set({ colour: on ? null : c.key })}
                className={cn("relative size-[18px] rounded-full ring-1 ring-inset ring-black/10 dark:ring-white/25 transition hover:scale-110 disabled:cursor-not-allowed disabled:opacity-25 disabled:hover:scale-100",
                  on && "ring-2 ring-offset-2 ring-offset-panel ring-ink")}
                style={{ background: c.swatch }} />
            );
          })}
        </div>
        <label className="ms-auto flex items-center gap-2 text-[13px] text-ink-3">
          <span className="hidden sm:inline">Sort</span>
          <select aria-label="Sort themes" value={sort} onChange={(e) => set({ sort: e.target.value === "best" ? null : e.target.value })} className={select}>
            {sorts.map((s) => <option key={s.key} value={s.key}>{s.label}</option>)}
          </select>
        </label>
      </div>

      <div className="relative mt-3">
        <div className="flex gap-2 overflow-x-auto pb-0.5 [mask-image:linear-gradient(to_right,#000_92%,transparent)] [scrollbar-width:none] rtl:[mask-image:linear-gradient(to_left,#000_92%,transparent)]" role="group" aria-label="Category">
          <button type="button" className={chip(!category)} onClick={() => set({ category: null })} aria-pressed={!category}><Sparkles className="size-3.5" />All <span className="opacity-60">{total}</span></button>
          <button type="button" className={cn(chip(top), !top && "border-amber-300/70 dark:border-amber-400/30")} aria-pressed={top} onClick={() => set({ top: top ? null : "1" })}>
            <Star className={cn("size-3.5", top ? "fill-current" : "fill-amber-400 text-amber-500")} />Top picks <span className="opacity-60">{topCount}</span>
          </button>
          {categories.map((c) => (
            <button key={c.key} type="button" className={cn(chip(category === c.key), !c.count && category !== c.key && "opacity-45")} aria-pressed={category === c.key} onClick={() => set({ category: category === c.key ? null : c.key })}>
              {c.label} <span className="opacity-60">{c.count}</span>
            </button>
          ))}
        </div>
      </div>

      {pills.length > 0 && (
        <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
          {pills.map((p) => (
            <button key={p.label} type="button" onClick={p.clear} aria-label={`Remove filter ${p.label}`}
              className="inline-flex h-7 items-center gap-1 rounded-full bg-accent-soft ps-2.5 pe-1.5 text-[12.5px] font-medium text-accent-ink transition hover:bg-accent/15">
              <span data-no-translate={p.label.startsWith("“") ? "" : undefined}>{p.label}</span><X className="size-3.5" />
            </button>
          ))}
          <button type="button" onClick={() => { setQ(""); heading = ""; start(() => router.replace(path, { scroll: false })); }} className="ms-1 text-[12.5px] font-medium text-ink-3 underline-offset-2 hover:text-ink hover:underline">Clear all</button>
        </div>
      )}
    </div>
  );
}
