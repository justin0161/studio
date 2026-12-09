import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { JsonLd, MarketingFooter, MarketingHeader, StartCta } from "@/components/marketing/Chrome";
import { VisitBeacon } from "@/components/marketing/VisitBeacon";
import { DOMAINS, marketingHref } from "@/lib/domains";
import { pressDate } from "@/lib/press";
import { blogPost, BLOG_POSTS } from "@/lib/blog";

export const dynamicParams = false;
export function generateStaticParams() {
  return BLOG_POSTS.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const p = blogPost((await params).slug);
  if (!p) return {};
  const path = `/blog/${p.slug}`;
  return {
    title: { absolute: `${p.title} | Caspa Studio` },
    description: p.description,
    metadataBase: DOMAINS?.marketing,
    alternates: { canonical: path },
    openGraph: { title: p.title, description: p.description, type: "article", url: path, siteName: "Caspa Studio", publishedTime: p.published },
    twitter: { card: "summary_large_image", title: p.title, description: p.description },
    robots: { index: true, follow: true },
  };
}

export default async function BlogPostPage({ params }: { params: Promise<{ slug: string }> }) {
  const p = blogPost((await params).slug);
  if (!p) notFound();
  return (
    <div className="min-h-dvh bg-white text-[#151420]">
      <VisitBeacon />
      <JsonLd data={{ "@context": "https://schema.org", "@type": "BlogPosting", headline: p.title, description: p.description, datePublished: p.published, dateModified: p.published, author: { "@type": "Organization", name: "Caspa Studio" }, publisher: { "@type": "Organization", name: "Caspa Studio" }, mainEntityOfPage: marketingHref(`/blog/${p.slug}`) }} />
      <MarketingHeader section={{ label: "Blog", href: marketingHref("/blog") }} />
      <main>
        <article className="mx-auto max-w-[720px] px-5 pb-20 pt-12 sm:px-8 sm:pt-16">
          <nav aria-label="Breadcrumb" className="text-[13px] text-[#77748a]"><a href={marketingHref("/blog")} className="hover:text-[#151420]">Blog</a></nav>
          <h1 className="mt-4 text-[2.3rem] font-semibold leading-[1.06] tracking-[-0.04em] text-balance sm:text-[3rem]">{p.title}</h1>
          <p className="mt-4 text-[14px] text-[#77748a]">{`${pressDate(p.published)} · ${p.readMinutes} minute read`}</p>
          <p className="mt-8 text-[19px] leading-relaxed text-[#2b2938]">{p.intro}</p>
          {p.sections.map((s) => (
            <section key={s.heading} className="mt-10">
              <h2 className="text-[1.45rem] font-semibold leading-snug tracking-[-0.02em]">{s.heading}</h2>
              {s.paragraphs.map((t) => <p key={t} className="mt-4 text-[17px] leading-[1.75] text-[#2b2938]">{t}</p>)}
              {s.list && <ul className="mt-4 list-disc space-y-2 ps-6 text-[17px] leading-[1.6] text-[#2b2938] marker:text-[#77748a]">{s.list.map((t) => <li key={t}>{t}</li>)}</ul>}
            </section>
          ))}
        </article>
        <StartCta title="Want a website with all of this already done?" text="Describe your business in a sentence and Caspa Studio builds it. Free to start, no card needed." />
      </main>
      <MarketingFooter />
    </div>
  );
}
