import { notFound } from "next/navigation";
import { StartCta, JsonLd } from "@/components/marketing/Chrome";
import { ContentShell, IndexHero } from "@/components/marketing/ContentShell";
import { pageHref } from "@/components/marketing/ArticleView";
import { GLOSSARY } from "@/lib/content/registry";
import { glossaryTermName } from "@/lib/content/glossary";
import { indexMetadata } from "@/lib/content/meta";

const TITLE = "Website glossary: words explained in plain English | Work Office App";
const DESCRIPTION = "Website and online marketing words explained simply: domain names, DNS, SEO, structured data, Core Web Vitals, CRM and more, with examples for small businesses.";

export const metadata = indexMetadata(TITLE, DESCRIPTION, "/glossary");

export default function GlossaryIndex() {
  if (!GLOSSARY.length) notFound();
  const terms = [...GLOSSARY].sort((a, b) => glossaryTermName(a).localeCompare(glossaryTermName(b)));
  return (
    <ContentShell section={{ label: "Glossary", href: "/glossary" }}>
      <JsonLd data={{
        "@context": "https://schema.org", "@type": "DefinedTermSet", name: "Work Office App website glossary", description: DESCRIPTION, url: pageHref("/glossary"),
        hasDefinedTerm: terms.map((a) => ({ "@type": "DefinedTerm", name: glossaryTermName(a), description: a.description, url: pageHref(`/glossary/${a.slug}`) })),
      }} />
      <IndexHero eyebrow="Glossary" title="Website words, explained simply" text="Short, plain-English answers to the words you'll meet when you build and grow a website. Each one says what it means and whether you need to do anything about it." />
      <section className="mx-auto max-w-6xl px-5 pb-20 sm:px-8">
        <dl className="grid gap-x-10 gap-y-1 border-t border-black/[.08] md:grid-cols-2">
          {terms.map((a) => (
            <div key={a.slug} className="border-b border-black/[.08] py-5">
              <dt><a href={pageHref(`/glossary/${a.slug}`)} className="text-[17px] font-semibold hover:underline hover:underline-offset-4">{glossaryTermName(a)}</a></dt>
              <dd className="mt-1.5 text-[15px] leading-relaxed text-[#4a4658]">{a.description}</dd>
            </div>
          ))}
        </dl>
      </section>
      <StartCta title="Rather not learn the jargon?" text="Work Office App handles the technical side for you: hosting, security, search basics and more. Describe your business and get a website. Free to start." />
    </ContentShell>
  );
}
