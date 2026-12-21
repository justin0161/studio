import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ArticleView } from "@/components/marketing/ArticleView";
import { ContentShell } from "@/components/marketing/ContentShell";
import { GLOSSARY } from "@/lib/content/registry";
import { articleMetadata } from "@/lib/content/meta";

export const dynamicParams = false;
export function generateStaticParams() {
  return GLOSSARY.map((a) => ({ slug: a.slug }));
}

const find = (slug: string) => GLOSSARY.find((a) => a.slug === slug);

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const a = find((await params).slug);
  return a ? articleMetadata(a, `/glossary/${a.slug}`) : {};
}

export default async function GlossaryTerm({ params }: { params: Promise<{ slug: string }> }) {
  const a = find((await params).slug);
  if (!a) notFound();
  return (
    <ContentShell section={{ label: "Glossary", href: "/glossary" }}>
      <ArticleView
        a={a}
        path={`/glossary/${a.slug}`}
        crumbs={[{ label: "Glossary", href: "/glossary" }]}
        eyebrow="Glossary"
        schemaType="DefinedTerm"
        ctaTitle="Let Work Office App handle the technical bits"
        ctaText="Describe your business in a sentence and get a website that's already set up properly. Free to start, no card needed."
      />
    </ContentShell>
  );
}
