import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ArticleView } from "@/components/marketing/ArticleView";
import { ContentShell } from "@/components/marketing/ContentShell";
import { JsonLd } from "@/components/marketing/Chrome";
import { FreeTool } from "@/components/tools/FreeTools";
import { TOOL_PAGES } from "@/lib/content/registry";
import { articleMetadata } from "@/lib/content/meta";
import { marketingHref } from "@/lib/domains";
import { TOOL_INFOS } from "@/lib/content/tool-infos";
import { LaunchStepper, RelatedTools, ToolExamples } from "@/components/tools/launch/LaunchSections";
import { IndustryPicks } from "@/components/tools/launch/LaunchClient";

export const dynamicParams = false;
export function generateStaticParams() {
  return TOOL_PAGES.map((t) => ({ slug: t.slug }));
}

const find = (slug: string) => TOOL_PAGES.find((t) => t.slug === slug);

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const t = find((await params).slug);
  return t ? articleMetadata(t, `/tools/${t.slug}`, "website") : {};
}

export default async function ToolPage({ params }: { params: Promise<{ slug: string }> }) {
  const t = find((await params).slug);
  if (!t) notFound();
  return (
    <ContentShell section={{ label: "Free tools", href: "/tools" }}>
      <JsonLd data={{ "@context": "https://schema.org", "@type": "WebApplication", name: t.name, description: t.description, url: marketingHref(`/tools/${t.slug}`), applicationCategory: "BusinessApplication", operatingSystem: "Any", isAccessibleForFree: true, offers: { "@type": "Offer", price: "0", priceCurrency: "GBP" } }} />
      <section className="mx-auto max-w-5xl px-5 pt-6 sm:px-8 sm:pt-8">
        <LaunchStepper slug={t.slug} />
      </section>
      <section className="mx-auto max-w-5xl px-5 pt-8 sm:px-8 sm:pt-10">
        <p className="text-[12.5px] font-semibold uppercase tracking-[0.14em] text-[#3a2fb4]">Free tool · No sign-up</p>
        <h1 className="mt-3 text-[2.2rem] font-semibold leading-[1.07] tracking-[-0.04em] text-balance sm:text-[2.9rem]">{t.title}</h1>
        <p className="mt-4 max-w-2xl text-[17px] leading-relaxed text-[#4a4658]">{t.blurb}</p>
        <div className="mt-8"><FreeTool tool={t.tool} /></div>
      </section>
      <ToolExamples slug={t.slug} name={t.name} />
      <section className="mx-auto grid max-w-5xl gap-12 px-5 pt-14 sm:px-8">
        <IndustryPicks current={t.slug} />
        <RelatedTools slug={t.slug} tools={TOOL_INFOS} />
      </section>
      <ArticleView
        a={t}
        secondary={`How to use the ${t.name.toLowerCase()}`}
        path={`/tools/${t.slug}`}
        crumbs={[{ label: "Free tools", href: "/tools" }]}
        schemaType="Article"
        ctaTitle={t.ctaTitle ?? "Want a website that gets this right for you?"}
        ctaText={t.ctaText ?? "Work Office App builds your website from a sentence, with titles, descriptions and search basics already done. Free to start."}
      />
    </ContentShell>
  );
}
