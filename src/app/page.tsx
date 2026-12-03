import Link from "next/link";
import { guestAccess } from "@/lib/config";
import { ArrowRight, Globe, ImageIcon, LayoutTemplate, MessageSquareText, MousePointerClick, Rocket, Sparkles, BarChart3, Inbox, Users } from "lucide-react";
import { ButtonLink, Logo } from "@/components/ui";
import { SiteRenderer } from "@/components/site/SiteRenderer";
import { Thumbnail } from "@/components/site/Thumbnail";
import { generateDemoSite } from "@/lib/site/demo-generator";
import { createClient } from "@/lib/supabase/server";
import { gbp } from "@/lib/utils";

const EXAMPLES = [
  "Create a premium website for a luxury landscaping company called \"Evergreen & Stone\" in London. Use dark green and cream colours with elegant typography.",
  "A friendly website for \"Bean There\", a coffee shop in Bristol with a menu, about page and contact page.",
  "A bold, modern website for \"Forge Fitness\", a personal training gym in Leeds with pricing.",
];

export default async function Home() {
  const supabase = await createClient();
  const [{ data: plans }, { data: auth }] = await Promise.all([
    supabase.from("plans").select("id,name,price_pennies,features,sort").eq("active", true).order("sort"),
    supabase.auth.getUser(),
  ]);
  const guest = guestAccess();
  const samples = EXAMPLES.map((prompt) => generateDemoSite({ prompt }));

  return (
    <div className="min-h-dvh bg-white">
      <header className="sticky top-0 z-40 border-b border-line/70 bg-white/80 backdrop-blur-lg">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Link href="/"><Logo className="text-lg" /></Link>
          <nav className="hidden items-center gap-8 text-sm text-ink-2 md:flex">
            <a href="#how" className="hover:text-ink">How it works</a>
            <a href="#features" className="hover:text-ink">Features</a>
            <a href="#pricing" className="hover:text-ink">Pricing</a>
          </nav>
          <div className="flex items-center gap-2">
            {auth.user ? (
              <ButtonLink href="/app" size="sm">Dashboard</ButtonLink>
            ) : (
              <>
                <ButtonLink href="/login" variant="ghost" size="sm">Log in</ButtonLink>
                <ButtonLink href={guest ? "/app" : "/signup"} size="sm">{guest ? "Try it now" : "Start free"}</ButtonLink>
              </>
            )}
          </div>
        </div>
      </header>

      <section className="relative overflow-hidden">
        <div className="absolute inset-0 -z-10 bg-[radial-gradient(70%_60%_at_50%_0%,#ece9ff_0%,#ffffff_70%)]" />
        <div className="absolute inset-x-0 top-0 -z-10 h-[520px] bg-[linear-gradient(to_right,rgba(79,63,240,.05)_1px,transparent_1px),linear-gradient(to_bottom,rgba(79,63,240,.05)_1px,transparent_1px)] bg-[size:48px_48px] [mask-image:linear-gradient(to_bottom,black,transparent)]" />
        <div className="mx-auto max-w-6xl px-4 pb-16 pt-16 text-center sm:px-6 sm:pt-24">
          <span className="inline-flex items-center gap-2 rounded-full border border-accent/15 bg-white px-3 py-1 text-[13px] font-medium text-accent shadow-sm">
            <Sparkles className="size-3.5" /> AI-first website platform
          </span>
          <h1 className="mx-auto mt-6 max-w-4xl text-[2.6rem] font-semibold leading-[1.04] tracking-[-0.035em] text-balance sm:text-7xl">
            Beautiful websites, <span className="text-accent">made by AI</span>, managed in one place.
          </h1>
          <p className="mx-auto mt-6 max-w-2xl text-lg text-ink-2 text-pretty">
            Describe your business, paste your old website or upload a screenshot. Studio designs a complete site you can edit visually, refine by chatting, and publish in one click.
          </p>
          <div className="mt-9 flex flex-col justify-center gap-3 sm:flex-row">
            <ButtonLink href={guest ? "/app/create" : "/signup"} size="lg">Build my website free <ArrowRight className="size-4" /></ButtonLink>
            <ButtonLink href="#how" size="lg" variant="secondary">See how it works</ButtonLink>
          </div>
          <p className="mt-4 text-[13px] text-ink-3">Free plan · No card required · Live in minutes</p>
        </div>

        <div className="mx-auto max-w-6xl px-4 pb-24 sm:px-6">
          <div className="grid gap-5 md:grid-cols-3">
            {samples.map((doc, i) => (
              <div key={i} className={`overflow-hidden rounded-2xl border border-line bg-white shadow-[0_20px_50px_-20px_rgba(30,20,90,.25)] ${i === 1 ? "md:-translate-y-6" : ""}`}>
                <div className="flex items-center gap-1.5 border-b border-line bg-soft px-3 py-2">
                  <span className="size-2 rounded-full bg-[#ff5f57]" /><span className="size-2 rounded-full bg-[#febc2e]" /><span className="size-2 rounded-full bg-[#28c840]" />
                  <span className="ml-2 truncate rounded-md bg-white px-2 py-0.5 text-[11px] text-ink-3">{doc.brand.name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}.studio.site</span>
                </div>
                <Thumbnail aspect={1.25}>
                  <SiteRenderer doc={doc} page={doc.pages[0]} basePath="#" mode="thumb" />
                </Thumbnail>
                <p className="border-t border-line px-4 py-3 text-left text-[12.5px] leading-snug text-ink-3"><span className="font-medium text-ink-2">Prompt:</span> {EXAMPLES[i].replace(/"/g, "")}</p>
              </div>
            ))}
          </div>
          <p className="mt-6 text-center text-xs text-ink-3">These previews were generated live by Studio&apos;s built-in designer from the prompts shown.</p>
        </div>
      </section>

      <section id="how" className="border-y border-line bg-bg py-24">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <p className="text-sm font-semibold text-accent">Three ways to start</p>
          <h2 className="mt-2 max-w-2xl text-4xl font-semibold tracking-tight text-balance">From idea to a live website, however you like to work.</h2>
          <div className="mt-12 grid gap-5 md:grid-cols-3">
            {[
              { icon: MessageSquareText, title: "Describe it", text: "Tell Studio about your business, style and pages. It writes the copy, picks the colours and builds every page." },
              { icon: Globe, title: "Redesign your site", text: "Paste your current website address. Studio keeps your real business details and gives you a modern redesign." },
              { icon: ImageIcon, title: "Start from a screenshot", text: "Upload a design you love. Studio takes its colours and mood and creates an original site inspired by it." },
            ].map((c) => (
              <div key={c.title} className="rounded-2xl border border-line bg-white p-7">
                <div className="flex size-11 items-center justify-center rounded-xl bg-accent-soft text-accent"><c.icon className="size-5" /></div>
                <h3 className="mt-5 text-lg font-semibold">{c.title}</h3>
                <p className="mt-2 text-ink-2">{c.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="features" className="py-24">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="grid gap-12 lg:grid-cols-[1fr_1.3fr] lg:items-center">
            <div>
              <p className="text-sm font-semibold text-accent">Everything in one dashboard</p>
              <h2 className="mt-2 text-4xl font-semibold tracking-tight text-balance">Build, edit, publish and grow.</h2>
              <p className="mt-4 text-lg text-ink-2">One account for all your websites, with the tools you need to keep them working for your business.</p>
              <ButtonLink href={guest ? "/app/create" : "/signup"} className="mt-8">Get started free <ArrowRight className="size-4" /></ButtonLink>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              {[
                { icon: MousePointerClick, title: "Visual editor", text: "Click any section to edit text, images, colours and layout. Drag to reorder." },
                { icon: Sparkles, title: "Chat with AI", text: "\"Make it more premium\" or \"add a pricing section\". Preview before you apply." },
                { icon: Rocket, title: "One-click publishing", text: "Every site gets a free live address, with custom domains on paid plans." },
                { icon: Inbox, title: "Enquiries inbox", text: "Contact forms deliver leads straight to your dashboard." },
                { icon: BarChart3, title: "Built-in analytics", text: "Cookie-free visitor stats, top pages and traffic sources." },
                { icon: Users, title: "Teams & workspaces", text: "Invite your team or clients with roles and permissions." },
                { icon: LayoutTemplate, title: "Templates", text: "Start from designs for dozens of business types." },
                { icon: Globe, title: "Version history", text: "Every save is versioned. Restore any earlier version instantly." },
              ].map((f) => (
                <div key={f.title} className="rounded-2xl border border-line p-5">
                  <f.icon className="size-5 text-accent" />
                  <p className="mt-3 font-semibold">{f.title}</p>
                  <p className="mt-1 text-sm text-ink-2">{f.text}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section id="pricing" className="border-t border-line bg-bg py-24">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="text-center">
            <p className="text-sm font-semibold text-accent">Pricing</p>
            <h2 className="mt-2 text-4xl font-semibold tracking-tight">Start free. Upgrade as you grow.</h2>
          </div>
          <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            {(plans ?? []).map((p) => (
              <div key={p.id} className={`flex flex-col rounded-2xl border bg-white p-6 ${p.id === "pro" ? "border-accent shadow-[0_10px_40px_-12px_rgba(79,63,240,.35)]" : "border-line"}`}>
                <div className="flex items-center justify-between">
                  <p className="font-semibold">{p.name}</p>
                  {p.id === "pro" && <span className="rounded-full bg-accent px-2 py-0.5 text-[11px] font-medium text-white">Popular</span>}
                </div>
                <p className="mt-4 text-3xl font-semibold tracking-tight">{p.price_pennies ? gbp(p.price_pennies) : "Free"}<span className="text-sm font-normal text-ink-3">{p.price_pennies ? "/mo" : ""}</span></p>
                <ul className="mt-5 flex-1 space-y-2 text-sm text-ink-2">
                  {(p.features as string[]).map((f) => <li key={f} className="flex gap-2"><span className="text-accent">✓</span>{f}</li>)}
                </ul>
                <ButtonLink href="/signup" variant={p.id === "pro" ? "primary" : "secondary"} className="mt-6 w-full">{p.price_pennies ? "Choose " + p.name : "Start free"}</ButtonLink>
              </div>
            ))}
          </div>
        </div>
      </section>

      <footer className="border-t border-line py-10">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-4 text-sm text-ink-3 sm:flex-row sm:px-6">
          <Logo />
          <p>© {new Date().getFullYear()} Studio. All rights reserved.</p>
        </div>
      </footer>
    </div>
  );
}
