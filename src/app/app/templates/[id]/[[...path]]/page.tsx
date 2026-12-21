import { leaveIfHasWebsite } from "@/lib/one-website";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Check } from "lucide-react";
import { SiteRenderer } from "@/components/site/SiteRenderer";
import { Thumbnail } from "@/components/site/Thumbnail";
import { getContext } from "@/lib/data";
import { TEMPLATES, buildTemplate, categoryLabel, fontLabel, industryOf, pageCount, templateById } from "@/lib/site/templates";
import { cn } from "@/lib/utils";
import { UseTemplateButton } from "../../UseTemplateButton";
import { SITES_LABEL } from "@/lib/domains";

type Props = { params: Promise<{ id: string; path?: string[] }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const tpl = templateById(id);
  return { title: tpl ? `${tpl.name} theme` : "Theme" };
}

export default async function TemplatePreview({ params }: Props) {
  await leaveIfHasWebsite();
  const ctx = await getContext();
  const { id, path } = await params;
  const tpl = templateById(id);
  if (!tpl) notFound();
  const doc = buildTemplate(tpl);
  const slug = (path ?? []).join("/");
  const page = doc.pages.find((p) => p.slug === slug);
  if (!page) notFound();
  const ind = industryOf(tpl);
  const n = pageCount(tpl);
  const base = `/app/templates/${tpl.id}`;
  const similar = TEMPLATES.filter((x) => x.id !== tpl.id && (x.category === tpl.category || x.industry === tpl.industry)).slice(0, 3);

  return (
    <div className="animate-fade-up">
      <Link href="/app/templates" className="inline-flex items-center gap-1.5 text-[13.5px] font-medium text-ink-3 hover:text-ink"><ArrowLeft className="size-4" />All themes</Link>

      <div className="mt-4 flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="text-[12px] font-semibold uppercase tracking-[0.16em] text-accent">{categoryLabel(tpl.category)}</p>
          <h1 className="mt-1.5 text-[2.2rem] font-semibold leading-[1.05] tracking-[-0.035em] sm:text-[2.8rem]">{tpl.name}</h1>
          <p className="mt-2 text-[15px] text-ink-2">{ind.label} · {tpl.style} · {n === 1 ? "one scrolling page" : `${n} pages`}</p>
        </div>
        <UseTemplateButton templateId={tpl.id} templateName={tpl.name} workspaceId={ctx.workspace.id} size="lg" label="Use this theme" />
      </div>

      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_280px]">
        <div className="min-w-0">
          {n > 1 && (
            <nav aria-label="Theme pages" className="mb-3 flex gap-1.5 overflow-x-auto [scrollbar-width:none]">
              {doc.pages.map((p) => (
                <Link key={p.id} href={p.slug ? `${base}/${p.slug}` : base} scroll={false}
                  className={cn("shrink-0 rounded-full px-3.5 py-1.5 text-[13.5px] font-medium transition", p.id === page.id ? "bg-ink text-on-ink" : "bg-panel text-ink-2 ring-1 ring-line hover:text-ink")}>{p.title}</Link>
              ))}
            </nav>
          )}
          <div className="overflow-hidden rounded-2xl bg-panel ring-1 ring-black/[.08] shadow-[0_30px_80px_-40px_rgba(17,17,24,.5)]">
            <div className="flex items-center gap-1.5 border-b border-line bg-soft px-4 py-2.5">
              <span className="size-2.5 rounded-full bg-[#ff5f57]" /><span className="size-2.5 rounded-full bg-[#febc2e]" /><span className="size-2.5 rounded-full bg-[#28c840]" />
              <span className="ms-3 flex-1 truncate rounded-md bg-panel px-3 py-1 text-center text-[12px] text-ink-3">{tpl.id}.{SITES_LABEL}{page.slug ? `/${page.slug}` : ""}</span>
            </div>
            <div className="max-h-[78vh] overflow-y-auto overscroll-contain">
              <SiteRenderer doc={doc} page={page} basePath={base} mode="preview" showBranding={false} />
            </div>
          </div>
          <p className="mt-3 text-center text-[12.5px] text-ink-3">This is a preview. Links between pages work; the contact form is switched off until the site is yours.</p>
        </div>

        <aside className="space-y-5 lg:sticky lg:top-24 lg:self-start">
          <div className="rounded-2xl bg-panel shadow-card p-5">
            <p className="text-[13px] font-semibold">What&apos;s included</p>
            <ul className="mt-3 space-y-2 text-[13.5px] text-ink-2">
              {[
                n === 1 ? "One long page with jump links" : `${n} pages: ${doc.pages.map((p) => p.title).join(", ")}`,
                "Copy written for this kind of business",
                "Hand-picked photos, each used once",
                "Contact form that sends enquiries to your inbox",
                "Works beautifully on phones",
              ].map((x) => <li key={x} className="flex gap-2"><Check className="mt-0.5 size-4 shrink-0 text-good" />{x}</li>)}
            </ul>
          </div>
          <div className="rounded-2xl bg-panel shadow-card p-5">
            <p className="text-[13px] font-semibold">Colours & type</p>
            <div className="mt-3 flex gap-2">
              {[doc.theme.primary, doc.theme.background, doc.theme.surface, doc.theme.text].map((c, i) => (
                <span key={i} className="flex flex-col items-center gap-1"><span className="size-9 rounded-xl ring-1 ring-black/10" style={{ background: c }} /><span className="font-mono text-[10px] text-ink-3">{c}</span></span>
              ))}
            </div>
            <p className="mt-3 text-[13px] text-ink-2">Headings in <b className="font-semibold">{fontLabel(tpl.fonts[0])}</b>, text in <b className="font-semibold">{fontLabel(tpl.fonts[1])}</b>. Change anything later in the editor.</p>
          </div>
          <div className="rounded-2xl bg-panel shadow-card p-5">
            <p className="text-[13px] font-semibold">Animation: {tpl.motion === "cinematic" ? "Cinematic" : tpl.motion === "lively" ? "Lively" : "Subtle"}</p>
            <p className="mt-1.5 text-[13px] text-ink-2">
              {tpl.motion === "cinematic" ? "Headlines blur into focus, photos drift as you scroll and sections glide in one after another."
                : tpl.motion === "lively" ? "The banner builds in step by step, cards lift on hover and sections slide in as you scroll."
                : "Sections fade gently into view as you scroll."}
              {" "}It plays in this preview and on your live site. Switch it under Design, Animation in the editor.
            </p>
          </div>
          {similar.length > 0 && (
            <div>
              <p className="mb-3 text-[13px] font-semibold">More like this</p>
              <div className="space-y-3">
                {similar.map((s) => {
                  const d = buildTemplate(s);
                  return (
                    <Link key={s.id} href={`/app/templates/${s.id}`} className="group flex items-center gap-3 rounded-xl p-1.5 transition hover:bg-panel">
                      <span className="w-24 shrink-0 overflow-hidden rounded-lg ring-1 ring-black/10"><Thumbnail aspect={0.7}><SiteRenderer doc={d} page={d.pages[0]} basePath="#" mode="thumb" /></Thumbnail></span>
                      <span className="min-w-0"><span className="block truncate text-[13.5px] font-semibold group-hover:text-accent">{s.name}</span><span className="block truncate text-[12px] text-ink-3">{s.style}</span></span>
                    </Link>
                  );
                })}
              </div>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
