import type { Metadata } from "next";
import { ArrowRight, Check, Clock, Globe, Lock, MousePointerClick, PencilLine, QrCode, Rocket, Search, Server, Share2, Sparkles, X } from "lucide-react";
import { VisitBeacon } from "@/components/marketing/VisitBeacon";
import { JsonLd, MarketingFooter, MarketingHeader, StartCta } from "@/components/marketing/Chrome";
import { AddressPicker } from "@/components/marketing/AddressPicker";
import { SiteRenderer } from "@/components/site/SiteRenderer";
import { Thumbnail } from "@/components/site/Thumbnail";
import { GhostCharacter } from "@/components/helper/CaspaHelper";
import { TEMPLATES, buildTemplate, industryOf } from "@/lib/site/templates";
import { SITES_LABEL, appHref } from "@/lib/domains";

export const metadata: Metadata = {
  title: "Free website address: yourname.caspa.website",
  description: "Every Work Office App website gets a free, secure web address like yourbusiness.caspa.website, with hosting included. Pick your name and go live in minutes.",
  alternates: { canonical: "/free-website-address" },
};

// Real themes from the Themes Library, shown at the address they would have.
const EXAMPLE_IDS = ["kiln-coffee", "cut-theory", "waggle-pet-care"];
const slug = (n: string) => n.toLowerCase().replace(/&/g, "and").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

const INCLUDED = [
  { icon: Lock, title: "Secure from day one", text: "Every address is served over HTTPS, with the padlock visitors look for. Nothing to set up." },
  { icon: Server, title: "Hosting included", text: "No separate hosting to buy or look after. Publish and your website is live." },
  { icon: Clock, title: "Live in minutes", text: "No waiting for DNS records to update. Choose a name, publish, and share the link straight away." },
  { icon: Search, title: "Ready for Google", text: "Page titles, descriptions and a sitemap search engines can read are set up for you." },
  { icon: PencilLine, title: "Change it any time", text: "Picked a name and changed your mind? Choose a new address from Server & domains." },
  { icon: QrCode, title: "Easy to share", text: "Put it on cards, flyers and your van, or make a QR code for it with the free QR Codes app." },
];

// A fair comparison: what's different about starting on a free address versus buying a domain.
const COMPARE: { topic: string; free: string; own: string; good?: boolean }[] = [
  { topic: "Cost", free: "Free, on every plan", own: "A yearly fee to a domain registrar" },
  { topic: "Setup", free: "Ready the moment you publish", own: "Buy it, then point its DNS records at your host" },
  { topic: "Secure connection (HTTPS)", free: "Included automatically", own: "Depends on your host" },
  { topic: "Hosting", free: "Included", own: "Usually bought separately" },
  { topic: "Looks like", free: "yourbusiness.caspa.website", own: "yourbusiness.co.uk" },
];

const STEPS = [
  { icon: Sparkles, title: "Describe your business", text: "One sentence is enough. Work Office App builds the pages, words and photos." },
  { icon: Globe, title: "Choose your name", text: "Pick the address you want. We check it's free and suggest others if it's taken." },
  { icon: Rocket, title: "Publish and share", text: "Your website is live at yourname.caspa.website. Share it anywhere." },
];

const PERFECT_FOR = [
  { title: "New businesses", text: "Get online today and start taking enquiries while you sort everything else out." },
  { title: "Side projects", text: "Test an idea without paying for a domain or hosting first." },
  { title: "Events and pop-ups", text: "A page for a market stall, a workshop or a one-off event, live in minutes." },
  { title: "Clubs and community groups", text: "A proper website for your club, group or charity, with nothing to pay." },
  { title: "Agencies", text: "Give each client a live link to their new website while you work on it together." },
  { title: "Moving from a closing builder", text: "Get your business back online fast if your old website builder is shutting down." },
];

const FAQ: [string, string][] = [
  ["Is the caspa.website address really free?", "Yes. Every Work Office App website gets one on every plan, including the free plan, with hosting and a secure HTTPS connection included. No card is needed to start."],
  ["What can my address be?", "Use 3 to 48 letters, numbers and hyphens, like rose-bakery.caspa.website. A few names are reserved, and each address can only belong to one website, so we check it's free when you publish and suggest others if it's taken."],
  ["Can I change my address later?", "Yes. Open your website in Server & domains and choose a new address. Remember to update anywhere you've shared the old one."],
  ["Is my website secure?", "Yes. Every website on caspa.website is served over HTTPS, so visitors see the padlock and their connection is encrypted."],
  ["Will my website show up on Google?", "Each published website has page titles, descriptions and a sitemap search engines can read, and the free SEO Booster app helps you improve them. No one can guarantee a ranking, but the basics are done for you."],
  ["Can I use my own domain instead?", "Connecting your own domain, like yourbusiness.co.uk, is coming soon on paid plans. Until then, your free caspa.website address works straight away."],
  ["Is there Work Office App branding?", "Websites on the free plan show a small Work Office App credit. Paid plans, coming soon, remove it."],
];

export default function FreeWebsiteAddressPage() {
  const examples = EXAMPLE_IDS.map((id) => TEMPLATES.find((t) => t.id === id)).filter((t) => t !== undefined).map((t) => ({ t, doc: buildTemplate(t), kind: industryOf(t).label }));
  const create = appHref("/app/create");

  return (
    <div className="min-h-dvh bg-white text-[#151420]">
      <VisitBeacon />
      <JsonLd data={{ "@context": "https://schema.org", "@type": "FAQPage", mainEntity: FAQ.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })) }} />
      <MarketingHeader />

      {/* ------------------------------------------------------------ hero */}
      <section className="relative isolate overflow-hidden bg-[linear-gradient(180deg,#f5f0ff_0%,#ffffff_75%)] px-5 pb-20 pt-16 text-center sm:px-8 sm:pt-24">
        <div aria-hidden className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(50%_45%_at_50%_0%,rgba(116,40,234,.16),transparent_70%)]" />
        <GhostCharacter mood="happy" look={{ x: 0.3, y: 0.4 }} className="absolute -start-6 top-24 -z-10 hidden size-40 opacity-90 motion-safe:animate-[caspa-float_4s_ease-in-out_infinite] lg:block xl:start-[6%]" />
        <p className="inline-flex items-center gap-2 rounded-full bg-white px-3.5 py-1.5 text-[13px] font-semibold text-[#5b21b6] ring-1 ring-[#7428ea]/15"><Globe className="size-4" />Free with every plan</p>
        <h1 className="mx-auto mt-6 max-w-4xl text-[2.5rem] font-semibold leading-[1.02] tracking-[-0.045em] text-balance sm:text-[4.2rem]">
          Your business, online at <span className="bg-[linear-gradient(90deg,#7428ea,#c026d3)] bg-clip-text text-transparent">yourname</span>.{SITES_LABEL}
        </h1>
        <p className="mx-auto mt-6 max-w-2xl text-lg leading-relaxed text-[#4a4658]">A free, secure web address for your website, with hosting included. No domain to buy, nothing technical to set up. Pick your name and be live in minutes.</p>
        <div className="mt-10"><AddressPicker domain={SITES_LABEL} createHref={create} /></div>
        <p className="mx-auto mt-5 flex max-w-2xl flex-wrap justify-center gap-x-5 gap-y-1.5 text-[13.5px] text-[#5d596b]">
          {["Free on every plan", "HTTPS included", "Hosting included", "No card needed"].map((t) => <span key={t} className="inline-flex items-center gap-1.5"><Check className="size-4 text-[#7428ea]" strokeWidth={3} />{t}</span>)}
        </p>
      </section>

      {/* ------------------------------------------------------------ examples */}
      <section className="px-5 py-20 sm:px-8 sm:py-28">
        <div className="mx-auto max-w-6xl">
          <div className="mx-auto max-w-3xl text-center">
            <h2 className="text-[2.3rem] font-semibold leading-[1.05] tracking-[-0.04em] text-balance sm:text-[3.2rem]">A real website, at a name that&apos;s yours.</h2>
            <p className="mx-auto mt-4 max-w-xl text-[17px] text-[#4a4658]">Themes from our Themes Library, shown at the kind of address they&apos;d have. Yours could be next.</p>
          </div>
          <div className="mt-14 grid gap-6 md:grid-cols-3">
            {examples.map(({ t, doc, kind }, i) => (
              <figure key={t.id} className={`overflow-hidden rounded-[22px] bg-white shadow-[0_30px_70px_-34px_rgba(31,26,77,.45)] ring-1 ring-black/[.06] transition duration-500 hover:-translate-y-1 ${i === 1 ? "md:-translate-y-4 md:hover:-translate-y-5" : ""}`}>
                <div className="flex items-center gap-1.5 border-b border-black/5 bg-[#f6f5f8] px-3 py-2">
                  <span className="size-2 rounded-full bg-[#ff5f57]" /><span className="size-2 rounded-full bg-[#febc2e]" /><span className="size-2 rounded-full bg-[#28c840]" />
                  <span className="ms-2 flex min-w-0 flex-1 items-center gap-1 rounded-md bg-white px-2 py-1 text-[11.5px]" dir="ltr"><Lock className="size-3 shrink-0 text-[#1f7a4d]" /><span className="truncate"><span className="font-semibold text-[#7428ea]">{slug(doc.brand.name)}</span>.{SITES_LABEL}</span></span>
                </div>
                <Thumbnail aspect={0.72}><SiteRenderer doc={doc} page={doc.pages[0]} basePath="#" mode="thumb" /></Thumbnail>
                <figcaption className="flex items-center justify-between gap-3 px-4 py-3 text-[13.5px]"><span className="font-semibold">{doc.brand.name}</span><span className="text-[#77748a]">{kind}</span></figcaption>
              </figure>
            ))}
          </div>
        </div>
      </section>

      {/* ------------------------------------------------------------ included */}
      <section className="bg-[#f7f5ff] px-5 py-20 sm:px-8 sm:py-28">
        <div className="mx-auto max-w-6xl">
          <div className="max-w-3xl">
            <p className="text-[13px] font-semibold uppercase tracking-[0.16em] text-[#7428ea]">What you get, free</p>
            <h2 className="mt-4 text-[2.3rem] font-semibold leading-[1.05] tracking-[-0.04em] text-balance sm:text-[3.2rem]">Everything a web address should come with.</h2>
          </div>
          <div className="mt-14 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {INCLUDED.map((f) => (
              <div key={f.title} className="rounded-[24px] bg-white p-7 shadow-[0_20px_44px_-30px_rgba(31,26,77,.4)] ring-1 ring-black/[.04]">
                <span className="flex size-11 items-center justify-center rounded-[14px] bg-[linear-gradient(180deg,#8b5cf6,#7428ea)] text-white shadow-[0_8px_18px_-8px_rgba(116,40,234,.7)]"><f.icon className="size-5" /></span>
                <h3 className="mt-5 text-[1.2rem] font-semibold tracking-[-0.02em]">{f.title}</h3>
                <p className="mt-2 text-[15px] leading-relaxed text-[#4a4658]">{f.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ------------------------------------------------------------ compare */}
      <section className="px-5 py-20 sm:px-8 sm:py-28">
        <div className="mx-auto max-w-5xl">
          <div className="mx-auto max-w-3xl text-center">
            <h2 className="text-[2.3rem] font-semibold leading-[1.05] tracking-[-0.04em] text-balance sm:text-[3.2rem]">Start free. Add your own domain when you&apos;re ready.</h2>
            <p className="mx-auto mt-4 max-w-xl text-[17px] text-[#4a4658]">A free address gets you online today. Connecting your own domain is coming soon on paid plans.</p>
          </div>
          <div className="mt-12 overflow-hidden rounded-[24px] ring-1 ring-black/[.07]">
            <div className="grid grid-cols-[1fr_1.2fr_1.2fr] bg-[#faf9fc] text-[13px] font-semibold sm:text-[14px]">
              <span className="px-4 py-4 sm:px-6" />
              <span className="flex items-center gap-2 bg-[#f1eaff] px-4 py-4 text-[#5b21b6] sm:px-6"><Sparkles className="hidden size-4 sm:block" />Free caspa.website address</span>
              <span className="px-4 py-4 text-[#4a4658] sm:px-6">Buying your own domain</span>
            </div>
            {COMPARE.map((r) => (
              <div key={r.topic} className="grid grid-cols-[1fr_1.2fr_1.2fr] border-t border-black/[.06] text-[13.5px] sm:text-[15px]">
                <span className="px-4 py-4 font-semibold sm:px-6">{r.topic}</span>
                <span className="flex items-start gap-2 bg-[#faf7ff] px-4 py-4 sm:px-6"><Check className="mt-0.5 hidden size-4 shrink-0 text-[#7428ea] sm:block" strokeWidth={3} /><span dir="auto">{r.free}</span></span>
                <span className="px-4 py-4 text-[#4a4658] sm:px-6" dir="auto">{r.own}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ------------------------------------------------------------ how */}
      <section className="px-5 pb-20 sm:px-8 sm:pb-28">
        <div className="mx-auto max-w-6xl rounded-[32px] bg-[#151420] px-6 py-14 text-white sm:px-12 sm:py-16">
          <h2 className="max-w-2xl text-[2.1rem] font-semibold leading-[1.05] tracking-[-0.04em] sm:text-[2.8rem]">Three steps to your free address.</h2>
          <ol className="mt-12 grid gap-8 md:grid-cols-3">
            {STEPS.map((s, i) => (
              <li key={s.title} className="relative">
                <span className="flex items-center gap-3">
                  <span className="flex size-11 items-center justify-center rounded-[14px] bg-white/10 text-[#d8c8ff] ring-1 ring-inset ring-white/15"><s.icon className="size-5" /></span>
                  <span className="text-[13px] font-semibold uppercase tracking-[0.14em] text-white/45">{`Step ${i + 1}`}</span>
                </span>
                <h3 className="mt-5 text-[1.3rem] font-semibold tracking-[-0.02em]">{s.title}</h3>
                <p className="mt-2 text-[15px] leading-relaxed text-white/65">{s.text}</p>
              </li>
            ))}
          </ol>
          <a href={create} className="mt-12 inline-flex h-12 items-center gap-2 rounded-full bg-white px-6 text-[15px] font-semibold text-[#151420] transition hover:bg-white/90">Get my free address<ArrowRight className="size-4" /></a>
        </div>
      </section>

      {/* ------------------------------------------------------------ who it's for */}
      <section className="px-5 pb-20 sm:px-8 sm:pb-28">
        <div className="mx-auto max-w-6xl">
          <h2 className="max-w-3xl text-[2.3rem] font-semibold leading-[1.05] tracking-[-0.04em] text-balance sm:text-[3.2rem]">Perfect for getting started.</h2>
          <div className="mt-12 grid gap-x-10 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
            {PERFECT_FOR.map((p) => (
              <div key={p.title} className="border-t border-black/[.08] pt-6">
                <h3 className="flex items-center gap-2 text-[1.1rem] font-semibold tracking-[-0.015em]"><MousePointerClick className="size-4 text-[#7428ea]" />{p.title}</h3>
                <p className="mt-2 text-[15px] leading-relaxed text-[#4a4658]">{p.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ------------------------------------------------------------ faq */}
      <section className="bg-[#faf8f5] px-5 py-20 sm:px-8 sm:py-28">
        <div className="mx-auto grid max-w-6xl gap-12 lg:grid-cols-[1fr_1.5fr]">
          <div>
            <h2 className="text-[2.3rem] font-semibold leading-[1.05] tracking-[-0.04em] sm:text-[3rem]">Questions, answered.</h2>
            <p className="mt-4 max-w-sm text-[16px] text-[#4a4658]">Everything people ask about their free caspa.website address.</p>
            <p className="mt-6 inline-flex items-center gap-2 text-[14px] text-[#5d596b]"><Share2 className="size-4" />Share your address anywhere: cards, flyers, social media.</p>
          </div>
          <div className="divide-y divide-black/[.07] border-y border-black/[.07]">
            {FAQ.map(([q, a]) => (
              <details key={q} className="group py-5">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-6 text-[16.5px] font-semibold tracking-[-0.01em] [&::-webkit-details-marker]:hidden">
                  {q}<span aria-hidden className="flex size-7 shrink-0 items-center justify-center rounded-full bg-white text-lg ring-1 ring-black/[.06] transition group-open:rotate-45"><X className="size-3.5 rotate-45" /></span>
                </summary>
                <p className="mt-3 max-w-2xl text-[15.5px] leading-relaxed text-[#4a4658]">{a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      <div className="pt-20">
        <StartCta title="Claim your free address today." text="Describe your business, pick your name and publish. Your website could be live at yourname.caspa.website in minutes." label="Get my free address" />
      </div>
      <MarketingFooter />
    </div>
  );
}
