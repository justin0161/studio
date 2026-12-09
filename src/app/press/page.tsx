import type { Metadata } from "next";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import { Logo } from "@/components/ui";
import { LanguageButton } from "@/i18n/LanguagePicker";
import { VisitBeacon } from "@/components/marketing/VisitBeacon";
import { appHref, DOMAINS, marketingHref, PRESS, pressHref } from "@/lib/domains";
import { PRESS_ARTICLES, pressDate } from "@/lib/press";

const TITLE = "Caspa Studio Press: news, announcements and guides";
const DESCRIPTION = "The latest news from Caspa Studio, the AI website builder for small businesses and agencies, plus guides for people whose website builder is closing down.";

export const metadata: Metadata = {
  title: { absolute: TITLE },
  description: DESCRIPTION,
  metadataBase: PRESS ?? DOMAINS?.marketing,
  alternates: { canonical: pressHref() },
  openGraph: { title: TITLE, description: DESCRIPTION, type: "website", url: pressHref(), siteName: "Caspa Studio" },
  twitter: { card: "summary_large_image", title: TITLE, description: DESCRIPTION },
  robots: { index: true, follow: true },
};

export default function PressPage() {
  const [lead, ...rest] = PRESS_ARTICLES;
  const home = marketingHref("/");
  const abs = (href: string) => (href.startsWith("http") ? href : (DOMAINS?.marketing.origin ?? "") + href);
  const ld = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: TITLE,
    description: DESCRIPTION,
    url: abs(pressHref()),
    hasPart: PRESS_ARTICLES.map((a) => ({ "@type": "Article", headline: a.title, datePublished: a.published, url: abs(pressHref(a.slug)) })),
  };

  return (
    <div className="min-h-dvh bg-white text-[#151420]">
      <VisitBeacon />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld).replace(/</g, "\\u003c") }} />

      <header className="border-b border-black/[.06] bg-white">
        <div className="mx-auto flex h-[68px] max-w-6xl items-center justify-between gap-4 px-5 sm:px-8">
          <div className="flex items-center gap-3">
            <a href={home} aria-label="Caspa Studio home"><Logo className="text-[18px]" /></a>
            <a href={pressHref()} className="border-l border-black/10 pl-3 text-[15px] font-semibold">Press</a>
          </div>
          <div className="flex items-center gap-1.5">
            <LanguageButton className="hidden h-10 rounded-full px-3 sm:inline-flex" />
            <a href={home} className="hidden h-10 items-center rounded-full px-4 text-sm font-medium text-[#4a4658] hover:text-[#151420] sm:inline-flex">Visit Caspa Studio</a>
            <a href={appHref("/app/create")} className="inline-flex h-10 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full bg-[#151420] px-4 text-sm font-semibold text-white transition hover:bg-[#2b2938] sm:px-5">Start free<ArrowRight className="size-3.5" /></a>
          </div>
        </div>
      </header>

      <main>
        <section className="mx-auto max-w-6xl px-5 pb-12 pt-16 sm:px-8 sm:pt-24">
          <p className="text-[13px] font-semibold uppercase tracking-[0.14em] text-[#77748a]">Caspa Studio Press</p>
          <h1 className="mt-4 max-w-3xl text-[2.6rem] font-semibold leading-[1.03] tracking-[-0.045em] text-balance sm:text-[4rem]">News from Caspa Studio</h1>
          <p className="mt-5 max-w-2xl text-[17px] leading-relaxed text-[#4a4658]">Announcements, product news and guides from the team building Caspa Studio, the AI website builder for small businesses and agencies.</p>
        </section>

        {lead && (
          <section className="mx-auto max-w-6xl px-5 sm:px-8">
            <a href={pressHref(lead.slug)} className="group grid overflow-hidden rounded-[28px] bg-[#100e0b] text-white transition hover:shadow-[0_30px_60px_-30px_rgba(17,17,24,.6)] lg:grid-cols-[1.4fr_1fr]">
              <div className="p-8 sm:p-12">
                <p className="text-[13px] text-white/50">{`${lead.kind} · ${pressDate(lead.published)}`}</p>
                <h2 className="mt-4 text-[1.8rem] font-semibold leading-[1.1] tracking-[-0.03em] text-balance sm:text-[2.4rem]">{lead.title}</h2>
                <p className="mt-4 max-w-xl text-[16px] leading-relaxed text-white/65">{lead.summary}</p>
                <span className="mt-8 inline-flex items-center gap-1.5 text-[15px] font-semibold">Read the article<ArrowUpRight className="size-4 transition group-hover:-translate-y-0.5 group-hover:translate-x-0.5" /></span>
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
                <li key={a.slug}>
                  <a href={pressHref(a.slug)} className="group grid gap-2 py-7 sm:grid-cols-[180px_1fr_auto] sm:items-baseline sm:gap-8">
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
            <h2 className="text-[1.6rem] font-semibold tracking-[-0.03em]">About Caspa Studio</h2>
            <p className="mt-3 max-w-2xl text-[16px] leading-relaxed text-[#4a4658]">Caspa Studio is an AI website builder made in the UK. Describe your business in a sentence and it builds a complete website, with pages, words and photos, that you can edit and put live. Everyone can start free.</p>
            <a href={marketingHref("/about")} className="mt-6 inline-flex items-center gap-1.5 text-[15px] font-semibold underline-offset-4 hover:underline">More about us<ArrowRight className="size-4" /></a>
          </div>
        </section>
      </main>

      <footer className="border-t border-black/[.06]">
        <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-4 px-5 py-10 text-sm text-[#77748a] sm:flex-row sm:items-center sm:px-8">
          <div className="flex items-center gap-4"><Logo className="text-[16px]" /><span>© {new Date().getFullYear()} Caspa Studio</span></div>
          <div className="flex flex-wrap items-center gap-5"><a href={home} className="hover:text-[#151420]">Home</a><a href={marketingHref("/#pricing")} className="hover:text-[#151420]">Pricing</a><a href={marketingHref("/learn")} className="hover:text-[#151420]">Free courses</a><a href={marketingHref("/about")} className="hover:text-[#151420]">About</a></div>
        </div>
      </footer>
    </div>
  );
}
