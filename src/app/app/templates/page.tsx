import type { Metadata } from "next";
import Link from "next/link";
import { Box, ChevronDown, Eye, LayoutTemplate, SearchX, Sparkles, Star, Store } from "lucide-react";
import { Thumbnail } from "@/components/site/Thumbnail";
import { SiteRenderer } from "@/components/site/SiteRenderer";
import { ButtonLink, PageHeader } from "@/components/ui";
import { getContext } from "@/lib/data";
import {
  LOOK_FILTERS, MOTION_FILTERS, PAGE_FILTERS, TEMPLATES, TEMPLATE_CATEGORIES, buildTemplate, categoryLabel, fontLabel, industryOf, pageCount,
} from "@/lib/site/templates";
import { COLOUR_FILTERS, SORTS, searchTemplateLibrary, suggestionIndex, type TemplateFilters as Filters } from "@/lib/site/template-search";
import { TemplateFilters } from "./TemplateFilters";
import { CATEGORY_LABELS, COLOUR_LABELS, DIRECTORY_LABELS, LOOK_LABELS, MOTION_LABELS, PAGE_LABELS, SORT_LABELS, labelFor } from "./labels";
import { BUSINESS_DIRECTORY } from "@/lib/site/business-directory";
import { UseTemplateButton } from "./UseTemplateButton";
import { ThreeDShowcase, type DimensionTile } from "./ThreeDShowcase";
import { DIMENSIONS, dimensionPhotos, dimensionsOf } from "@/lib/site/three-d";

export const metadata: Metadata = { title: "Themes Library" };

const PAGE_SIZE = 24;

export default async function TemplatesPage({ searchParams }: { searchParams: Promise<{ q?: string; category?: string; pages?: string; look?: string; motion?: string; colour?: string; sort?: string; top?: string; d3?: string; show?: string }> }) {
  const ctx = await getContext();
  const sp = await searchParams;
  const filters: Filters = { q: sp.q?.slice(0, 80), category: sp.category, pages: sp.pages, look: sp.look, motion: sp.motion, colour: sp.colour, sort: sp.sort, top: sp.top === "1" ? "1" : undefined, d3: sp.d3 === "any" || DIMENSIONS.some((d) => d.key === sp.d3) ? sp.d3 : undefined };
  const search = searchTemplateLibrary(filters);
  const results = search.results;
  const show = Math.min(results.length, Math.max(PAGE_SIZE, Number(sp.show) || PAGE_SIZE));
  const visible = results.slice(0, show);

  // Counts reflect the other active filters, so people can see where results are before clicking.
  const count = (f: Filters) => searchTemplateLibrary(f).results.length;
  const categories = TEMPLATE_CATEGORIES.map((c) => ({ key: c.key, label: labelFor(CATEGORY_LABELS, c.key, c.label), count: count({ ...filters, category: c.key }) }));
  const pages = PAGE_FILTERS.map((p) => ({ key: p.key, label: labelFor(PAGE_LABELS, p.key, p.label), count: count({ ...filters, pages: p.key }) }));
  const motions = MOTION_FILTERS.map((m) => ({ key: m.key, label: labelFor(MOTION_LABELS, m.key, m.label), count: count({ ...filters, motion: m.key }) }));
  const colours = COLOUR_FILTERS.map((c) => ({ key: c.key, label: labelFor(COLOUR_LABELS, c.key, c.label), swatch: c.swatch, count: count({ ...filters, colour: c.key }) }));
  const looks = LOOK_FILTERS.map((l) => ({ key: l.key, label: labelFor(LOOK_LABELS, l.key, l.label) }));
  const more = new URLSearchParams(Object.entries({ ...filters, show: String(show + PAGE_SIZE) }).filter(([, v]) => v) as [string, string][]);
  const fixLink = search.corrected ? `/app/templates?${new URLSearchParams(Object.entries({ ...filters, q: search.corrected }).filter(([, v]) => v) as [string, string][])}` : null;
  // The business types with the most templates make the best starting searches.
  const byType = new Map<string, number>();
  for (const t of TEMPLATES) byType.set(industryOf(t).label, (byType.get(industryOf(t).label) ?? 0) + 1);
  const topCount = count({ ...filters, top: "1" });
  const d3Count = count({ ...filters, d3: "any" });
  // The 3D section shows on the library's front page, and while browsing 3D themes.
  const href = (patch: Partial<Filters>) => `/app/templates?${new URLSearchParams(Object.entries({ ...filters, ...patch }).filter(([, v]) => v) as [string, string][])}`;
  const showD3 = !filters.q && !filters.category && !filters.top;
  const d3Tiles: DimensionTile[] = showD3 ? DIMENSIONS.map((d) => ({
    key: d.key, count: count({ ...filters, d3: d.key }), href: href({ d3: filters.d3 === d.key ? undefined : d.key }),
    photos: dimensionPhotos(TEMPLATES.find((t) => dimensionsOf(t).includes(d.key))!, 8),
  })) : [];
  const popular = ["Top picks", ...[...byType].sort((a, b) => b[1] - a[1]).slice(0, 6).map(([k]) => k), "One page", "Dark", "Cinematic"];

  return (
    <div className="animate-fade-up">
      <PageHeader icon={<LayoutTemplate />} title="Themes Library" description={`${TEMPLATES.length.toLocaleString("en-GB")} complete websites for ${byType.size} kinds of business, each with real copy, photos and pages. Top picks are marked with a star. Pick one, then make it yours.`} />

      <TemplateFilters categories={categories} pages={pages} looks={looks} motions={motions} colours={colours} sorts={SORTS.map((x) => ({ key: x.key, label: labelFor(SORT_LABELS, x.key, x.label) }))} total={count({ ...filters, category: undefined, top: undefined, d3: undefined })} topCount={topCount} d3Count={d3Count}
        suggestions={suggestionIndex()} popular={popular} />

      {showD3 && !filters.d3 && (
        <section className="mt-8" aria-labelledby="directory-title">
          <div className="flex items-center gap-2.5">
            <span className="flex size-8 items-center justify-center rounded-xl bg-soft text-ink-2"><Store className="size-4" /></span>
            <div>
              <h2 id="directory-title" className="text-[15.5px] font-semibold">Every kind of business</h2>
              <p className="text-[13px] text-ink-3">Pick your business to see its themes, or just type what you do in the search box.</p>
            </div>
          </div>
          <div className="mt-4 grid gap-2 sm:grid-cols-2 xl:grid-cols-4">
            {BUSINESS_DIRECTORY.map((grp) => (
              <details key={grp.title} className="group rounded-2xl bg-panel ring-1 ring-line open:ring-line-2 open:sm:col-span-2 open:xl:col-span-4">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-2 px-4 py-3 text-[14px] font-medium [&::-webkit-details-marker]:hidden">
                  <span>{labelFor(DIRECTORY_LABELS, grp.title, grp.title)} <span className="font-normal text-ink-3">· {grp.items.length}</span></span>
                  <ChevronDown className="size-4 text-ink-3 transition group-open:rotate-180" />
                </summary>
                <div className="flex flex-wrap gap-1.5 px-4 pb-4">
                  {grp.items.map(([label]) => (
                    <Link key={label} href={href({ q: label })} className="rounded-full bg-soft px-3 py-1.5 text-[13px] text-ink-2 ring-1 ring-inset ring-line transition hover:bg-accent-soft hover:text-accent-ink">
                      {labelFor(DIRECTORY_LABELS, label, label)}
                    </Link>
                  ))}
                </div>
              </details>
            ))}
          </div>
        </section>
      )}

      {showD3 && <ThreeDShowcase tiles={d3Tiles} active={filters.d3} total={d3Count} allHref={href({ d3: filters.d3 === "any" ? undefined : "any" })} />}

      <div className="mt-6 space-y-2" aria-live="polite">
        {search.corrected && fixLink && (
          <p className="text-[14px] text-ink-2">
            Showing results for <Link href={fixLink} className="font-semibold text-accent-ink hover:underline" data-no-translate>{search.corrected}</Link>
            <span className="text-ink-3"> · you searched for <span data-no-translate>{filters.q}</span></span>
          </p>
        )}
        {search.match === "some" && (
          <p className="rounded-xl bg-warn-soft px-3.5 py-2.5 text-[13.5px] text-warn ring-1 ring-inset ring-warn/25">
            No theme matches every word, so these are the closest. Try fewer words, or remove a filter.
          </p>
        )}
        <p className="text-[13.5px] text-ink-3">
          {results.length === 0 ? "No themes match." : `Showing ${visible.length} of ${results.length.toLocaleString("en-GB")} theme${results.length === 1 ? "" : "s"}`}
          {filters.category && <> in <span className="font-medium text-ink-2">{labelFor(CATEGORY_LABELS, filters.category, categoryLabel(filters.category))}</span></>}
        </p>
      </div>

      {results.length === 0 ? (
        <div className="mt-6 flex flex-col items-center rounded-3xl border border-dashed border-line-2 px-6 py-16 text-center">
          <span className="flex size-12 items-center justify-center rounded-2xl bg-soft text-ink-3"><SearchX className="size-5" /></span>
          <p className="mt-4 font-semibold">Nothing matches those filters</p>
          <p className="mt-1 max-w-sm text-sm text-ink-3">Try a broader search, or describe your business and Caspa Studio will design a site just for you.</p>
          <div className="mt-5 flex flex-wrap justify-center gap-2">
            <ButtonLink href="/app/templates" variant="secondary">Clear filters</ButtonLink>
            <ButtonLink href={`/app/create${filters.q ? `?prompt=${encodeURIComponent(filters.q)}` : ""}`}>Create with AI instead</ButtonLink>
          </div>
        </div>
      ) : (
        <div className="mt-4 grid grid-cols-1 gap-x-6 gap-y-10 sm:grid-cols-2 xl:grid-cols-3">
          {visible.map((tpl) => {
            const doc = buildTemplate(tpl);
            const ind = industryOf(tpl);
            const n = pageCount(tpl);
            return (
              <article key={tpl.id} className="group">
                <Link href={`/app/templates/${tpl.id}`} className="relative block overflow-hidden rounded-2xl bg-panel ring-1 ring-black/[.07] shadow-[0_2px_6px_rgba(17,17,24,.04)] dark:ring-white/10 transition duration-300 hover:-translate-y-1 hover:shadow-[0_28px_60px_-24px_rgba(17,17,24,.4)]" aria-label={`Preview ${tpl.name}`}>
                  <Thumbnail aspect={0.75} scroll><SiteRenderer doc={doc} page={doc.pages[0]} basePath="#" mode="thumb" /></Thumbnail>
                  <span className="absolute start-3 top-3 flex gap-1.5">
                    {tpl.topPick && <span className="inline-flex items-center gap-1 rounded-full bg-amber-400 px-2.5 py-1 text-[11.5px] font-semibold text-zinc-950 shadow-sm"><Star className="size-3 fill-current" />Top pick</span>}
                    <span className="rounded-full bg-black/70 px-2.5 py-1 text-[11.5px] font-medium text-white backdrop-blur">{n === 1 ? "One page" : `${n} pages`}</span>
                  </span>
                  {tpl.immersive ? (
                    <span className="absolute end-3 top-3 inline-flex items-center gap-1 rounded-full bg-zinc-950/85 px-2.5 py-1 text-[11.5px] font-semibold text-white shadow-sm backdrop-blur">
                      <Box className="size-3" />3D
                    </span>
                  ) : tpl.motion !== "subtle" && (
                    <span className="absolute end-3 top-3 inline-flex items-center gap-1 rounded-full bg-white/90 px-2.5 py-1 text-[11.5px] font-semibold text-zinc-950 shadow-sm backdrop-blur">
                      <Sparkles className="size-3 text-accent" />{tpl.motion === "cinematic" ? "Cinematic" : "Animated"}
                    </span>
                  )}
                  <span className="absolute inset-x-0 bottom-0 flex translate-y-2 justify-center pb-4 opacity-0 transition group-hover:translate-y-0 group-hover:opacity-100">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-4 py-2 text-[13px] font-semibold text-zinc-950 shadow-lg"><Eye className="size-3.5" />Preview</span>
                  </span>
                </Link>
                <div className="mt-3.5 flex items-start justify-between gap-3 px-0.5">
                  <div className="min-w-0">
                    <h2 className="truncate text-[15.5px] font-semibold">{tpl.name}</h2>
                    <p className="mt-0.5 truncate text-[13px] text-ink-3">{ind.label} · {tpl.style}</p>
                    <div className="mt-2 flex items-center gap-1" aria-label="Colours">
                      {[doc.theme.primary, doc.theme.background, doc.theme.text].map((c, i) => <span key={i} className="size-3.5 rounded-full ring-1 ring-black/10" style={{ background: c }} />)}
                      <span className="ms-1.5 text-[12px] text-ink-3">{fontLabel(tpl.fonts[0])}</span>
                    </div>
                  </div>
                  <UseTemplateButton templateId={tpl.id} templateName={tpl.name} workspaceId={ctx.workspace.id} />
                </div>
              </article>
            );
          })}
        </div>
      )}

      {show < results.length && (
        <div className="mt-12 flex justify-center">
          <ButtonLink href={`/app/templates?${more}`} variant="secondary" scroll={false}><LayoutTemplate className="size-4" />Show more themes ({results.length - show} left)</ButtonLink>
        </div>
      )}
    </div>
  );
}

