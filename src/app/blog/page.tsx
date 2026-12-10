import { StartCta, JsonLd } from "@/components/marketing/Chrome";
import { CardGrid, ContentShell, IndexHero } from "@/components/marketing/ContentShell";
import { pageHref } from "@/components/marketing/ArticleView";
import { ALL_BLOG } from "@/lib/content/registry";
import { indexMetadata } from "@/lib/content/meta";
import { TOPICS, type TopicId } from "@/lib/content/types";

const TITLE = "Small business website guides | Caspa Studio blog";
const DESCRIPTION = "Free, plain-English guides for small businesses: plan and build your website, get found on Google and in AI search, win customers and follow the rules.";

export const metadata = indexMetadata(TITLE, DESCRIPTION, "/blog");

export default function BlogIndex() {
  const ids = Object.keys(TOPICS) as TopicId[];
  const latest = ALL_BLOG.slice(0, 6);
  return (
    <ContentShell section={{ label: "Blog", href: "/blog" }}>
      <JsonLd data={{ "@context": "https://schema.org", "@type": "Blog", name: "Caspa Studio blog", description: DESCRIPTION, url: pageHref("/blog") }} />
      <IndexHero eyebrow="Blog" title="Guides for small business websites" text="Plain-English advice on building your website, getting found and turning visitors into customers. Every guide is free, with no sign-up needed to read it.">
        <nav aria-label="Topics" className="mt-7 flex flex-wrap gap-2 text-[14px]">
          {ids.map((k) => <a key={k} href={pageHref(`/blog/topic/${k}`)} className="rounded-full border border-black/10 px-3.5 py-1.5 hover:border-black/25">{TOPICS[k].title}</a>)}
        </nav>
      </IndexHero>
      <section className="mx-auto max-w-6xl px-5 pb-6 sm:px-8">
        <h2 className="text-[1.5rem] font-semibold tracking-[-0.02em]">Start here</h2>
        <div className="mt-5"><CardGrid items={latest.map((a) => ({ href: `/blog/${a.slug}`, title: a.title, text: a.description, meta: a.topic ? TOPICS[a.topic].title : undefined }))} /></div>
      </section>
      {ids.map((k) => {
        const posts = ALL_BLOG.filter((a) => a.topic === k);
        if (!posts.length) return null;
        return (
          <section key={k} className="mx-auto max-w-6xl px-5 pt-14 sm:px-8">
            <div className="flex flex-wrap items-end justify-between gap-3 border-b border-black/[.08] pb-4">
              <div>
                <h2 className="text-[1.5rem] font-semibold tracking-[-0.02em]">{TOPICS[k].title}</h2>
                <p className="mt-1 max-w-2xl text-[15px] text-[#4a4658]">{TOPICS[k].intro}</p>
              </div>
              <a href={pageHref(`/blog/topic/${k}`)} className="text-[14.5px] font-semibold underline underline-offset-4">{`All ${posts.length} guides`}</a>
            </div>
            <ul className="mt-2 divide-y divide-black/[.06]">
              {posts.map((a) => (
                <li key={a.slug}>
                  <a href={pageHref(`/blog/${a.slug}`)} className="group block py-4">
                    <span className="text-[16.5px] font-semibold group-hover:underline group-hover:underline-offset-4">{a.title}</span>
                    <span className="mt-1 block text-[14.5px] text-[#4a4658]">{a.description}</span>
                  </a>
                </li>
              ))}
            </ul>
          </section>
        );
      })}
      <div className="h-20" />
      <StartCta title="Skip the blank page." text="Describe your business in a sentence and Caspa Studio builds the whole website, then gives you the tools to run it. Free to start." />
    </ContentShell>
  );
}
