import type { Metadata } from "next";
import { ArrowRight, ChevronDown, Rocket } from "lucide-react";
import { JsonLd, MarketingFooter, MarketingHeader, StartCta } from "@/components/marketing/Chrome";
import { VisitBeacon } from "@/components/marketing/VisitBeacon";
import { LaunchChecklist } from "@/components/tools/launch/LaunchClient";
import { TOOL_INFOS } from "@/lib/content/tool-infos";
import { LAUNCH_STAGES, LAUNCH_TOOLS } from "@/lib/tools/launch";
import { DOMAINS, appHref, marketingHref } from "@/lib/domains";

const TITLE = "Free AI Business Launch Centre";
const SEO_TITLE = "Free AI Business Launch Centre: tools to start a business";
const DESCRIPTION = "Start your business step by step with free tools: ideas, a business plan, names, logo, slogan, domain, descriptions, search basics and QR codes. No sign-up.";

export const metadata: Metadata = {
  title: { absolute: `${SEO_TITLE} | Work Office App` },
  description: DESCRIPTION,
  metadataBase: DOMAINS?.marketing,
  alternates: { canonical: "/tools" },
  openGraph: { title: TITLE, description: DESCRIPTION, type: "website", url: "/tools", siteName: "Work Office App" },
  twitter: { card: "summary_large_image", title: TITLE, description: DESCRIPTION },
  robots: { index: true, follow: true },
};

const FAQ = [
  { q: "Is the Business Launch Centre free?", a: "Yes. Every tool is free with no sign-up and no limits. You only need an account if you want Work Office App to build and host your website." },
  { q: "Where does the AI come in?", a: "The AI business name generator, and the AI buttons in the slogan and description generators, write suggestions based on what you tell them. When AI isn't available, the built-in generators still give you results straight away." },
  { q: "Do I have to follow the steps in order?", a: "No. The order is a sensible path from idea to launch, but every tool works on its own. Jump to whatever you need." },
  { q: "Is my progress saved?", a: "Your ticks, favourites and type of business are saved in this browser only. Nothing is sent to us, so clearing your browser data clears them too." },
  { q: "What happens after the last step?", a: "You'll have a name, a look, the words and the search basics for your business. The natural next step is a website: Work Office App can build one from a sentence, free to start." },
];

export default function ToolsIndex() {
  const first = LAUNCH_TOOLS[0];
  return (
    <div className="min-h-dvh bg-white text-[#151420]">
      <VisitBeacon />
      <JsonLd data={{ "@context": "https://schema.org", "@type": "ItemList", name: TITLE, itemListElement: LAUNCH_TOOLS.map((t, i) => ({ "@type": "ListItem", position: i + 1, name: TOOL_INFOS.find((x) => x.slug === t.slug)?.name ?? t.name, url: marketingHref(`/tools/${t.slug}`) })) }} />
      <JsonLd data={{ "@context": "https://schema.org", "@type": "FAQPage", mainEntity: FAQ.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })) }} />
      <MarketingHeader section={{ label: "Free tools", href: marketingHref("/tools") }} />
      <main>
        <section className="mx-auto max-w-6xl px-5 pb-10 pt-14 sm:px-8 sm:pt-20">
          <p className="inline-flex items-center gap-2 text-[13px] font-semibold uppercase tracking-[0.14em] text-[#3a2fb4]"><Rocket className="size-4" />Free tools · No sign-up</p>
          <h1 className="mt-4 max-w-3xl text-[2.5rem] font-semibold leading-[1.04] tracking-[-0.045em] text-balance sm:text-[3.6rem]">Free AI Business Launch Centre</h1>
          <p className="mt-5 max-w-2xl text-[17px] leading-relaxed text-[#4a4658]">Everything you need to start a business, in order: find an idea, name it, build a brand, get online and get found. Every tool is free, works on your phone and links to the next step.</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <a href={marketingHref(`/tools/${first.slug}`)} className="inline-flex h-12 items-center gap-2 rounded-full bg-[#151420] px-6 text-[15px] font-semibold text-white transition hover:bg-[#2b2938]">Start with step 1<ArrowRight className="size-4" /></a>
            <a href={appHref("/app/create")} className="inline-flex h-12 items-center gap-2 rounded-full border border-black/[.12] px-6 text-[15px] font-semibold transition hover:border-black/30">Build a free website</a>
          </div>
          <ol className="mt-10 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
            {LAUNCH_STAGES.map((s) => (
              <li key={s.id}><a href={`#stage-${s.id}`} className="block h-full rounded-2xl bg-[#f6f5f2] px-4 py-3 transition hover:bg-[#efede8]"><span className="text-[12px] font-semibold text-[#77748a]">{`Stage ${s.step}`}</span><span className="block text-[15px] font-semibold">{s.title}</span></a></li>
            ))}
          </ol>
        </section>

        <section className="mx-auto max-w-6xl px-5 pb-16 sm:px-8">
          <LaunchChecklist tools={TOOL_INFOS} />
        </section>

        <section className="border-t border-black/[.06]">
          <div className="mx-auto max-w-3xl px-5 py-16 sm:px-8">
            <h2 className="text-[1.9rem] font-semibold tracking-[-0.03em]">Questions about the Launch Centre</h2>
            <div className="mt-6 divide-y divide-black/[.07] border-y border-black/[.07]">
              {FAQ.map((f) => (
                <details key={f.q} className="group py-5">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-[16.5px] font-semibold [&::-webkit-details-marker]:hidden">{f.q}<ChevronDown className="size-5 shrink-0 text-[#77748a] transition group-open:rotate-180" /></summary>
                  <p className="mt-3 text-[15.5px] leading-relaxed text-[#4a4658]">{f.a}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        <StartCta title="The last step: a website that brings it all together." text="Describe your business in a sentence and Work Office App builds it, with your name, words and contact details in place. Free to start, no card needed." />
      </main>
      <MarketingFooter />
    </div>
  );
}
