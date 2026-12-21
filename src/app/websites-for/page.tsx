import { StartCta, JsonLd } from "@/components/marketing/Chrome";
import { CardGrid, ContentShell, IndexHero } from "@/components/marketing/ContentShell";
import { pageHref } from "@/components/marketing/ArticleView";
import { INDUSTRIES } from "@/lib/content/registry";
import { indexMetadata } from "@/lib/content/meta";

const TITLE = "Websites for every kind of small business | Work Office App";
const DESCRIPTION = "What a website needs for your kind of business, from plumbers and hairdressers to cafes and charities, and how to build yours with AI for free.";

export const metadata = indexMetadata(TITLE, DESCRIPTION, "/websites-for");

const short = (title: string) => title.replace(/^Websites? for /i, "").replace(/^./, (c) => c.toUpperCase());

export default function WebsitesFor() {
  return (
    <ContentShell section={{ label: "For your business", href: "/websites-for" }}>
      <JsonLd data={{ "@context": "https://schema.org", "@type": "CollectionPage", name: TITLE, description: DESCRIPTION, url: pageHref("/websites-for"), hasPart: INDUSTRIES.map((a) => ({ "@type": "Article", headline: a.title, url: pageHref(`/websites-for/${a.slug}`) })) }} />
      <IndexHero eyebrow="For your business" title="A website made for your kind of business" text="Every business needs different things from its website. Pick yours to see which pages matter, what to write and which tools help, then build it free with Work Office App." />
      <section className="mx-auto max-w-6xl px-5 pb-20 sm:px-8">
        <CardGrid items={INDUSTRIES.map((a) => ({ href: `/websites-for/${a.slug}`, title: short(a.title), text: a.description }))} />
      </section>
      <StartCta title="Don't see your business?" text="Work Office App works for any business. Describe yours in a sentence and it builds the website for you. Free to start." />
    </ContentShell>
  );
}
