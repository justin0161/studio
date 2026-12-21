import type { Metadata } from "next";
import { VisitBeacon } from "@/components/marketing/VisitBeacon";
import Link from "next/link";
import {
  ArrowRight, BarChart3, BookOpen, CalendarCheck, ChevronDown, Clock, Compass, Globe, Heart, Inbox, Layers, Mail,
  Megaphone, MessageCircle, Palette, PenLine, Rocket, Search, ShieldCheck, Smile, Sparkles, Star, TrendingUp, Users, Wallet, Workflow,
} from "lucide-react";
import { guestAccess } from "@/lib/config";
import { createClient } from "@/lib/supabase/server";
import { Logo } from "@/components/ui";
import { LanguageButton } from "@/i18n/LanguagePicker";
import { TEMPLATES } from "@/lib/site/templates";
import { COURSES, ALL_LESSON_KEYS } from "@/lib/learn/courses";
import { APPS } from "@/lib/apps/catalog";
import { appHref } from "@/lib/domains";
import { LEARN_ON } from "@/lib/features";

export const metadata: Metadata = {
  title: "About Work Office App",
  description: "Why Justin Heenan, a self-taught web developer and designer from Manchester, built Work Office App: the easy, all-in-one place to build a website and run a business that he wished he'd had when he started.",
};

const CHAPTERS = [
  { id: "start", label: "Where it started" },
  { id: "learning", label: "Learning by doing" },
  { id: "tools", label: "Every tool going" },
  { id: "why", label: "Why I built Work Office App" },
];

const ROAD = [
  { icon: Smile, title: "Good with computers", text: "Computers always made sense to me, and I loved finding out what they could do." },
  { icon: Palette, title: "An eye for design", text: "I cared about how things looked and felt. Websites brought the two together." },
  { icon: PenLine, title: "Learning by doing", text: "No university. Just building, getting it wrong and trying again, one website after another." },
  { icon: Layers, title: "Every tool going", text: "Builders, hosting, SEO, email, bookings. Good tools, but far too many of them." },
  { icon: Rocket, title: "Work Office App", text: "Everything I wished for, in one easy place. Made in Manchester." },
];

const BEFORE = ["A website builder", "A domain company", "Hosting", "An SEO tool", "An email platform", "A booking system", "A reviews service", "A contacts list", "Tutorials somewhere else"];

const COSTS = [
  { icon: Clock, title: "Your time", text: "Evenings lost moving between dashboards and typing the same details into each one." },
  { icon: Wallet, title: "Your money", text: "Separate subscriptions and memberships that quietly add up, month after month." },
  { icon: Heart, title: "Your confidence", text: "When every tool works differently, it's easy to decide websites just aren't for you." },
];

const PRINCIPLES = [
  { icon: Smile, title: "Easy to use", text: "If you can describe your business, you can build your website. No jargon, no blank page, no manual to read first." },
  { icon: Sparkles, title: "Never boring", text: "Making something should feel good. Work Office App is quick, visual and a bit of fun, so you actually want to come back to it." },
  { icon: Compass, title: "Straight to the point", text: "No endless menus or settings you'll never touch. What you need is where you'd expect it, and nothing else gets in the way." },
  { icon: Layers, title: "Everything in one place", text: "Your website, enquiries, SEO, emails and more, under one account and one membership. No more jumping from site to site." },
  ...(LEARN_ON ? [{ icon: BookOpen, title: "Learn as you go", text: "Built-in lessons explain things as you work, so you don't just finish a website, you get better at this." }] : []),
  { icon: TrendingUp, title: "Look after it afterwards", text: "A website isn't finished on launch day. Work Office App helps you run it, with SEO, email sign-ups, reviews, bookings and enquiries, and ads next on the list." },
];

const APP_ICONS: Record<string, typeof Search> = { seo: Search, bookings: CalendarCheck, reviews: Star, signups: Mail, contacts: Users, automations: Workflow };

const EXTRA_TOOLS = [
  { icon: Inbox, name: "Enquiries", tagline: "Every message from your website's forms lands in one inbox, ready to reply to." },
  { icon: BarChart3, name: "Analytics", tagline: "See how many people visit, which pages they read and where they came from." },
  { icon: Globe, name: "Hosting", tagline: "Publish in one click to a free yourbusiness.caspa.website address, with your site kept online for you." },
];

const AUDIENCES = [
  { title: "Small business owners", text: "Who want to look professional online and get more enquiries, without the hassle." },
  { title: "Beginners", text: "Making their first website, who'd like to understand what they're doing as they go." },
  { title: "New ideas and side projects", text: "Who want to get something live quickly and see where it goes." },
  { title: "Freelancers and makers", text: "Who build websites for other people and want everything in one dashboard." },
  { title: "Anyone juggling too many tools", text: "Who's paying for several services and wants one simple place instead." },
  { title: "Anyone who wants to learn", text: "Who'd like to pick up design, SEO and marketing skills while they build." },
];

const FAQS = [
  { q: "Do I need to know how to code?", a: LEARN_ON ? "No. Work Office App was made so you don't have to. And if you're curious about how things work, the lessons explain it step by step." : "No. Work Office App was made so you don't have to." },
  { q: "I'm not a designer. Will my website still look good?", a: "Yes. Every theme is designed to look good straight away, and the site check in the editor points out anything worth improving before you publish." },
  { q: "Is it really all in one account?", a: LEARN_ON ? "Yes. Your websites, hosting, enquiries, apps and lessons all live in the same dashboard, under one login." : "Yes. Your websites, hosting, enquiries and apps all live in the same dashboard, under one login." },
  { q: "How much does it cost?", a: "You can start on the free plan. Paid plans add more websites, custom domains and the option to remove Work Office App branding, and Enterprise is priced around what you need. You can compare them all on the pricing page." },
  { q: "Who's behind Work Office App?", a: "Me, Justin Heenan, from Manchester in the UK. Work Office App is the tool I wanted for years, and I'm building it for people like me." },
  { q: "What's coming next?", a: "Ads are next on the list, so you can promote your business from the same place. Connecting your own domain is also coming soon on paid plans." },
];

const eyebrow = "text-[12px] font-semibold uppercase tracking-[0.16em] text-accent";
const h2 = "mt-3 text-[2.2rem] font-semibold leading-[1.05] tracking-[-0.04em] text-balance sm:text-[3rem]";
const prose = "space-y-5 text-[17px] leading-[1.75] text-ink-2";

export default async function AboutPage() {
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  const guest = guestAccess();
  const startHref = appHref(auth.user || guest ? "/app/create" : "/signup");
  const themes = TEMPLATES.length.toLocaleString("en-GB");
  const lessons = ALL_LESSON_KEYS.size;

  const STEPS = [
    { icon: MessageCircle, title: "Start your way", text: "Describe your business in a sentence, share a link to a website you already have, or upload a picture of a design you like. Work Office App builds a first version of your website from it." },
    { icon: Palette, title: "Or pick a theme", text: `Browse ${themes} themes for every kind of business, with the best in each category marked as top picks.` },
    { icon: PenLine, title: "Make it yours", text: "Change words, photos, colours and sections in a visual editor, or simply ask the AI to make the changes for you." },
    { icon: Rocket, title: "Publish it", text: "Go live on a free yourbusiness.caspa.website address straight away. Connecting your own domain is coming soon on paid plans." },
    { icon: TrendingUp, title: "Grow it", text: "Add apps for search, bookings, reviews and sign-ups, and watch your visitors and enquiries come in." },
  ];

  return (
    <div className="min-h-dvh bg-white text-ink">
      <VisitBeacon />
      {/* ------------------------------------------------------------ hero */}
      <section className="relative isolate overflow-hidden bg-[#100e0b] text-white">
        <div className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(60%_50%_at_50%_0%,rgba(114,104,205,.42),transparent_70%),radial-gradient(40%_40%_at_10%_40%,rgba(158,151,220,.16),transparent_70%)]" />
        <div className="pointer-events-none absolute inset-0 -z-10 opacity-[.16] [background-image:linear-gradient(rgba(255,255,255,.07)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,.07)_1px,transparent_1px)] [background-size:64px_64px] [mask-image:radial-gradient(70%_60%_at_50%_20%,black,transparent)]" />

        <header className="relative z-20">
          <div className="mx-auto flex h-[72px] max-w-7xl items-center justify-between px-5 sm:px-8">
            <Link href="/"><Logo light className="text-[19px]" /></Link>
            <nav className="hidden items-center gap-1 text-[14.5px] text-white/70 md:flex">
              {[["Examples", "/#examples"], ["Features", "/#features"], ["Pricing", "/#pricing"]].map(([l, h]) => (
                <Link key={h} href={h} className="rounded-full px-4 py-2 transition hover:bg-white/10 hover:text-white">{l}</Link>
              ))}
              {LEARN_ON && <Link href="/learn" className="rounded-full px-4 py-2 transition hover:bg-white/10 hover:text-white">Learn</Link>}
              <Link href="/about" aria-current="page" className="rounded-full bg-white/10 px-4 py-2 text-white">About</Link>
            </nav>
            <div className="flex items-center gap-2">
              <LanguageButton dark className="h-10 rounded-full px-3" />
              {auth.user ? (
                <a href={appHref("/app")} className="inline-flex h-10 items-center rounded-full bg-white px-5 text-sm font-semibold text-ink transition hover:bg-white/90">Dashboard</a>
              ) : (
                <>
                  <a href={appHref("/login")} className="hidden h-10 items-center rounded-full px-4 text-sm font-medium text-white/80 hover:text-white sm:inline-flex">Log in</a>
                  <a href={startHref} className="inline-flex h-10 items-center rounded-full bg-white px-5 text-sm font-semibold text-ink transition hover:bg-white/90">{guest ? "Try it free" : "Start free"}</a>
                </>
              )}
            </div>
          </div>
        </header>

        <div className="mx-auto max-w-5xl px-5 pb-28 pt-16 text-center sm:px-8 sm:pb-36 sm:pt-24">
          <p className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3.5 py-1.5 text-[13px] text-white/75 backdrop-blur">
            <span className="size-1.5 rounded-full bg-[#a8a1e0]" />About Work Office App · Made in Manchester, UK
          </p>
          <h1 className="mx-auto mt-8 max-w-4xl text-[2.9rem] font-semibold leading-[1] tracking-[-0.045em] text-balance sm:text-[4.6rem] lg:text-[5.4rem]">
            The tool I wish I&apos;d had{" "}
            <span className="bg-[linear-gradient(100deg,#e4dfff_5%,#a99bff_50%,#8b7bff_95%)] bg-clip-text pe-2 font-serif font-normal italic tracking-[-0.02em] text-transparent">when I started.</span>
          </h1>
          <p className="mx-auto mt-7 max-w-2xl text-lg leading-relaxed text-white/65 sm:text-xl">
            Hi, I&apos;m Justin Heenan from Manchester. I&apos;ve always been good with computers and design, and I&apos;ve spent years building websites with just about every tool there is. Work Office App is everything I was looking for along the way, finally in one place.
          </p>
          <a href="#story" className="mt-10 inline-flex items-center gap-2 text-[14px] font-medium text-white/60 transition hover:text-white">Read my story<ChevronDown className="size-4" /></a>
        </div>
      </section>

      {/* ------------------------------------------------------------ story */}
      <section id="story" className="relative -mt-16 scroll-mt-6 px-3 sm:px-5">
        <div className="mx-auto grid max-w-6xl gap-10 rounded-[32px] bg-white p-7 shadow-[0_40px_100px_-40px_rgba(17,17,24,.35)] ring-1 ring-black/[.06] sm:p-12 lg:grid-cols-[260px_1fr] lg:gap-16 lg:p-16">
          <aside className="lg:sticky lg:top-10 lg:self-start">
            <div className="flex size-20 items-center justify-center rounded-[24px] bg-[linear-gradient(135deg,#7268cd,#9e97dc)] text-[1.9rem] font-semibold tracking-[-0.04em] text-white shadow-[0_18px_40px_-16px_rgba(114,104,205,.8)]" aria-hidden>JH</div>
            <p className="mt-5 text-xl font-semibold tracking-[-0.02em]">Justin Heenan</p>
            <p className="mt-1 text-[15px] text-ink-3">Founder of Work Office App · Manchester, UK</p>
            <ul className="mt-6 space-y-2.5 text-[14.5px] text-ink-2">
              {["Good with computers and design from a young age", "Building websites since I was a kid", "Self-taught, no university", "Tried just about every tool going"].map((x) => (
                <li key={x} className="flex gap-2.5"><span className="mt-2 size-1.5 shrink-0 rounded-full bg-accent" />{x}</li>
              ))}
            </ul>
            <nav aria-label="Chapters" className="mt-8 hidden border-t border-line pt-6 lg:block">
              <p className="text-[12px] font-semibold uppercase tracking-[0.14em] text-ink-3">In this story</p>
              <ol className="mt-3 space-y-1">
                {CHAPTERS.map((c, i) => (
                  <li key={c.id}>
                    <a href={`#${c.id}`} className="flex items-center gap-3 rounded-lg px-2 py-1.5 text-[14px] text-ink-2 transition hover:bg-soft hover:text-ink">
                      <span className="text-[12px] font-semibold tabular-nums text-accent">0{i + 1}</span>{c.label}
                    </a>
                  </li>
                ))}
              </ol>
            </nav>
          </aside>

          <div className="max-w-2xl">
            <p className={eyebrow}>My story</p>
            <h2 className="mt-3 text-[2rem] font-semibold leading-[1.08] tracking-[-0.035em] sm:text-[2.6rem]">I learned all of this the long way round.</h2>
            <p className="mt-6 text-[19px] leading-[1.7] text-ink">This is the story of how a kid who was good with computers ended up building the website tool he always wanted. It&apos;s a bit longer than most About pages, but I think it explains Work Office App better than any list of features could.</p>

            <h3 id="start" className="mt-14 scroll-mt-10 text-[1.5rem] font-semibold tracking-[-0.025em]"><span className="me-3 text-accent">01</span>Computers and design, from day one.</h3>
            <div className={`mt-5 ${prose}`}>
              <p>I&apos;ve always been good with computers. Some people take to football or music; for me it was a keyboard and a screen. Computers just made sense to me, and I loved finding out what they could do.</p>
              <p>Alongside that, I always had an eye for design. I noticed the details: how a page was laid out, which colours worked together, and why one website felt trustworthy while another didn&apos;t. Websites were where those two things met, so that&apos;s where I ended up.</p>
              <p>I started building websites as a kid, and I&apos;ve never really stopped.</p>
            </div>

            <h3 id="learning" className="mt-14 scroll-mt-10 text-[1.5rem] font-semibold tracking-[-0.025em]"><span className="me-3 text-accent">02</span>Everything I know, I learned by doing.</h3>
            <div className={`mt-5 ${prose}`}>
              <p>I didn&apos;t go to university. There was no course, no lecturer and no certificate at the end of it. I learned the way a lot of people do: by building things, getting them wrong, and trying again until they worked.</p>
              <p>It&apos;s a brilliant way to learn, but it&apos;s a slow one. For every hour I spent actually making something, I&apos;d spend another hunting for answers: reading tutorials, comparing tools, and working out which of ten different ways to do something was the right one.</p>
              <p>Looking back, what I wanted most wasn&apos;t a shortcut. I wanted something that would let me build straight away and explain things as I went, so every website I made taught me a little more than the last.</p>
            </div>

            <h3 id="tools" className="mt-14 scroll-mt-10 text-[1.5rem] font-semibold tracking-[-0.025em]"><span className="me-3 text-accent">03</span>I&apos;ve used just about every tool there is.</h3>
            <div className={`mt-5 ${prose}`}>
              <p>Over the years I&apos;ve tried pretty much everything: website builders, code editors, hosting control panels, domain companies, SEO tools, email marketing platforms, booking systems, and plugins for anything you can think of.</p>
              <p>Plenty of them were good at one thing. Hardly any of them did it all, so getting one website up and running meant juggling a handful of them at once. A different login for each. A different membership for each. A different way of doing things, and a different set of tutorials to learn it.</p>
              <p>And honestly? A lot of them were boring to use. Cluttered screens, endless settings and jargon everywhere. Making a website should be one of the most exciting things you do for your business or your idea. Too often it felt like paperwork.</p>
            </div>

            <figure className="my-12 border-s-[3px] border-accent ps-6">
              <blockquote className="font-serif text-[1.65rem] italic leading-[1.3] tracking-[-0.01em] text-ink sm:text-[1.9rem]">
                &ldquo;Why should making a website mean five logins, four memberships and a weekend of tutorials?&rdquo;
              </blockquote>
              <figcaption className="mt-3 text-[14px] text-ink-3">The question that started Work Office App</figcaption>
            </figure>

            <h3 id="why" className="scroll-mt-10 text-[1.5rem] font-semibold tracking-[-0.025em]"><span className="me-3 text-accent">04</span>So I built the app I wish I&apos;d had.</h3>
            <div className={`mt-5 ${prose}`}>
              <p>Work Office App is the application I would have wanted when I first started making websites. I built it around a simple list of the things I always wished for:</p>
            </div>
            <ul className="mt-6 grid gap-3 sm:grid-cols-2">
              {[
                "Easy to use, so anyone can get started straight away.",
                "Not boring to use, so you actually enjoy coming back.",
                "Straightforward and straight to the point.",
                "One account and one membership, instead of five.",
                "Something that helps you learn along the way.",
                "Tools to run your website afterwards, not just build it.",
              ].map((x) => (
                <li key={x} className="flex gap-3 rounded-2xl bg-soft/70 p-4 text-[15.5px] leading-relaxed text-ink-2">
                  <span className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full bg-accent text-[11px] font-bold text-white">✓</span>{x}
                </li>
              ))}
            </ul>
            <div className={`mt-8 ${prose}`}>
              <p>It&apos;s the tool for the person I was back then, and for anyone in the same position today: someone with an idea, a business or a project, who wants a great website without first becoming an expert in ten different tools.</p>
              <p className="font-semibold text-ink">That&apos;s Work Office App.</p>
            </div>
          </div>
        </div>
      </section>

      {/* ------------------------------------------------------------ the road */}
      <section className="py-24 sm:py-32">
        <div className="mx-auto max-w-6xl px-5 sm:px-8">
          <div className="max-w-2xl">
            <p className={eyebrow}>The road to Work Office App</p>
            <h2 className={h2}>From a kid at a computer to the tool I always wanted.</h2>
          </div>
          <ol className="relative mt-14 grid gap-8 md:grid-cols-5 md:gap-5">
            <div aria-hidden className="absolute start-[22px] top-0 h-full w-px bg-gradient-to-b from-accent/40 to-accent/0 md:start-0 md:top-[22px] md:h-px md:w-full md:bg-gradient-to-r" />
            {ROAD.map((r, i) => (
              <li key={r.title} className="relative flex gap-5 md:block">
                <span className={`relative flex size-11 shrink-0 items-center justify-center rounded-2xl ring-4 ring-white ${i === ROAD.length - 1 ? "bg-accent text-white shadow-[0_12px_30px_-10px_rgba(90,72,224,.8)]" : "bg-accent-soft text-accent"}`}><r.icon className="size-5" /></span>
                <div className="md:mt-5">
                  <h3 className="text-[1.05rem] font-semibold tracking-[-0.015em]">{r.title}</h3>
                  <p className="mt-1.5 text-[14.5px] leading-relaxed text-ink-2">{r.text}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* ------------------------------------------------------------ the problem */}
      <section className="bg-soft/60 py-24 sm:py-32">
        <div className="mx-auto max-w-6xl px-5 sm:px-8">
          <div className="max-w-2xl">
            <p className={eyebrow}>The problem</p>
            <h2 className={h2}>Too many tabs. Too many accounts.</h2>
            <p className="mt-5 text-lg leading-relaxed text-ink-2">Getting a small business online usually means stitching together a pile of separate services, each with its own login, its own bill and its own way of doing things. It&apos;s easy to lose an evening jumping between them, and easy to give up.</p>
          </div>
          <div className="mt-12 grid gap-4 lg:grid-cols-2">
            <div className="rounded-3xl border border-line bg-white p-7 sm:p-9">
              <p className="text-[13px] font-semibold text-ink-3">The usual way</p>
              <div className="mt-5 flex flex-wrap gap-2">
                {BEFORE.map((x) => (
                  <span key={x} className="rounded-full border border-line-2 bg-soft/60 px-3.5 py-1.5 text-[14px] text-ink-2 line-through decoration-ink-3/40">{x}</span>
                ))}
              </div>
              <p className="mt-6 text-[15px] text-ink-3">Separate accounts, separate memberships, separate places to learn.</p>
            </div>
            <div className="relative isolate overflow-hidden rounded-3xl bg-[#100e0b] p-7 text-white sm:p-9">
              <div className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(70%_80%_at_100%_0%,rgba(114,104,205,.45),transparent_70%)]" />
              <p className="text-[13px] font-semibold text-white/60">With Work Office App</p>
              <div className="mt-5 flex items-center gap-3">
                <span className="flex h-12 shrink-0 items-center justify-center rounded-2xl bg-white/10 px-4 ring-1 ring-white/15"><Logo light className="whitespace-nowrap text-[15px]" /></span>
                <p className="text-[1.6rem] font-semibold tracking-[-0.03em]">One account. One place.</p>
              </div>
              <p className="mt-6 max-w-md text-[15px] leading-relaxed text-white/65">{LEARN_ON ? "Design, publish, hosting, enquiries, SEO, email sign-ups, reviews, bookings and lessons, all from the same dashboard." : "Design, publish, hosting, enquiries, SEO, email sign-ups, reviews and bookings, all from the same dashboard."}</p>
            </div>
          </div>
          <div className="mt-4 grid gap-4 md:grid-cols-3">
            {COSTS.map((c) => (
              <div key={c.title} className="rounded-3xl border border-line bg-white p-7">
                <span className="flex size-10 items-center justify-center rounded-xl bg-[#fff1f2] text-[#be123c] dark:bg-[#3b0d18] dark:text-[#fda4af]"><c.icon className="size-5" /></span>
                <h3 className="mt-5 text-[1.1rem] font-semibold tracking-[-0.015em]">{c.title}</h3>
                <p className="mt-1.5 text-[15px] leading-relaxed text-ink-2">{c.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ------------------------------------------------------------ principles */}
      <section className="py-24 sm:py-32">
        <div className="mx-auto max-w-6xl px-5 sm:px-8">
          <div className="max-w-2xl">
            <p className={eyebrow}>What Morgan stands for</p>
            <h2 className={h2}>Six promises I built it around.</h2>
            <p className="mt-5 text-lg leading-relaxed text-ink-2">Every part of Work Office App gets checked against these. If something doesn&apos;t make building or running your website easier, it doesn&apos;t belong.</p>
          </div>
          <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {PRINCIPLES.map((p, i) => (
              <div key={p.title} className="group rounded-3xl border border-line bg-white p-7 transition duration-300 hover:-translate-y-1 hover:shadow-[0_28px_60px_-30px_rgba(17,17,24,.35)]">
                <div className="flex items-center justify-between">
                  <span className="flex size-11 items-center justify-center rounded-2xl bg-accent-soft text-accent transition group-hover:bg-accent group-hover:text-white"><p.icon className="size-5" /></span>
                  <span className="text-[13px] font-semibold tabular-nums text-ink-3/60">0{i + 1}</span>
                </div>
                <h3 className="mt-6 text-[1.2rem] font-semibold tracking-[-0.02em]">{p.title}</h3>
                <p className="mt-2 text-[15px] leading-relaxed text-ink-2">{p.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ------------------------------------------------------------ numbers */}
      <section className="px-3 sm:px-5">
        <div className="relative isolate mx-auto max-w-6xl overflow-hidden rounded-[32px] bg-[#100e0b] px-6 py-14 text-white sm:px-12">
          <div className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(60%_90%_at_0%_0%,rgba(114,104,205,.4),transparent_70%)]" />
          <p className="text-center text-[13px] font-semibold uppercase tracking-[0.16em] text-white/50">Work Office App today</p>
          <dl className={`mt-8 grid grid-cols-2 gap-8 text-center ${LEARN_ON ? "md:grid-cols-4" : ""}`}>
            {[
              [themes, "themes to start from"],
              ...(LEARN_ON ? [[String(COURSES.length), "courses to learn from"], [String(lessons), "lessons inside them"]] : []),
              ["1", "account for all of it"],
            ].map(([n, l]) => (
              <div key={l}>
                <dt className="sr-only">{l}</dt>
                <dd className="font-serif text-[2.8rem] italic leading-none tracking-[-0.02em] text-[#c7c3eb] sm:text-[3.4rem]">{n}</dd>
                <dd className="mt-2 text-[14px] text-white/60">{l}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      {/* ------------------------------------------------------------ how it works */}
      <section className="py-24 sm:py-32">
        <div className="mx-auto max-w-6xl px-5 sm:px-8">
          <div className="max-w-2xl">
            <p className={eyebrow}>How it works</p>
            <h2 className={h2}>From idea to a live website, without leaving Work Office App.</h2>
            <p className="mt-5 text-lg leading-relaxed text-ink-2">This is the journey I always wanted: no hopping between services, no copying details from one place to another. Just one path from start to finish.</p>
          </div>
          <ol className="mt-12 space-y-3">
            {STEPS.map((s, i) => (
              <li key={s.title} className="flex gap-5 rounded-3xl border border-line p-6 sm:items-center sm:p-7">
                <span className="hidden w-10 shrink-0 text-[1.6rem] font-semibold tabular-nums tracking-[-0.04em] text-ink-3/50 sm:block">{i + 1}</span>
                <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-accent-soft text-accent"><s.icon className="size-5" /></span>
                <div>
                  <h3 className="text-[1.15rem] font-semibold tracking-[-0.02em]">{s.title}</h3>
                  <p className="mt-1 max-w-3xl text-[15.5px] leading-relaxed text-ink-2">{s.text}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* ------------------------------------------------------------ learn */}
      {LEARN_ON && <section className="bg-soft/60 py-24 sm:py-32">
        <div className="mx-auto grid max-w-6xl items-center gap-12 px-5 sm:px-8 lg:grid-cols-2">
          <div>
            <p className={eyebrow}>Learn as you go</p>
            <h2 className={h2}>The slowest part for me is built right in.</h2>
            <div className={`mt-6 ${prose}`}>
              <p>Learning on my own took years, mostly spent searching for answers in different places. I didn&apos;t want anyone using Work Office App to have to do the same.</p>
              <p>So the lessons live inside Work Office App, next to the thing you&apos;re building. You can follow along at your own pace, from your very first website to getting found on Google and growing your business.</p>
            </div>
          </div>
          <ul className="space-y-3">
            {[
              { icon: BookOpen, title: `${COURSES.length} courses, ${lessons} lessons`, text: "Grouped into Beginner, Next steps and Grow your business, so you always know where to go next." },
              { icon: MessageCircle, title: "One friendly chat at a time", text: "Each lesson is a short, friendly conversation with real screenshots of Work Office App, not a wall of text." },
              { icon: ShieldCheck, title: "A site check in the editor", text: "It looks over your website before you publish, points out anything worth improving and helps you fix it." },
            ].map((x) => (
              <li key={x.title} className="flex gap-4 rounded-3xl border border-line bg-white p-6">
                <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-accent-soft text-accent"><x.icon className="size-5" /></span>
                <div>
                  <h3 className="text-[1.05rem] font-semibold tracking-[-0.015em]">{x.title}</h3>
                  <p className="mt-1 text-[15px] leading-relaxed text-ink-2">{x.text}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </section>}

      {/* ------------------------------------------------------------ run it */}
      <section className="py-24 sm:py-32">
        <div className="mx-auto max-w-6xl px-5 sm:px-8">
          <div className="max-w-2xl">
            <p className={eyebrow}>Run it, not just build it</p>
            <h2 className={h2}>Everything you need after launch day.</h2>
            <p className="mt-5 text-lg leading-relaxed text-ink-2">Most of my time with websites was never spent building them. It was spent looking after them: getting found, answering customers, collecting reviews and keeping in touch. So that&apos;s all in Work Office App too.</p>
          </div>
          <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {[...APPS.map((a) => ({ icon: APP_ICONS[a.id] ?? Sparkles, name: a.name, tagline: a.tagline })), ...EXTRA_TOOLS].map((t) => (
              <div key={t.name} className="rounded-3xl border border-line p-6">
                <span className="flex size-10 items-center justify-center rounded-xl bg-accent-soft text-accent"><t.icon className="size-5" /></span>
                <h3 className="mt-5 text-[1.05rem] font-semibold tracking-[-0.015em]">{t.name}</h3>
                <p className="mt-1.5 text-[14.5px] leading-relaxed text-ink-2">{t.tagline}</p>
              </div>
            ))}
          </div>
          <div className="mt-4 flex flex-col gap-4 rounded-3xl border-2 border-dashed border-line-2 p-6 sm:flex-row sm:items-center">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-soft text-ink-3"><Megaphone className="size-5" /></span>
            <div className="flex-1">
              <h3 className="text-[1.05rem] font-semibold tracking-[-0.015em]">Ads</h3>
              <p className="mt-1 text-[14.5px] leading-relaxed text-ink-2">Promoting your business from the same place is next on the list. It isn&apos;t built yet, and I&apos;ll only add it when it&apos;s as easy as everything else.</p>
            </div>
            <span className="self-start rounded-full bg-soft px-3 py-1 text-[12.5px] font-semibold text-ink-3 sm:self-center">Coming next</span>
          </div>
        </div>
      </section>

      {/* ------------------------------------------------------------ who it's for */}
      <section className="bg-soft/60 py-24 sm:py-32">
        <div className="mx-auto max-w-6xl px-5 sm:px-8">
          <div className="max-w-2xl">
            <p className={eyebrow}>Who it&apos;s for</p>
            <h2 className={h2}>For the person I was when I started.</h2>
            <p className="mt-5 text-lg leading-relaxed text-ink-2">Someone with an idea, a business or a side project, who wants a great website without first becoming an expert in ten different tools. And if you do want to learn how it all works, Work Office App will teach you along the way.</p>
          </div>
          <ul className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {AUDIENCES.map((a) => (
              <li key={a.title} className="rounded-3xl border border-line bg-white p-6">
                <span className="flex size-6 items-center justify-center rounded-full bg-accent text-[12px] font-bold text-white">✓</span>
                <h3 className="mt-4 text-[1.05rem] font-semibold tracking-[-0.015em]">{a.title}</h3>
                <p className="mt-1.5 text-[15px] leading-relaxed text-ink-2">{a.text}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* ------------------------------------------------------------ faq */}
      <section className="py-24 sm:py-32">
        <div className="mx-auto grid max-w-6xl gap-12 px-5 sm:px-8 lg:grid-cols-[1fr_1.4fr]">
          <div>
            <p className={eyebrow}>Questions</p>
            <h2 className={h2}>A few things people ask.</h2>
            <p className="mt-5 text-lg leading-relaxed text-ink-2">Straight answers, the same way Work Office App is meant to work.</p>
          </div>
          <div className="divide-y divide-line border-y border-line">
            {FAQS.map((f) => (
              <details key={f.q} className="group py-5">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-[17px] font-semibold tracking-[-0.01em] [&::-webkit-details-marker]:hidden">
                  {f.q}
                  <ChevronDown className="size-5 shrink-0 text-ink-3 transition group-open:rotate-180" />
                </summary>
                <p className="mt-3 max-w-2xl text-[16px] leading-relaxed text-ink-2">{f.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* ------------------------------------------------------------ a note from me */}
      <section className="px-3 pb-3 sm:px-5 sm:pb-5">
        <div className="relative isolate overflow-hidden rounded-[32px] bg-[#100e0b] px-6 py-20 text-white sm:py-28">
          <div className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(50%_60%_at_50%_100%,rgba(114,104,205,.5),transparent_70%)]" />
          <div className="mx-auto max-w-2xl">
            <p className="text-center text-[13px] font-semibold uppercase tracking-[0.16em] text-white/50">A note from me</p>
            <div className="mt-8 space-y-5 text-[17px] leading-[1.8] text-white/75">
              <p>If you&apos;ve read this far, thank you.</p>
              <p>Work Office App started with a simple frustration: making a website was harder, slower and more scattered than it ever needed to be. I learned that the long way round, so you don&apos;t have to.</p>
              <p>Whether it&apos;s your first website or your fiftieth, I hope Work Office App makes it feel easy, and maybe even a bit of fun. And if you find something that could be better, I want to hear about it.</p>
            </div>
            <p className="mt-10 text-center font-serif text-[1.7rem] italic leading-[1.35] text-white/90 sm:text-[2.1rem]">
              &ldquo;I hope Work Office App makes building your website as easy and enjoyable as I always wanted it to be.&rdquo;
            </p>
            <p className="mt-6 text-center text-[15px] font-semibold">Justin Heenan</p>
            <p className="text-center text-[14px] text-white/50">Founder, Work Office App · Manchester, UK</p>
            <div className="mt-10 flex flex-wrap justify-center gap-3">
              <a href={startHref} className="inline-flex h-12 items-center gap-2 rounded-full bg-white px-6 text-[15px] font-semibold text-ink transition hover:bg-white/90">Start building <ArrowRight className="size-4" /></a>
              <Link href="/#examples" className="inline-flex h-12 items-center rounded-full border border-white/20 px-6 text-[15px] font-semibold text-white/85 transition hover:bg-white/10 hover:text-white">See examples</Link>
            </div>
          </div>
        </div>
      </section>

      <footer className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-4 px-5 py-10 text-sm text-ink-3 sm:flex-row sm:items-center sm:px-8">
        <div className="flex items-center gap-4"><Logo className="text-[17px]" /><span>© {new Date().getFullYear()} Work Office App. All rights reserved.</span></div>
        <div className="flex items-center gap-5"><Link href="/" className="hover:text-ink">Home</Link><Link href="/#pricing" className="hover:text-ink">Pricing</Link><a href={appHref("/login")} className="hover:text-ink">Log in</a></div>
      </footer>
    </div>
  );
}
