"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useId, useMemo, useRef, useState, useTransition } from "react";
import { ArrowUpRight, Box, ChevronDown, ChevronLeft, ChevronRight, Clock, LayoutTemplate, Loader2, Palette, Search, SlidersHorizontal, Star, Store, X } from "lucide-react";
import { createPortal } from "react-dom";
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
export function TemplateFilters({ categories, pages, looks, motions, colours, sorts, total, topCount, d3Count, suggestions, popular }: {
  categories: Option[]; pages: Option[]; looks: Option[]; motions: Option[]; colours: Colour[]; sorts: Option[]; total: number;
  /** How many top picks match the other filters. */
  topCount: number;
  /** How many 3D themes match the other filters. */
  d3Count: number;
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
  const panel = useRef<HTMLDivElement>(null);
  const rail = useRef<HTMLDivElement>(null);
  const [edges, setEdges] = useState({ start: false, end: false });
  const [away, setAway] = useState(false);

  // Arrows on the category row show only when there's more to scroll to.
  const measure = () => {
    const el = rail.current;
    if (!el) return;
    const x = Math.abs(el.scrollLeft), max = el.scrollWidth - el.clientWidth;
    setEdges({ start: x > 4, end: x < max - 4 });
  };
  const nudge = (dir: 1 | -1) => {
    const el = rail.current;
    if (!el) return;
    const rtl = getComputedStyle(el).direction === "rtl";
    el.scrollBy({ left: dir * (rtl ? -1 : 1) * el.clientWidth * 0.7 });
  };
  useEffect(() => {
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, []);

  // Watch whether the panel is on screen, to offer a way back once it isn't.
  useEffect(() => {
    const el = panel.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setAway(!e.isIntersecting && e.boundingClientRect.top < 0));
    io.observe(el);
    return () => io.disconnect();
  }, []);
  const backToSearch = () => {
    panel.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    setTimeout(() => input.current?.focus({ preventScroll: true }), 350);
  };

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
  const d3 = params.get("d3");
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
    ...(d3 ? [{ label: "3D themes", clear: () => set({ d3: null }) }] : []),
    ...(category ? [{ label: categories.find((c) => c.key === category)?.label ?? category, clear: () => set({ category: null }) }] : []),
    ...(colour ? [{ label: colours.find((c) => c.key === colour)?.label ?? colour, clear: () => set({ colour: null }) }] : []),
    ...(look ? [{ label: looks.find((c) => c.key === look)?.label ?? look, clear: () => set({ look: null }) }] : []),
    ...(pageKey ? [{ label: pages.find((c) => c.key === pageKey)?.label ?? pageKey, clear: () => set({ pages: null }) }] : []),
    ...(motion ? [{ label: motions.find((c) => c.key === motion)?.label ?? motion, clear: () => set({ motion: null }) }] : []),
  ];

  const chip = (on: boolean) => cn("inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full border px-3.5 text-[13.5px] font-medium transition",
    on ? "border-ink bg-ink text-on-ink" : "border-line-2 bg-panel text-ink-2 hover:border-ink-3 hover:text-ink");
  const seg = (on: boolean) => cn("flex h-9 items-center gap-1.5 rounded-[10px] px-3 text-[13px] font-medium transition",
    on ? "bg-panel text-ink shadow-card ring-1 ring-black/[.06] dark:ring-white/10" : "text-ink-3 hover:text-ink");
  const n = (c?: number) => (c == null ? null : <span className="text-[11.5px] tabular-nums opacity-55">{c}</span>);
  const clearAll = () => { setQ(""); heading = ""; start(() => router.replace(path, { scroll: false })); };

  return (
    <div ref={panel} className="scroll-mt-24 rounded-3xl border border-line bg-panel p-3 shadow-card sm:p-4">
      {/* 1. Search, with filters and sort beside it */}
      <div className="flex items-center gap-2">
        <div ref={box} className="relative min-w-0 flex-1">
          <label className="relative block">
            <span className="sr-only">Search themes</span>
            {pending ? <Loader2 className="pointer-events-none absolute start-4 top-1/2 size-[19px] -translate-y-1/2 animate-spin text-accent" /> : <Search className="pointer-events-none absolute start-4 top-1/2 size-[19px] -translate-y-1/2 text-ink-3" />}
            <input ref={input} value={q} role="combobox" aria-expanded={open && count > 0} aria-controls={listId} aria-autocomplete="list"
              aria-activedescendant={hi >= 0 ? `${listId}-${hi}` : undefined} autoComplete="off" spellCheck={false}
              onChange={(e) => { setQ(e.target.value); setOpen(true); setHi(-1); }}
              onFocus={() => { setRecent(readRecent()); setOpen(true); }}
              onKeyDown={onKeyDown}
              placeholder="Search, e.g. bakery or yoga"
              className="h-12 w-full rounded-2xl border border-line-2 bg-canvas ps-12 pe-12 text-[15px] outline-none transition placeholder:text-ink-3 hover:border-ink-3/60 focus:border-accent focus:bg-panel focus:ring-4 focus:ring-accent/10" />
            <span className="absolute end-3 top-1/2 flex -translate-y-1/2 items-center">
              {q ? (
                <button type="button" onClick={() => { setQ(""); input.current?.focus(); }} aria-label="Clear search" className="flex size-7 items-center justify-center rounded-full text-ink-3 hover:bg-soft hover:text-ink"><X className="size-4" /></button>
              ) : (
                <kbd aria-hidden className="hidden h-6 min-w-6 items-center justify-center rounded-md border border-line-2 bg-panel px-1.5 font-sans text-[11.5px] font-medium text-ink-3 sm:inline-flex">/</kbd>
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
          className={cn("flex h-12 shrink-0 items-center gap-2 rounded-2xl border px-3.5 text-[14px] font-semibold transition sm:px-4",
            more ? "border-ink bg-ink text-on-ink" : "border-line-2 bg-panel text-ink-2 hover:border-ink-3 hover:text-ink")}>
          <SlidersHorizontal className="size-4" /><span className="hidden sm:inline">Filters</span>
          {filtersOn > 0 && <span className={cn("flex size-5 items-center justify-center rounded-full text-[11px] font-bold", more ? "bg-on-ink text-ink" : "bg-accent text-white")}>{filtersOn}</span>}
          <ChevronDown className={cn("hidden size-4 transition sm:block", more && "rotate-180")} />
        </button>
        <label className="hidden shrink-0 md:block">
          <span className="sr-only">Sort themes</span>
          <select value={sort} onChange={(e) => set({ sort: e.target.value === "best" ? null : e.target.value })}
            className="h-12 rounded-2xl border border-line-2 bg-panel ps-4 pe-9 text-[14px] font-medium text-ink-2 outline-none transition hover:border-ink-3 focus:border-accent focus:ring-4 focus:ring-accent/10">
            {sorts.map((x) => <option key={x.key} value={x.key}>{x.label}</option>)}
          </select>
        </label>
      </div>

      {/* 2. Extra filters, folded away until asked for, each with a plain label */}
      {more && (
        <div id="template-more-filters" className="mt-3 grid gap-x-6 gap-y-4 rounded-2xl bg-soft/70 p-4 animate-fade-in sm:grid-cols-2 xl:grid-cols-4">
          <fieldset>
            <legend className="mb-1.5 text-[12px] font-semibold text-ink-2">Number of pages</legend>
            <div className="flex flex-wrap gap-0.5 rounded-xl bg-soft p-0.5">
              <button type="button" aria-pressed={!pageKey} className={seg(!pageKey)} onClick={() => set({ pages: null })}>Any</button>
              {pages.map((x) => <button key={x.key} type="button" aria-pressed={pageKey === x.key} className={seg(pageKey === x.key)} onClick={() => set({ pages: pageKey === x.key ? null : x.key })}>{x.label} {n(x.count)}</button>)}
            </div>
          </fieldset>
          <fieldset>
            <legend className="mb-1.5 text-[12px] font-semibold text-ink-2">Animation</legend>
            <div className="flex flex-wrap gap-0.5 rounded-xl bg-soft p-0.5">
              <button type="button" aria-pressed={!motion} className={seg(!motion)} onClick={() => set({ motion: null })}>Any</button>
              {motions.map((x) => <button key={x.key} type="button" aria-pressed={motion === x.key} className={seg(motion === x.key)} onClick={() => set({ motion: motion === x.key ? null : x.key })}>{x.label} {n(x.count)}</button>)}
            </div>
          </fieldset>
          <fieldset>
            <legend className="mb-1.5 text-[12px] font-semibold text-ink-2">Layout style</legend>
            <div className="flex flex-wrap gap-0.5 rounded-xl bg-soft p-0.5">
              <button type="button" aria-pressed={!look} className={seg(!look)} onClick={() => set({ look: null })}>Any</button>
              {looks.map((x) => <button key={x.key} type="button" aria-pressed={look === x.key} className={seg(look === x.key)} onClick={() => set({ look: look === x.key ? null : x.key })}>{x.label}</button>)}
            </div>
          </fieldset>
          <fieldset>
            <legend className="mb-1.5 text-[12px] font-semibold text-ink-2">Main colour{colour && <span className="font-normal text-ink-3"> · {colours.find((c) => c.key === colour)?.label}</span>}</legend>
            <div className="flex flex-wrap items-center gap-1.5 py-1.5">
              {colours.map((c) => {
                const on = colour === c.key;
                return (
                  <button key={c.key} type="button" aria-pressed={on} aria-label={`${c.label} (${c.count})`} title={`${c.label} · ${c.count}`} disabled={!c.count && !on}
                    onClick={() => set({ colour: on ? null : c.key })}
                    className={cn("relative size-6 rounded-full ring-1 ring-inset ring-black/10 dark:ring-white/25 transition hover:scale-110 disabled:cursor-not-allowed disabled:opacity-25 disabled:hover:scale-100",
                      on && "ring-2 ring-offset-2 ring-offset-soft ring-ink")}
                    style={{ background: c.swatch }} />
                );
              })}
            </div>
          </fieldset>
          <div className="flex items-center justify-between gap-3 border-t border-line pt-3 sm:col-span-2 xl:col-span-4">
            <label className="flex items-center gap-2 text-[13px] text-ink-3 md:hidden">
              Sort
              <select value={sort} onChange={(e) => set({ sort: e.target.value === "best" ? null : e.target.value })}
                className="h-9 rounded-[10px] border border-line-2 bg-panel ps-3 pe-8 text-[13px] font-medium text-ink-2 outline-none">
                {sorts.map((x) => <option key={x.key} value={x.key}>{x.label}</option>)}
              </select>
            </label>
            <span className="hidden text-[12.5px] text-ink-3 md:block">Counts show how many themes each choice would give you.</span>
            <div className="flex items-center gap-2">
              {filtersOn > 0 && <button type="button" onClick={() => set({ pages: null, motion: null, look: null, colour: null })} className="h-9 rounded-[10px] px-3 text-[13px] font-medium text-ink-3 hover:bg-panel hover:text-ink">Reset</button>}
              <button type="button" onClick={() => setMore(false)} className="h-9 rounded-[10px] bg-ink px-4 text-[13px] font-semibold text-on-ink hover:bg-ink-hover">Done</button>
            </div>
          </div>
        </div>
      )}

      {/* 3. Categories, one tidy row with arrows */}
      <div className="relative mt-3">
        <div ref={rail} onScroll={measure} className="flex gap-2 overflow-x-auto scroll-smooth [scrollbar-width:none] [&::-webkit-scrollbar]:hidden" role="group" aria-label="Category">
          <button type="button" className={chip(!category && !top && !d3)} onClick={() => set({ category: null, top: null, d3: null })} aria-pressed={!category && !top && !d3}>All themes {n(total)}</button>
          <button type="button" className={cn(chip(top), !top && "border-amber-300/80 bg-amber-50 text-amber-900 hover:border-amber-400 hover:text-amber-950 dark:border-amber-400/30 dark:bg-amber-400/10 dark:text-amber-200")} aria-pressed={top} onClick={() => set({ top: top ? null : "1" })}>
            <Star className={cn("size-3.5", top ? "fill-current" : "fill-amber-400 text-amber-500")} />Top picks {n(topCount)}
          </button>
          <button type="button" className={cn(chip(!!d3), !d3 && "border-accent/30 bg-accent-soft text-accent-ink hover:border-accent/60")} aria-pressed={!!d3} onClick={() => set({ d3: d3 ? null : "any" })}>
            <Box className="size-3.5" />3D themes {n(d3Count)}
          </button>
          <span aria-hidden className="mx-1 w-px shrink-0 self-stretch bg-line" />
          {categories.map((c) => (
            <button key={c.key} type="button" className={cn(chip(category === c.key), !c.count && category !== c.key && "opacity-40")} aria-pressed={category === c.key} onClick={() => set({ category: category === c.key ? null : c.key })}>
              {c.label} {n(c.count)}
            </button>
          ))}
        </div>
        {edges.start && (
          <button type="button" onClick={() => nudge(-1)} aria-label="Scroll categories back" className="absolute inset-y-0 start-0 flex w-12 items-center justify-start bg-gradient-to-r from-panel from-55% to-transparent rtl:bg-gradient-to-l">
            <span className="flex size-8 items-center justify-center rounded-full border border-line-2 bg-panel text-ink-2 shadow-card hover:text-ink"><ChevronLeft className="size-4 rtl:rotate-180" /></span>
          </button>
        )}
        {edges.end && (
          <button type="button" onClick={() => nudge(1)} aria-label="Scroll categories forward" className="absolute inset-y-0 end-0 flex w-12 items-center justify-end bg-gradient-to-l from-panel from-55% to-transparent rtl:bg-gradient-to-r">
            <span className="flex size-8 items-center justify-center rounded-full border border-line-2 bg-panel text-ink-2 shadow-card hover:text-ink"><ChevronRight className="size-4 rtl:rotate-180" /></span>
          </button>
        )}
      </div>

      {/* 4. What's applied, only when something is */}
      {pills.length > 0 && (
        <div className="mt-3 flex flex-wrap items-center gap-1.5 border-t border-line pt-3">
          <span className="me-1 text-[12.5px] text-ink-3">Showing</span>
          {pills.map((p) => (
            <button key={p.label} type="button" onClick={p.clear} aria-label={`Remove filter ${p.label}`}
              className="inline-flex h-7 items-center gap-1 rounded-full bg-accent-soft ps-2.5 pe-1.5 text-[12.5px] font-medium text-accent-ink transition hover:bg-accent/15">
              <span data-no-translate={p.label.startsWith("“") ? "" : undefined}>{p.label}</span><X className="size-3.5" />
            </button>
          ))}
          <button type="button" onClick={clearAll} className="ms-1 text-[12.5px] font-medium text-ink-3 underline-offset-2 hover:text-ink hover:underline">Clear all</button>
        </div>
      )}

      {/* Once the panel scrolls away, a small button brings it back. */}
      {away && createPortal(
        <div className="pointer-events-none fixed inset-x-0 bottom-6 z-30 flex justify-center animate-fade-up">
          <button type="button" onClick={backToSearch}
            className="pointer-events-auto inline-flex h-11 items-center gap-2 rounded-full bg-ink ps-4 pe-5 text-[13.5px] font-semibold text-on-ink shadow-pop transition hover:bg-ink-hover">
            <Search className="size-4" />Search &amp; filters
            {pills.length > 0 && <span className="flex size-5 items-center justify-center rounded-full bg-accent text-[11px] font-bold text-white">{pills.length}</span>}
          </button>
        </div>,
        document.body,
      )}
    </div>
  );
}
