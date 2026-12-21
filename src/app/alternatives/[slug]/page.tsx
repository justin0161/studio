import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AlertTriangle, ArrowRight, CalendarClock, Check, ChevronDown } from "lucide-react";
import { VisitBeacon } from "@/components/marketing/VisitBeacon";
import { guestAccess } from "@/lib/config";
import { JsonLd, MarketingFooter, MarketingHeader } from "@/components/marketing/Chrome";
import { appHref, DOMAINS, marketingHref } from "@/lib/domains";
import { CHECKED, SWITCH_GUIDES, switchGuide } from "@/lib/switch-guides";
import { LEARN_ON } from "@/lib/features";

export const dynamicParams = false;
export function generateStaticParams() {
  return SWITCH_GUIDES.map((g) => ({ slug: g.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const g = switchGuide((await params).slug);
  if (!g) return {};
  const path = `/alternatives/${g.slug}`;
  return {
    title: { absolute: `${g.title} | Work Office App` },
    description: g.description,
    metadataBase: DOMAINS?.marketing,
    alternates: { canonical: path },
    openGraph: { title: g.title, description: g.description, type: "article", url: path, siteName: "Work Office App", publishedTime: g.published },
    twitter: { card: "summary_large_image", title: g.title, description: g.description },
    robots: { index: true, follow: true },
  };
}

const GETS = [
  "A complete website from one sentence: pages, words and photos",
  "Edit anything by clicking on it, or ask in plain English",
  "Bookings, events, reviews and enquiry forms built in",
  "Free, secure address, with your own domain coming soon",
  "Messages, bookings and sign-ups in one dashboard",
  LEARN_ON ? "Free step-by-step courses, and help whenever you need it" : "Help from Work Office App whenever you need it",
];

export default async function AlternativePage({ params }: { params: Promise<{ slug: string }> }) {
  const g = switchGuide((await params).slug);
  if (!g) notFound();
  const start = (path: string) => appHref(guestAccess() ? path : `/signup?next=${encodeURIComponent(path)}`);
  const primary = g.steps.find((s) => s.cta)?.cta ?? { label: "Build my website", path: "/app/create" };
  const others = SWITCH_GUIDES.filter((x) => x.slug !== g.slug);
  const home = marketingHref("/");
  const abs = (href: string) => (href.startsWith("http") ? href : (DOMAINS?.marketing.origin ?? "") + href);

  const ld = [
    { "@context": "https://schema.org", "@type": "HowTo", name: g.h1, description: g.description, step: g.steps.map((s, i) => ({ "@type": "HowToStep", position: i + 1, name: s.title, text: s.text })) },
    { "@context": "https://schema.org", "@type": "FAQPage", mainEntity: g.faq.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })) },
    { "@context": "https://schema.org", "@type": "Article", headline: g.title, description: g.description, datePublished: g.published, dateModified: g.published, mainEntityOfPage: abs(marketingHref(`/alternatives/${g.slug}`)), author: { "@type": "Organization", name: "Work Office App" }, publisher: { "@type": "Organization", name: "Work Office App", url: abs(home) } },
    { "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: [
      { "@type": "ListItem", position: 1, name: "Work Office App", item: abs(home) },
      { "@type": "ListItem", position: 2, name: "Alternatives", item: abs(marketingHref("/alternatives")) },
      { "@type": "ListItem", position: 3, name: `${g.service} alternative`, item: abs(marketingHref(`/alternatives/${g.slug}`)) },
    ] },
  ];

  return (
    <div className="min-h-dvh bg-white text-[#151420]">
      <VisitBeacon />
      {ld.map((x, i) => <JsonLd key={i} data={x} />)}

      <MarketingHeader section={{ label: "Alternatives", href: marketingHref("/alternatives") }} />

      <main>
        {/* Hero */}
        <section className="bg-[#100e0b] text-white">
          <div className="mx-auto max-w-4xl px-5 pb-20 pt-14 text-center sm:px-8 sm:pt-20">
            <nav aria-label="Breadcrumb" className="text-[13px] text-white/45"><a href={home} className="hover:text-white">Work Office App</a><span className="mx-2">/</span><a href={marketingHref("/alternatives")} className="hover:text-white">Alternatives</a><span className="mx-2">/</span><span className="text-white/70">{`${g.service} alternative`}</span></nav>
            <p className={`mx-auto mt-6 inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-[13px] font-medium ring-1 ${g.closed ? "bg-red-500/10 text-red-200 ring-red-400/25" : "bg-amber-400/10 text-amber-200 ring-amber-300/25"}`}>
              {g.closed ? <AlertTriangle className="size-3.5" /> : <CalendarClock className="size-3.5" />}
              {g.closed ? `${g.service} closed on ${g.date}` : `${g.service} sites go offline after ${g.date}`}
            </p>
            <h1 className="mx-auto mt-6 max-w-3xl text-[2.4rem] font-semibold leading-[1.04] tracking-[-0.04em] text-balance sm:text-[3.6rem]">{g.h1}</h1>
            <p className="mx-auto mt-6 max-w-2xl text-[17px] leading-relaxed text-white/65">{g.intro}</p>
            <div className="mt-9 flex flex-wrap justify-center gap-3">
              <a href={start(primary.path)} className="inline-flex h-12 items-center gap-2 rounded-full bg-white px-6 text-[15px] font-semibold text-[#151420] transition hover:bg-white/90">{primary.label}<ArrowRight className="size-4" /></a>
              <a href="#steps" className="inline-flex h-12 items-center rounded-full px-5 text-[15px] font-semibold text-white/80 ring-1 ring-white/20 transition hover:bg-white/10 hover:text-white">See the steps</a>
            </div>
            <p className="mt-5 text-[13px] text-white/45">Free plan, no card needed</p>
          </div>
        </section>

        {/* What's happening */}
        <section className="mx-auto max-w-6xl px-5 py-20 sm:px-8">
          <h2 className="text-[1.9rem] font-semibold tracking-[-0.03em] sm:text-[2.4rem]">{`What's happening to ${g.service}`}</h2>
          <p className="mt-3 max-w-2xl text-[16px] text-[#4a4658]">{g.status}</p>
          <dl className="mt-10 grid gap-4 sm:grid-cols-2">
            {g.facts.map((f) => (
              <div key={f.label} className="rounded-2xl bg-[#f6f5f2] p-6">
                <dt className="text-[13px] font-semibold uppercase tracking-[0.12em] text-[#77748a]">{f.label}</dt>
                <dd className="mt-2 text-[15.5px] leading-relaxed text-[#2b2938]">{f.text}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-5 text-[12.5px] text-[#77748a]">{`Based on ${g.service}'s shutdown notice as widely reported. Last checked ${CHECKED}. Check ${g.service}'s own notice for anything that affects your account.`}</p>
        </section>

        {/* Steps */}
        <section id="steps" className="scroll-mt-10 bg-[#f6f5f2]">
          <div className="mx-auto max-w-6xl px-5 py-20 sm:px-8">
            <h2 className="text-[1.9rem] font-semibold tracking-[-0.03em] sm:text-[2.4rem]">{`How to move from ${g.service} to Work Office App`}</h2>
            <p className="mt-3 max-w-2xl text-[16px] text-[#4a4658]">Four simple steps, and you can start right now.</p>
            <ol className="mt-10 grid gap-4 lg:grid-cols-2">
              {g.steps.map((s, i) => (
                <li key={s.title} className="flex gap-5 rounded-2xl bg-white p-6 ring-1 ring-black/[.05] sm:p-7">
                  <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-[#151420] text-[14px] font-semibold text-white">{i + 1}</span>
                  <div>
                    <h3 className="text-[17px] font-semibold">{s.title}</h3>
                    <p className="mt-2 text-[15px] leading-relaxed text-[#4a4658]">{s.text}</p>
                    {s.cta && <a href={start(s.cta.path)} className="mt-4 inline-flex items-center gap-1.5 text-[14.5px] font-semibold text-[#151420] underline-offset-4 hover:underline">{s.cta.label}<ArrowRight className="size-4" /></a>}
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* What you get */}
        <section className="mx-auto max-w-6xl px-5 py-20 sm:px-8">
          <div className="grid gap-10 lg:grid-cols-[1fr_1.1fr] lg:items-center">
            <div>
              <h2 className="text-[1.9rem] font-semibold tracking-[-0.03em] sm:text-[2.4rem]">What you get with Work Office App</h2>
              <p className="mt-3 text-[16px] text-[#4a4658]">Everything a small business website needs, in one place, made in the UK. Start free today, with no card needed.</p>
              <a href={start(primary.path)} className="mt-8 inline-flex h-12 items-center gap-2 rounded-full bg-[#151420] px-6 text-[15px] font-semibold text-white transition hover:bg-[#2b2938]">{primary.label}<ArrowRight className="size-4" /></a>
            </div>
            <ul className="grid gap-3 sm:grid-cols-2">
              {GETS.map((t) => <li key={t} className="flex gap-3 rounded-2xl p-4 ring-1 ring-black/[.06]"><Check className="mt-0.5 size-4 shrink-0 text-emerald-600" strokeWidth={3} /><span className="text-[15px] leading-snug">{t}</span></li>)}
            </ul>
          </div>
        </section>

        {/* FAQ */}
        <section className="border-t border-black/[.06]">
          <div className="mx-auto max-w-3xl px-5 py-20 sm:px-8">
            <h2 className="text-[1.9rem] font-semibold tracking-[-0.03em] sm:text-[2.4rem]">{`Questions from ${g.service} users`}</h2>
            <div className="mt-8 divide-y divide-black/[.07] border-y border-black/[.07]">
              {g.faq.map((f) => (
                <details key={f.q} className="group py-5">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-[16.5px] font-semibold [&::-webkit-details-marker]:hidden">{f.q}<ChevronDown className="size-5 shrink-0 text-[#77748a] transition group-open:rotate-180" /></summary>
                  <p className="mt-3 text-[15.5px] leading-relaxed text-[#4a4658]">{f.a}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        {/* Final CTA */}
        <section className="px-5 pb-20 sm:px-8">
          <div className="mx-auto max-w-6xl rounded-[28px] bg-[#100e0b] px-6 py-16 text-center text-white sm:px-12">
            <h2 className="mx-auto max-w-2xl text-[2rem] font-semibold leading-tight tracking-[-0.03em] text-balance sm:text-[2.6rem]">{g.closed ? "Get your business back online today." : `Don't wait for ${g.date}.`}</h2>
            <p className="mx-auto mt-4 max-w-lg text-[16px] text-white/60">Your new website takes minutes. Free to start, no card needed.</p>
            <a href={start(primary.path)} className="mt-8 inline-flex h-12 items-center gap-2 rounded-full bg-white px-6 text-[15px] font-semibold text-[#151420] transition hover:bg-white/90">{primary.label}<ArrowRight className="size-4" /></a>
          </div>
          {others.length > 0 && (
            <p className="mx-auto mt-8 max-w-6xl text-center text-[14px] text-[#77748a]">
              Also moving? {others.map((o) => <Link key={o.slug} href={marketingHref(`/alternatives/${o.slug}`)} className="font-medium text-[#151420] underline-offset-4 hover:underline">{o.service} alternative</Link>)}
            </p>
          )}
        </section>
      </main>

      <MarketingFooter />
    </div>
  );
}
