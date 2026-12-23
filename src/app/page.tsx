import type { Metadata } from "next";
import Link from "next/link";
import { VisitBeacon } from "@/components/marketing/VisitBeacon";
import {
  GraduationCap,
  ArrowRight, ArrowUpRight, Building2, Check, Globe, ImageIcon, Inbox, Menu, MessageSquareText,
  Server, Sparkles, Store, Star,
} from "lucide-react";
import { guestAccess } from "@/lib/config";
import { SITES_LABEL, appHref, marketingHref } from "@/lib/domains";
import { RESOURCES } from "@/lib/resources";
import { ResourcesMenu, TeamMenu, TeamMenuList } from "@/components/marketing/Chrome";
import { SiteRenderer } from "@/components/site/SiteRenderer";
import { Thumbnail } from "@/components/site/Thumbnail";
import { generateDemoSite } from "@/lib/site/demo-generator";
import { TEMPLATES, buildTemplate, industryOf } from "@/lib/site/templates";
import { createClient } from "@/lib/supabase/server";
import { SWITCH_GUIDES } from "@/lib/switch-guides";
import { ENTERPRISE_HREF, FEATURED_PLAN, freeMonths, planFeatures } from "@/lib/pricing";
import { BillingPeriodSwitch, PlanPrice } from "@/components/pricing/BillingPeriod";
import { APPS } from "@/lib/apps/catalog";
import { Logo } from "@/components/ui";
import { GhostCharacter } from "@/components/helper/CaspaHelper";
import { COURSES } from "@/lib/learn/courses";
import { BlogSection, BuildSection, FinalCta, HeroShowcase, RunSection } from "@/components/marketing/HomeSections";
import { EmployeeAvatar } from "@/components/employees/EmployeeAvatar";
import { LEARN_ON, NO_WORKSPACES, ONE_WEBSITE } from "@/lib/features";
import { InlineScript } from "@/i18n/InlineScript";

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
const SHOWCASE_IDS = ["northlight", "saffron-table", "ironclad", "still-water", "kiln-coffee", "habitat-homes"];
const BUILD_SITE = "A friendly dog groomer in Leeds offering full grooms, puppy trims and nail clipping";
// Apps that turn a website into a kind of site, shipped most recently.
const NEW_APPS = new Set(["whatsapp", "announcement", "events", "jobs", "blog"]);
const APP_ORDER = ["bookings", "whatsapp", "reviews", "blog", "contacts", "seo", "announcement", "events", "signups", "properties", "directory", "jobs", "qr"];

/** The Union Flag, drawn small for the "Made in the UK" badge. */
function UkFlag() {
  return (
    <svg viewBox="0 0 60 30" className="h-3.5 w-7 shrink-0 overflow-hidden rounded-[3px] ring-1 ring-black/10" aria-hidden>
      <clipPath id="uk-t"><path d="M30 15h30v15zv15H0zH0V0zV0h30z" /></clipPath>
      <path d="M0 0v30h60V0z" fill="#012169" />
      <path d="M0 0l60 30m0-30L0 30" stroke="#fff" strokeWidth="6" />
      <path d="M0 0l60 30m0-30L0 30" clipPath="url(#uk-t)" stroke="#C8102E" strokeWidth="4" />
      <path d="M30 0v30M0 15h60" stroke="#fff" strokeWidth="10" />
      <path d="M30 0v30M0 15h60" stroke="#C8102E" strokeWidth="6" />
    </svg>
  );
}

function PromptBox({ id, dark, cta }: { id: string; dark?: boolean; cta?: string }) {
  return (
    <form action={appHref("/app/create")} method="get" className={`group relative flex w-full max-w-xl items-center gap-2 rounded-2xl bg-white p-2 ${cta ? "flex-wrap sm:flex-nowrap" : ""} ${dark ? "shadow-[0_0_0_1px_rgba(255,255,255,.1),0_30px_80px_-20px_rgba(37,99,235,.6)]" : "shadow-[0_0_0_1px_rgba(19,16,41,.08),0_24px_60px_-24px_rgba(23,37,84,.45)] focus-within:shadow-[0_0_0_2px_#2563eb,0_24px_60px_-24px_rgba(23,37,84,.45)]"}`}>
      <Sparkles className="ms-3 size-5 shrink-0 text-accent" />
      <label htmlFor={id} className="sr-only">Describe your business</label>
      <input
        id={id} name="prompt" required minLength={8} maxLength={4000} autoComplete="off"
        placeholder="Describe your business, e.g. a bakery in Brighton…"
        className="min-w-0 flex-1 bg-transparent py-3 text-[16px] text-[#0f172a] outline-none placeholder:text-[#8a8796]"
      />
      <button aria-label={cta ?? "Build my website"} className={`inline-flex h-12 shrink-0 items-center justify-center gap-2 rounded-xl bg-[#0f172a] px-5 text-[15px] font-semibold text-white transition hover:bg-[#2b2938] ${cta ? "w-full sm:w-auto" : ""}`}>
        <span className={cta ? "" : "hidden sm:inline"}>{cta ?? "Build my website"}</span><ArrowRight className="size-4" />
      </button>
    </form>
  );
}

/**
 * Maxxe, big and soft in the background of the hero: floating on the right, lit by a glow and two
 * thin orbit rings, fading into the page so the headline always reads first. On a phone a smaller,
 * fainter Maxxe peeks in from the corner.
 */
function HeroMascot() {
  return (
    <div aria-hidden className="hero-mascot-layer pointer-events-none absolute inset-0 -z-10 overflow-hidden">
      <div className="hero-mascot absolute -end-16 top-6 w-[min(56vw,250px)] opacity-[.2] sm:-end-12 sm:top-16 sm:w-[min(34vw,340px)] sm:opacity-40 xl:end-[max(1.5rem,calc(50%-700px))] xl:top-[17rem] xl:w-[min(24vw,360px)] xl:opacity-100">
        {/* Glow and orbit rings behind */}
        <div className="absolute left-1/2 top-1/2 aspect-square w-[150%] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(closest-side,rgba(37,99,235,.20),rgba(124,58,237,.10)_55%,transparent)] blur-2xl" />
        <div className="hero-orbit absolute left-1/2 top-1/2 aspect-square w-[128%] -translate-x-1/2 -translate-y-1/2 rounded-full border border-[#2563eb]/15" />
        <div className="hero-orbit-2 absolute left-1/2 top-1/2 aspect-square w-[98%] -translate-x-1/2 -translate-y-1/2 rounded-full border border-dashed border-[#7c3aed]/20">
          <span className="absolute -top-1 left-1/2 size-2 -translate-x-1/2 rounded-full bg-[#2563eb] shadow-[0_0_12px_2px_rgba(37,99,235,.55)]" />
        </div>
        <div className="emp-host relative drop-shadow-[0_40px_50px_rgba(23,37,84,.28)] [mask-image:linear-gradient(to_bottom,#000_72%,transparent)]">
          <EmployeeAvatar id="maxxe" className="aspect-square w-full" />
        </div>
      </div>
    </div>
  );
}

export const metadata: Metadata = {
  title: { absolute: "Maxxe: the AI website builder for small businesses" },
  description: "Tell Maxxe about your business in a sentence and get a complete website, with pages, words and photos. Add a blog, bookings and reviews in one click. Start free.",
};

const NAV: [string, string][] = [["Blog", "#blog"], ["Apps", "#apps"], ...(NO_WORKSPACES ? [] : [["For agencies", "#agencies"]] as [string, string][]), ["Examples", "#examples"], ["How it works", "#how"], ["Pricing", "#pricing"]];

export default async function Home() {
  const supabase = await createClient();
  const { data: plans } = await supabase.from("plans").select("id,name,price_pennies,price_yearly_pennies,features,sort,custom_pricing").eq("active", true).order("sort");
  const guest = guestAccess();
  const startHref = appHref(guest ? "/app/create" : "/signup");
  const loginHref = appHref("/login");

  const showcase = SHOWCASE_IDS.map((id) => TEMPLATES.find((t) => t.id === id)).filter((t) => t !== undefined).map((t) => ({ t, doc: buildTemplate(t), kind: industryOf(t).label }));
  const build = generateDemoSite({ prompt: BUILD_SITE });
  const slug = (n: string) => n.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  const apps = APP_ORDER.map((id) => APPS.find((a) => a.id === id)).filter((a) => a !== undefined);

  return (
    <div className="mk-page min-h-dvh bg-white text-[#0f172a]">
      {/* Light or dark, as the visitor chose (or as their device is set), before anything paints */}
      <VisitBeacon />
      {/* ------------------------------------------------------------ header */}
      <header className="sticky top-0 z-30 border-b border-black/[.06] bg-white/90 backdrop-blur">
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
            <a href={startHref} className="inline-flex h-10 items-center gap-1.5 rounded-full bg-[#0f172a] px-4 sm:px-5 text-sm font-semibold text-white transition hover:bg-[#2b2938]">Start free<ArrowRight className="hidden size-3.5 sm:block" /></a>
            <details className="group relative xl:hidden">
              <summary aria-label="Menu" className="flex size-10 cursor-pointer list-none items-center justify-center rounded-full text-[#0f172a] hover:bg-black/[.05] [&::-webkit-details-marker]:hidden"><Menu className="size-5" /></summary>
              <div className="absolute end-0 top-12 max-h-[80vh] w-72 overflow-y-auto rounded-2xl bg-white p-2 shadow-[0_24px_60px_-20px_rgba(19,16,41,.35),0_0_0_1px_rgba(19,16,41,.06)]">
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

      {/* ------------------------------------------------------------ hero: Maxxe */}
      <section className="bg-[linear-gradient(180deg,#f3f6fc_0%,#ffffff_75%)]">
        <div className="relative isolate overflow-hidden px-5 pb-16 pt-12 text-center text-[#0f172a] sm:px-8 sm:pb-24 sm:pt-16">
          <div className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(50%_40%_at_50%_0%,rgba(37,99,235,.14),transparent_70%)]" />
          <HeroMascot />

          {/* British-made: said plainly, with nothing claimed beyond what's true */}
          <p className="mx-auto inline-flex items-center gap-2 rounded-full bg-white px-3.5 py-1.5 text-[13px] font-semibold text-[#2b2938] shadow-[0_6px_20px_-12px_rgba(23,37,84,.5)] ring-1 ring-black/[.06]">
            <UkFlag />Made in the UK, for UK businesses
          </p>
          <h1 className="mx-auto mt-5 max-w-4xl text-[2.6rem] font-semibold leading-[1.02] tracking-[-0.045em] text-balance sm:text-[4.4rem]">Create and deploy websites effortlessly with AI.</h1>
          <p className="mx-auto mt-5 max-w-2xl text-lg leading-relaxed text-[#475569]">Describe your business in one sentence. Maxxe writes the words, picks the photos and designs every page. Then change anything by clicking on it, or just ask.</p>

          {/* Maxxe leans on the box and says hello, right where you type */}
          <div className="relative mx-auto mt-24 w-full max-w-xl sm:mt-28">
            <div className="emp-host pointer-events-none absolute bottom-[calc(100%-14px)] start-2 z-10 flex items-end gap-2 sm:start-4">
              <EmployeeAvatar id="maxxe" mood="happy" className="size-24 sm:size-28" />
              <p className="mb-9 rounded-2xl rounded-bl-md bg-white px-3.5 py-2 text-start text-[14px] font-medium text-[#2b2938] shadow-[0_14px_34px_-20px_rgba(23,37,84,.55)] ring-1 ring-black/[.05] sm:text-[14.5px] rtl:rounded-bl-2xl rtl:rounded-br-md">{"Hi, I'm Maxxe. Tell me about your business."}</p>
            </div>
            <div className="relative flex justify-center"><PromptBox id="hero-prompt" cta="Build my free website" /></div>
          </div>
          <p className="mt-3 text-[15px] text-[#475569]">
            {"Already have a website? "}
            <a href={appHref("/app/create?mode=url")} className="inline-flex items-center gap-1 font-semibold text-[#1d4ed8] underline decoration-[#2563eb]/30 underline-offset-4 hover:decoration-[#2563eb]">Let Maxxe redesign it<ArrowRight className="size-3.5" /></a>
          </p>
          {/* What's included for free, said plainly right under the prompt. The address follows NEXT_PUBLIC_SITES_DOMAIN. */}
          <div className="mx-auto mt-6 flex max-w-2xl flex-wrap items-center justify-center gap-2.5">
            <span className="inline-flex items-center gap-2 rounded-full bg-white px-3.5 py-2 text-[13.5px] font-semibold text-[#0f172a] shadow-[0_8px_24px_-16px_rgba(23,37,84,.5)] ring-1 ring-black/[.06]">
              <span className="grid size-6 place-items-center rounded-full bg-[#eaf1fe] text-[#2563eb]"><Server className="size-3.5" /></span>Free hosting included
            </span>
            <a href={marketingHref("/free-website-address")} className="group inline-flex items-center gap-2 rounded-full bg-white py-2 ps-3.5 pe-3 text-[13.5px] font-semibold text-[#0f172a] shadow-[0_8px_24px_-16px_rgba(23,37,84,.5)] ring-1 ring-black/[.06] transition hover:ring-[#2563eb]/40">
              <span className="grid size-6 place-items-center rounded-full bg-[#eaf1fe] text-[#2563eb]"><Globe className="size-3.5" /></span>
              <span>{"Free web address: "}<span dir="ltr" className="text-[#1d4ed8]">yourbusiness.{SITES_LABEL}</span></span>
              <ArrowRight className="size-3.5 text-[#64748b] transition group-hover:translate-x-0.5 rtl:rotate-180" />
            </a>
          </div>
          <p className="mt-3 text-[13px] text-[#64748b]">Free to start · No coding · No card needed</p>

          {/* Real websites Maxxe made, rendered live by the same generator customers use */}
          <HeroShowcase main={showcase[4].doc} left={showcase[0].doc} right={showcase[2].doc} phone={showcase[5].doc} address={`${slug(showcase[4].doc.brand.name)}.${SITES_LABEL}`} />

          {/* How it works, in three honest steps */}
          <ol className="mx-auto mt-14 grid max-w-4xl gap-3 text-start sm:grid-cols-3">
            {[
              { icon: MessageSquareText, step: "1. Tell Maxxe", text: "What you do and where, in your own words. One sentence is plenty." },
              { icon: Sparkles, step: "2. Maxxe builds it", text: "Pages, words, photos, colours and a menu, ready to look at in about a minute." },
              { icon: Globe, step: "3. Put it online", text: "Change anything you like, then publish it free on your own web address." },
            ].map(({ icon: Icon, step, text }) => (
              <li key={step} className="flex gap-3.5 rounded-2xl bg-white p-5 ring-1 ring-black/[.06] shadow-[0_12px_30px_-22px_rgba(23,37,84,.35)]">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-[#eef3ff] text-[#1d4ed8]"><Icon className="size-5" /></span>
                <span><span className="block text-[15.5px] font-semibold">{step}</span><span className="mt-1 block text-[14.5px] leading-snug text-[#475569]">{text}</span></span>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <BuildSection doc={build} prompt={BUILD_SITE} address={`${slug(build.brand.name)}.${SITES_LABEL}`} />
      <BlogSection />
      <RunSection apps={apps} isNew={NEW_APPS} />

      {/* ------------------------------------------------------------ who it's for */}
      {!NO_WORKSPACES && <section id="agencies" className="scroll-mt-24 bg-[#faf8f5] py-24 sm:py-32">
        <div className="mx-auto max-w-7xl px-5 sm:px-8">
          <div className="mx-auto max-w-3xl text-center">
            <p className="text-[13px] font-semibold uppercase tracking-[0.16em] text-[#64748b]">Who it&apos;s for</p>
            <h2 className="mt-4 text-[2.6rem] font-semibold leading-[1.02] tracking-[-0.04em] text-balance sm:text-[3.8rem]">For the business owner. And the agency behind them.</h2>
          </div>
          <div className="mt-16 grid gap-5 lg:grid-cols-2">
            <div className="flex flex-col rounded-[30px] bg-[#fbf3ea] p-8 sm:p-11">
              <span className="inline-flex w-fit items-center gap-2 rounded-full bg-white px-3 py-1 text-[13px] font-semibold text-[#9a4a12]"><Store className="size-4" />Small businesses</span>
              <h3 className="mt-6 text-[2rem] font-semibold leading-[1.08] tracking-[-0.035em] sm:text-[2.4rem]">Get online and win more customers, without the faff.</h3>
              <ul className="mt-8 flex-1 space-y-4 text-[16px] text-[#3c3848]">
                {[
                  "A complete website from one sentence, with your own words and photos",
                  "Collect star reviews and grow an email list straight from your website",
                  "Take bookings, event RSVPs and enquiries, all in your dashboard",
                  "Change anything by clicking on it or by asking in plain English",
                ].map((t) => <li key={t} className="flex gap-3"><Check className="mt-1 size-4 shrink-0 text-[#c2621f]" strokeWidth={3} />{t}</li>)}
              </ul>
              <a href={appHref("/app/create")} className="mt-10 inline-flex h-12 w-fit items-center gap-2 rounded-full bg-[#0f172a] px-6 text-[15px] font-semibold text-white transition hover:bg-[#2b2938]">Build my website<ArrowRight className="size-4" /></a>
            </div>
            <div className="relative flex flex-col overflow-hidden rounded-[30px] bg-[#0f172a] p-8 text-white sm:p-11">
              <div className="pointer-events-none absolute -end-24 -top-24 size-80 rounded-full bg-accent/40 blur-3xl" />
              <span className="relative inline-flex w-fit items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-[13px] font-semibold text-[#cadcfc]"><Building2 className="size-4" />Agencies &amp; freelancers</span>
              <h3 className="relative mt-6 text-[2rem] font-semibold leading-[1.08] tracking-[-0.035em] sm:text-[2.4rem]">Launch client websites faster, and run them all in one place.</h3>
              <ul className="relative mt-8 flex-1 space-y-4 text-[16px] text-white/80">
                {[
                  { t: "Up to 25 client websites at a time on the Agency plan" },
                  { t: "Redesign a client's current website from its web address" },
                  { t: "Team access with roles", soon: true },
                  { t: "Version history on every website, with one-click rollback" },
                  { t: "White-label branding and client management", soon: true },
                ].map((f) => (
                  <li key={f.t} className="flex gap-3"><Check className="mt-1 size-4 shrink-0 text-[#a5c4fb]" strokeWidth={3} /><span>{f.t}{f.soon && <span className="ms-2 inline-block rounded-full bg-white/10 px-1.5 py-px align-middle text-[10.5px] font-semibold uppercase tracking-wide text-white/60">Soon</span>}</span></li>
                ))}
              </ul>
              <div className="relative mt-10 flex flex-wrap gap-3">
                <a href={startHref} className="inline-flex h-12 items-center gap-2 rounded-full bg-white px-6 text-[15px] font-semibold text-[#0f172a] transition hover:bg-white/90">Start free<ArrowRight className="size-4" /></a>
                <Link href={marketingHref(ENTERPRISE_HREF)} className="inline-flex h-12 items-center rounded-full px-5 text-[15px] font-semibold text-white/80 ring-1 ring-white/20 transition hover:bg-white/10 hover:text-white">Talk to our team</Link>
              </div>
            </div>
          </div>
        </div>
      </section>}

      {/* ------------------------------------------------------------ how */}
      <section id="how" className="py-24 sm:py-32">
        <div className="mx-auto max-w-7xl px-5 sm:px-8">
          <div className="max-w-3xl">
            <p className="text-[13px] font-semibold uppercase tracking-[0.16em] text-[#64748b]">Three ways to start</p>
            <h2 className="mt-4 text-[2.6rem] font-semibold leading-[1.02] tracking-[-0.04em] text-balance sm:text-[3.8rem]">From idea to live website, however you like to work.</h2>
          </div>
          <div className="mt-16 grid gap-5 lg:grid-cols-3">
            {[
              { icon: MessageSquareText, n: "01", title: "Describe it", text: "Tell Maxxe what you do, where you are and the feel you want. Maxxe writes the copy, chooses colours and fonts and builds every page.", href: appHref("/app/create"), doc: showcase[3].doc },
              { icon: Globe, n: "02", title: "Redesign your website", text: "Paste your current web address. Maxxe keeps your real name, services and contact details, then gives them a modern design.", href: appHref("/app/create?mode=url"), doc: showcase[1].doc },
              { icon: ImageIcon, n: "03", title: "Start from a screenshot", text: "Upload a design you love. Maxxe picks up its colours and mood and creates an original site inspired by it.", href: appHref("/app/create?mode=image"), doc: showcase[0].doc },
            ].map((c) => (
              <div key={c.n} className="group relative flex flex-col overflow-hidden rounded-[28px] bg-[#f0f0f4] ring-1 ring-black/[.04] transition hover:-translate-y-1 hover:shadow-[0_30px_70px_-30px_rgba(31,26,77,.35)]">
                <div className="p-8 pb-6">
                  <div className="flex items-center justify-between">
                    <span className="flex size-12 items-center justify-center rounded-2xl bg-white text-accent shadow-sm"><c.icon className="size-5" /></span>
                    <span className="text-sm font-semibold text-ink-3">{c.n}</span>
                  </div>
                  <h3 className="mt-8 text-2xl font-semibold tracking-[-0.03em]">{c.title}</h3>
                  <p className="mt-3 leading-relaxed text-ink-2">{c.text}</p>
                  <span className="mt-6 inline-flex items-center gap-1.5 text-[15px] font-semibold text-[#0f172a]">Try it <ArrowRight className="size-4 transition group-hover:translate-x-1" /></span>
                </div>
                <div className="mt-auto px-8">
                  <div className="overflow-hidden rounded-t-2xl shadow-[0_-10px_40px_-15px_rgba(0,0,0,.25)] ring-1 ring-black/5">
                    <Thumbnail aspect={0.62}><SiteRenderer doc={c.doc} page={c.doc.pages[0]} basePath="#" mode="thumb" /></Thumbnail>
                  </div>
                </div>
                <a href={c.href} className="absolute inset-0 z-10 rounded-[28px]" aria-label={c.title} />
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ------------------------------------------------------------ showcase */}
      <section id="examples" className="overflow-hidden bg-[#f0f0f4] py-24 sm:py-32">
        <div className="mx-auto max-w-7xl px-5 sm:px-8">
          <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
            <div className="max-w-2xl">
              <p className="text-[13px] font-semibold uppercase tracking-[0.16em] text-[#64748b]">Themes Library</p>
              <h2 className="mt-4 text-[2.6rem] font-semibold leading-[1.02] tracking-[-0.04em] text-balance sm:text-[3.8rem]">Start from a website that already looks finished.</h2>
            </div>
            <div className="max-w-sm">
              <p className="text-[#475569]">A few of our favourite themes. Every one comes with real words, photos and pages for its kind of business, ready to make your own.</p>
              <a href={appHref("/app/templates")} className="mt-4 inline-flex items-center gap-1.5 text-[15px] font-semibold text-[#0f172a] underline-offset-4 hover:underline">Browse the Themes Library<ArrowRight className="size-4" /></a>
            </div>
          </div>
          <div className="mt-14 grid gap-x-6 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
            {showcase.map(({ t, doc, kind }) => (
              <a key={t.id} href={appHref(`/app/templates/${t.id}`)} className="group block">
                <div className="overflow-hidden rounded-[20px] bg-white shadow-[0_1px_2px_rgba(17,17,24,.06),0_24px_48px_-28px_rgba(17,17,24,.35)] ring-1 ring-black/[.06] transition duration-500 group-hover:-translate-y-1 group-hover:shadow-[0_1px_2px_rgba(17,17,24,.06),0_40px_70px_-30px_rgba(17,17,24,.45)]">
                  <Thumbnail aspect={0.72}><SiteRenderer doc={doc} page={doc.pages[0]} basePath="#" mode="thumb" /></Thumbnail>
                </div>
                <div className="mt-4 flex items-center justify-between gap-4 px-1">
                  <span>
                    <span className="block text-[16px] font-semibold">{t.name}</span>
                    <span className="mt-0.5 block text-[14px] text-[#64748b]">{kind}</span>
                  </span>
                  <span className="inline-flex shrink-0 items-center gap-1 text-[13.5px] font-semibold text-[#0f172a] opacity-0 transition group-hover:opacity-100">Preview<ArrowRight className="size-3.5" /></span>
                </div>
              </a>
            ))}
          </div>
        </div>
      </section>

      {/* ------------------------------------------------------------ learn */}
      {LEARN_ON && <section id="learn" className="scroll-mt-24 py-24 sm:py-32">
        <div className="mx-auto max-w-7xl px-5 sm:px-8">
          <div className="relative isolate overflow-hidden rounded-[32px] bg-[linear-gradient(135deg,#efedff_0%,#f7f3ff_60%,#ffffff_100%)] p-8 text-[#0f172a] ring-1 ring-[#1d4ed8]/10 sm:p-12 lg:p-14">
            <span aria-hidden className="pointer-events-none absolute -end-20 -top-24 -z-10 size-80 rounded-full bg-[#2563eb]/10 blur-3xl" />
            <div className="grid items-center gap-10 lg:grid-cols-[1.1fr_1fr]">
              <div>
                <p className="inline-flex items-center gap-2 rounded-full bg-white px-3.5 py-1.5 text-[13px] font-medium text-[#1d4ed8] ring-1 ring-inset ring-black/5"><GraduationCap className="size-4" />Free website courses</p>
                <h2 className="mt-5 text-[2.4rem] font-semibold leading-[1.02] tracking-[-0.04em] text-balance sm:text-[3.4rem]">New to websites? We&apos;ll teach you.</h2>
                <p className="mt-5 max-w-lg text-[16.5px] leading-relaxed text-[#475569]">{`${COURSES.length} short courses from Morgan, our teacher. Build your first website, get found on Google and take bookings, one friendly chat at a time. Free on every plan.`}</p>
                <div className="mt-8 flex flex-wrap gap-3">
                  <Link href="/learn" className="inline-flex h-12 items-center gap-2 rounded-full bg-[#0f172a] px-6 text-[15px] font-semibold text-white transition hover:bg-[#2b2938]">Explore the courses<ArrowRight className="size-4" /></Link>
                </div>
              </div>
              <div className="flex items-center gap-6">
                <GhostCharacter mood="happy" look={{ x: 0.4, y: 0.1 }} className="hidden size-24 shrink-0 motion-safe:animate-[caspa-float_4s_ease-in-out_infinite] sm:block" />
                <ul className="flex-1 space-y-2.5">
                  {COURSES.filter((c) => c.level === "Beginner").slice(0, 2).concat(COURSES.filter((c) => c.level === "Grow your business").slice(0, 2)).map((c) => (
                    <li key={c.id} className="flex items-center gap-3 rounded-2xl bg-white px-4 py-3 shadow-[0_10px_24px_-18px_rgba(23,37,84,.5)] ring-1 ring-inset ring-black/5">
                      <span className="min-w-0 flex-1"><span className="block text-[14.5px] font-semibold">{c.title}</span><span className="block truncate text-[13px] text-[#5d596b]">{c.blurb}</span></span>
                      <span className="shrink-0 text-[12.5px] text-[#64748b]">{`${c.lessons.length} lessons`}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </div>
      </section>}

      {/* ------------------------------------------------------------ pricing */}
      <section id="pricing" className="group/bill bg-[#f0f0f4] py-24 sm:py-32">
        <div className="mx-auto max-w-7xl px-5 sm:px-8">
          <div className="mx-auto max-w-3xl text-center">
            <p className="text-[13px] font-semibold uppercase tracking-[0.16em] text-[#64748b]">Pricing</p>
            <h2 className="mt-4 text-[2.6rem] font-semibold leading-[1.02] tracking-[-0.04em] sm:text-[3.8rem]">Start free. Grow when you&apos;re ready.</h2>
            <div className="mt-8 flex justify-center"><BillingPeriodSwitch id="home" bestSaving={Math.max(0, ...(plans ?? []).map(freeMonths))} /></div>
          </div>
          <div className="mt-16 grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
            {(plans ?? []).map((p) => {
              const hot = p.id === FEATURED_PLAN;
              const custom = Boolean(p.custom_pricing);
              return (
                <div key={p.id} className={`relative flex flex-col rounded-[24px] p-7 ${hot ? "bg-[#0d0c16] text-white shadow-[0_30px_80px_-30px_rgba(37,99,235,.7)] xl:-my-4 xl:py-11" : "bg-white ring-1 ring-black/[.05]"}`}>
                  {hot && <span className="absolute start-7 -top-3 rounded-full bg-white px-2.5 py-1 text-[11px] font-semibold text-[#0f172a]">Best for most businesses</span>}
                  <p className="font-semibold">{p.name}</p>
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
          <p className="mt-8 text-center text-sm text-ink-3">Prices in US dollars. Paid plans are coming soon, so everyone can start on the free plan today. Features marked “Soon” are on the way. Visitor numbers are a guide: we’ll get in touch before anything changes, and your site stays online.</p>
        </div>
      </section>

      {/* ------------------------------------------------------------ faq */}
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify({ "@context": "https://schema.org", "@type": "FAQPage", mainEntity: HOME_FAQ.flatMap((g) => g.items).map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })) }).replace(/</g, "\\u003c") }} />
      <section id="faq" className="scroll-mt-24 py-24 sm:py-32">
        <div className="mx-auto max-w-7xl px-5 sm:px-8">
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
            <div className="space-y-2.5"><p className="font-semibold">Product</p><a href="#apps" className="block text-[#475569] hover:text-[#0f172a]">Apps</a>{NO_WORKSPACES ? <a href="#blog" className="block text-[#475569] hover:text-[#0f172a]">Blog</a> : <a href="#agencies" className="block text-[#475569] hover:text-[#0f172a]">For agencies</a>}<a href="#build" className="block text-[#475569] hover:text-[#0f172a]">Features</a>{LEARN_ON && <Link href="/learn" className="block text-[#475569] hover:text-[#0f172a]">Free courses</Link>}<a href="#pricing" className="block text-[#475569] hover:text-[#0f172a]">Pricing</a><Link href={marketingHref("/about")} className="block text-[#475569] hover:text-[#0f172a]">About Maxxe</Link><Link href={marketingHref("/privacy")} className="block text-[#475569] hover:text-[#0f172a]">Privacy policy</Link></div>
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
