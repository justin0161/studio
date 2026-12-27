import type { Metadata } from "next";
import { ArrowDown, ArrowRight, ChevronDown, ShieldCheck } from "lucide-react";
import { VisitBeacon } from "@/components/marketing/VisitBeacon";
import { ChatDemo } from "@/components/marketing/ChatDemo";
import { TeamBadge } from "@/components/marketing/TeamBadge";
import { TRADES } from "@/components/marketing/TeamShowcase";
import { DEMOS } from "@/lib/marketing/demos";
import { SHOW } from "@/lib/marketing/team-show";
import { JsonLd, MarketingFooter, MarketingHeader, StartCta } from "@/components/marketing/Chrome";
import { AI_TEAM_PLAN } from "@/lib/employees/roster";
import { TEAM_HUB, teamPageFor, teamPath } from "@/lib/content/ai-team";
import { appHref, DOMAINS, marketingHref } from "@/lib/domains";
import { guestAccess } from "@/lib/config";

const PATH = "/ai-team";

export const metadata: Metadata = {
  title: { absolute: `${TEAM_HUB.title} | Maxxe` },
  description: TEAM_HUB.description,
  keywords: ["AI employees", "AI team for small business", "AI staff", "AI receptionist", "AI social media assistant", "AI SEO assistant", "AI email marketing", "Maxxe"],
  metadataBase: DOMAINS?.marketing,
  alternates: { canonical: PATH },
  openGraph: { title: TEAM_HUB.title, description: TEAM_HUB.description, type: "website", url: PATH, siteName: "Maxxe", images: [{ url: "/og/ai-team.png", width: 1200, height: 630, alt: "Maxxe and the AI team" }] },
  twitter: { card: "summary_large_image", title: TEAM_HUB.title, description: TEAM_HUB.description, images: ["/og/ai-team.png"] },
  robots: { index: true, follow: true },
};

const FAQ = [
  { q: "What is an AI employee?", a: "An AI employee is an AI assistant with one clear job, like taking bookings, replying to reviews or sending quotes. On Maxxe each one learns your business from your website and does the work for you to check." },
  { q: "Do they send or post anything on their own?", a: "No. Every reply, post, email and quote waits for you. You read it, change it if you like, and send it yourself." },
  { q: "Which plan includes the AI team?", a: `Maxxe, the web designer, and Morgan, who makes listing websites, help on every plan, including free. The rest of the team comes with the ${AI_TEAM_PLAN} plan.` },
  { q: "Is it made for UK businesses?", a: "Yes. Prices are in pounds, the examples are UK businesses and the team writes in British English, for every kind of business from plumbers and hairdressers to dentists, solicitors and accountants." },
  { q: "How do they learn about my business?", a: "From your website and your business details. Build your website with Maxxe, or give Maxxe your current web address, and the whole team uses what's on it." },
  { q: "Will they replace my staff?", a: "They take on the repetitive writing and admin, like replies, posts, quotes and follow-ups, so you and your people have more time for customers." },
  { q: "Can AI make mistakes?", a: "Yes, so you always check before anything goes out. The team only uses facts about your business and won't make up prices or times." },
];

const STEPS = [
  { title: "They learn your business", text: "Build your free website with Maxxe. The whole team uses it to learn your services, prices, hours and area." },
  { title: "They do the work", text: "Bookings, review replies, posts, emails and quotes are ready in one place, written in your voice." },
  { title: "You decide", text: "Read it, change it and send it. Nothing is sent, posted or published until you say so." },
];

export default function AiTeamPage() {
  const start = appHref(guestAccess() ? "/app/create" : "/signup");
  const home = marketingHref("/");
  const abs = (href: string) => (href.startsWith("http") ? href : (DOMAINS?.marketing.origin ?? "") + href);
  const picks = ["maxxe", "pip", "quinn"].map((id) => DEMOS.find((d) => d.id === id)!);

  const ld = [
    {
      "@context": "https://schema.org", "@type": "CollectionPage", name: TEAM_HUB.title, description: TEAM_HUB.description, url: abs(marketingHref(PATH)), inLanguage: "en-GB",
      mainEntity: { "@type": "ItemList", itemListElement: SHOW.map((m, i) => ({ "@type": "ListItem", position: i + 1, name: `${m.name}, ${teamPageFor(m.id).role}`, url: abs(marketingHref(teamPath(m.id))) })) },
    },
    { "@context": "https://schema.org", "@type": "FAQPage", mainEntity: FAQ.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })) },
    { "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: [
      { "@type": "ListItem", position: 1, name: "Maxxe", item: abs(home) },
      { "@type": "ListItem", position: 2, name: "AI team", item: abs(marketingHref(PATH)) },
    ] },
  ];

  return (
    <div className="min-h-dvh bg-[#f7f7f8] text-[#0b0b0f]">
      <VisitBeacon />
      {ld.map((x, i) => <JsonLd key={i} data={x} />)}
      <MarketingHeader section={{ label: "AI team", href: marketingHref(PATH) }} />

      <main>
        {/* ---------------------------------------------------------------- top */}
        <section className="mx-auto max-w-4xl px-5 pb-16 pt-8 text-center sm:px-8 sm:pt-12">
          <nav aria-label="Breadcrumb" className="text-[13px] text-[#8b8b96]"><a href={home} className="hover:text-[#0f172a]">Maxxe</a><span className="mx-2">/</span><span className="text-[#475569]">AI team</span></nav>
          <ul className="mx-auto mt-12 flex max-w-3xl flex-wrap justify-center gap-x-1.5 gap-y-7 text-[50px] sm:gap-x-2.5 sm:text-[58px]">
            {SHOW.map((m, k) => (
              <li key={m.id} className="mk-pop" style={{ animationDelay: `${k * 60}ms` }}>
                <a href={marketingHref(teamPath(m.id))} aria-label={`${m.name}, ${m.job}`} className="block transition duration-300 hover:-translate-y-1.5 hover:scale-110">
                  <TeamBadge id={m.id} />
                </a>
              </li>
            ))}
          </ul>
          <h1 className="mt-10 text-balance text-[2.35rem] font-semibold leading-[1.08] tracking-[-0.04em] sm:text-[3.6rem]">Your AI team, ready to work for your business</h1>
          <p id="lede" className="mx-auto mt-5 max-w-2xl text-[17px] leading-relaxed text-[#6b6b76]">Eleven AI employees, each with one job. Maxxe builds your website, and the rest of the team takes bookings, gets reviews, sends quotes, writes posts and emails and gets you found on Google. You check everything before it goes out.</p>
          <div className="mx-auto mt-8 w-full max-w-md rounded-[28px] border border-black/[.09] bg-white p-4 shadow-[0_24px_60px_-40px_rgba(15,23,42,.35)] sm:p-5">
            <a href={start} className="flex h-14 w-full items-center justify-center gap-2 rounded-full bg-[#6c47ff] text-[17px] font-semibold text-white transition hover:bg-[#5a35e8]">Build my free website<ArrowRight className="size-4" /></a>
            <p className="mt-3 text-[13px] text-[#8b8b96]">{`Free to start. The AI team comes with the ${AI_TEAM_PLAN} plan.`}</p>
          </div>
          <a href="#team" className="mt-7 inline-flex items-center gap-1.5 text-[15px] font-medium text-[#6c47ff] hover:underline">Who does what<ArrowDown className="size-4" /></a>
        </section>

        {/* ---------------------------------------------------------------- every teammate */}
        <section id="team" aria-labelledby="team-title" className="scroll-mt-20 rounded-t-[40px] bg-white sm:rounded-t-[56px]">
          <div className="mx-auto max-w-6xl px-5 py-16 sm:px-8 sm:py-20">
            <div className="mk-reveal mx-auto max-w-2xl text-center">
              <h2 id="team-title" className="text-balance text-[1.85rem] font-semibold tracking-[-0.03em] sm:text-[2.5rem]">Who does what</h2>
              <p className="mt-3 text-[16.5px] text-[#6b6b76]">Each teammate has one job and does it well. Tap anyone to see them at work.</p>
            </div>
            <ul className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {SHOW.map((m) => {
                const d = DEMOS.find((x) => x.id === m.id)!;
                return (
                  <li key={m.id}>
                    <a href={marketingHref(teamPath(m.id))} className="group flex h-full flex-col items-center rounded-[28px] bg-[#f7f7f8] px-6 pb-6 pt-10 text-center ring-1 ring-black/[.04] transition duration-300 hover:-translate-y-1 hover:bg-white hover:shadow-[0_30px_60px_-34px_rgba(15,23,42,.45)]">
                      <TeamBadge id={m.id} className="text-[76px] transition duration-300 group-hover:scale-105" />
                      <p className="mt-5 inline-flex items-center gap-1.5 text-[13px] font-semibold text-[#6c47ff]"><m.icon className="size-3.5" />{m.job}</p>
                      <h3 className="mt-1 text-[22px] font-semibold tracking-tight">{m.name}</h3>
                      <p className="mt-2 text-[15px] leading-snug text-[#6b6b76]">{d.heading}</p>
                      <span className="mt-auto inline-flex items-center gap-1.5 pt-5 text-[14.5px] font-semibold">{`Meet ${m.name}`}<ArrowRight className="size-4 transition group-hover:translate-x-0.5 rtl:-scale-x-100" /></span>
                    </a>
                  </li>
                );
              })}
            </ul>

            <p className="mt-16 text-center text-[13px] font-semibold uppercase tracking-[0.14em] text-[#8b8b96]">Made for UK businesses of every kind</p>
            <ul className="mx-auto mt-4 flex max-w-3xl flex-wrap justify-center gap-2">
              {TRADES.map(([label, slug]) => (
                <li key={label}>
                  {slug
                    ? <a href={marketingHref(`/websites-for/${slug}`)} className="inline-block rounded-full bg-[#f7f7f8] px-3.5 py-1.5 text-[14px] text-[#374151] ring-1 ring-black/[.06] transition hover:text-[#6c47ff] hover:ring-[#6c47ff]/40">{label}</a>
                    : <span className="inline-block rounded-full bg-[#f7f7f8] px-3.5 py-1.5 text-[14px] text-[#374151] ring-1 ring-black/[.06]">{label}</span>}
                </li>
              ))}
              <li><span className="inline-block px-2 py-1.5 text-[14px] text-[#8b8b96]">and everything in between</span></li>
            </ul>
          </div>
        </section>

        {/* ---------------------------------------------------------------- at work */}
        <section aria-labelledby="work-title" className="rounded-t-[40px] bg-[#f7f7f8] sm:rounded-t-[56px]">
          <div className="mx-auto max-w-6xl px-5 py-16 sm:px-8 sm:py-20">
            <div className="mk-reveal mx-auto max-w-2xl text-center">
              <h2 id="work-title" className="text-balance text-[1.85rem] font-semibold tracking-[-0.03em] sm:text-[2.5rem]">See them at work</h2>
              <p className="mt-3 text-[16.5px] text-[#6b6b76]">A website for a plumber in Manchester, bookings for a salon in Bristol and a quote for a roofer in Nottingham.</p>
            </div>
            <div className="mt-12 grid gap-12 lg:grid-cols-3 lg:gap-6">
              {picks.map((d) => <ChatDemo key={d.id} demo={d} pops={false} />)}
            </div>
          </div>
        </section>

        {/* ---------------------------------------------------------------- how the team works */}
        <section className="rounded-t-[40px] bg-white sm:rounded-t-[56px]">
          <div className="mx-auto max-w-5xl px-5 py-16 text-center sm:px-8 sm:py-20">
            <h2 className="text-[1.85rem] font-semibold tracking-[-0.03em] sm:text-[2.5rem]">How your AI team works</h2>
            <ol className="mt-10 grid gap-4 text-start md:grid-cols-3">
              {STEPS.map((st, i) => (
                <li key={st.title} className="rounded-[28px] bg-[#f7f7f8] p-6 sm:p-7">
                  <span className="grid size-9 place-items-center rounded-full bg-[#6c47ff] text-[14px] font-semibold text-white">{i + 1}</span>
                  <h3 className="mt-5 text-[17.5px] font-semibold">{st.title}</h3>
                  <p className="mt-2 text-[15px] leading-relaxed text-[#6b6b76]">{st.text}</p>
                </li>
              ))}
            </ol>
            <p className="mx-auto mt-8 flex max-w-2xl items-start justify-center gap-2.5 text-start text-[14.5px] leading-relaxed text-[#6b6b76]"><ShieldCheck className="mt-0.5 size-5 shrink-0" />AI can make mistakes, so you always check before anything goes out. Your team only uses facts about your business.</p>
          </div>
        </section>

        {/* ---------------------------------------------------------------- FAQ */}
        <section className="bg-white">
          <div className="mx-auto max-w-3xl px-5 pb-20 sm:px-8">
            <h2 className="text-center text-[1.85rem] font-semibold tracking-[-0.03em] sm:text-[2.5rem]">Questions about the AI team</h2>
            <div className="mt-8 divide-y divide-black/[.07] border-y border-black/[.07]">
              {FAQ.map((f, i) => (
                <details key={f.q} className="group py-5" open={i === 0}>
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-[16.5px] font-semibold [&::-webkit-details-marker]:hidden">{f.q}<ChevronDown className="size-5 shrink-0 text-[#64748b] transition group-open:rotate-180" /></summary>
                  <p className="mt-3 text-[15.5px] leading-relaxed text-[#6b6b76]">{f.a}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        <div className="bg-white pt-4">
          <StartCta title="Put your AI team to work." text="Build your free website in minutes. Your team learns your business from it." label="Build my free website" href={start} />
        </div>
      </main>

      <MarketingFooter />
    </div>
  );
}
