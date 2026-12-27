import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ArrowDown, ArrowRight, Check, ChevronDown, Minus, ShieldCheck } from "lucide-react";
import { VisitBeacon } from "@/components/marketing/VisitBeacon";
import { EmployeeAvatar } from "@/components/employees/EmployeeAvatar";
import { ChatDemo } from "@/components/marketing/ChatDemo";
import { demoFor } from "@/lib/marketing/demos";
import { showFor } from "@/lib/marketing/team-show";
import { JsonLd, MarketingFooter, MarketingHeader, StartCta } from "@/components/marketing/Chrome";
import { AI_TEAM_PLAN, memberById } from "@/lib/employees/roster";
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
  const image = { url: `/og/ai-team-${p.slug}.png`, width: 1200, height: 630, alt: `${m.name}, ${p.role} from Maxxe` };
  return {
    title: { absolute: `${p.seoTitle} | Maxxe` },
    description: p.description,
    keywords: [p.role, `${p.role} for small business`, `AI ${m.title.toLowerCase()}`, "AI employee", "AI team", "Maxxe", m.name],
    metadataBase: DOMAINS?.marketing,
    alternates: { canonical: path },
    openGraph: { title: p.seoTitle, description: p.description, type: "website", url: path, siteName: "Maxxe", images: [image] },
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
  const demo = demoFor(p.id);
  const show = showFor(p.id);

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
      about: { "@type": "Service", name: `${m.name}, ${p.role}`, serviceType: p.role, description: p.lede, provider: { "@type": "Organization", name: "Maxxe", url: abs(home) }, audience: { "@type": "BusinessAudience", audienceType: "Small businesses" } },
      speakable: { "@type": "SpeakableSpecification", cssSelector: ["#lede", "#glance"] },
    },
    { "@context": "https://schema.org", "@type": "HowTo", name: `How ${m.name} works`, description: p.lede, step: p.steps.map((s, i) => ({ "@type": "HowToStep", position: i + 1, name: s.title, text: s.text })) },
    { "@context": "https://schema.org", "@type": "FAQPage", mainEntity: p.faq.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })) },
    { "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: [
      { "@type": "ListItem", position: 1, name: "Maxxe", item: abs(home) },
      { "@type": "ListItem", position: 2, name: "AI team", item: abs(hub) },
      { "@type": "ListItem", position: 3, name: m.name, item: abs(self) },
    ] },
  ];

  return (
    <div className="min-h-dvh bg-white text-[#0f172a]">
      <VisitBeacon />
      {ld.map((x, i) => <JsonLd key={i} data={x} />)}
      <MarketingHeader section={{ label: "AI team", href: hub }} />

      <main>
        {/* ---------------------------------------------------------------- top: who they are, in one line */}
        <section className="bg-[#f7f7f8]">
          <div className="mx-auto flex max-w-3xl flex-col items-center px-5 pb-16 pt-8 text-center sm:px-8 sm:pt-12">
            <nav aria-label="Breadcrumb" className="text-[13px] text-[#8b8b96]">
              <a href={home} className="hover:text-[#0f172a]">Maxxe</a><span className="mx-2">/</span>
              <a href={hub} className="hover:text-[#0f172a]">AI team</a><span className="mx-2">/</span>
              <span className="text-[#475569]">{m.name}</span>
            </nav>
            <span className="emp-host mt-8 grid size-28 place-items-center overflow-hidden rounded-full bg-white shadow-[0_14px_40px_-18px_rgba(15,23,42,.45)] ring-1 ring-black/[.05] sm:size-32">
              <EmployeeAvatar id={m.id} className="size-[92%] translate-y-2" />
            </span>
            <h1 className="mt-7 text-balance text-[2.35rem] font-semibold leading-[1.08] tracking-[-0.04em] sm:text-[3.6rem]">
              {m.name}, AI that {show.does}{" "}
              <span aria-hidden className="inline-grid size-[.9em] place-items-center rounded-[.28em] bg-[#6c47ff] align-[-.08em] text-white shadow-[0_8px_20px_-8px_rgba(108,71,255,.7)]"><show.icon className="size-[.52em]" strokeWidth={2.4} /></span>
            </h1>
            <p id="lede" className="mt-5 max-w-2xl text-[17px] leading-relaxed text-[#6b6b76]">{p.lede}</p>
            <div className="mt-8 w-full max-w-md rounded-[28px] border border-black/[.09] bg-white p-4 shadow-[0_24px_60px_-40px_rgba(15,23,42,.35)] sm:p-5">
              <a href={start} className="flex h-14 w-full items-center justify-center gap-2 rounded-full bg-[#6c47ff] text-[17px] font-semibold text-white transition hover:bg-[#5a35e8]">{caspa ? "Start free" : `Put ${m.name} to work`}<ArrowRight className="size-4" /></a>
              <p className="mt-3 text-[13px] text-[#8b8b96]">{caspa ? "Free plan, no card needed." : `Comes with the ${AI_TEAM_PLAN} plan. Start with a free website, no card needed.`}</p>
            </div>
            <a href="#see" className="mt-7 inline-flex items-center gap-1.5 text-[15px] font-medium text-[#6c47ff] hover:underline">{`See ${m.name} at work`}<ArrowDown className="size-4" /></a>
          </div>
        </section>

        {/* ---------------------------------------------------------------- the job, played like a recording */}
        {demo && (
          <section id="see" aria-labelledby="at-work" className="scroll-mt-20 rounded-t-[40px] bg-white sm:rounded-t-[56px]">
            <div className="mx-auto max-w-5xl px-5 pb-20 pt-16 sm:px-8 sm:pt-20">
              <div className="mk-reveal mx-auto max-w-2xl text-center">
                <h2 id="at-work" className="text-balance text-[1.85rem] font-semibold leading-[1.12] tracking-[-0.03em] sm:text-[2.5rem]">{demo.heading}</h2>
                <p className="mt-4 text-[16.5px] leading-relaxed text-[#6b6b76] sm:text-[17px]">{demo.text}</p>
              </div>
              <div className="mt-10"><ChatDemo demo={demo} /></div>
            </div>
          </section>
        )}

        {/* ---------------------------------------------------------------- how it works, in three steps */}
        <section className="bg-[#f7f7f8]">
          <div className="mx-auto max-w-5xl px-5 py-16 text-center sm:px-8 sm:py-20">
            <h2 className="text-[1.85rem] font-semibold tracking-[-0.03em] sm:text-[2.5rem]">{`How ${m.name} works`}</h2>
            <p className="mt-3 text-[16.5px] text-[#6b6b76]">Three simple steps. You stay in charge of every one.</p>
            <ol className="mt-10 grid gap-4 text-start md:grid-cols-3">
              {p.steps.map((st, i) => (
                <li key={st.title} className="rounded-[28px] bg-white p-6 ring-1 ring-black/[.05] sm:p-7">
                  <span className="grid size-9 place-items-center rounded-full bg-[#6c47ff] text-[14px] font-semibold text-white">{i + 1}</span>
                  <h3 className="mt-5 text-[17.5px] font-semibold">{st.title}</h3>
                  <p className="mt-2 text-[15px] leading-relaxed text-[#6b6b76]">{st.text}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* ---------------------------------------------------------------- at a glance */}
        <section className="mx-auto max-w-6xl px-5 py-16 sm:px-8 sm:py-20">
          <h2 className="text-[1.9rem] font-semibold tracking-[-0.03em] sm:text-[2.4rem]">{`${m.name} at a glance`}</h2>
          <dl id="glance" className="mt-8 grid overflow-hidden rounded-3xl ring-1 ring-black/[.07] sm:grid-cols-2 lg:grid-cols-5">
            {facts.map(([k, v]) => (
              <div key={k} className="border-b border-black/[.06] p-5 last:border-b-0 sm:border-e lg:border-b-0 lg:last:border-e-0">
                <dt className="text-[12px] font-semibold uppercase tracking-[0.12em] text-[#64748b]">{k}</dt>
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
                {p.without.map((t) => <li key={t} className="flex gap-3 text-[15.5px] leading-snug text-[#475569]"><Minus className="mt-0.5 size-4 shrink-0 text-[#a3a0b2]" strokeWidth={3} />{t}</li>)}
              </ul>
            </div>
            <div className="rounded-3xl bg-white p-7 ring-1 ring-[#6c47ff]/25 sm:p-9">
              <h2 className="text-[1.4rem] font-semibold tracking-[-0.02em]">{`With ${m.name}`}</h2>
              <ul className="mt-5 space-y-3.5">
                {p.with.map((t) => <li key={t} className="flex gap-3 text-[15.5px] leading-snug text-[#1f2937]"><Check className="mt-0.5 size-4 shrink-0 text-[#6c47ff]" strokeWidth={3} />{t}</li>)}
              </ul>
            </div>
          </div>
        </section>

        {/* ---------------------------------------------------------------- what you get */}
        <section className="mx-auto max-w-6xl px-5 py-16 sm:px-8 sm:py-20">
          <div className="grid gap-10 lg:grid-cols-[1fr_1.15fr]">
            <div>
              <h2 className="text-[1.9rem] font-semibold tracking-[-0.03em] sm:text-[2.4rem]">{`What ${m.name} does for you`}</h2>
              <p className="mt-3 text-[16px] leading-relaxed text-[#475569]">{m.about}</p>
              <p className="mt-6 text-[12px] font-semibold uppercase tracking-[0.12em] text-[#64748b]">Great for</p>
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
            <ShieldCheck className="mt-0.5 size-6 shrink-0 text-[#475569]" />
            <div>
              <h3 className="text-[17px] font-semibold">{`Good to know`}</h3>
              <ul className="mt-2 space-y-1.5 text-[15px] leading-relaxed text-[#475569]">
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
                      <span className="mt-1 block text-[14px] leading-snug text-[#475569]">{r.short}</span>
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
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-[16.5px] font-semibold [&::-webkit-details-marker]:hidden">{f.q}<ChevronDown className="size-5 shrink-0 text-[#64748b] transition group-open:rotate-180" /></summary>
                  <p className="mt-3 text-[15.5px] leading-relaxed text-[#475569]">{f.a}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        {/* ---------------------------------------------------------------- the whole team */}
        <section className="mx-auto max-w-6xl px-5 py-16 sm:px-8">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <h2 className="text-[1.6rem] font-semibold tracking-[-0.03em] sm:text-[2rem]">Meet the rest of the team</h2>
            <a href={hub} className="inline-flex items-center gap-1.5 text-[14.5px] font-semibold text-[#5a35e8] hover:underline">The whole AI team<ArrowRight className="size-4" /></a>
          </div>
          <ul className="emp-many mt-8 grid grid-cols-3 gap-2 sm:grid-cols-5 lg:grid-cols-10">
            {others.map((o) => (
              <li key={o.id}>
                <a href={marketingHref(teamPath(o.id))} className="emp-host group flex flex-col items-center rounded-2xl p-2 text-center transition hover:bg-[#f6f5f2]">
                  <EmployeeAvatar id={o.id} className="size-16 transition group-hover:-translate-y-0.5 sm:size-[72px]" />
                  <span className="mt-1 text-[14px] font-semibold">{o.name}</span>
                  <span className="text-[12px] leading-tight text-[#64748b]">{o.short}</span>
                </a>
              </li>
            ))}
          </ul>
        </section>

        <StartCta
          title={caspa ? "Start free. Maxxe's ready when you are." : `Put ${m.name} to work for your business.`}
          text={caspa ? "Build your website from one sentence, and Morgan learns your business from it." : `Build your free website first, so ${m.name} learns your business. The AI team comes with the ${AI_TEAM_PLAN} plan.`}
          label={caspa ? "Start free" : "Build my free website"}
          href={start}
        />
      </main>

      <MarketingFooter />
    </div>
  );
}
