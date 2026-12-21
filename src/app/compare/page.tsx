import type { Metadata } from "next";
import { ArrowRight } from "lucide-react";
import { MarketingFooter, MarketingHeader, StartCta } from "@/components/marketing/Chrome";
import { VisitBeacon } from "@/components/marketing/VisitBeacon";
import { DOMAINS, marketingHref } from "@/lib/domains";
import { COMPARISONS } from "@/lib/compare";

const TITLE = "Compare Work Office App with other website builders";
const DESCRIPTION = "Honest side-by-side comparisons of Work Office App and other ways to build a small business website, including where the others are the better choice.";

export const metadata: Metadata = {
  title: { absolute: TITLE },
  description: DESCRIPTION,
  metadataBase: DOMAINS?.marketing,
  alternates: { canonical: "/compare" },
  openGraph: { title: TITLE, description: DESCRIPTION, type: "website", url: "/compare", siteName: "Work Office App" },
  robots: { index: true, follow: true },
};

export default function CompareIndex() {
  return (
    <div className="min-h-dvh bg-white text-[#151420]">
      <VisitBeacon />
      <MarketingHeader section={{ label: "Compare", href: marketingHref("/compare") }} />
      <main>
        <section className="mx-auto max-w-6xl px-5 pb-10 pt-16 sm:px-8 sm:pt-24">
          <p className="text-[13px] font-semibold uppercase tracking-[0.14em] text-[#77748a]">Compare</p>
          <h1 className="mt-4 max-w-3xl text-[2.5rem] font-semibold leading-[1.04] tracking-[-0.045em] text-balance sm:text-[3.6rem]">How Work Office App compares</h1>
          <p className="mt-5 max-w-2xl text-[17px] leading-relaxed text-[#4a4658]">Fair, side-by-side comparisons with other ways to build a website. We say where the others are the better choice, and what Work Office App can&apos;t do yet.</p>
        </section>
        <section className="mx-auto grid max-w-6xl gap-4 px-5 pb-20 sm:px-8 md:grid-cols-2">
          {COMPARISONS.map((c) => (
            <a key={c.slug} href={marketingHref(`/compare/${c.slug}`)} className="group flex flex-col rounded-[24px] bg-[#f6f5f2] p-7 transition hover:-translate-y-0.5 hover:shadow-[0_20px_40px_-24px_rgba(17,17,24,.35)]">
              <h2 className="text-[1.5rem] font-semibold leading-tight tracking-[-0.02em]">{c.h1}</h2>
              <p className="mt-2 flex-1 text-[15px] leading-relaxed text-[#4a4658]">{c.description}</p>
              <span className="mt-6 inline-flex items-center gap-1.5 text-[14.5px] font-semibold">Read the comparison<ArrowRight className="size-4 transition group-hover:translate-x-0.5" /></span>
            </a>
          ))}
        </section>
        <StartCta title="The quickest way to see the difference: try it." text="Describe your business in a sentence and see your website in minutes. Free to start." />
      </main>
      <MarketingFooter />
    </div>
  );
}
