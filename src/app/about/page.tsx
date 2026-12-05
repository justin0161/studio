import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, BookOpen, Compass, Layers, Smile, Sparkles, TrendingUp } from "lucide-react";
import { guestAccess } from "@/lib/config";
import { createClient } from "@/lib/supabase/server";
import { Logo } from "@/components/ui";
import { LanguageButton } from "@/i18n/LanguagePicker";

export const metadata: Metadata = {
  title: "About Caspa",
  description: "Why Justin Heenan, a self-taught web developer from Manchester, built Caspa: the easy, all-in-one website builder he wished he'd had when he started.",
};

const PRINCIPLES = [
  { icon: Smile, title: "Easy to use", text: "If you can describe your business, you can build your website. No jargon, no blank page, no manual to read first." },
  { icon: Sparkles, title: "Never boring", text: "Making something should feel good. Caspa is quick, visual and a bit of fun, so you actually want to come back to it." },
  { icon: Compass, title: "Straight to the point", text: "No endless menus or settings you'll never touch. What you need is where you'd expect it, and nothing else gets in the way." },
  { icon: Layers, title: "Everything in one place", text: "Your website, enquiries, SEO, emails and more, under one account and one membership. No more jumping from site to site." },
  { icon: BookOpen, title: "Learn as you go", text: "Built-in lessons and a friendly helper explain things as you work, so you don't just finish a website, you get better at this." },
  { icon: TrendingUp, title: "Look after it afterwards", text: "A website isn't finished on launch day. Caspa helps you run it, with SEO, email sign-ups, reviews, bookings and enquiries, and ads next on the list." },
];

const BEFORE = ["A website builder", "A domain company", "Hosting", "An SEO tool", "An email platform", "A booking system", "Tutorials somewhere else"];

export default async function AboutPage() {
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  const guest = guestAccess();
  const startHref = auth.user || guest ? "/app/create" : "/signup";

  return (
    <div className="min-h-dvh bg-white text-ink">
      {/* ------------------------------------------------------------ hero */}
      <section className="relative isolate overflow-hidden bg-[#100e0b] text-white">
        <div className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(60%_50%_at_50%_0%,rgba(106,92,255,.42),transparent_70%),radial-gradient(40%_40%_at_10%_40%,rgba(192,132,252,.16),transparent_70%)]" />
        <div className="pointer-events-none absolute inset-0 -z-10 opacity-[.16] [background-image:linear-gradient(rgba(255,255,255,.07)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,.07)_1px,transparent_1px)] [background-size:64px_64px] [mask-image:radial-gradient(70%_60%_at_50%_20%,black,transparent)]" />

        <header className="relative z-20">
          <div className="mx-auto flex h-[72px] max-w-7xl items-center justify-between px-5 sm:px-8">
            <Link href="/"><Logo light className="text-[19px]" /></Link>
            <nav className="hidden items-center gap-1 text-[14.5px] text-white/70 md:flex">
              {[["Examples", "/#examples"], ["Features", "/#features"], ["Pricing", "/#pricing"]].map(([l, h]) => (
                <Link key={h} href={h} className="rounded-full px-4 py-2 transition hover:bg-white/10 hover:text-white">{l}</Link>
              ))}
              <Link href="/about" aria-current="page" className="rounded-full bg-white/10 px-4 py-2 text-white">About</Link>
            </nav>
            <div className="flex items-center gap-2">
              <LanguageButton dark className="h-10 rounded-full px-3" />
              {auth.user ? (
                <Link href="/app" className="inline-flex h-10 items-center rounded-full bg-white px-5 text-sm font-semibold text-ink transition hover:bg-white/90">Dashboard</Link>
              ) : (
                <>
                  <Link href="/login" className="hidden h-10 items-center rounded-full px-4 text-sm font-medium text-white/80 hover:text-white sm:inline-flex">Log in</Link>
                  <Link href={startHref} className="inline-flex h-10 items-center rounded-full bg-white px-5 text-sm font-semibold text-ink transition hover:bg-white/90">{guest ? "Try it free" : "Start free"}</Link>
                </>
              )}
            </div>
          </div>
        </header>

        <div className="mx-auto max-w-5xl px-5 pb-28 pt-16 text-center sm:px-8 sm:pb-36 sm:pt-24">
          <p className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3.5 py-1.5 text-[13px] text-white/75 backdrop-blur">
            <span className="size-1.5 rounded-full bg-[#a99bff]" />About Caspa · Made in Manchester, UK
          </p>
          <h1 className="mx-auto mt-8 max-w-4xl text-[2.9rem] font-semibold leading-[1] tracking-[-0.045em] text-balance sm:text-[4.6rem] lg:text-[5.4rem]">
            The tool I wish I&apos;d had{" "}
            <span className="bg-[linear-gradient(100deg,#e4dfff_5%,#a99bff_50%,#8b7bff_95%)] bg-clip-text pe-2 font-serif font-normal italic tracking-[-0.02em] text-transparent">when I started.</span>
          </h1>
          <p className="mx-auto mt-7 max-w-2xl text-lg leading-relaxed text-white/65 sm:text-xl">
            Hi, I&apos;m Justin Heenan. I build for the web from Manchester, and Caspa is everything I spent years looking for, finally in one place.
          </p>
        </div>
      </section>

      {/* ------------------------------------------------------------ story */}
      <section className="relative -mt-16 px-3 sm:px-5">
        <div className="mx-auto grid max-w-6xl gap-10 rounded-[32px] bg-white p-7 shadow-[0_40px_100px_-40px_rgba(17,17,24,.35)] ring-1 ring-black/[.06] sm:p-12 lg:grid-cols-[280px_1fr] lg:gap-16 lg:p-16">
          <aside className="lg:sticky lg:top-10 lg:self-start">
            <div className="flex size-20 items-center justify-center rounded-[24px] bg-[linear-gradient(135deg,#6a5cff,#c084fc)] text-[1.9rem] font-semibold tracking-[-0.04em] text-white shadow-[0_18px_40px_-16px_rgba(106,92,255,.8)]" aria-hidden>JH</div>
            <p className="mt-5 text-xl font-semibold tracking-[-0.02em]">Justin Heenan</p>
            <p className="mt-1 text-[15px] text-ink-3">Founder of Caspa · Manchester, UK</p>
            <ul className="mt-6 space-y-2.5 text-[14.5px] text-ink-2">
              {["Building websites since I was a kid", "Self-taught, no university", "Tried just about every tool going"].map((x) => (
                <li key={x} className="flex gap-2.5"><span className="mt-2 size-1.5 shrink-0 rounded-full bg-accent" />{x}</li>
              ))}
            </ul>
          </aside>

          <div className="max-w-2xl">
            <p className="text-[12px] font-semibold uppercase tracking-[0.16em] text-accent">My story</p>
            <h2 className="mt-3 text-[2rem] font-semibold leading-[1.08] tracking-[-0.035em] sm:text-[2.6rem]">I learned all of this the long way round.</h2>
            <div className="mt-7 space-y-5 text-[17px] leading-[1.75] text-ink-2">
              <p>I&apos;ve been messing about with computers for as long as I can remember: taking things apart, breaking them, and working out how to put them back together. Websites came next, and I&apos;ve been building them ever since.</p>
              <p>I didn&apos;t go to university. Everything I know, I learned by doing. Building things, getting them wrong, and trying again until they worked. Along the way I&apos;ve used pretty much every tool there is: website builders, code editors, hosting panels, SEO tools, email platforms and plugins for everything.</p>
              <p>Most of them were good at one thing. Hardly any of them did it all, and even fewer were actually enjoyable to use.</p>
            </div>
            <figure className="my-10 border-s-[3px] border-accent ps-6">
              <blockquote className="font-serif text-[1.65rem] italic leading-[1.3] tracking-[-0.01em] text-ink sm:text-[1.9rem]">
                &ldquo;Why should making a website mean five logins, four memberships and a weekend of tutorials?&rdquo;
              </blockquote>
              <figcaption className="mt-3 text-[14px] text-ink-3">The question that started Caspa</figcaption>
            </figure>
            <div className="space-y-5 text-[17px] leading-[1.75] text-ink-2">
              <p>So I built the app I would have wanted when I made my first website. Something easy to use, not boring to use, straightforward and straight to the point. One place to make your website, run it and keep learning, without signing up to a different service for every job.</p>
              <p>That&apos;s Caspa.</p>
            </div>
          </div>
        </div>
      </section>

      {/* ------------------------------------------------------------ before / after */}
      <section className="py-24 sm:py-32">
        <div className="mx-auto max-w-6xl px-5 sm:px-8">
          <div className="max-w-2xl">
            <p className="text-[12px] font-semibold uppercase tracking-[0.16em] text-accent">The problem</p>
            <h2 className="mt-3 text-[2.2rem] font-semibold leading-[1.05] tracking-[-0.04em] sm:text-[3rem]">Too many tabs. Too many accounts.</h2>
            <p className="mt-5 text-lg leading-relaxed text-ink-2">Getting a small business online usually means stitching together a pile of separate services, each with its own login, its own bill and its own way of doing things. It&apos;s easy to lose an evening jumping between them, and easy to give up.</p>
          </div>
          <div className="mt-12 grid gap-4 lg:grid-cols-2">
            <div className="rounded-3xl border border-line bg-soft/60 p-7 sm:p-9">
              <p className="text-[13px] font-semibold text-ink-3">The usual way</p>
              <div className="mt-5 flex flex-wrap gap-2">
                {BEFORE.map((x) => (
                  <span key={x} className="rounded-full border border-line-2 bg-white px-3.5 py-1.5 text-[14px] text-ink-2 line-through decoration-ink-3/40">{x}</span>
                ))}
              </div>
              <p className="mt-6 text-[15px] text-ink-3">Separate accounts, separate memberships, separate places to learn.</p>
            </div>
            <div className="relative isolate overflow-hidden rounded-3xl bg-[#100e0b] p-7 text-white sm:p-9">
              <div className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(70%_80%_at_100%_0%,rgba(106,92,255,.45),transparent_70%)]" />
              <p className="text-[13px] font-semibold text-white/60">With Caspa</p>
              <div className="mt-5 flex items-center gap-3">
                <span className="flex h-12 shrink-0 items-center justify-center rounded-2xl bg-white/10 px-4 ring-1 ring-white/15"><Logo light className="whitespace-nowrap text-[15px]" /></span>
                <p className="text-[1.6rem] font-semibold tracking-[-0.03em]">One account. One place.</p>
              </div>
              <p className="mt-6 max-w-md text-[15px] leading-relaxed text-white/65">Design, publish, hosting, enquiries, SEO, email sign-ups, reviews, bookings and lessons, all from the same dashboard.</p>
            </div>
          </div>
        </div>
      </section>

      {/* ------------------------------------------------------------ principles */}
      <section className="bg-soft/60 py-24 sm:py-32">
        <div className="mx-auto max-w-6xl px-5 sm:px-8">
          <div className="max-w-2xl">
            <p className="text-[12px] font-semibold uppercase tracking-[0.16em] text-accent">What Caspa stands for</p>
            <h2 className="mt-3 text-[2.2rem] font-semibold leading-[1.05] tracking-[-0.04em] sm:text-[3rem]">Six promises I built it around.</h2>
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

      {/* ------------------------------------------------------------ who it's for */}
      <section className="py-24 sm:py-32">
        <div className="mx-auto grid max-w-6xl items-center gap-12 px-5 sm:px-8 lg:grid-cols-[1.1fr_1fr]">
          <div>
            <p className="text-[12px] font-semibold uppercase tracking-[0.16em] text-accent">Who it&apos;s for</p>
            <h2 className="mt-3 text-[2.2rem] font-semibold leading-[1.05] tracking-[-0.04em] sm:text-[3rem]">For the person I was when I started.</h2>
            <p className="mt-5 text-lg leading-relaxed text-ink-2">Someone with an idea, a business or a side project, who wants a great website without first becoming an expert in ten different tools. And if you do want to learn how it all works, Caspa will teach you along the way.</p>
          </div>
          <div className="rounded-3xl border border-line p-7 sm:p-9">
            <ul className="space-y-5">
              {[
                ["Small business owners", "who want to look professional online and get enquiries, without the hassle."],
                ["Beginners", "making their first website, who'd like to understand what they're doing as they go."],
                ["Freelancers and makers", "who build sites for others and want everything in one dashboard."],
              ].map(([who, what]) => (
                <li key={who} className="flex gap-4">
                  <span className="mt-1 flex size-6 shrink-0 items-center justify-center rounded-full bg-accent text-[12px] font-bold text-white">✓</span>
                  <p className="text-[16px] leading-relaxed text-ink-2"><span className="font-semibold text-ink">{who}</span> {what}</p>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* ------------------------------------------------------------ sign-off */}
      <section className="px-3 pb-3 sm:px-5 sm:pb-5">
        <div className="relative isolate overflow-hidden rounded-[32px] bg-[#100e0b] px-6 py-20 text-white sm:py-28">
          <div className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(50%_60%_at_50%_100%,rgba(106,92,255,.5),transparent_70%)]" />
          <div className="mx-auto max-w-3xl text-center">
            <p className="font-serif text-[1.7rem] italic leading-[1.35] text-white/85 sm:text-[2.1rem]">
              &ldquo;Thanks for being here. I hope Caspa makes building your website as easy and enjoyable as I always wanted it to be.&rdquo;
            </p>
            <p className="mt-6 text-[15px] font-semibold">Justin Heenan</p>
            <p className="text-[14px] text-white/50">Founder, Caspa · Manchester, UK</p>
            <div className="mt-10 flex flex-wrap justify-center gap-3">
              <Link href={startHref} className="inline-flex h-12 items-center gap-2 rounded-full bg-white px-6 text-[15px] font-semibold text-ink transition hover:bg-white/90">Start building <ArrowRight className="size-4" /></Link>
              <Link href="/#examples" className="inline-flex h-12 items-center rounded-full border border-white/20 px-6 text-[15px] font-semibold text-white/85 transition hover:bg-white/10 hover:text-white">See examples</Link>
            </div>
          </div>
        </div>
      </section>

      <footer className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-4 px-5 py-10 text-sm text-ink-3 sm:flex-row sm:items-center sm:px-8">
        <div className="flex items-center gap-4"><Logo className="text-[17px]" /><span>© {new Date().getFullYear()} Caspa Studio. All rights reserved.</span></div>
        <div className="flex items-center gap-5"><Link href="/" className="hover:text-ink">Home</Link><Link href="/#pricing" className="hover:text-ink">Pricing</Link><Link href="/login" className="hover:text-ink">Log in</Link></div>
      </footer>
    </div>
  );
}
