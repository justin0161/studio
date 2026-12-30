"use client";

import { useMemo, useState } from "react";
import { Plus, Search, X } from "lucide-react";
import { SectionView, SiteFrame, type RenderCtx } from "@/components/site/SiteRenderer";
import { Thumbnail } from "@/components/site/Thumbnail";
import { createSection } from "@/lib/site/sections";
import { DESIGN_GROUPS, findDesigns, SECTION_DESIGNS, sitePhotos, withPhotos, type DesignGroup, type SectionDesign } from "@/lib/site/section-designs";
import { newId, type Section, type SiteDoc } from "@/lib/site/schema";
import { cn } from "@/lib/utils";

const CTX: RenderCtx = { basePath: "", mode: "thumb", siteId: null, pagePath: "/" };

/** Builds the section a design adds, with its layout, style and effect already set. */
export function sectionFromDesign(d: SectionDesign, photos: string[] = [], offset = 0): Section {
  const s = createSection(d.type, d.props, { ...(d.type === "cta" ? { tone: "primary" as const } : {}), ...(d.style ?? {}) });
  return { ...s, props: withPhotos(s.props, photos, offset) } as Section;
}

/**
 * The "Add a section" library: designs grouped by purpose, each shown as a live preview
 * in the website's own colours and fonts, with search.
 */
export function SectionPicker({ doc, onPick, onClose }: { doc: SiteDoc; onPick: (s: Section) => void; onClose: () => void }) {
  const [group, setGroup] = useState<DesignGroup>("popular");
  const [query, setQuery] = useState("");
  // One sample of each design, made once while the library is open.
  // Shown with the website's own photos, so every design already looks like this business.
  const photos = useMemo(() => sitePhotos(doc), [doc]);
  const samples = useMemo(() => new Map(SECTION_DESIGNS.map((d, i) => [d.id, sectionFromDesign(d, photos, i * 3)])), [photos]);
  const shown = findDesigns(group, query);
  return (
    <div className="flex h-[min(86dvh,860px)] flex-col">
      <div className="flex flex-wrap items-center gap-3 border-b border-line px-5 py-4 sm:px-6">
        <div className="min-w-0 flex-1">
          <p className="text-lg font-semibold">Add a section</p>
          <p className="text-[13px] text-ink-3">{SECTION_DESIGNS.length} designs, shown in your colours and fonts. You can change everything afterwards.</p>
        </div>
        <label className="relative order-last w-full sm:order-none sm:w-64">
          <Search className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-ink-3" />
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search, e.g. photos, prices" aria-label="Search designs"
            className="h-10 w-full rounded-xl bg-soft ps-9 pe-3 text-[14px] outline-none ring-1 ring-transparent focus:bg-panel focus:ring-accent" />
        </label>
        <button onClick={onClose} className="grid size-9 place-items-center rounded-xl text-ink-2 hover:bg-soft" aria-label="Close"><X className="size-4" /></button>
      </div>
      <div className="flex min-h-0 flex-1 flex-col sm:flex-row">
        <nav aria-label="Kinds of section" className="flex shrink-0 gap-1 overflow-x-auto border-b border-line px-4 py-2 sm:w-52 sm:flex-col sm:overflow-visible sm:border-b-0 sm:border-e sm:px-3 sm:py-4">
          {DESIGN_GROUPS.map((g) => {
            const on = !query && g.id === group;
            return (
              <button key={g.id} onClick={() => { setGroup(g.id); setQuery(""); }} aria-current={on || undefined}
                className={cn("flex shrink-0 items-center justify-between gap-2 rounded-xl px-3 py-2 text-start text-[13.5px] font-medium transition", on ? "bg-accent/10 text-accent" : "text-ink-2 hover:bg-soft hover:text-ink")}>
                {g.label}
                <span className="hidden text-[11.5px] tabular-nums text-ink-3 sm:inline">{SECTION_DESIGNS.filter((d) => d.groups.includes(g.id)).length}</span>
              </button>
            );
          })}
        </nav>
        <div className="min-h-0 flex-1 overflow-y-auto p-4 sm:p-5">
          {query && <p className="mb-3 text-[13px] text-ink-3">{shown.length ? `${shown.length} design${shown.length === 1 ? "" : "s"} for "${query}"` : `Nothing matches "${query}". Try "photos", "prices" or "reviews".`}</p>}
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {shown.map((d) => (
              <button key={d.id} onClick={() => onPick({ ...structuredClone(samples.get(d.id)!), id: newId("s") })}
                className="group flex flex-col overflow-hidden rounded-2xl bg-panel text-start ring-1 ring-line transition duration-300 hover:-translate-y-1 hover:shadow-[0_24px_50px_-24px_rgba(40,20,120,.45)] hover:ring-accent/50 focus-visible:ring-2 focus-visible:ring-accent">
                <span className="relative block overflow-hidden bg-soft">
                  <Thumbnail width={1280} aspect={0.6} className="[content-visibility:auto]">
                    <SiteFrame doc={doc}><SectionView section={samples.get(d.id)!} ctx={CTX} /></SiteFrame>
                  </Thumbnail>
                  {d.fresh && <span className="absolute start-2.5 top-2.5 rounded-full bg-ink px-2 py-0.5 text-[11px] font-semibold text-on-ink">New</span>}
                  <span className="absolute inset-0 grid place-items-center bg-ink/0 opacity-0 transition group-hover:bg-ink/25 group-hover:opacity-100">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-panel px-4 py-2 text-[13px] font-semibold text-ink shadow-lg"><Plus className="size-4" />Add this</span>
                  </span>
                </span>
                <span className="block px-3.5 py-3">
                  <span className="block text-[14px] font-semibold leading-tight">{d.name}</span>
                  <span className="mt-0.5 block text-[12.5px] leading-snug text-ink-3">{d.blurb}</span>
                </span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
