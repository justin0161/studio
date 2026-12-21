import type { Metadata } from "next";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import { JsonLd, MarketingFooter, MarketingHeader } from "@/components/marketing/Chrome";
import { VisitBeacon } from "@/components/marketing/VisitBeacon";
import { DOMAINS, marketingHref, PRESS, pressHref } from "@/lib/domains";
import { PRESS_ITEMS, pressDate } from "@/lib/press";

const TITLE = "Work Office App Press: news, announcements and guides";
const DESCRIPTION = "The latest news from Work Office App, the AI website builder for small businesses and agencies, plus guides for people whose website builder is closing down.";

export const metadata: Metadata = {
  title: { absolute: TITLE },
  description: DESCRIPTION,
  metadataBase: PRESS ?? DOMAINS?.marketing,
  alternates: { canonical: pressHref() },
  openGraph: { title: TITLE, description: DESCRIPTION, type: "website", url: pressHref(), siteName: "Work Office App" },
  twitter: { card: "summary_large_image", title: TITLE, description: DESCRIPTION },
  robots: { index: true, follow: true },
};

export default function PressPage() {
  const [lead, ...rest] = PRESS_ITEMS;
  const home = marketingHref("/");
  const abs = (href: string) => (href.startsWith("http") ? href : (DOMAINS?.marketing.origin ?? "") + href);
  const ld = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: TITLE,
    description: DESCRIPTION,
    url: abs(pressHref()),
    hasPart: PRESS_ITEMS.map((a) => ({ "@type": "Article", headline: a.title, datePublished: a.published, url: abs(a.href) })),
  };

  return (
    <div className="min-h-dvh bg-white text-[#151420]">
      <VisitBeacon />
      <JsonLd data={ld} />

      <MarketingHeader section={{ label: "Press", href: pressHref() }} />

      <main>
        <section className="mx-auto max-w-6xl px-5 pb-12 pt-16 sm:px-8 sm:pt-24">
          <p className="text-[13px] font-semibold uppercase tracking-[0.14em] text-[#77748a]">Work Office App Press</p>
          <h1 className="mt-4 max-w-3xl text-[2.6rem] font-semibold leading-[1.03] tracking-[-0.045em] text-balance sm:text-[4rem]">News from Work Office App</h1>
          <p className="mt-5 max-w-2xl text-[17px] leading-relaxed text-[#4a4658]">Announcements, product news and guides from the team building Work Office App, where small businesses build their website with AI and run their business from it.</p>
        </section>

        {lead && (
          <section className="mx-auto max-w-6xl px-5 sm:px-8">
            <a href={lead.href} className="group grid overflow-hidden rounded-[28px] bg-[#100e0b] text-white transition hover:shadow-[0_30px_60px_-30px_rgba(17,17,24,.6)] lg:grid-cols-[1.4fr_1fr]">
              <div className="p-8 sm:p-12">
                <p className="text-[13px] text-white/50">{`${lead.kind} · ${pressDate(lead.published)}`}</p>
                <h2 className="mt-4 text-[1.8rem] font-semibold leading-[1.1] tracking-[-0.03em] text-balance sm:text-[2.4rem]">{lead.title}</h2>
                <p className="mt-4 max-w-xl text-[16px] leading-relaxed text-white/65">{lead.summary}</p>
                <span className="mt-8 inline-flex items-center gap-1.5 text-[15px] font-semibold">Read the guide<ArrowUpRight className="size-4 transition group-hover:-translate-y-0.5 group-hover:translate-x-0.5" /></span>
              </div>
              <div aria-hidden className="hidden bg-[radial-gradient(120%_90%_at_80%_20%,rgba(255,255,255,.14),transparent_60%)] lg:block" />
            </a>
          </section>
        )}

        {rest.length > 0 && (
          <section className="mx-auto max-w-6xl px-5 py-12 sm:px-8">
            <h2 className="text-[13px] font-semibold uppercase tracking-[0.14em] text-[#77748a]">More from the press room</h2>
            <ul className="mt-6 divide-y divide-black/[.07] border-y border-black/[.07]">
              {rest.map((a) => (
                <li key={a.id}>
                  <a href={a.href} className="group grid gap-2 py-7 sm:grid-cols-[180px_1fr_auto] sm:items-baseline sm:gap-8">
                    <p className="text-[13px] text-[#77748a]">{`${a.kind} · ${pressDate(a.published)}`}</p>
                    <div>
                      <h3 className="text-[1.25rem] font-semibold leading-snug tracking-[-0.02em] group-hover:underline group-hover:underline-offset-4">{a.title}</h3>
                      <p className="mt-2 max-w-2xl text-[15px] leading-relaxed text-[#4a4658]">{a.summary}</p>
                    </div>
                    <ArrowUpRight className="hidden size-5 text-[#77748a] transition group-hover:text-[#151420] sm:block" />
                  </a>
                </li>
              ))}
            </ul>
          </section>
        )}

        <section className="mx-auto max-w-6xl px-5 pb-20 pt-4 sm:px-8">
          <div className="rounded-[28px] bg-[#f6f5f2] p-8 sm:p-12">
            <h2 className="text-[1.6rem] font-semibold tracking-[-0.03em]">About Work Office App</h2>
            <p className="mt-3 max-w-2xl text-[16px] leading-relaxed text-[#4a4658]">Work Office App is made in the UK. Describe your business in a sentence and it builds a complete website, with pages, words and photos. Then add the tools to take bookings, collect reviews, manage customers and automate workflows, all from one place. Everyone can start free.</p>
            <a href={marketingHref("/about")} className="mt-6 inline-flex items-center gap-1.5 text-[15px] font-semibold underline-offset-4 hover:underline">More about us<ArrowRight className="size-4" /></a>
          </div>
        </section>
      </main>

      <MarketingFooter />
    </div>
  );
}
