import type { Metadata } from "next";
import Link from "next/link";
import { Eye, LayoutTemplate, SearchX, Sparkles } from "lucide-react";
import { Thumbnail } from "@/components/site/Thumbnail";
import { SiteRenderer } from "@/components/site/SiteRenderer";
import { ButtonLink, PageHeader } from "@/components/ui";
import { getContext } from "@/lib/data";
import {
  LOOK_FILTERS, MOTION_FILTERS, PAGE_FILTERS, TEMPLATES, TEMPLATE_CATEGORIES, buildTemplate, categoryLabel, fontLabel, industryOf, pageCount, searchTemplates,
} from "@/lib/site/templates";
import { TemplateFilters } from "./TemplateFilters";
import { UseTemplateButton } from "./UseTemplateButton";

export const metadata: Metadata = { title: "Templates" };

const PAGE_SIZE = 24;

export default async function TemplatesPage({ searchParams }: { searchParams: Promise<{ q?: string; category?: string; pages?: string; look?: string; motion?: string; show?: string }> }) {
  const ctx = await getContext();
  const sp = await searchParams;
  const filters = { q: sp.q?.slice(0, 80), category: sp.category, pages: sp.pages, look: sp.look, motion: sp.motion };
  const results = searchTemplates(filters);
  const show = Math.min(results.length, Math.max(PAGE_SIZE, Number(sp.show) || PAGE_SIZE));
  const visible = results.slice(0, show);

  // Counts reflect the other active filters, so people can see where results are before clicking.
  const categories = TEMPLATE_CATEGORIES.map((c) => ({ key: c.key, label: c.label, count: searchTemplates({ ...filters, category: c.key }).length }));
  const pages = PAGE_FILTERS.map((p) => ({ key: p.key, label: p.label, count: searchTemplates({ ...filters, pages: p.key }).length }));
  const motions = MOTION_FILTERS.map((m) => ({ key: m.key, label: m.label, count: searchTemplates({ ...filters, motion: m.key }).length }));
  const looks = LOOK_FILTERS.map((l) => ({ key: l.key, label: l.label }));
  const more = new URLSearchParams(Object.entries({ ...filters, show: String(show + PAGE_SIZE) }).filter(([, v]) => v) as [string, string][]);

  return (
    <div className="animate-fade-up">
      <PageHeader icon={<LayoutTemplate />} title="Templates" description={`${TEMPLATES.length} complete websites with real copy, photos and pages for each kind of business. Pick one, then make it yours.`} />

      <TemplateFilters categories={categories} pages={pages} looks={looks} motions={motions} total={searchTemplates({ ...filters, category: undefined }).length} />

      <p className="mt-6 text-[13.5px] text-ink-3" aria-live="polite">
        {results.length === 0 ? "No templates match." : `Showing ${visible.length} of ${results.length} template${results.length === 1 ? "" : "s"}`}
        {filters.category && <> in <span className="font-medium text-ink-2">{categoryLabel(filters.category)}</span></>}
      </p>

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
                <Link href={`/app/templates/${tpl.id}`} className="relative block overflow-hidden rounded-2xl bg-panel ring-1 ring-black/[.07] shadow-[0_2px_6px_rgba(17,17,24,.04)] transition duration-300 hover:-translate-y-1 hover:shadow-[0_28px_60px_-24px_rgba(17,17,24,.4)]" aria-label={`Preview ${tpl.name}`}>
                  <Thumbnail aspect={0.75} scroll><SiteRenderer doc={doc} page={doc.pages[0]} basePath="#" mode="thumb" /></Thumbnail>
                  <span className="absolute left-3 top-3 rounded-full bg-black/70 px-2.5 py-1 text-[11.5px] font-medium text-white backdrop-blur">{n === 1 ? "One page" : `${n} pages`}</span>
                  {tpl.motion !== "subtle" && (
                    <span className="absolute right-3 top-3 inline-flex items-center gap-1 rounded-full bg-white/90 px-2.5 py-1 text-[11.5px] font-semibold text-ink shadow-sm backdrop-blur">
                      <Sparkles className="size-3 text-accent" />{tpl.motion === "cinematic" ? "Cinematic" : "Animated"}
                    </span>
                  )}
                  <span className="absolute inset-x-0 bottom-0 flex translate-y-2 justify-center pb-4 opacity-0 transition group-hover:translate-y-0 group-hover:opacity-100">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-4 py-2 text-[13px] font-semibold text-ink shadow-lg"><Eye className="size-3.5" />Preview</span>
                  </span>
                </Link>
                <div className="mt-3.5 flex items-start justify-between gap-3 px-0.5">
                  <div className="min-w-0">
                    <h2 className="truncate text-[15.5px] font-semibold">{tpl.name}</h2>
                    <p className="mt-0.5 truncate text-[13px] text-ink-3">{ind.label} · {tpl.style}</p>
                    <div className="mt-2 flex items-center gap-1" aria-label="Colours">
                      {[doc.theme.primary, doc.theme.background, doc.theme.text].map((c, i) => <span key={i} className="size-3.5 rounded-full ring-1 ring-black/10" style={{ background: c }} />)}
                      <span className="ml-1.5 text-[12px] text-ink-3">{fontLabel(tpl.fonts[0])}</span>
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
          <ButtonLink href={`/app/templates?${more}`} variant="secondary" scroll={false}><LayoutTemplate className="size-4" />Show more templates ({results.length - show} left)</ButtonLink>
        </div>
      )}
    </div>
  );
}

