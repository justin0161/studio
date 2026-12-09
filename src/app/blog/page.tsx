import type { Metadata } from "next";
import { ArrowRight } from "lucide-react";
import { MarketingFooter, MarketingHeader, StartCta } from "@/components/marketing/Chrome";
import { VisitBeacon } from "@/components/marketing/VisitBeacon";
import { DOMAINS, marketingHref } from "@/lib/domains";
import { pressDate } from "@/lib/press";
import { BLOG_POSTS } from "@/lib/blog";

const TITLE = "The Caspa Studio blog: tips for small business websites";
const DESCRIPTION = "Plain-English advice to help small businesses get more from their website: what to put on it, how to get found on Google and how to turn visitors into customers.";

export const metadata: Metadata = {
  title: { absolute: TITLE },
  description: DESCRIPTION,
  metadataBase: DOMAINS?.marketing,
  alternates: { canonical: "/blog" },
  openGraph: { title: TITLE, description: DESCRIPTION, type: "website", url: "/blog", siteName: "Caspa Studio" },
  robots: { index: true, follow: true },
};

export default function BlogIndex() {
  const posts = [...BLOG_POSTS].sort((a, b) => b.published.localeCompare(a.published));
  return (
    <div className="min-h-dvh bg-white text-[#151420]">
      <VisitBeacon />
      <MarketingHeader section={{ label: "Blog", href: marketingHref("/blog") }} />
      <main>
        <section className="mx-auto max-w-6xl px-5 pb-10 pt-16 sm:px-8 sm:pt-24">
          <p className="text-[13px] font-semibold uppercase tracking-[0.14em] text-[#77748a]">Blog</p>
          <h1 className="mt-4 max-w-3xl text-[2.5rem] font-semibold leading-[1.04] tracking-[-0.045em] text-balance sm:text-[3.6rem]">Tips for small business websites</h1>
          <p className="mt-5 max-w-2xl text-[17px] leading-relaxed text-[#4a4658]">Plain-English advice on what to put on your website, how to get found and how to win more customers.</p>
        </section>
        <section className="mx-auto max-w-6xl px-5 pb-20 sm:px-8">
          <ul className="divide-y divide-black/[.07] border-y border-black/[.07]">
            {posts.map((p) => (
              <li key={p.slug}>
                <a href={marketingHref(`/blog/${p.slug}`)} className="group grid gap-2 py-8 sm:grid-cols-[180px_1fr] sm:gap-8">
                  <p className="text-[13px] text-[#77748a]">{`${pressDate(p.published)} · ${p.readMinutes} min`}</p>
                  <div>
                    <h2 className="text-[1.4rem] font-semibold leading-snug tracking-[-0.02em] group-hover:underline group-hover:underline-offset-4">{p.title}</h2>
                    <p className="mt-2 max-w-2xl text-[15.5px] leading-relaxed text-[#4a4658]">{p.description}</p>
                    <span className="mt-4 inline-flex items-center gap-1.5 text-[14.5px] font-semibold">Read the article<ArrowRight className="size-4 transition group-hover:translate-x-0.5" /></span>
                  </div>
                </a>
              </li>
            ))}
          </ul>
        </section>
        <StartCta title="Skip the blank page." text="Describe your business in a sentence and Caspa Studio builds the whole website. Free to start." />
      </main>
      <MarketingFooter />
    </div>
  );
}
