import type { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";
import { ArticleView } from "@/components/marketing/ArticleView";
import { ContentShell } from "@/components/marketing/ContentShell";
import { ANNOUNCEMENTS } from "@/lib/content/registry";
import { articleMetadata } from "@/lib/content/meta";
import { marketingHref } from "@/lib/domains";
import { guideByPressSlug, SWITCH_GUIDES } from "@/lib/switch-guides";

// Announcements live here. Older guides moved to /alternatives; their press links keep working.
export const dynamicParams = false;
export function generateStaticParams() {
  return [...ANNOUNCEMENTS.map((a) => ({ slug: a.slug })), ...SWITCH_GUIDES.map((g) => ({ slug: g.pressSlug }))];
}

const find = (slug: string) => ANNOUNCEMENTS.find((a) => a.slug === slug);

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const a = find((await params).slug);
  return a ? articleMetadata(a, `/press/${a.slug}`) : {};
}

export default async function PressArticle({ params }: { params: Promise<{ slug: string }> }) {
  const slug = (await params).slug;
  const a = find(slug);
  if (!a) {
    const g = guideByPressSlug(slug);
    if (!g) notFound();
    permanentRedirect(marketingHref(`/alternatives/${g.slug}`));
  }
  return (
    <ContentShell section={{ label: "Press", href: "/press" }}>
      <ArticleView
        a={a}
        path={`/press/${a.slug}`}
        crumbs={[{ label: "Press", href: "/press" }]}
        eyebrow="Announcement"
        schemaType="NewsArticle"
        ctaTitle="Try it for yourself"
        ctaText="Describe your business in a sentence and Work Office App builds your website, then gives you the tools to run it. Free to start."
      />
    </ContentShell>
  );
}
