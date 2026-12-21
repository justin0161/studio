import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ArticleView } from "@/components/marketing/ArticleView";
import { ContentShell } from "@/components/marketing/ContentShell";
import { INDUSTRIES } from "@/lib/content/registry";
import { articleMetadata } from "@/lib/content/meta";
import { appHref } from "@/lib/domains";

export const dynamicParams = false;
export function generateStaticParams() {
  return INDUSTRIES.map((a) => ({ slug: a.slug }));
}

const find = (slug: string) => INDUSTRIES.find((a) => a.slug === slug);

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const a = find((await params).slug);
  return a ? articleMetadata(a, `/websites-for/${a.slug}`) : {};
}

export default async function IndustryPage({ params }: { params: Promise<{ slug: string }> }) {
  const a = find((await params).slug);
  if (!a) notFound();
  const href = appHref(a.prompt ? `/app/create?prompt=${encodeURIComponent(a.prompt)}` : "/app/create");
  return (
    <ContentShell section={{ label: "For your business", href: "/websites-for" }}>
      <ArticleView
        a={a}
        path={`/websites-for/${a.slug}`}
        crumbs={[{ label: "For your business", href: "/websites-for" }]}
        eyebrow="For your business"
        ctaTitle="Build your website in minutes"
        ctaText="We've filled in a starting description for you. Change it to suit your business and Work Office App builds the whole website. Free to start."
        ctaLabel="Start my website"
        ctaHref={href}
      />
    </ContentShell>
  );
}
