import type { Metadata } from "next";
import { ArrowRight, Check, ChevronDown, Inbox, ShieldCheck, Sparkles } from "lucide-react";
import { VisitBeacon } from "@/components/marketing/VisitBeacon";
import { EmployeeAvatar } from "@/components/employees/EmployeeAvatar";
import { SceneStage } from "@/components/app/team/SceneStage";
import { DEMO } from "@/components/marketing/TeamSection";
import { JsonLd, MarketingFooter, MarketingHeader, StartCta } from "@/components/marketing/Chrome";
import { AI_TEAM_PLAN, CASPA, TEAM } from "@/lib/employees/roster";
import { TEAM_HUB, TEAM_ORDER, teamPageFor, teamPath } from "@/lib/content/ai-team";
import { appHref, DOMAINS, marketingHref } from "@/lib/domains";
import { guestAccess } from "@/lib/config";

const PATH = "/ai-team";

export const metadata: Metadata = {
  title: { absolute: `${TEAM_HUB.title} | Work Office App` },
  description: TEAM_HUB.description,
  keywords: ["AI employees", "AI team for small business", "AI staff", "AI receptionist", "AI social media assistant", "AI SEO assistant", "AI email marketing", "Work Office App"],
  metadataBase: DOMAINS?.marketing,
  alternates: { canonical: PATH },
  openGraph: { title: TEAM_HUB.title, description: TEAM_HUB.description, type: "website", url: PATH, siteName: "Work Office App", images: [{ url: "/og/ai-team.png", width: 1200, height: 630, alt: "Morgan and the AI team" }] },
  twitter: { card: "summary_large_image", title: TEAM_HUB.title, description: TEAM_HUB.description, images: ["/og/ai-team.png"] },
  robots: { index: true, follow: true },
};

const FAQ = [
  { q: "What is an AI employee?", a: "An AI employee is an AI assistant with one clear job, like replying to enquiries or writing social media posts. On Work Office App each one learns your business from your website and drafts the work for you to check." },
  { q: "Do they send or post anything on their own?", a: "No. Every reply, post, ad and email waits for you. You read it, change it if you like, and send it yourself." },
  { q: "Which plan includes the AI team?", a: `Morgan, the manager, and Maxxe, the web designer, help on every plan, including free. The other seven teammates come with the ${AI_TEAM_PLAN} plan.` },
  { q: "How do they learn about my business?", a: "From your website and your business notes. Give Morgan your web address and he reads it for the whole team. You can add or change notes at any time." },
  { q: "Will they replace my staff?", a: "They take on the repetitive writing and admin, like replies, posts and follow-ups, so you and your people have more time for customers." },
  { q: "Can AI make mistakes?", a: "Yes, so you always check before anything goes out. The team only uses facts from your business notes and won't make up prices or times." },
];

export default function AiTeamPage() {
  const start = appHref(guestAccess() ? "/app/create" : "/signup");
  const home = marketingHref("/");
  const abs = (href: string) => (href.startsWith("http") ? href : (DOMAINS?.marketing.origin ?? "") + href);
  const lineUp = [...TEAM.slice(0, 4), CASPA, ...TEAM.slice(4)];

  const ld = [
    {
      "@context": "https://schema.org", "@type": "CollectionPage", name: TEAM_HUB.title, description: TEAM_HUB.description, url: abs(marketingHref(PATH)), inLanguage: "en-GB",
      mainEntity: { "@type": "ItemList", itemListElement: TEAM_ORDER.map((m, i) => ({ "@type": "ListItem", position: i + 1, name: `${m.name}, ${teamPageFor(m.id).role}`, url: abs(marketingHref(teamPath(m.id))) })) },
    },
    { "@context": "https://schema.org", "@type": "FAQPage", mainEntity: FAQ.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })) },
    { "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: [
      { "@type": "ListItem", position: 1, name: "Work Office App", item: abs(home) },
      { "@type": "ListItem", position: 2, name: "AI team", item: abs(marketingHref(PATH)) },
    ] },
  ];

  return (
    <div className="min-h-dvh bg-white text-[#151420]">
      <VisitBeacon />
      {ld.map((x, i) => <JsonLd key={i} data={x} />)}
      <MarketingHeader section={{ label: "AI team", href: marketingHref(PATH) }} />

      <main>
        {/* ---------------------------------------------------------------- hero */}
        <section className="relative isolate overflow-hidden bg-[radial-gradient(120%_90%_at_50%_0%,#2a1065_0%,#14082f_55%,#0b0618_100%)] text-white">
          <div aria-hidden className="pointer-events-none absolute -end-32 top-10 -z-10 size-[28rem] rounded-full bg-[#7428ea]/35 blur-3xl" />
          <div aria-hidden className="pointer-events-none absolute -start-24 bottom-0 -z-10 size-96 rounded-full bg-[#db2777]/20 blur-3xl" />
          <div className="mx-auto max-w-6xl px-5 pb-16 pt-12 text-center sm:px-8 sm:pb-20 sm:pt-16">
            <nav aria-label="Breadcrumb" className="text-[13px] text-white/45"><a href={home} className="hover:text-white">Work Office App</a><span className="mx-2">/</span><span className="text-white/70">AI team</span></nav>
            <p className="mx-auto mt-6 inline-flex items-center gap-2 rounded-full bg-white/10 px-3.5 py-1 text-[13px] font-semibold text-white/85 ring-1 ring-white/15"><span className="size-1.5 rounded-full bg-emerald-400" />Nine AI employees, one for every job</p>
            <h1 className="mx-auto mt-5 max-w-4xl text-[2.6rem] font-semibold leading-[1.02] tracking-[-0.045em] text-balance sm:text-[4rem]">Meet your AI team: AI employees for small businesses</h1>
            <p id="lede" className="mx-auto mt-5 max-w-2xl text-[17.5px] leading-relaxed text-white/75">Morgan and eight AI teammates learn your business from your website, then build your website, reply to enquiries and reviews, write your posts, ads and emails, text back missed calls and get you found on Google. You check everything before it goes out.</p>

            <ul className="emp-many mx-auto mt-12 flex max-w-5xl items-end justify-center gap-0.5 sm:gap-3">
              {lineUp.map((m) => {
                const big = m.id === "caspa";
                return (
                  <li key={m.id} className={`min-w-0 ${big ? "flex-[1.5]" : "flex-1"} sm:flex-none`}>
                    <a href={marketingHref(teamPath(m.id))} className="emp-host group flex flex-col items-center">
                      <EmployeeAvatar id={m.id} className={`w-full transition duration-300 group-hover:-translate-y-1.5 ${big ? "max-w-[104px] sm:w-[168px] sm:max-w-none" : "max-w-[58px] sm:w-[92px] sm:max-w-none"}`} />
                      <span className={`mt-1 font-semibold ${big ? "text-[14px] sm:text-[16px]" : "text-[11.5px] sm:text-[13.5px]"} text-white/90 group-hover:text-white`}>{m.name}</span>
                    </a>
                  </li>
                );
              })}
            </ul>

            <div className="mt-12 flex flex-wrap justify-center gap-3">
              <a href={start} className="inline-flex h-12 items-center gap-2 rounded-full bg-white px-6 text-[15px] font-semibold text-[#151420] transition hover:bg-white/90">Build my free website<ArrowRight className="size-4" /></a>
              <a href="#team" className="inline-flex h-12 items-center rounded-full px-5 text-[15px] font-semibold text-white/85 ring-1 ring-white/20 transition hover:bg-white/10 hover:text-white">Who does what</a>
            </div>
            <p className="mt-4 text-[13px] text-white/50">{`Morgan helps on every plan. The AI team comes with the ${AI_TEAM_PLAN} plan.`}</p>
          </div>
        </section>

        {/* ---------------------------------------------------------------- every teammate */}
        <section id="team" className="scroll-mt-20 mx-auto max-w-6xl px-5 py-16 sm:px-8 sm:py-24">
          <h2 className="text-[1.9rem] font-semibold tracking-[-0.03em] sm:text-[2.4rem]">Who does what</h2>
          <p className="mt-3 max-w-2xl text-[16px] text-[#4a4658]">Each teammate has one job and does it well. Click anyone to see exactly how they work.</p>
          <ul className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {TEAM_ORDER.map((m) => {
              const pg = teamPageFor(m.id);
              return (
                <li key={m.id} className={m.id === "caspa" ? "sm:col-span-2 lg:col-span-3" : ""}>
                  <a href={marketingHref(teamPath(m.id))} className={`emp-host group relative flex h-full overflow-hidden rounded-[26px] p-5 ring-1 ring-black/[.06] transition duration-300 hover:-translate-y-1 hover:shadow-[0_30px_60px_-30px_rgba(19,16,41,.4)] ${m.id === "caspa" ? "flex-col items-center gap-5 sm:flex-row sm:p-8" : "flex-col"}`}>
                    {m.id === "caspa"
                      ? <div aria-hidden className="absolute inset-x-0 top-0 h-36" style={{ background: `linear-gradient(180deg, ${m.colors.soft}, transparent)` }} />
                      : <SceneStage member={m} name={DEMO.name} host={DEMO.host} zoom={1.1} className="-mx-5 -mt-5 h-[210px]" />}
                    <EmployeeAvatar id={m.id} className={`relative shrink-0 ${m.id === "caspa" ? "size-36 sm:size-44" : "mx-auto -mt-12 size-24 drop-shadow-lg"}`} />
                    <div className={`relative ${m.id === "caspa" ? "text-center sm:text-start" : "mt-2 text-center"}`}>
                      <p className="text-[12.5px] font-semibold uppercase tracking-[0.12em]" style={{ color: m.colors.rim }}>{pg.role}</p>
                      <h3 className="mt-1 text-[22px] font-semibold tracking-tight">{m.name}</h3>
                      <p className="mt-2 text-[14.5px] leading-snug text-[#4a4658]">{pg.today ?? m.today}</p>
                      <span className="mt-4 inline-flex items-center gap-1.5 text-[14px] font-semibold text-[#151420]">{`Meet ${m.name}`}<ArrowRight className="size-4 transition group-hover:translate-x-0.5 rtl:-scale-x-100" /></span>
                    </div>
                  </a>
                </li>
              );
            })}
          </ul>
        </section>

        {/* ---------------------------------------------------------------- how the team works */}
        <section className="bg-[#f6f5f2]">
          <div className="mx-auto max-w-6xl px-5 py-16 sm:px-8 sm:py-20">
            <h2 className="text-[1.9rem] font-semibold tracking-[-0.03em] sm:text-[2.4rem]">How your AI team works</h2>
            <ol className="mt-10 grid gap-4 md:grid-cols-3">
              {[
                { icon: Sparkles, title: "They learn your business", text: "Build a free website or give Work Office App your web address. He reads it and saves your services, prices, hours and common questions for the whole team." },
                { icon: Inbox, title: "They draft the work", text: "Replies, reviews, posts, ads, emails and fixes land in one place, already written in your voice." },
                { icon: Check, title: "You decide", text: "Read it, change it and send it. Nothing is sent, posted or published until you say so." },
              ].map(({ icon: Icon, title, text }) => (
                <li key={title} className="rounded-3xl bg-white p-6 ring-1 ring-black/[.05] sm:p-7">
                  <span className="flex size-11 items-center justify-center rounded-xl bg-[#efedff] text-[#3a2fb4]"><Icon className="size-5" /></span>
                  <h3 className="mt-5 text-[17.5px] font-semibold">{title}</h3>
                  <p className="mt-2 text-[15px] leading-relaxed text-[#4a4658]">{text}</p>
                </li>
              ))}
            </ol>
            <p className="mt-8 flex items-start gap-3 text-[14.5px] leading-relaxed text-[#4a4658]"><ShieldCheck className="mt-0.5 size-5 shrink-0" />AI can make mistakes, so you always check before anything goes out. Your team only uses facts from your business notes.</p>
          </div>
        </section>

        {/* ---------------------------------------------------------------- FAQ */}
        <section>
          <div className="mx-auto max-w-3xl px-5 py-16 sm:px-8 sm:py-20">
            <h2 className="text-[1.9rem] font-semibold tracking-[-0.03em] sm:text-[2.4rem]">Questions about the AI team</h2>
            <div className="mt-8 divide-y divide-black/[.07] border-y border-black/[.07]">
              {FAQ.map((f, i) => (
                <details key={f.q} className="group py-5" open={i === 0}>
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-[16.5px] font-semibold [&::-webkit-details-marker]:hidden">{f.q}<ChevronDown className="size-5 shrink-0 text-[#77748a] transition group-open:rotate-180" /></summary>
                  <p className="mt-3 text-[15.5px] leading-relaxed text-[#4a4658]">{f.a}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        <StartCta title="Hire your AI team today." text="Build your free website in minutes. Your team learns your business from it." label="Build my free website" href={start} />
      </main>

      <MarketingFooter />
    </div>
  );
}
