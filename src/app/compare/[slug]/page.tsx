import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ArrowRight, Check, ChevronDown } from "lucide-react";
import { JsonLd, MarketingFooter, MarketingHeader, StartCta } from "@/components/marketing/Chrome";
import { VisitBeacon } from "@/components/marketing/VisitBeacon";
import { appHref, DOMAINS, marketingHref } from "@/lib/domains";
import { comparison, COMPARISONS } from "@/lib/compare";

export const dynamicParams = false;
export function generateStaticParams() {
  return COMPARISONS.map((c) => ({ slug: c.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const c = comparison((await params).slug);
  if (!c) return {};
  const path = `/compare/${c.slug}`;
  return {
    title: { absolute: `${c.title} | Work Office App` },
    description: c.description,
    metadataBase: DOMAINS?.marketing,
    alternates: { canonical: path },
    openGraph: { title: c.title, description: c.description, type: "article", url: path, siteName: "Work Office App", publishedTime: c.published },
    twitter: { card: "summary_large_image", title: c.title, description: c.description },
    robots: { index: true, follow: true },
  };
}

export default async function ComparePage({ params }: { params: Promise<{ slug: string }> }) {
  const c = comparison((await params).slug);
  if (!c) notFound();
  const others = COMPARISONS.filter((x) => x.slug !== c.slug);
  const ld = [
    { "@context": "https://schema.org", "@type": "Article", headline: c.title, description: c.description, datePublished: c.published, dateModified: c.published, author: { "@type": "Organization", name: "Work Office App" }, publisher: { "@type": "Organization", name: "Work Office App" } },
    { "@context": "https://schema.org", "@type": "FAQPage", mainEntity: c.faq.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })) },
    { "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: [
      { "@type": "ListItem", position: 1, name: "Work Office App", item: marketingHref("/") },
      { "@type": "ListItem", position: 2, name: "Compare", item: marketingHref("/compare") },
      { "@type": "ListItem", position: 3, name: c.h1, item: marketingHref(`/compare/${c.slug}`) },
    ] },
  ];

  return (
    <div className="min-h-dvh bg-white text-[#151420]">
      <VisitBeacon />
      {ld.map((x, i) => <JsonLd key={i} data={x} />)}
      <MarketingHeader section={{ label: "Compare", href: marketingHref("/compare") }} />
      <main>
        <section className="mx-auto max-w-4xl px-5 pb-12 pt-14 text-center sm:px-8 sm:pt-20">
          <nav aria-label="Breadcrumb" className="text-[13px] text-[#77748a]"><a href={marketingHref("/")} className="hover:text-[#151420]">Work Office App</a><span className="mx-2">/</span><a href={marketingHref("/compare")} className="hover:text-[#151420]">Compare</a></nav>
          <h1 className="mx-auto mt-5 text-[2.6rem] font-semibold leading-[1.02] tracking-[-0.045em] sm:text-[4rem]">{c.h1}</h1>
          <p className="mx-auto mt-6 max-w-2xl text-[17px] leading-relaxed text-[#4a4658]">{c.intro}</p>
          <p className="mt-5 text-[13px] text-[#77748a]">{`Last checked ${c.checked}. Features change, so check each product's own site before you decide.`}</p>
        </section>

        {/* Quick verdict */}
        <section className="mx-auto grid max-w-6xl gap-4 px-5 sm:px-8 md:grid-cols-2">
          <div className="rounded-[24px] bg-[#100e0b] p-7 text-white sm:p-8">
            <p className="text-[13px] font-semibold uppercase tracking-[0.12em] text-white/50">Choose Work Office App if</p>
            <ul className="mt-4 space-y-3">{c.caspaBetter.map((t) => <li key={t} className="flex gap-3 text-[15.5px] leading-snug"><Check className="mt-0.5 size-4 shrink-0 text-emerald-400" strokeWidth={3} />{t}</li>)}</ul>
            <a href={appHref("/app/create")} className="mt-7 inline-flex h-11 items-center gap-2 rounded-full bg-white px-5 text-[14.5px] font-semibold text-[#151420] hover:bg-white/90">Try Work Office App free<ArrowRight className="size-4" /></a>
          </div>
          <div className="rounded-[24px] bg-[#f6f5f2] p-7 sm:p-8">
            <p className="text-[13px] font-semibold uppercase tracking-[0.12em] text-[#77748a]">{`Choose ${c.competitor} if`}</p>
            <ul className="mt-4 space-y-3">{c.themBetter.map((t) => <li key={t} className="flex gap-3 text-[15.5px] leading-snug"><Check className="mt-0.5 size-4 shrink-0 text-[#4a4658]" strokeWidth={3} />{t}</li>)}</ul>
          </div>
        </section>

        {/* Side by side */}
        <section className="mx-auto max-w-6xl px-5 py-20 sm:px-8">
          <h2 className="text-[1.9rem] font-semibold tracking-[-0.03em] sm:text-[2.4rem]">Side by side</h2>
          <div className="mt-8 overflow-hidden rounded-[20px] ring-1 ring-black/[.08]">
            <div className="hidden grid-cols-[200px_1fr_1fr] bg-[#f6f5f2] text-[13px] font-semibold uppercase tracking-[0.1em] text-[#77748a] md:grid">
              <span className="px-6 py-4" /><span className="px-6 py-4 text-[#151420]">Work Office App</span><span className="px-6 py-4">{c.competitor}</span>
            </div>
            {c.rows.map((r) => (
              <div key={r.topic} className="grid border-t border-black/[.07] first:border-t-0 md:grid-cols-[200px_1fr_1fr] md:first:border-t">
                <p className="px-6 pt-5 text-[15px] font-semibold md:py-5">{r.topic}</p>
                <p className="px-6 pt-2 text-[15px] leading-relaxed text-[#2b2938] md:py-5"><span className="me-1.5 text-[12px] font-semibold uppercase tracking-[0.08em] text-[#77748a] md:hidden">Work Office App:</span>{r.caspa}</p>
                <p className="px-6 pb-5 pt-2 text-[15px] leading-relaxed text-[#4a4658] md:py-5"><span className="me-1.5 text-[12px] font-semibold uppercase tracking-[0.08em] text-[#77748a] md:hidden">{`${c.competitor}:`}</span>{r.them}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Verdict */}
        <section className="bg-[#f6f5f2]">
          <div className="mx-auto max-w-4xl px-5 py-20 sm:px-8">
            <h2 className="text-[1.9rem] font-semibold tracking-[-0.03em] sm:text-[2.4rem]">The short answer</h2>
            <p className="mt-5 text-[17px] leading-relaxed text-[#2b2938]">{c.chooseCaspa}</p>
            <p className="mt-4 text-[17px] leading-relaxed text-[#4a4658]">{c.chooseThem}</p>
          </div>
        </section>

        {/* FAQ */}
        <section className="mx-auto max-w-3xl px-5 py-20 sm:px-8">
          <h2 className="text-[1.9rem] font-semibold tracking-[-0.03em] sm:text-[2.4rem]">Common questions</h2>
          <div className="mt-8 divide-y divide-black/[.07] border-y border-black/[.07]">
            {c.faq.map((f) => (
              <details key={f.q} className="group py-5">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-[16.5px] font-semibold [&::-webkit-details-marker]:hidden">{f.q}<ChevronDown className="size-5 shrink-0 text-[#77748a] transition group-open:rotate-180" /></summary>
                <p className="mt-3 text-[15.5px] leading-relaxed text-[#4a4658]">{f.a}</p>
              </details>
            ))}
          </div>
          {others.length > 0 && <p className="mt-8 text-[14px] text-[#77748a]">More comparisons: {others.map((o) => <a key={o.slug} href={marketingHref(`/compare/${o.slug}`)} className="me-3 font-medium text-[#151420] underline-offset-4 hover:underline">{o.h1}</a>)}</p>}
        </section>

        <StartCta title="See what Work Office App builds for you." text="Describe your business in a sentence. Free to start, no card needed." />
      </main>
      <MarketingFooter />
    </div>
  );
}
