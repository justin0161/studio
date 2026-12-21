import type { Metadata } from "next";
import { ArrowRight } from "lucide-react";
import { JsonLd, MarketingFooter, MarketingHeader, StartCta } from "@/components/marketing/Chrome";
import { VisitBeacon } from "@/components/marketing/VisitBeacon";
import { DOMAINS, marketingHref } from "@/lib/domains";
import { SWITCH_GUIDES } from "@/lib/switch-guides";

const TITLE = "Website builder alternatives: moving to Work Office App";
const DESCRIPTION = "Is your website builder closing down? Step-by-step guides to move your business website to Work Office App, free to start.";

export const metadata: Metadata = {
  title: { absolute: TITLE },
  description: DESCRIPTION,
  metadataBase: DOMAINS?.marketing,
  alternates: { canonical: "/alternatives" },
  openGraph: { title: TITLE, description: DESCRIPTION, type: "website", url: "/alternatives", siteName: "Work Office App" },
  robots: { index: true, follow: true },
};

export default function AlternativesPage() {
  return (
    <div className="min-h-dvh bg-white text-[#151420]">
      <VisitBeacon />
      <JsonLd data={{ "@context": "https://schema.org", "@type": "CollectionPage", name: TITLE, description: DESCRIPTION, hasPart: SWITCH_GUIDES.map((g) => ({ "@type": "Article", headline: g.title, url: marketingHref(`/alternatives/${g.slug}`) })) }} />
      <MarketingHeader section={{ label: "Alternatives", href: marketingHref("/alternatives") }} />
      <main>
        <section className="mx-auto max-w-6xl px-5 pb-10 pt-16 sm:px-8 sm:pt-24">
          <p className="text-[13px] font-semibold uppercase tracking-[0.14em] text-[#77748a]">Alternatives</p>
          <h1 className="mt-4 max-w-3xl text-[2.5rem] font-semibold leading-[1.04] tracking-[-0.045em] text-balance sm:text-[3.6rem]">Is your website builder closing down?</h1>
          <p className="mt-5 max-w-2xl text-[17px] leading-relaxed text-[#4a4658]">Step-by-step guides to get your business back online with Work Office App. Each one sets out what is happening to your current builder, what to save, and how to move.</p>
        </section>
        <section className="mx-auto grid max-w-6xl gap-4 px-5 pb-20 sm:px-8 md:grid-cols-2">
          {SWITCH_GUIDES.map((g) => (
            <a key={g.slug} href={marketingHref(`/alternatives/${g.slug}`)} className="group flex flex-col rounded-[24px] bg-[#f6f5f2] p-7 transition hover:-translate-y-0.5 hover:shadow-[0_20px_40px_-24px_rgba(17,17,24,.35)]">
              <span className={`w-fit rounded-full px-2.5 py-1 text-[12px] font-semibold ${g.closed ? "bg-red-50 text-red-700" : "bg-amber-50 text-amber-800"}`}>{g.closed ? `Closed ${g.date}` : `Offline after ${g.date}`}</span>
              <h2 className="mt-5 text-[1.5rem] font-semibold leading-tight tracking-[-0.02em]">{`${g.service} alternative`}</h2>
              <p className="mt-2 flex-1 text-[15px] leading-relaxed text-[#4a4658]">{g.description}</p>
              <span className="mt-6 inline-flex items-center gap-1.5 text-[14.5px] font-semibold">Read the guide<ArrowRight className="size-4 transition group-hover:translate-x-0.5" /></span>
            </a>
          ))}
        </section>
        <StartCta title="Start your new website today." text="Describe your business in a sentence and Work Office App builds the site. Free to start, no card needed." />
      </main>
      <MarketingFooter />
    </div>
  );
}
