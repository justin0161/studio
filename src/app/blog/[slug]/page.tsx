import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ArticleView } from "@/components/marketing/ArticleView";
import { ContentShell } from "@/components/marketing/ContentShell";
import { ALL_BLOG, HUB_TOPICS } from "@/lib/content/registry";
import { articleMetadata } from "@/lib/content/meta";
import { TOPICS } from "@/lib/content/types";

export const dynamicParams = false;
export function generateStaticParams() {
  return ALL_BLOG.map((a) => ({ slug: a.slug }));
}

const find = (slug: string) => ALL_BLOG.find((a) => a.slug === slug);

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const a = find((await params).slug);
  return a ? articleMetadata(a, `/blog/${a.slug}`) : {};
}

export default async function BlogArticle({ params }: { params: Promise<{ slug: string }> }) {
  const a = find((await params).slug);
  if (!a) notFound();
  const topic = a.topic ? TOPICS[a.topic] : null;
  const crumbs = [{ label: "Blog", href: "/blog" }, ...(a.topic && topic && HUB_TOPICS.includes(a.topic) ? [{ label: topic.title, href: `/blog/topic/${a.topic}` }] : [])];
  return (
    <ContentShell section={{ label: "Blog", href: "/blog" }}>
      <ArticleView
        a={a}
        path={`/blog/${a.slug}`}
        crumbs={crumbs}
        eyebrow={topic?.title}
        schemaType="BlogPosting"
        ctaTitle="Put this into practice in minutes"
        ctaText="Describe your business in a sentence and Work Office App builds your website, then gives you the tools to run it. Free to start."
      />
    </ContentShell>
  );
}
