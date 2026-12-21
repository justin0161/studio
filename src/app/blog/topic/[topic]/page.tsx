import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Fragment } from "react";
import { StartCta, JsonLd } from "@/components/marketing/Chrome";
import { CardGrid, ContentShell, IndexHero } from "@/components/marketing/ContentShell";
import { pageHref } from "@/components/marketing/ArticleView";
import { ALL_BLOG, HUB_TOPICS } from "@/lib/content/registry";
import { indexMetadata } from "@/lib/content/meta";
import { TOPICS, type TopicId } from "@/lib/content/types";

export const dynamicParams = false;
export function generateStaticParams() {
  return HUB_TOPICS.map((topic) => ({ topic }));
}

const topicOf = (id: string) => ((HUB_TOPICS as string[]).includes(id) ? TOPICS[id as TopicId] : null);

export async function generateMetadata({ params }: { params: Promise<{ topic: string }> }): Promise<Metadata> {
  const id = (await params).topic;
  const t = topicOf(id);
  return t ? indexMetadata(`${t.title}: small business website guides | Work Office App`, t.description, `/blog/topic/${id}`) : {};
}

export default async function TopicPage({ params }: { params: Promise<{ topic: string }> }) {
  const id = (await params).topic;
  const t = topicOf(id);
  if (!t) notFound();
  const posts = ALL_BLOG.filter((a) => a.topic === id);
  const others = HUB_TOPICS.filter((k) => k !== id);
  const path = `/blog/topic/${id}`;
  return (
    <ContentShell section={{ label: "Blog", href: "/blog" }}>
      <JsonLd data={{
        "@context": "https://schema.org", "@type": "CollectionPage", name: t.title, description: t.description, url: pageHref(path),
        hasPart: posts.map((a) => ({ "@type": "BlogPosting", headline: a.title, url: pageHref(`/blog/${a.slug}`), datePublished: a.published })),
      }} />
      <JsonLd data={{ "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: [{ "@type": "ListItem", position: 1, name: "Blog", item: pageHref("/blog") }, { "@type": "ListItem", position: 2, name: t.title, item: pageHref(path) }] }} />
      <IndexHero eyebrow="Blog" title={t.title} text={t.intro}>
        <nav aria-label="Other topics" className="mt-7 flex flex-wrap gap-2 text-[14px]">
          <a href={pageHref("/blog")} className="rounded-full border border-black/10 px-3.5 py-1.5 hover:border-black/25">All guides</a>
          {others.map((k) => <Fragment key={k}><a href={pageHref(`/blog/topic/${k}`)} className="rounded-full border border-black/10 px-3.5 py-1.5 hover:border-black/25">{TOPICS[k].title}</a></Fragment>)}
        </nav>
      </IndexHero>
      <section className="mx-auto max-w-6xl px-5 pb-20 sm:px-8">
        <CardGrid items={posts.map((a) => ({ href: `/blog/${a.slug}`, title: a.title, text: a.description }))} />
      </section>
      <StartCta title="Ready to build yours?" text="Describe your business in a sentence and Work Office App builds your website, then helps you run it. Free to start." />
    </ContentShell>
  );
}
