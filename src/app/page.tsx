import Link from "next/link";
import {
  ArrowRight, ArrowUpRight, BarChart3, Check, Globe, History, ImageIcon, Inbox, LayoutTemplate, MessageSquareText,
  MousePointerClick, Rocket, ShieldCheck, Sparkles, Users, Wand2,
} from "lucide-react";
import { guestAccess } from "@/lib/config";
import { SiteRenderer } from "@/components/site/SiteRenderer";
import { Thumbnail } from "@/components/site/Thumbnail";
import { generateDemoSite } from "@/lib/site/demo-generator";
import { applyDemoEdit } from "@/lib/site/demo-editor";
import { createClient } from "@/lib/supabase/server";
import { gbp } from "@/lib/utils";
import { Logo } from "@/components/ui";

// Every preview on this page is rendered live by Caspa Studio's own generator, so what
// visitors see is exactly what the product makes.
const HERO_PROMPT = "A modern estate agency called Northside Homes in Manchester, with services and contact pages";
const SHOWCASE = [
  { label: "Restaurant", prompt: "An Italian restaurant called Nonna in Bristol with a menu page" },
  { label: "Landscaping", prompt: "A premium landscaping company called Evergreen & Stone in London, dark green, elegant" },
  { label: "Fitness", prompt: "A bold gym called Forge Fitness in Leeds with pricing" },
  { label: "Salon & spa", prompt: "A calm day spa called Still Water in Bath" },
  { label: "Weddings", prompt: "A wedding planner called Ever After Events in York" },
  { label: "SaaS", prompt: "A modern SaaS analytics startup called Lumen" },
];
const SUGGESTIONS = ["A dog groomer in Leeds", "An Italian restaurant in Bristol", "A family law firm in Manchester", "A personal trainer in London"];

function PromptBox({ big }: { big?: boolean }) {
  return (
    <form action="/app/create" method="get" className={`group relative flex w-full items-center gap-2 rounded-2xl bg-white p-2 shadow-[0_0_0_1px_rgba(255,255,255,.1),0_30px_80px_-20px_rgba(91,76,255,.6)] ${big ? "max-w-2xl" : "max-w-xl"}`}>
      <Sparkles className="ml-3 size-5 shrink-0 text-accent" />
      <label htmlFor={big ? "hero-prompt" : "cta-prompt"} className="sr-only">Describe your business</label>
      <input
        id={big ? "hero-prompt" : "cta-prompt"} name="prompt" required minLength={8} maxLength={4000} autoComplete="off"
        placeholder="Describe your business, e.g. a bakery in Brighton…"
        className="min-w-0 flex-1 bg-transparent py-3 text-[16px] text-ink outline-none placeholder:text-ink-3"
      />
      <button className="inline-flex h-12 shrink-0 items-center gap-2 rounded-xl bg-ink px-5 text-[15px] font-semibold text-white transition hover:bg-accent">
        <span className="hidden sm:inline">Build my site</span><ArrowRight className="size-4" />
      </button>
    </form>
  );
}

function BrowserFrame({ url, children, dark }: { url: string; children: React.ReactNode; dark?: boolean }) {
  return (
    <div className={`overflow-hidden rounded-[14px] ${dark ? "bg-[#2a2620] ring-1 ring-white/10" : "bg-white ring-1 ring-black/[.06]"} shadow-[0_40px_100px_-30px_rgba(0,0,0,.55)]`}>
      <div className={`flex items-center gap-1.5 px-3.5 py-2.5 ${dark ? "border-b border-white/10" : "border-b border-black/5 bg-soft"}`}>
        <span className="size-2.5 rounded-full bg-[#ff5f57]" /><span className="size-2.5 rounded-full bg-[#febc2e]" /><span className="size-2.5 rounded-full bg-[#28c840]" />
        <span className={`ml-3 flex-1 truncate rounded-md px-2.5 py-1 text-center text-[11px] ${dark ? "bg-white/5 text-white/50" : "bg-white text-ink-3"}`}>{url}</span>
      </div>
      {children}
    </div>
  );
}

export default async function Home() {
  const supabase = await createClient();
  const [{ data: plans }, { data: auth }] = await Promise.all([
    supabase.from("plans").select("id,name,price_pennies,features,sort").eq("active", true).order("sort"),
    supabase.auth.getUser(),
  ]);
  const guest = guestAccess();
  const startHref = auth.user || guest ? "/app/create" : "/signup";

  const hero = generateDemoSite({ prompt: HERO_PROMPT });
  const edit = applyDemoEdit(hero, "make it more premium", hero.pages[0].id);
  const showcase = SHOWCASE.map((s) => ({ ...s, doc: generateDemoSite({ prompt: s.prompt }) }));
  const slug = (n: string) => n.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

  return (
    <div className="min-h-dvh bg-white text-ink">
      {/* ------------------------------------------------------------ hero */}
      <section className="relative isolate overflow-hidden bg-[#100e0b] text-white">
        <div className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(60%_50%_at_50%_0%,rgba(106,92,255,.45),transparent_70%),radial-gradient(40%_40%_at_85%_30%,rgba(192,132,252,.18),transparent_70%)]" />
        <div className="pointer-events-none absolute inset-0 -z-10 opacity-[.18] [background-image:linear-gradient(rgba(255,255,255,.07)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,.07)_1px,transparent_1px)] [background-size:64px_64px] [mask-image:radial-gradient(70%_60%_at_50%_20%,black,transparent)]" />

        <header className="relative z-20">
          <div className="mx-auto flex h-[72px] max-w-7xl items-center justify-between px-5 sm:px-8">
            <Link href="/"><Logo light className="text-[19px]" /></Link>
            <nav className="hidden items-center gap-1 text-[14.5px] text-white/70 md:flex">
              {[["Examples", "#examples"], ["How it works", "#how"], ["Features", "#features"], ["Pricing", "#pricing"]].map(([l, h]) => (
                <a key={h} href={h} className="rounded-full px-4 py-2 transition hover:bg-white/10 hover:text-white">{l}</a>
              ))}
            </nav>
            <div className="flex items-center gap-2">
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

        <div className="mx-auto max-w-7xl px-5 pb-10 pt-16 text-center sm:px-8 sm:pt-24">
          <a href="#examples" className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 py-1 pl-1 pr-3 text-[13px] text-white/80 backdrop-blur transition hover:bg-white/10">
            <span className="rounded-full bg-accent px-2 py-0.5 text-[11px] font-semibold text-white">New</span>
            Describe it, redesign it, or start from a screenshot <ArrowRight className="size-3.5" />
          </a>
          <h1 className="mx-auto mt-8 max-w-5xl text-[3.1rem] font-semibold leading-[0.98] tracking-[-0.045em] text-balance sm:text-[5rem] lg:text-[6.4rem]">
            Your business,{" "}
            <span className="bg-[linear-gradient(100deg,#e4dfff_5%,#a99bff_50%,#8b7bff_95%)] bg-clip-text pr-2 font-serif font-normal italic tracking-[-0.02em] text-transparent">beautifully online.</span>
          </h1>
          <p className="mx-auto mt-7 max-w-2xl text-lg leading-relaxed text-white/65 sm:text-xl">
            Tell Caspa Studio about your business. In seconds it designs a complete, multi-page website with real photography and copy. Edit it by chatting or dragging, then publish in one click.
          </p>
          <div className="mt-10 flex justify-center px-1"><PromptBox big /></div>
          <div className="mt-5 flex flex-wrap justify-center gap-2 text-[13px]">
            {SUGGESTIONS.map((s) => (
              <Link key={s} href={`/app/create?prompt=${encodeURIComponent(s)}`} className="rounded-full border border-white/10 bg-white/[.04] px-3.5 py-1.5 text-white/65 transition hover:border-white/25 hover:text-white">{s}</Link>
            ))}
          </div>
        </div>

        {/* Product shot: a real generated site, plus the real AI edit it produced */}
        <div className="relative mx-auto max-w-6xl px-5 pb-0 pt-10 sm:px-8">
          <div className="relative">
            <BrowserFrame url={`${slug(hero.brand.name)}.studio.site`} dark>
              <Thumbnail aspect={0.6} width={1440}>
                <SiteRenderer doc={hero} page={hero.pages[0]} basePath="#" mode="thumb" />
              </Thumbnail>
            </BrowserFrame>

            <div className="absolute -left-6 bottom-10 hidden w-[300px] rounded-2xl bg-white p-4 text-left text-ink shadow-[0_30px_80px_-20px_rgba(0,0,0,.6)] ring-1 ring-black/5 lg:block xl:-left-16">
              <div className="flex items-center gap-2 text-[13px] font-semibold"><span className="flex size-6 items-center justify-center rounded-lg bg-accent text-white"><Wand2 className="size-3.5" /></span>AI assistant</div>
              <p className="mt-3 ml-auto w-fit rounded-2xl rounded-br-md bg-ink px-3.5 py-2 text-[13px] text-white">Make it more premium</p>
              <ul className="mt-3 space-y-1.5 rounded-2xl rounded-bl-md bg-soft p-3 text-[12.5px] text-ink-2">
                {edit.changes.slice(0, 3).map((c) => <li key={c} className="flex gap-2"><Check className="mt-0.5 size-3.5 shrink-0 text-good" />{c}</li>)}
              </ul>
            </div>
            <div className="absolute -right-6 top-24 hidden items-center gap-3 rounded-2xl bg-white p-3 pr-5 text-left text-ink shadow-[0_30px_80px_-20px_rgba(0,0,0,.6)] ring-1 ring-black/5 lg:flex xl:-right-14">
              <span className="flex size-10 items-center justify-center rounded-xl bg-good-soft text-good"><Rocket className="size-5" /></span>
              <span><span className="block text-[13px] font-semibold">Published</span><span className="block text-[12px] text-ink-3">Live at your free Caspa Studio address</span></span>
            </div>
          </div>
        </div>
        <div className="h-24 bg-gradient-to-b from-transparent to-white" />
      </section>

      {/* ------------------------------------------------------------ how */}
      <section id="how" className="py-24 sm:py-32">
        <div className="mx-auto max-w-7xl px-5 sm:px-8">
          <div className="max-w-3xl">
            <p className="text-[13px] font-semibold uppercase tracking-[0.16em] text-accent">Three ways to start</p>
            <h2 className="mt-4 text-[2.6rem] font-semibold leading-[1.02] tracking-[-0.04em] text-balance sm:text-[3.8rem]">From idea to live website, however you like to work.</h2>
          </div>
          <div className="mt-16 grid gap-5 lg:grid-cols-3">
            {[
              { icon: MessageSquareText, n: "01", title: "Describe it", text: "Tell Caspa Studio what you do, where you are and the feel you want. It writes the copy, chooses colours and fonts and builds every page.", href: "/app/create", doc: showcase[3].doc },
              { icon: Globe, n: "02", title: "Redesign your website", text: "Paste your current web address. Caspa Studio keeps your real name, services and contact details, then gives them a modern design.", href: "/app/create?mode=url", doc: showcase[1].doc },
              { icon: ImageIcon, n: "03", title: "Start from a screenshot", text: "Upload a design you love. Caspa Studio picks up its colours and mood and creates an original site inspired by it.", href: "/app/create?mode=image", doc: showcase[0].doc },
            ].map((c) => (
              <div key={c.n} className="group relative flex flex-col overflow-hidden rounded-[28px] bg-[#f0f0f4] ring-1 ring-black/[.04] transition hover:-translate-y-1 hover:shadow-[0_30px_70px_-30px_rgba(30,20,90,.35)]">
                <div className="p-8 pb-6">
                  <div className="flex items-center justify-between">
                    <span className="flex size-12 items-center justify-center rounded-2xl bg-white text-accent shadow-sm"><c.icon className="size-5" /></span>
                    <span className="text-sm font-semibold text-ink-3">{c.n}</span>
                  </div>
                  <h3 className="mt-8 text-2xl font-semibold tracking-[-0.03em]">{c.title}</h3>
                  <p className="mt-3 leading-relaxed text-ink-2">{c.text}</p>
                  <span className="mt-6 inline-flex items-center gap-1.5 text-[15px] font-semibold text-accent">Try it <ArrowRight className="size-4 transition group-hover:translate-x-1" /></span>
                </div>
                <div className="mt-auto px-8">
                  <div className="overflow-hidden rounded-t-2xl shadow-[0_-10px_40px_-15px_rgba(0,0,0,.25)] ring-1 ring-black/5">
                    <Thumbnail aspect={0.62}><SiteRenderer doc={c.doc} page={c.doc.pages[0]} basePath="#" mode="thumb" /></Thumbnail>
                  </div>
                </div>
                <Link href={c.href} className="absolute inset-0 z-10 rounded-[28px]" aria-label={c.title} />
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
              <p className="text-[13px] font-semibold uppercase tracking-[0.16em] text-accent">Made with Caspa Studio</p>
              <h2 className="mt-4 text-[2.6rem] font-semibold leading-[1.02] tracking-[-0.04em] text-balance sm:text-[3.8rem]">Designed for every kind of business.</h2>
            </div>
            <p className="max-w-sm text-ink-2">Each of these was generated live from a single sentence by Caspa Studio&apos;s built-in designer, with no editing.</p>
          </div>
          <div className="mt-14 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {showcase.map((s) => (
              <figure key={s.label} className="group">
                <BrowserFrame url={`${slug(s.doc.brand.name)}.studio.site`}>
                  <Thumbnail aspect={0.75}><SiteRenderer doc={s.doc} page={s.doc.pages[0]} basePath="#" mode="thumb" /></Thumbnail>
                </BrowserFrame>
                <figcaption className="mt-4 flex items-start justify-between gap-4 px-1">
                  <span>
                    <span className="block font-semibold">{s.doc.brand.name}</span>
                    <span className="mt-0.5 block text-sm text-ink-3">&ldquo;{s.prompt}&rdquo;</span>
                  </span>
                  <span className="shrink-0 rounded-full bg-white px-3 py-1 text-xs font-medium text-ink-2 ring-1 ring-black/5">{s.label}</span>
                </figcaption>
              </figure>
            ))}
          </div>
        </div>
      </section>

      {/* ------------------------------------------------------------ features */}
      <section id="features" className="py-24 sm:py-32">
        <div className="mx-auto max-w-7xl px-5 sm:px-8">
          <div className="mx-auto max-w-3xl text-center">
            <p className="text-[13px] font-semibold uppercase tracking-[0.16em] text-accent">Everything in one place</p>
            <h2 className="mt-4 text-[2.6rem] font-semibold leading-[1.02] tracking-[-0.04em] text-balance sm:text-[3.8rem]">Build it, run it, grow it.</h2>
            <p className="mx-auto mt-5 max-w-xl text-lg text-ink-2">Not just a page builder. Caspa Studio hosts your site, collects your enquiries and shows you what&apos;s working.</p>
          </div>

          <div className="mt-16 grid gap-5 lg:grid-cols-6">
            <div className="relative overflow-hidden rounded-[28px] bg-[#0d0c17] p-8 text-white lg:col-span-4 sm:p-10">
              <div className="pointer-events-none absolute -right-20 -top-20 size-80 rounded-full bg-accent/40 blur-3xl" />
              <Sparkles className="size-6 text-[#c4bbff]" />
              <h3 className="mt-6 max-w-md text-3xl font-semibold tracking-[-0.03em]">Change anything by asking.</h3>
              <p className="mt-3 max-w-md text-white/60">&ldquo;Make it feel more premium.&rdquo; &ldquo;Add a pricing page.&rdquo; &ldquo;Use navy and gold.&rdquo; Caspa Studio previews every change so you can apply or discard it.</p>
              <div className="relative mt-8 grid gap-2 sm:grid-cols-2">
                {["Change the colours to black and gold", "Add a pricing section", "Make the homepage more premium", "Create an about page"].map((t) => (
                  <span key={t} className="rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-sm text-white/80">{t}</span>
                ))}
              </div>
            </div>
            <div className="rounded-[28px] bg-[#fbeee4] p-8 lg:col-span-2 sm:p-10">
              <MousePointerClick className="size-6 text-accent" />
              <h3 className="mt-6 text-2xl font-semibold tracking-[-0.03em]">Visual editor</h3>
              <p className="mt-3 text-ink-2">Click to edit text and images, drag sections into place, and preview on desktop, tablet and phone.</p>
            </div>
            {[
              { icon: Rocket, title: "One-click publishing", text: "Fast, secure hosting with a free address. Custom domains are coming soon.", bg: "bg-[#f0f0f4]" },
              { icon: Inbox, title: "Enquiries inbox", text: "Contact forms send leads straight to your dashboard, ready to export.", bg: "bg-[#f0f0f4]" },
              { icon: BarChart3, title: "Privacy-first analytics", text: "Visitors, top pages and traffic sources, with no cookie banner needed.", bg: "bg-[#f0f0f4]" },
            ].map((f) => (
              <div key={f.title} className={`rounded-[28px] ${f.bg} p-8 lg:col-span-2`}>
                <f.icon className="size-6 text-accent" />
                <h3 className="mt-6 text-xl font-semibold tracking-[-0.02em]">{f.title}</h3>
                <p className="mt-2 text-ink-2">{f.text}</p>
              </div>
            ))}
            {[
              { icon: Users, title: "Teams & clients", text: "Workspaces with owner, admin, editor and viewer roles." },
              { icon: History, title: "Version history", text: "Every save is kept. Roll back in one click." },
              { icon: LayoutTemplate, title: "Templates", text: "Proven starting points for 13 kinds of business." },
              { icon: ShieldCheck, title: "Secure by default", text: "Encrypted, isolated data and hardened hosting." },
            ].map((f) => (
              <div key={f.title} className="rounded-[28px] p-8 ring-1 ring-black/[.07] lg:col-span-3 xl:col-span-3">
                <div className="flex gap-5">
                  <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-accent-soft text-accent"><f.icon className="size-5" /></span>
                  <span><span className="block text-lg font-semibold tracking-[-0.02em]">{f.title}</span><span className="mt-1 block text-ink-2">{f.text}</span></span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ------------------------------------------------------------ pricing */}
      <section id="pricing" className="bg-[#f0f0f4] py-24 sm:py-32">
        <div className="mx-auto max-w-7xl px-5 sm:px-8">
          <div className="mx-auto max-w-3xl text-center">
            <p className="text-[13px] font-semibold uppercase tracking-[0.16em] text-accent">Pricing</p>
            <h2 className="mt-4 text-[2.6rem] font-semibold leading-[1.02] tracking-[-0.04em] sm:text-[3.8rem]">Start free. Grow when you&apos;re ready.</h2>
          </div>
          <div className="mt-16 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            {(plans ?? []).map((p) => {
              const hot = p.id === "pro";
              return (
                <div key={p.id} className={`relative flex flex-col rounded-[24px] p-7 ${hot ? "bg-[#0d0c17] text-white shadow-[0_30px_80px_-30px_rgba(91,76,255,.7)] lg:-my-4 lg:py-11" : "bg-white ring-1 ring-black/[.05]"}`}>
                  {hot && <span className="absolute right-5 top-5 rounded-full bg-accent px-2.5 py-1 text-[11px] font-semibold">Most popular</span>}
                  <p className="font-semibold">{p.name}</p>
                  <p className="mt-6 text-[2.6rem] font-semibold leading-none tracking-[-0.04em]">{p.price_pennies ? gbp(p.price_pennies) : "£0"}<span className={`ml-1 text-sm font-normal tracking-normal ${hot ? "text-white/50" : "text-ink-3"}`}>/month</span></p>
                  <ul className={`mt-7 flex-1 space-y-3 border-t pt-7 text-[14px] ${hot ? "border-white/10 text-white/80" : "border-line text-ink-2"}`}>
                    {(p.features as string[]).map((f) => <li key={f} className="flex gap-2.5"><Check className={`mt-0.5 size-4 shrink-0 ${hot ? "text-[#c4bbff]" : "text-accent"}`} />{f}</li>)}
                  </ul>
                  <Link href={startHref} className={`mt-8 inline-flex h-11 items-center justify-center rounded-full text-sm font-semibold transition ${hot ? "bg-white text-ink hover:bg-white/90" : "bg-[#f0f0f4] text-ink hover:bg-[#e7e7ed]"}`}>
                    {p.price_pennies ? `Start with ${p.name}` : "Start free"}
                  </Link>
                </div>
              );
            })}
          </div>
          <p className="mt-8 text-center text-sm text-ink-3">Prices in GBP. Paid plans are coming soon; everyone can start on the free plan today.</p>
        </div>
      </section>

      {/* ------------------------------------------------------------ faq */}
      <section className="py-24 sm:py-32">
        <div className="mx-auto grid max-w-7xl gap-12 px-5 sm:px-8 lg:grid-cols-[1fr_1.5fr]">
          <h2 className="text-[2.6rem] font-semibold leading-[1.02] tracking-[-0.04em] sm:text-[3.4rem]">Questions, answered.</h2>
          <div className="divide-y divide-line border-y border-line">
            {[
              ["Do I need any design or technical skills?", "No. Describe your business in a sentence and Caspa Studio builds the whole site. You can then change anything by clicking on it or by asking the AI in plain English."],
              ["Can I use my own domain name?", "Every site gets a free Caspa Studio address straight away. Connecting your own domain is coming soon on paid plans."],
              ["Where do enquiries from my contact form go?", "Straight into the Leads inbox in your dashboard, where you can mark them as read or export them to a spreadsheet."],
              ["Can I bring my existing website?", "Yes. Paste its address and Caspa Studio reads your public pages, keeps your real business details, and gives you a fresh modern design."],
              ["Who owns the content?", "You do. Your text, images and enquiries belong to you, and you can export your leads at any time."],
            ].map(([q, a], i) => (
              <details key={q} className="group py-6" open={i === 0}>
                <summary className="flex cursor-pointer list-none items-center justify-between gap-6 text-lg font-semibold tracking-[-0.01em]">
                  {q}<span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-soft text-xl text-accent transition group-open:rotate-45">+</span>
                </summary>
                <p className="mt-4 max-w-2xl leading-relaxed text-ink-2">{a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* ------------------------------------------------------------ final cta */}
      <section className="px-3 pb-3 sm:px-5 sm:pb-5">
        <div className="relative isolate overflow-hidden rounded-[32px] bg-[#100e0b] px-6 py-24 text-center text-white sm:py-32">
          <div className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(50%_60%_at_50%_100%,rgba(106,92,255,.5),transparent_70%)]" />
          <h2 className="mx-auto max-w-4xl text-[2.8rem] font-semibold leading-[1] tracking-[-0.045em] text-balance sm:text-[4.8rem]">Your new website is one sentence away.</h2>
          <p className="mx-auto mt-6 max-w-xl text-lg text-white/60">No card, no templates to wrestle with. Just tell Caspa Studio what you do.</p>
          <div className="mt-10 flex justify-center"><PromptBox /></div>
        </div>
      </section>

      <footer className="mx-auto max-w-7xl px-5 py-14 sm:px-8">
        <div className="flex flex-col justify-between gap-10 md:flex-row">
          <div>
            <Logo className="text-[19px]" />
            <p className="mt-3 max-w-xs text-sm text-ink-3">The AI website builder for small businesses, built in the UK.</p>
          </div>
          <div className="grid grid-cols-2 gap-12 text-sm sm:grid-cols-3">
            <div className="space-y-2.5"><p className="font-semibold">Product</p><a href="#how" className="block text-ink-2 hover:text-ink">How it works</a><a href="#features" className="block text-ink-2 hover:text-ink">Features</a><a href="#pricing" className="block text-ink-2 hover:text-ink">Pricing</a></div>
            <div className="space-y-2.5"><p className="font-semibold">Start</p><Link href="/app/create" className="block text-ink-2 hover:text-ink">Describe your business</Link><Link href="/app/create?mode=url" className="block text-ink-2 hover:text-ink">Redesign a website</Link><Link href="/app/templates" className="block text-ink-2 hover:text-ink">Templates</Link></div>
            <div className="space-y-2.5"><p className="font-semibold">Account</p><Link href="/login" className="block text-ink-2 hover:text-ink">Log in</Link><Link href="/signup" className="inline-flex items-center gap-1 text-ink-2 hover:text-ink">Create account <ArrowUpRight className="size-3.5" /></Link></div>
          </div>
        </div>
        <p className="mt-14 border-t border-line pt-6 text-sm text-ink-3">© {new Date().getFullYear()} Caspa Studio. All rights reserved.</p>
      </footer>
    </div>
  );
}
