import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ArrowRight, Check, ChevronDown, Minus, ShieldCheck, Sparkles } from "lucide-react";
import { VisitBeacon } from "@/components/marketing/VisitBeacon";
import { EmployeeAvatar } from "@/components/employees/EmployeeAvatar";
import { SceneStage } from "@/components/app/team/SceneStage";
import { DEMO } from "@/components/marketing/TeamSection";
import { JsonLd, MarketingFooter, MarketingHeader, StartCta } from "@/components/marketing/Chrome";
import { AI_TEAM_PLAN, TEAM, memberById } from "@/lib/employees/roster";
import { TEAM_ORDER, TEAM_PAGES, teamPage, teamPath, teamPageFor } from "@/lib/content/ai-team";
import { appHref, DOMAINS, marketingHref } from "@/lib/domains";
import { guestAccess } from "@/lib/config";

export const dynamicParams = false;
export function generateStaticParams() {
  return TEAM_PAGES.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const p = teamPage((await params).slug);
  if (!p) return {};
  const m = memberById(p.id)!;
  const path = `/ai-team/${p.slug}`;
  const image = { url: `/og/ai-team-${p.slug}.png`, width: 1200, height: 630, alt: `${m.name}, ${p.role} from Work Office App` };
  return {
    title: { absolute: `${p.seoTitle} | Work Office App` },
    description: p.description,
    keywords: [p.role, `${p.role} for small business`, `AI ${m.title.toLowerCase()}`, "AI employee", "AI team", "Work Office App", m.name],
    metadataBase: DOMAINS?.marketing,
    alternates: { canonical: path },
    openGraph: { title: p.seoTitle, description: p.description, type: "website", url: path, siteName: "Work Office App", images: [image] },
    twitter: { card: "summary_large_image", title: p.seoTitle, description: p.description, images: [image.url] },
    robots: { index: true, follow: true },
  };
}

export default async function TeamMemberPage({ params }: { params: Promise<{ slug: string }> }) {
  const p = teamPage((await params).slug);
  if (!p) notFound();
  const m = memberById(p.id)!;
  const c = m.colors;
  const caspa = p.id === "caspa";
  const start = appHref(guestAccess() ? "/app/create" : "/signup");
  const home = marketingHref("/");
  const hub = marketingHref("/ai-team");
  const self = marketingHref(`/ai-team/${p.slug}`);
  const abs = (href: string) => (href.startsWith("http") ? href : (DOMAINS?.marketing.origin ?? "") + href);
  const plan = caspa ? "Every plan, including free" : `The ${AI_TEAM_PLAN} plan`;
  const others = TEAM_ORDER.filter((x) => x.id !== p.id);
  const related = p.related.map((id) => memberById(id)!);

  const facts: [string, string][] = [
    ["Job", p.role],
    ["What they do", p.today ?? m.today],
    ["Where you find them", p.where],
    ["Sends anything on their own?", "No. You check everything before it goes out."],
    ["Plan", plan],
  ];

  const ld = [
    {
      "@context": "https://schema.org", "@type": "WebPage", name: p.seoTitle, description: p.description, url: abs(self), dateModified: p.updated, inLanguage: "en-GB",
      primaryImageOfPage: abs(`/og/ai-team-${p.slug}.png`),
      about: { "@type": "Service", name: `${m.name}, ${p.role}`, serviceType: p.role, description: p.lede, provider: { "@type": "Organization", name: "Work Office App", url: abs(home) }, audience: { "@type": "BusinessAudience", audienceType: "Small businesses" } },
      speakable: { "@type": "SpeakableSpecification", cssSelector: ["#lede", "#glance"] },
    },
    { "@context": "https://schema.org", "@type": "HowTo", name: `How ${m.name} works`, description: p.lede, step: p.steps.map((s, i) => ({ "@type": "HowToStep", position: i + 1, name: s.title, text: s.text })) },
    { "@context": "https://schema.org", "@type": "FAQPage", mainEntity: p.faq.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })) },
    { "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: [
      { "@type": "ListItem", position: 1, name: "Work Office App", item: abs(home) },
      { "@type": "ListItem", position: 2, name: "AI team", item: abs(hub) },
      { "@type": "ListItem", position: 3, name: m.name, item: abs(self) },
    ] },
  ];

  return (
    <div className="min-h-dvh bg-white text-[#151420]">
      <VisitBeacon />
      {ld.map((x, i) => <JsonLd key={i} data={x} />)}
      <MarketingHeader section={{ label: "AI team", href: hub }} />

      <main>
        {/* ---------------------------------------------------------------- hero */}
        <section className="relative isolate overflow-hidden" style={{ background: `linear-gradient(180deg, ${c.soft} 0%, #ffffff 92%)` }}>
          <div aria-hidden className="pointer-events-none absolute -end-40 -top-40 -z-10 size-[36rem] rounded-full opacity-30 blur-3xl" style={{ background: c.from }} />
          <div aria-hidden className="pointer-events-none absolute -start-40 top-1/2 -z-10 size-[26rem] rounded-full opacity-15 blur-3xl" style={{ background: c.to }} />
          <div className="mx-auto grid max-w-6xl items-center gap-10 px-5 pb-16 pt-10 sm:px-8 sm:pt-14 lg:grid-cols-[1.1fr_.9fr] lg:pb-24">
            <div>
              <nav aria-label="Breadcrumb" className="text-[13px] text-[#77748a]">
                <a href={home} className="hover:text-[#151420]">Work Office App</a><span className="mx-2">/</span>
                <a href={hub} className="hover:text-[#151420]">AI team</a><span className="mx-2">/</span>
                <span className="text-[#4a4658]">{m.name}</span>
              </nav>
              <p className="mt-6 inline-flex items-center gap-2 rounded-full bg-white px-3.5 py-1.5 text-[13px] font-semibold ring-1 ring-black/[.06] shadow-[0_8px_20px_-14px_rgba(19,16,41,.4)]" style={{ color: c.face }}>
                <span className="size-2 rounded-full" style={{ background: c.rim }} />{`${m.title} · ${m.nickname}`}
              </p>
              <h1 className="mt-5 text-[2.5rem] font-semibold leading-[1.03] tracking-[-0.045em] text-balance sm:text-[3.6rem]">{p.h1}</h1>
              <p id="lede" className="mt-5 max-w-xl text-[17.5px] leading-relaxed text-[#4a4658]">{p.lede}</p>
              <div className="mt-8 flex flex-wrap items-center gap-3">
                <a href={start} className="inline-flex h-12 items-center gap-2 rounded-full bg-[#151420] px-6 text-[15px] font-semibold text-white transition hover:bg-[#2b2938]">{caspa ? "Start free with Work Office App" : `Put ${m.name} to work`}<ArrowRight className="size-4" /></a>
                <a href="#how" className="inline-flex h-12 items-center rounded-full bg-white px-5 text-[15px] font-semibold text-[#151420] ring-1 ring-black/10 transition hover:ring-black/20">{`How ${m.name} works`}</a>
              </div>
              <p className="mt-4 text-[13.5px] text-[#77748a]">{caspa ? "Free plan, no card needed." : `Comes with the ${AI_TEAM_PLAN} plan. Start with a free website, no card needed.`}</p>
            </div>

            {/* Their portrait, and an example of their work */}
            <div className="emp-host group relative mx-auto w-full max-w-md">
              <div className="relative mx-auto aspect-square w-[78%]">
                <div aria-hidden className="absolute inset-[8%] rounded-full" style={{ background: `radial-gradient(closest-side, ${c.from}55, transparent)` }} />
                <span className="absolute -top-2 start-1/2 z-10 -translate-x-1/2 whitespace-nowrap rounded-2xl rounded-bl-sm bg-white px-4 py-2 text-[15px] font-semibold shadow-[0_14px_30px_-14px_rgba(19,16,41,.45)] ring-1 ring-black/[.05] rtl:translate-x-1/2" style={{ color: c.face }}>{`“${m.catchphrase}”`}</span>
                <EmployeeAvatar id={m.id} className="relative size-full" />
              </div>
              <figure className="relative -mt-8 rounded-3xl bg-white p-5 text-[14.5px] shadow-[0_30px_60px_-30px_rgba(19,16,41,.45)] ring-1 ring-black/[.06]">
                <figcaption className="flex items-center justify-between gap-3 text-[12px] font-semibold uppercase tracking-[0.12em] text-[#77748a]">
                  <span>Example</span><span className="truncate normal-case tracking-normal">{p.example.business}</span>
                </figcaption>
                <p className="mt-3 text-[12.5px] font-semibold text-[#77748a]">{p.example.askLabel}</p>
                <p className="mt-1 rounded-2xl bg-[#f4f2ee] px-3.5 py-2.5 leading-snug text-[#2b2938]">{p.example.ask}</p>
                <p className="mt-3 flex items-center gap-1.5 text-[12.5px] font-semibold" style={{ color: c.face }}><Sparkles className="size-3.5" />{p.example.answerLabel}</p>
                <div className="mt-1 space-y-1.5 rounded-2xl px-3.5 py-2.5 leading-snug text-[#151420]" style={{ background: c.soft, boxShadow: `inset 0 0 0 1px ${c.rim}22` }}>
                  {p.example.answer.map((t) => <p key={t}>{t}</p>)}
                </div>
              </figure>
            </div>
          </div>
        </section>

        {/* ---------------------------------------------------------------- the job, acted out live */}
        <section aria-labelledby="at-work" className="relative overflow-hidden bg-[radial-gradient(120%_90%_at_50%_0%,#2a1065_0%,#14082f_55%,#0b0618_100%)] text-white">
          <div aria-hidden className="pointer-events-none absolute -end-32 top-0 size-[28rem] rounded-full opacity-40 blur-3xl" style={{ background: c.from }} />
          <div className="relative mx-auto max-w-6xl px-5 py-16 sm:px-8 sm:py-20">
            <p className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3.5 py-1 text-[13px] font-semibold text-white/85 ring-1 ring-white/15"><span className="size-1.5 animate-pulse rounded-full bg-emerald-400" />Live preview</p>
            <h2 id="at-work" className="mt-4 text-[2rem] font-semibold tracking-[-0.035em] sm:text-[2.6rem]">{caspa ? "Work Office App runs the whole team" : `Watch ${m.name} at work`}</h2>
            <p className="mt-3 max-w-2xl text-[16px] leading-relaxed text-white/70">{caspa ? "Every teammate has one job, and Work Office App keeps them all on track. Here's each of them doing theirs, for a made-up florist." : `This is the job ${m.name} does for you, shown for a made-up business. You check everything before it goes out.`}</p>
            {caspa ? (
              <ul className="theme-light mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {TEAM.map((t) => (
                  <li key={t.id}>
                    <a href={marketingHref(teamPath(t.id))} className="group block overflow-hidden rounded-[22px] bg-white text-[#151420] shadow-[0_30px_60px_-30px_rgba(0,0,0,.6)] transition duration-300 hover:-translate-y-1">
                      <SceneStage member={t} name={DEMO.name} host={DEMO.host} zoom={1.1} className="h-[200px]" />
                      <span className="flex items-center gap-3 px-4 py-3">
                        <EmployeeAvatar id={t.id} still className="size-10 shrink-0" />
                        <span className="min-w-0 flex-1"><span className="block text-[15px] font-semibold">{t.name}</span><span className="block truncate text-[12.5px] text-[#77748a]">{t.title}</span></span>
                        <ArrowRight className="size-4 text-[#77748a] transition group-hover:translate-x-0.5 rtl:-scale-x-100" />
                      </span>
                    </a>
                  </li>
                ))}
              </ul>
            ) : (
              <div className="mt-10 grid items-center gap-8 lg:grid-cols-[1.35fr_1fr]">
                <div className="theme-light overflow-hidden rounded-[28px] bg-white shadow-[0_40px_80px_-30px_rgba(0,0,0,.7)] ring-1 ring-white/10">
                  <SceneStage member={m} name={p.example.business.split(",")[0]} host={DEMO.host} big label={`${m.name} at work`} className="h-[260px] sm:h-[380px]" />
                </div>
                <ol className="space-y-3">
                  {p.steps.map((st, i) => (
                    <li key={st.title} className="flex gap-3.5 rounded-2xl bg-white/[.06] p-4 ring-1 ring-white/10">
                      <span className="flex size-8 shrink-0 items-center justify-center rounded-full text-[13px] font-bold text-white" style={{ background: c.rim }}>{i + 1}</span>
                      <span><span className="block text-[15.5px] font-semibold">{st.title}</span><span className="mt-0.5 block text-[14px] leading-snug text-white/70">{st.text}</span></span>
                    </li>
                  ))}
                </ol>
              </div>
            )}
          </div>
        </section>

        {/* ---------------------------------------------------------------- at a glance */}
        <section className="mx-auto max-w-6xl px-5 py-16 sm:px-8 sm:py-20">
          <h2 className="text-[1.9rem] font-semibold tracking-[-0.03em] sm:text-[2.4rem]">{`${m.name} at a glance`}</h2>
          <dl id="glance" className="mt-8 grid overflow-hidden rounded-3xl ring-1 ring-black/[.07] sm:grid-cols-2 lg:grid-cols-5">
            {facts.map(([k, v]) => (
              <div key={k} className="border-b border-black/[.06] p-5 last:border-b-0 sm:border-e lg:border-b-0 lg:last:border-e-0">
                <dt className="text-[12px] font-semibold uppercase tracking-[0.12em] text-[#77748a]">{k}</dt>
                <dd className="mt-2 text-[15px] leading-snug text-[#2b2938]">{k === "Job" ? <span className="font-semibold">{v}</span> : v}</dd>
              </div>
            ))}
          </dl>
        </section>

        {/* ---------------------------------------------------------------- before and after */}
        <section className="mx-auto max-w-6xl px-5 pb-16 sm:px-8 sm:pb-20">
          <div className="grid gap-4 md:grid-cols-2">
            <div className="rounded-3xl bg-[#f6f5f2] p-7 sm:p-9">
              <h2 className="text-[1.4rem] font-semibold tracking-[-0.02em]">{`Without ${m.name}`}</h2>
              <ul className="mt-5 space-y-3.5">
                {p.without.map((t) => <li key={t} className="flex gap-3 text-[15.5px] leading-snug text-[#4a4658]"><Minus className="mt-0.5 size-4 shrink-0 text-[#a3a0b2]" strokeWidth={3} />{t}</li>)}
              </ul>
            </div>
            <div className="relative overflow-hidden rounded-3xl p-7 text-white sm:p-9" style={{ background: `linear-gradient(135deg, ${c.to}, ${c.face})` }}>
              <div aria-hidden className="pointer-events-none absolute -end-16 -top-16 size-56 rounded-full bg-white/15 blur-2xl" />
              <h2 className="relative text-[1.4rem] font-semibold tracking-[-0.02em]">{`With ${m.name}`}</h2>
              <ul className="relative mt-5 space-y-3.5">
                {p.with.map((t) => <li key={t} className="flex gap-3 text-[15.5px] leading-snug text-white/90"><Check className="mt-0.5 size-4 shrink-0" strokeWidth={3} />{t}</li>)}
              </ul>
            </div>
          </div>
        </section>

        {/* ---------------------------------------------------------------- how it works */}
        <section id="how" className="scroll-mt-20 bg-[#f6f5f2]">
          <div className="mx-auto max-w-6xl px-5 py-16 sm:px-8 sm:py-20">
            <h2 className="text-[1.9rem] font-semibold tracking-[-0.03em] sm:text-[2.4rem]">{`How ${m.name} works`}</h2>
            <p className="mt-3 max-w-2xl text-[16px] text-[#4a4658]">Three simple steps. You stay in charge of every one.</p>
            <ol className="mt-10 grid gap-4 md:grid-cols-3">
              {p.steps.map((s, i) => (
                <li key={s.title} className="rounded-3xl bg-white p-6 ring-1 ring-black/[.05] sm:p-7">
                  <span className="flex size-10 items-center justify-center rounded-full text-[15px] font-semibold text-white" style={{ background: c.rim }}>{i + 1}</span>
                  <h3 className="mt-5 text-[17.5px] font-semibold">{s.title}</h3>
                  <p className="mt-2 text-[15px] leading-relaxed text-[#4a4658]">{s.text}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* ---------------------------------------------------------------- what you get */}
        <section className="mx-auto max-w-6xl px-5 py-16 sm:px-8 sm:py-20">
          <div className="grid gap-10 lg:grid-cols-[1fr_1.15fr]">
            <div>
              <h2 className="text-[1.9rem] font-semibold tracking-[-0.03em] sm:text-[2.4rem]">{`What ${m.name} does for you`}</h2>
              <p className="mt-3 text-[16px] leading-relaxed text-[#4a4658]">{m.about}</p>
              <p className="mt-6 text-[12px] font-semibold uppercase tracking-[0.12em] text-[#77748a]">Great for</p>
              <ul className="mt-3 flex flex-wrap gap-2">
                {p.goodFor.map((t) => <li key={t} className="rounded-full px-3.5 py-1.5 text-[13.5px] font-medium" style={{ background: c.soft, color: c.face }}>{t}</li>)}
              </ul>
            </div>
            <ul className="grid gap-3 sm:grid-cols-2">
              {p.gets.map((t) => (
                <li key={t} className="flex gap-3 rounded-2xl p-4 ring-1 ring-black/[.06]">
                  <span className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full" style={{ background: c.soft }}><Check className="size-3" style={{ color: c.rim }} strokeWidth={3.5} /></span>
                  <span className="text-[15px] leading-snug">{t}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Honest about what isn't built yet */}
          <div className="mt-10 flex gap-4 rounded-3xl bg-[#f6f5f2] p-6 sm:p-7">
            <ShieldCheck className="mt-0.5 size-6 shrink-0 text-[#4a4658]" />
            <div>
              <h3 className="text-[17px] font-semibold">{`Good to know`}</h3>
              <ul className="mt-2 space-y-1.5 text-[15px] leading-relaxed text-[#4a4658]">
                {p.notYet.map((t) => <li key={t}>{t}</li>)}
              </ul>
            </div>
          </div>
        </section>

        {/* ---------------------------------------------------------------- works well with */}
        <section className="border-t border-black/[.06]">
          <div className="mx-auto max-w-6xl px-5 py-16 sm:px-8 sm:py-20">
            <h2 className="text-[1.9rem] font-semibold tracking-[-0.03em] sm:text-[2.4rem]">{`${m.name} works well with`}</h2>
            <ul className="mt-8 grid gap-4 sm:grid-cols-3">
              {related.map((r) => (
                <li key={r.id}>
                  <a href={marketingHref(teamPath(r.id))} className="emp-host group flex h-full items-center gap-4 rounded-3xl p-5 ring-1 ring-black/[.06] transition hover:-translate-y-0.5 hover:shadow-[0_20px_40px_-24px_rgba(19,16,41,.35)]">
                    <EmployeeAvatar id={r.id} className="size-20 shrink-0" />
                    <span className="min-w-0">
                      <span className="block text-[17px] font-semibold">{r.name}</span>
                      <span className="block text-[13px] font-semibold" style={{ color: r.colors.rim }}>{teamPageFor(r.id).role}</span>
                      <span className="mt-1 block text-[14px] leading-snug text-[#4a4658]">{r.short}</span>
                    </span>
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* ---------------------------------------------------------------- FAQ */}
        <section className="bg-[#f6f5f2]">
          <div className="mx-auto max-w-3xl px-5 py-16 sm:px-8 sm:py-20">
            <h2 className="text-[1.9rem] font-semibold tracking-[-0.03em] sm:text-[2.4rem]">{`Questions about ${m.name}`}</h2>
            <div className="mt-8 divide-y divide-black/[.07] border-y border-black/[.07]">
              {p.faq.map((f, i) => (
                <details key={f.q} className="group py-5" open={i === 0}>
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-[16.5px] font-semibold [&::-webkit-details-marker]:hidden">{f.q}<ChevronDown className="size-5 shrink-0 text-[#77748a] transition group-open:rotate-180" /></summary>
                  <p className="mt-3 text-[15.5px] leading-relaxed text-[#4a4658]">{f.a}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        {/* ---------------------------------------------------------------- the whole team */}
        <section className="mx-auto max-w-6xl px-5 py-16 sm:px-8">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <h2 className="text-[1.6rem] font-semibold tracking-[-0.03em] sm:text-[2rem]">Meet the rest of the team</h2>
            <a href={hub} className="inline-flex items-center gap-1.5 text-[14.5px] font-semibold text-[#3a2fb4] hover:underline">The whole AI team<ArrowRight className="size-4" /></a>
          </div>
          <ul className="emp-many mt-8 grid grid-cols-3 gap-2 sm:grid-cols-5 lg:grid-cols-9">
            {others.map((o) => (
              <li key={o.id}>
                <a href={marketingHref(teamPath(o.id))} className="emp-host group flex flex-col items-center rounded-2xl p-2 text-center transition hover:bg-[#f6f5f2]">
                  <EmployeeAvatar id={o.id} className="size-16 transition group-hover:-translate-y-0.5 sm:size-[72px]" />
                  <span className="mt-1 text-[14px] font-semibold">{o.name}</span>
                  <span className="text-[12px] leading-tight text-[#77748a]">{o.short}</span>
                </a>
              </li>
            ))}
          </ul>
        </section>

        <StartCta
          title={caspa ? "Start free. Work Office App's ready when you are." : `Put ${m.name} to work for your business.`}
          text={caspa ? "Build your website from one sentence, and Morgan learns your business from it." : `Build your free website first, so ${m.name} learns your business. The AI team comes with the ${AI_TEAM_PLAN} plan.`}
          label={caspa ? "Start free" : "Build my free website"}
          href={start}
        />
      </main>

      <MarketingFooter />
    </div>
  );
}
