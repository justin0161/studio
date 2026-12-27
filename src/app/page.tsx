import type { Metadata } from "next";
import Link from "next/link";
import { VisitBeacon } from "@/components/marketing/VisitBeacon";
import { ArrowRight, ArrowUpRight, Check, Menu, Sparkles } from "lucide-react";
import { guestAccess } from "@/lib/config";
import { SITES_LABEL, appHref, marketingHref } from "@/lib/domains";
import { RESOURCES } from "@/lib/resources";
import { ResourcesMenu, TeamMenu, TeamMenuList } from "@/components/marketing/Chrome";
import { TEMPLATES } from "@/lib/site/templates";
import { createClient } from "@/lib/supabase/server";
import { SWITCH_GUIDES } from "@/lib/switch-guides";
import { ENTERPRISE_HREF, FEATURED_PLAN, PLAN_FOR, freeMonths, planFeatures } from "@/lib/pricing";
import { BillingPeriodSwitch, PlanPrice } from "@/components/pricing/BillingPeriod";
import { Logo } from "@/components/ui";
import { FinalCta } from "@/components/marketing/HomeSections";
import { TeamShowcase } from "@/components/marketing/TeamShowcase";
import { MotionHero } from "@/components/marketing/MotionHero";
import { LEARN_ON, ONE_WEBSITE } from "@/lib/features";

// Every website preview on this page is rendered live by Maxxe's own generator, and every
// recording is of the real product, so what visitors see is exactly what the product makes.
// Questions people ask (and search for) before choosing a website builder. Shown on the page and
// given to search engines as FAQ structured data, so keep every answer true to the product today.
const HOME_FAQ: { title: string; items: [string, string][] }[] = [
  { title: "Getting started", items: [
    ["What is Maxxe?", "Maxxe is a website builder for small businesses. Describe your business in a sentence and Maxxe builds a complete website, with pages, words and photos. Then change anything by clicking on it or by asking Maxxe in plain English, and add a blog, bookings or reviews in one click."],
    ["Who is Maxxe?", "Maxxe is your web designer: the helper who builds your website, makes the changes you ask for and answers your questions while you work. Maxxe is on every plan, including the free one."],
    ["How does the AI build my website?", "Tell Maxxe what you do and where, for example \"a dog groomer in Leeds\". Maxxe works out the pages you need, writes the words, picks suitable photos and designs the site. You can then change anything by clicking on it or by asking in plain English."],
    ["Is Maxxe free?", "Yes. Everyone can start on the free plan today, with no card needed. It includes one website at a time on a free, secure web address like yourbusiness.caspa.website. Paid plans are coming soon."],
    ["Do I need any design or technical skills?", "No. There's no code and no design work. If you can describe your business, you can build your website."],
    ["Can I start from a theme instead?", "Yes. The Themes Library has thousands of ready-made websites for hundreds of kinds of business. Preview one, then make it yours."],
    ["Can I bring my existing website?", "Yes. Paste its address and Maxxe reads your public pages, keeps your real business details, and gives you a fresh modern design."],
    ...(LEARN_ON ? [["Are there lessons to help me?", "Yes. Free, short courses take you from your first website to getting found on Google, with real screens and quick checks. They're included on every plan."]] as [string, string][] : []),
  ] },
  { title: "Your website", items: [
    ["Can I edit my website after it's made?", "Yes, as much as you like. Click on any text or photo to change it, add or remove sections and pages, or ask the AI to make changes for you. Your work is saved as you go, and earlier versions are kept so you can go back."],
    ["Will my website work on phones?", "Yes. Every website is designed to look right on phones, tablets and computers."],
    ["Can I add a blog?", "Yes. Open Blog in your dashboard and press Start my blog. Maxxe adds a Blog page to your website and its menu. Write a post like you'd write an email, add a photo, and press Publish. Every post gets its own page with a title and description for search engines, and it's added to your sitemap and RSS feed."],
    ["Will my website show up on Google?", "Each published website has page titles, descriptions and a sitemap that search engines can read, and the SEO Booster app helps you improve them. No one can guarantee a ranking, but the basics are done for you."],
    ["Can I use my own domain name?", "Every website gets a free address like yourbusiness.caspa.website straight away, and you choose the name. Connecting your own domain is coming soon on paid plans."],
    ["Is my website secure?", "Yes. Every website on caspa.website is served over HTTPS, and your data is kept private to your account."],
    ["Who owns the content?", "You do. Your words, images and enquiries belong to you, and you can download a copy of your website and export your enquiries at any time."],
  ] },
  { title: "Bookings and enquiries", items: [
    ["Can customers book appointments?", "Yes. The Bookings app lets customers request a time on your website, and the bookings arrive in your dashboard."],
    ["Where do messages from my contact form go?", "Straight into the Enquiries inbox in your Maxxe dashboard, where you can reply, mark them as read or export them to a spreadsheet."],
    ["What other apps are there?", "Apps add features to your website in one click, including bookings, events, reviews, email sign-ups and a QR code creator. Every app is free to use on every plan for now."],
  ] },
  { title: "Plans", items: [
    ...(ONE_WEBSITE
      ? [["How many websites can I have?", "One website per account. Make a new one or bring the one you have, and everything in your dashboard is about that website."]]
      : [["How many websites can I have?", "More than one. Each plan shows how many websites you can have at the same time. Make new ones or connect ones you already have, and find them all under My websites."]]) as [string, string][],
    ["Can I move from a website builder that's closing?", "Yes. If you're leaving Universe or Mozilla Solo, our step-by-step guides show you how to get your business back online with Maxxe."],
    ["Where is Maxxe based?", "Maxxe is made in the UK, for UK businesses."],
    ["Where is my data stored?", "Your account and websites are stored in Europe, in Dublin, Ireland."],
  ] },
];

// Hand-picked from the Themes Library: the best-looking themes, across different kinds of business.
// The hero's changing word, each with a real website Maxxe made for that kind of business.
const HERO: { id: string; word: string; example: string }[] = [
  { id: "kiln-coffee", word: "coffee shop", example: "A coffee shop in Bristol that roasts its own beans" },
  { id: "still-water", word: "spa", example: "A calm day spa in Bath with massages and facials" },
  { id: "saffron-table", word: "restaurant", example: "An Indian restaurant in Leicester with a tasting menu" },
  { id: "ironclad", word: "building firm", example: "A building firm in Glasgow doing extensions and lofts" },
  { id: "habitat-homes", word: "estate agency", example: "An estate agent in York selling and letting homes" },
  { id: "northlight", word: "design studio", example: "A small design studio in London making brands" },
];


function PromptBox({ id, dark, cta }: { id: string; dark?: boolean; cta?: string }) {
  return (
    <form action={appHref("/app")} method="get" className={`group relative flex w-full max-w-xl items-center md:max-w-[52rem] gap-2 rounded-2xl bg-white p-2 ${cta ? "flex-wrap sm:flex-nowrap" : ""} ${dark ? "shadow-[0_0_0_1px_rgba(255,255,255,.1),0_30px_80px_-20px_rgba(108,71,255,.6)]" : "shadow-[0_0_0_1px_rgba(19,16,41,.08),0_24px_60px_-24px_rgba(23,37,84,.45)] focus-within:shadow-[0_0_0_2px_#6c47ff,0_24px_60px_-24px_rgba(23,37,84,.45)]"}`}>
      <input type="hidden" name="new" value="1" />
      <Sparkles className="ms-3 size-5 shrink-0 text-accent" />
      <label htmlFor={id} className="sr-only">Describe your business</label>
      <input
        id={id} name="build" required minLength={8} maxLength={4000} autoComplete="off"
        placeholder="Describe your business, e.g. a bakery in Brighton…"
        className="min-w-0 flex-1 bg-transparent py-3 text-[16px] text-[#0f172a] outline-none placeholder:text-[#8a8796]"
      />
      <button aria-label={cta ?? "Build my website"} className={`inline-flex h-12 shrink-0 items-center justify-center gap-2 rounded-xl btn-night px-5 text-[15px] font-semibold text-white ${cta ? "w-full sm:w-auto" : ""}`}>
        <span className={cta ? "" : "hidden sm:inline"}>{cta ?? "Build my website"}</span><ArrowRight className="size-4" />
      </button>
    </form>
  );
}

export const metadata: Metadata = {
  title: { absolute: "Maxxe: the AI website builder for UK small businesses" },
  description: "The AI website builder and AI team for UK small businesses. Tell Maxxe about your business in a sentence and get a complete website. Prices in pounds. Start free.",
};

const NAV: [string, string][] = [["AI team", "#team"], ["Pricing", "#pricing"], ["Questions", "#faq"]];

export default async function Home() {
  const supabase = await createClient();
  const { data: plans } = await supabase.from("plans").select("id,name,price_pennies,price_yearly_pennies,features,sort,custom_pricing").eq("active", true).order("sort");
  const guest = guestAccess();
  const startHref = appHref(guest ? "/app/create" : "/signup");
  const loginHref = appHref("/login");

  const hero = HERO.map((h) => ({ ...h, t: TEMPLATES.find((t) => t.id === h.id) })).filter((h) => h.t !== undefined).map((h) => ({ ...h, t: h.t! }));
  const slug = (n: string) => n.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

  return (
    <div className="mk-page min-h-dvh bg-white text-[#0f172a]">
      {/* Light or dark, as the visitor chose (or as their device is set), before anything paints */}
      <VisitBeacon />
      {/* ------------------------------------------------------------ header */}
      <header className="sticky top-0 z-30 bg-[#f7f7f8]/90 backdrop-blur">
        <div className="mx-auto flex h-[68px] max-w-7xl items-center justify-between gap-4 px-5 sm:px-8">
          <Link href={marketingHref("/")} aria-label="Maxxe home"><Logo className="text-[17px] sm:text-[19px]" /></Link>
          <nav className="hidden items-center gap-0 2xl:gap-0.5 whitespace-nowrap text-[14px] 2xl:text-[14.5px] text-[#475569] xl:flex">
            <TeamMenu align="start" />
            {NAV.map(([l, h]) => <a key={h} href={h} className="rounded-full px-3 py-2 transition 2xl:px-3.5 hover:bg-black/[.05] hover:text-[#0f172a]">{l}</a>)}
            <Link href={marketingHref("/about")} className="rounded-full px-3 py-2 transition 2xl:px-3.5 hover:bg-black/[.05] hover:text-[#0f172a]">About</Link>
            <ResourcesMenu />
          </nav>
          <div className="flex shrink-0 items-center gap-1 whitespace-nowrap sm:gap-1.5">
            
            <a href={loginHref} className="hidden h-10 items-center rounded-full px-4 text-sm font-medium text-[#475569] hover:text-[#0f172a] sm:inline-flex">Log in</a>
            <a href={startHref} className="inline-flex h-10 items-center gap-1.5 rounded-full bg-[#6c47ff] px-4 sm:px-5 text-sm font-semibold text-white transition hover:bg-[#5a35e8]">Start free<ArrowRight className="hidden size-3.5 sm:block" /></a>
            <details className="group relative xl:hidden">
              <summary aria-label="Menu" className="flex size-10 cursor-pointer list-none items-center justify-center rounded-full text-[#0f172a] hover:bg-black/[.05] [&::-webkit-details-marker]:hidden"><Menu className="size-5" /></summary>
              <div className="absolute end-0 top-12 max-h-[80vh] w-72 overflow-y-auto rounded-2xl bg-white p-2 text-[#0f172a] shadow-[0_24px_60px_-20px_rgba(19,16,41,.35),0_0_0_1px_rgba(19,16,41,.06)]">
                <TeamMenuList />
                <div className="my-1 border-t border-black/[.06]" />
                {NAV.map(([l, h]) => <a key={h} href={h} className="block rounded-xl px-4 py-3 text-[15px] font-medium hover:bg-[#f4f2ee]">{l}</a>)}
                <Link href={marketingHref("/about")} className="block rounded-xl px-4 py-3 text-[15px] font-medium hover:bg-[#f4f2ee]">About</Link>
                <p className="px-4 pb-1 pt-3 text-[12px] font-semibold uppercase tracking-[0.12em] text-[#64748b]">Resources</p>
                {RESOURCES.map((r) => <a key={r.label} href={r.href()} className="block rounded-xl px-4 py-2.5 text-[15px] font-medium hover:bg-[#f4f2ee]">{r.label}</a>)}
                <div className="my-1 border-t border-black/[.06]" />
                <a href={loginHref} className="block rounded-xl px-4 py-3 text-[15px] font-medium hover:bg-[#f4f2ee]">Log in</a>
              </div>
            </details>
          </div>
        </div>
      </header>

      {/* ------------------------------------------------------------ hero: a changing headline over a scene for each teammate, and a prompt that types */}
      <MotionHero
        appHref={appHref("/app")}
        redesignHref={appHref("/app/create?mode=url")}
        slides={hero.map(({ t, word, example }) => ({ word, example, address: `${slug(t.name)}.${SITES_LABEL}` }))}
      />
      <TeamShowcase />

      {/* ------------------------------------------------------------ pricing */}
      <section id="pricing" className="group/bill bg-[#f0f0f4] py-24 sm:py-32">
        <div className="mx-auto max-w-7xl px-5 sm:px-8">
          <div className="mx-auto max-w-3xl text-center">
            <p className="text-[13px] font-semibold uppercase tracking-[0.16em] text-[#64748b]">Pricing</p>
            <h2 className="mt-4 text-[2.6rem] font-semibold leading-[1.02] tracking-[-0.04em] sm:text-[3.8rem]">Start free. Grow when you&apos;re ready.</h2>
            <div className="mt-8 flex justify-center"><BillingPeriodSwitch id="home" bestSaving={Math.max(0, ...(plans ?? []).map(freeMonths))} /></div>
          </div>
          <div className="mx-auto mt-16 grid max-w-5xl gap-4 md:grid-cols-3">
            {(plans ?? []).map((p) => {
              const hot = p.id === FEATURED_PLAN;
              const custom = Boolean(p.custom_pricing);
              return (
                <div key={p.id} className={`relative flex flex-col rounded-[24px] p-7 ${hot ? "bg-[#0d0c16] text-white shadow-[0_30px_80px_-30px_rgba(108,71,255,.7)] md:-my-4 md:py-11" : "bg-white ring-1 ring-black/[.05]"}`}>
                  {hot && <span className="absolute start-7 -top-3 rounded-full bg-white px-2.5 py-1 text-[11px] font-semibold text-[#0f172a]">Best for most businesses</span>}
                  <p className="font-semibold">{p.name}</p>
                  {PLAN_FOR[p.id] && <p className={`mt-1 text-[13.5px] ${hot ? "text-white/60" : "text-ink-3"}`}>{PLAN_FOR[p.id]}</p>}
                  <PlanPrice plan={p} className="mt-6 text-[2.6rem] font-semibold leading-none tracking-[-0.04em]"
                    unitClass={hot ? "text-white/50" : "text-ink-3"} noteClass={hot ? "text-white/55" : "text-ink-3"} />
                  {custom && <p className="mt-2 text-[13px] text-ink-3">Priced for your needs</p>}
                  <ul className={`mt-7 flex-1 space-y-3 border-t pt-7 text-[14px] ${hot ? "border-white/10 text-white/80" : "border-line text-ink-2"}`}>
                    {planFeatures(p).map((f) => (
                      <li key={f.text} className="flex gap-2.5">
                        <Check className={`mt-0.5 size-4 shrink-0 ${hot ? "text-[#bfd4fd]" : "text-[#0f172a]"}`} />
                        <span>{f.text}{f.soon && <span className={`ms-2 inline-block rounded-full px-1.5 py-px text-[10.5px] font-semibold uppercase tracking-wide ${hot ? "bg-white/10 text-white/60" : "bg-[#f0f0f4] text-ink-3"}`}>Soon</span>}</span>
                      </li>
                    ))}
                  </ul>
                  <a href={custom ? marketingHref(ENTERPRISE_HREF) : startHref} className={`mt-8 inline-flex h-11 items-center justify-center rounded-full text-sm font-semibold transition ${hot ? "bg-white text-ink hover:bg-white/90" : "bg-[#f0f0f4] text-ink hover:bg-[#e7e7ed]"}`}>
                    {custom ? "Contact us" : p.price_pennies ? `Start with ${p.name}` : "Start free"}
                  </a>
                </div>
              );
            })}
          </div>
          <p className="mt-8 text-center text-sm text-ink-3">Prices in pounds. Paid plans are coming soon, so everyone starts free today. “Soon” means on the way. Visit limits are a guide: we’ll talk to you first, and your site stays online.</p>
        </div>
      </section>

      {/* ------------------------------------------------------------ faq */}
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify({ "@context": "https://schema.org", "@type": "FAQPage", mainEntity: HOME_FAQ.flatMap((g) => g.items).map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })) }).replace(/</g, "\\u003c") }} />
      <section id="faq" className="scroll-mt-24 py-24 sm:py-32">
        <div className="mk-reveal mx-auto max-w-7xl px-5 sm:px-8">
          <div className="max-w-2xl">
            <p className="text-[13px] font-semibold uppercase tracking-[0.16em] text-[#64748b]">FAQ</p>
            <h2 className="mt-4 text-[2.6rem] font-semibold leading-[1.02] tracking-[-0.04em] sm:text-[3.4rem]">Questions, answered.</h2>
            <p className="mt-4 text-[17px] text-[#475569]">Everything people ask before they build their website with Maxxe.</p>
          </div>
          <div className="mt-14 grid gap-x-16 gap-y-12 lg:grid-cols-2">
            {HOME_FAQ.map((g) => (
              <div key={g.title}>
                <h3 className="text-[13px] font-semibold uppercase tracking-[0.14em] text-[#64748b]">{g.title}</h3>
                <div className="mt-3 divide-y divide-black/[.07] border-y border-black/[.07]">
                  {g.items.map(([q, a]) => (
                    <details key={q} className="group py-5">
                      <summary className="flex cursor-pointer list-none items-center justify-between gap-6 text-[16.5px] font-semibold tracking-[-0.01em] [&::-webkit-details-marker]:hidden">
                        {q}<span aria-hidden className="flex size-7 shrink-0 items-center justify-center rounded-full bg-[#f4f2ee] text-lg text-[#0f172a] transition group-open:rotate-45">+</span>
                      </summary>
                      <p className="mt-3 max-w-2xl text-[15.5px] leading-relaxed text-[#475569]">{a}</p>
                    </details>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <FinalCta><PromptBox id="final-prompt" /></FinalCta>

      {/* ------------------------------------------------------------ switching */}
      <section id="switch" aria-labelledby="switch-title" className="scroll-mt-24 border-t border-black/[.06] bg-[#f6f5f2]">
        <div className="mx-auto grid max-w-7xl gap-8 px-5 py-16 sm:px-8 lg:grid-cols-[1fr_1.4fr] lg:items-center">
          <div>
            <p className="text-[13px] font-semibold uppercase tracking-[0.16em] text-[#64748b]">Switching to Maxxe</p>
            <h2 id="switch-title" className="mt-3 text-[1.9rem] font-semibold leading-[1.1] tracking-[-0.03em] sm:text-[2.3rem]">Is your website builder closing down?</h2>
            <p className="mt-3 max-w-md text-[16px] text-[#475569]">Step-by-step guides to get your business back online, fast.</p>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            {SWITCH_GUIDES.map((g) => (
              <Link key={g.slug} href={marketingHref(`/alternatives/${g.slug}`)} className="group flex flex-col rounded-2xl bg-white p-6 ring-1 ring-black/[.06] transition hover:-translate-y-0.5 hover:shadow-[0_20px_40px_-24px_rgba(17,17,24,.35)]">
                <span className={`w-fit rounded-full px-2.5 py-1 text-[12px] font-semibold ${g.closed ? "bg-red-50 text-red-700" : "bg-amber-50 text-amber-800"}`}>{g.closed ? `Closed ${g.date}` : `Offline after ${g.date}`}</span>
                <span className="mt-4 text-[18px] font-semibold">{`Moving from ${g.service}`}</span>
                <span className="mt-1.5 flex-1 text-[14.5px] leading-snug text-[#475569]">{g.closed ? "Rebuild your site from one sentence, free to start." : "Rebuild your site from its current address before it goes offline."}</span>
                <span className="mt-5 inline-flex items-center gap-1.5 text-[14px] font-semibold">Read the guide<ArrowRight className="size-4 transition group-hover:translate-x-0.5" /></span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <footer className="mx-auto max-w-7xl px-5 py-14 sm:px-8">
        <div className="flex flex-col justify-between gap-10 md:flex-row">
          <div>
            <Logo className="text-[19px]" />
            <p className="mt-3 max-w-xs text-sm text-[#64748b]">Maxxe builds your website for you. Made in the UK.</p>
            
          </div>
          <div className="grid grid-cols-2 gap-12 text-sm sm:grid-cols-4">
            <div className="space-y-2.5"><p className="font-semibold">Product</p><a href="#team" className="block text-[#475569] hover:text-[#0f172a]">AI team</a><Link href={marketingHref("/ai-team")} className="block text-[#475569] hover:text-[#0f172a]">Meet the team</Link>{LEARN_ON && <Link href="/learn" className="block text-[#475569] hover:text-[#0f172a]">Free courses</Link>}<a href="#pricing" className="block text-[#475569] hover:text-[#0f172a]">Pricing</a><Link href={marketingHref("/about")} className="block text-[#475569] hover:text-[#0f172a]">About Maxxe</Link><Link href={marketingHref("/privacy")} className="block text-[#475569] hover:text-[#0f172a]">Privacy policy</Link></div>
            <div className="space-y-2.5"><p className="font-semibold">Start</p><a href={appHref("/app/create")} className="block text-[#475569] hover:text-[#0f172a]">Describe your business</a><a href={appHref("/app/create?mode=url")} className="block text-[#475569] hover:text-[#0f172a]">Redesign a website</a><a href={appHref("/app/templates")} className="block text-[#475569] hover:text-[#0f172a]">Themes Library</a><Link href={marketingHref(ENTERPRISE_HREF)} className="block text-[#475569] hover:text-[#0f172a]">Enterprise</Link></div>
            <div className="space-y-2.5"><p className="font-semibold">Resources</p>{RESOURCES.map((r) => <a key={r.label} href={r.href()} className="block text-[#475569] hover:text-[#0f172a]">{r.label}</a>)}</div>
            <div className="space-y-2.5"><p className="font-semibold">Account</p><a href={loginHref} className="block text-[#475569] hover:text-[#0f172a]">Log in</a><a href="/admin/command" className="block text-[#475569] hover:text-[#0f172a]">Admin page</a><a href={appHref("/signup")} className="inline-flex items-center gap-1 text-[#475569] hover:text-[#0f172a]">Create account <ArrowUpRight className="size-3.5" /></a></div>
          </div>
        </div>
        <p className="mt-14 flex flex-wrap justify-between gap-3 border-t border-line pt-6 text-sm text-[#64748b]"><span>© {new Date().getFullYear()} Maxxe. All rights reserved.</span><Link href={marketingHref("/privacy")} className="hover:text-[#0f172a]">Privacy policy</Link></p>
      </footer>
    </div>
  );
}
