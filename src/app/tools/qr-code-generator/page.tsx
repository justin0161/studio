import type { Metadata } from "next";
import { ArticleView } from "@/components/marketing/ArticleView";
import { ContentShell } from "@/components/marketing/ContentShell";
import { JsonLd } from "@/components/marketing/Chrome";
import { articleMetadata } from "@/lib/content/meta";
import { QR_TOOL as T } from "@/lib/content/qr-tool";
import { TOOL_INFOS } from "@/lib/content/tool-infos";
import { LaunchStepper, RelatedTools, ToolExamples } from "@/components/tools/launch/LaunchSections";
import { IndustryPicks } from "@/components/tools/launch/LaunchClient";
import { QrTool } from "./QrTool";

const PATH = "/tools/qr-code-generator";
export const metadata: Metadata = articleMetadata(T, PATH, "website");

export default function QrToolPage() {
  return (
    <ContentShell section={{ label: "Free tools", href: "/tools" }}>
      <JsonLd data={{ "@context": "https://schema.org", "@type": "WebApplication", name: "Work Office App QR code generator", applicationCategory: "UtilitiesApplication", operatingSystem: "Any", offers: { "@type": "Offer", price: "0", priceCurrency: "GBP" }, description: T.description }} />
      <section className="mx-auto max-w-6xl px-5 pt-6 sm:px-8 sm:pt-8"><LaunchStepper slug={T.slug} /></section>
      <section className="mx-auto max-w-6xl px-5 pt-8 sm:px-8 sm:pt-10">
        <p className="text-[12.5px] font-semibold uppercase tracking-[0.14em] text-[#3a2fb4]">Free tool · No sign-up</p>
        <h1 className="mt-3 max-w-3xl text-[2.2rem] font-semibold leading-[1.07] tracking-[-0.04em] text-balance sm:text-[2.9rem]">{T.title}</h1>
        <p className="mt-4 max-w-2xl text-[17px] leading-relaxed text-[#4a4658]">{T.blurb}</p>
        <div className="mt-8"><QrTool /></div>
      </section>
      <ToolExamples slug={T.slug} name={T.name} />
      <section className="mx-auto grid max-w-5xl gap-12 px-5 pt-14 sm:px-8">
        <IndustryPicks current={T.slug} />
        <RelatedTools slug={T.slug} tools={TOOL_INFOS} />
      </section>
      <ArticleView
        a={T}
        secondary="How to use the QR code generator"
        path={PATH}
        crumbs={[{ label: "Free tools", href: "/tools" }]}
        ctaTitle="Need a website for that QR code to open?"
        ctaText="Describe your business in a sentence and Work Office App builds the whole site, with a QR Codes app built in. Free to start."
      />
    </ContentShell>
  );
}
