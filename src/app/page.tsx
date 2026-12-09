import Link from "next/link";
import { VisitBeacon } from "@/components/marketing/VisitBeacon";
import {
  GraduationCap,
  ArrowRight, ArrowUpRight, BarChart3, Building2, Check, Globe, History, ImageIcon, Inbox, LayoutTemplate, Menu, MessageSquareText,
  MousePointerClick, Rocket, ShieldCheck, Sparkles, Store,
} from "lucide-react";
import { guestAccess } from "@/lib/config";
import { appHref, marketingHref } from "@/lib/domains";
import { SiteRenderer } from "@/components/site/SiteRenderer";
import { Thumbnail } from "@/components/site/Thumbnail";
import { generateDemoSite } from "@/lib/site/demo-generator";
import { createClient } from "@/lib/supabase/server";
import { ENTERPRISE_HREF, FEATURED_PLAN, planFeatures, planPrice, yearlyNote } from "@/lib/pricing";
import { APPS } from "@/lib/apps/catalog";
import { AppIcon } from "@/components/app/AppIcon";
import { GHOST_EYES, GHOST_PATH, GHOST_SMILE, GHOST_VIOLET, Logo } from "@/components/ui";
import { LanguageButton } from "@/i18n/LanguagePicker";
import { DemoVideo } from "@/components/marketing/DemoVideo";
import { PhoneVideo } from "@/components/marketing/PhoneVideo";
import { GhostCharacter } from "@/components/helper/CaspaHelper";
import { COURSES } from "@/lib/learn/courses";

// Every website preview on this page is rendered live by Caspa Studio's own generator, and every
// recording is of the real product, so what visitors see is exactly what the product makes.
const SHOWCASE = [
  { label: "Restaurant", prompt: "An Italian restaurant called Nonna in Bristol with a menu page" },
  { label: "Landscaping", prompt: "A premium landscaping company called Evergreen & Stone in London, dark green, elegant" },
  { label: "Fitness", prompt: "A bold gym called Forge Fitness in Leeds with pricing" },
  { label: "Salon & spa", prompt: "A calm day spa called Still Water in Bath" },
  { label: "Weddings", prompt: "A wedding planner called Ever After Events in York" },
  { label: "SaaS", prompt: "A modern SaaS analytics startup called Lumen" },
];
const HERO_SITE = "A family bakery called Crumb & Co. in Bristol selling sourdough, pastries and celebration cakes";
const SUGGESTIONS = ["A dog groomer in Leeds", "An Italian restaurant in Bristol", "A family law firm in Manchester", "A personal trainer in London"];
// Apps that turn a website into a kind of site, shipped most recently.
const NEW_APPS = new Set(["store", "directory", "properties", "saas", "events", "jobs"]);
const APP_ORDER = ["store", "bookings", "events", "reviews", "contacts", "seo", "properties", "directory", "jobs", "saas", "signups", "automations", "qr"];

function PromptBox({ id, dark }: { id: string; dark?: boolean }) {
  return (
    <form action={appHref("/app/create")} method="get" className={`group relative flex w-full max-w-xl items-center gap-2 rounded-2xl bg-white p-2 ${dark ? "shadow-[0_0_0_1px_rgba(255,255,255,.1),0_30px_80px_-20px_rgba(90,72,224,.6)]" : "shadow-[0_0_0_1px_rgba(19,16,41,.08),0_24px_60px_-24px_rgba(57,48,144,.45)] focus-within:shadow-[0_0_0_2px_#5a48e0,0_24px_60px_-24px_rgba(57,48,144,.45)]"}`}>
      <Sparkles className="ms-3 size-5 shrink-0 text-accent" />
      <label htmlFor={id} className="sr-only">Describe your business</label>
      <input
        id={id} name="prompt" required minLength={8} maxLength={4000} autoComplete="off"
        placeholder="Describe your business, e.g. a bakery in Brighton…"
        className="min-w-0 flex-1 bg-transparent py-3 text-[16px] text-[#151420] outline-none placeholder:text-[#8a8796]"
      />
      <button className="inline-flex h-12 shrink-0 items-center gap-2 rounded-xl bg-[#151420] px-5 text-[15px] font-semibold text-white transition hover:bg-[#2b2938]">
        <span className="hidden sm:inline">Build my website</span><ArrowRight className="size-4" />
      </button>
    </form>
  );
}

/** The Caspa ghost, drawn large and faint behind the hero, looking in at the headline from the left (mirrored, so its beak points inwards). */
function HeroGhost({ className }: { className?: string }) {
  return (
    <div aria-hidden className={`pointer-events-none absolute -z-10 ${className ?? ""}`}>
      <div className="hero-ghost relative">
        <div className="absolute inset-[18%] rounded-full bg-[#4a3ad0] opacity-40 blur-[80px]" />
        <svg viewBox="270 90 980 820" className="relative w-full overflow-visible -scale-x-100 rtl:scale-x-100">
          <defs>
            <linearGradient id="hero-ghost-fill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#fff" stopOpacity=".09" />
              <stop offset="1" stopColor="#fff" stopOpacity=".015" />
            </linearGradient>
          </defs>
          <path d={GHOST_PATH} fill="url(#hero-ghost-fill)" stroke={GHOST_VIOLET} strokeOpacity=".75" strokeWidth="26" strokeLinejoin="round" strokeLinecap="round" />
          <g className="hero-ghost-eyes" fill={GHOST_VIOLET} fillOpacity=".9">
            {GHOST_EYES.map((e) => <ellipse key={e.cx} cx={e.cx} cy={e.cy} rx={e.rx} ry={e.ry} transform={`rotate(${e.r} ${e.cx} ${e.cy})`} />)}
          </g>
          <path d={GHOST_SMILE} fill="none" stroke={GHOST_VIOLET} strokeOpacity=".9" strokeWidth="26" strokeLinecap="round" />
        </svg>
      </div>
    </div>
  );
}

function BrowserFrame({ url, children, dark }: { url: string; children: React.ReactNode; dark?: boolean }) {
  return (
    <div className={`overflow-hidden rounded-[14px] ${dark ? "bg-[#2a2620] ring-1 ring-white/10" : "bg-white ring-1 ring-black/[.06]"} shadow-[0_40px_100px_-30px_rgba(0,0,0,.45)]`}>
      <div className={`flex items-center gap-1.5 px-3.5 py-2.5 ${dark ? "border-b border-white/10" : "border-b border-black/5 bg-[#f6f5f8]"}`}>
        <span className="size-2.5 rounded-full bg-[#ff5f57]" /><span className="size-2.5 rounded-full bg-[#febc2e]" /><span className="size-2.5 rounded-full bg-[#28c840]" />
        <span className={`ms-3 flex-1 truncate rounded-md px-2.5 py-1 text-center text-[11px] ${dark ? "bg-white/5 text-white/50" : "bg-white text-[#77748a]"}`}>{url}</span>
      </div>
      {children}
    </div>
  );
}

const NAV: [string, string][] = [["Apps", "#apps"], ["For agencies", "#agencies"], ["Examples", "#examples"], ["How it works", "#how"], ["Learn", "/learn"], ["Pricing", "#pricing"]];

export default async function Home() {
  const supabase = await createClient();
  const { data: plans } = await supabase.from("plans").select("id,name,price_pennies,price_yearly_pennies,features,sort,custom_pricing").eq("active", true).order("sort");
  const guest = guestAccess();
  const startHref = appHref(guest ? "/app/create" : "/signup");
  const loginHref = appHref("/login");

  const showcase = SHOWCASE.map((s) => ({ ...s, doc: generateDemoSite({ prompt: s.prompt }) }));
  const hero = generateDemoSite({ prompt: HERO_SITE });
  const slug = (n: string) => n.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  const apps = APP_ORDER.map((id) => APPS.find((a) => a.id === id)).filter((a) => a !== undefined);

  return (
    <div className="min-h-dvh bg-white text-[#151420]">
      <VisitBeacon />
      {/* ------------------------------------------------------------ announcement */}
      <a href="#apps" className="group relative z-30 flex items-center justify-center gap-2 bg-[#151420] px-4 py-2.5 text-center text-[13px] text-white/85 transition hover:text-white">
        <span className="rounded-full bg-accent px-2 py-0.5 text-[11px] font-semibold text-white">New</span>
        <span>Sell online, run events and hire staff with six new website apps</span>
        <ArrowRight className="hidden size-3.5 transition group-hover:translate-x-0.5 sm:block" />
      </a>

      {/* ------------------------------------------------------------ header */}
      <header className="sticky top-0 z-30 border-b border-black/[.06] bg-[#fbf9f6]/85 backdrop-blur-xl">
        <div className="mx-auto flex h-[68px] max-w-7xl items-center justify-between gap-4 px-5 sm:px-8">
          <Link href={marketingHref("/")} aria-label="Caspa Studio home"><Logo className="text-[19px]" /></Link>
          <nav className="hidden items-center gap-0.5 text-[14.5px] text-[#4a4658] lg:flex">
            {NAV.map(([l, h]) => <a key={h} href={h} className="rounded-full px-3.5 py-2 transition hover:bg-black/[.05] hover:text-[#151420]">{l}</a>)}
            <Link href={marketingHref("/about")} className="rounded-full px-3.5 py-2 transition hover:bg-black/[.05] hover:text-[#151420]">About</Link>
          </nav>
          <div className="flex items-center gap-1.5">
            <LanguageButton className="hidden h-10 rounded-full px-3 sm:inline-flex" />
            <a href={loginHref} className="hidden h-10 items-center rounded-full px-4 text-sm font-medium text-[#4a4658] hover:text-[#151420] sm:inline-flex">Log in</a>
            <a href={startHref} className="inline-flex h-10 items-center gap-1.5 rounded-full bg-[#151420] px-5 text-sm font-semibold text-white transition hover:bg-[#2b2938]">Start free<ArrowRight className="hidden size-3.5 sm:block" /></a>
            <details className="group relative lg:hidden">
              <summary aria-label="Menu" className="flex size-10 cursor-pointer list-none items-center justify-center rounded-full text-[#151420] hover:bg-black/[.05] [&::-webkit-details-marker]:hidden"><Menu className="size-5" /></summary>
              <div className="absolute end-0 top-12 w-64 rounded-2xl bg-white p-2 shadow-[0_24px_60px_-20px_rgba(19,16,41,.35),0_0_0_1px_rgba(19,16,41,.06)]">
                {NAV.map(([l, h]) => <a key={h} href={h} className="block rounded-xl px-4 py-3 text-[15px] font-medium hover:bg-[#f4f2ee]">{l}</a>)}
                <Link href={marketingHref("/about")} className="block rounded-xl px-4 py-3 text-[15px] font-medium hover:bg-[#f4f2ee]">About</Link>
                <div className="my-1 border-t border-black/[.06]" />
                <a href={loginHref} className="block rounded-xl px-4 py-3 text-[15px] font-medium hover:bg-[#f4f2ee]">Log in</a>
                <div className="px-2 py-2"><LanguageButton variant="pill" /></div>
              </div>
            </details>
          </div>
        </div>
      </header>

      {/* ------------------------------------------------------------ hero */}
      <section className="bg-[#fbf9f6] px-3 pt-3 sm:px-5 sm:pt-5">
        <div className="relative isolate overflow-hidden rounded-[32px] bg-[#100e0b] px-5 pt-16 text-center text-white sm:px-8 sm:pt-24">
          <div className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(55%_45%_at_50%_100%,rgba(114,104,205,.55),transparent_70%),radial-gradient(40%_35%_at_50%_0%,rgba(255,170,120,.12),transparent_70%)]" />
          <div className="pointer-events-none absolute inset-0 -z-10 opacity-50 [background-image:linear-gradient(rgba(255,255,255,.05)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,.05)_1px,transparent_1px)] [background-size:56px_56px] [mask-image:radial-gradient(60%_55%_at_50%_30%,black,transparent)]" />
          <HeroGhost className="-start-10 -top-6 w-[200px] opacity-50 sm:-start-28 sm:top-8 sm:w-[380px] sm:opacity-55 lg:-start-32 lg:top-20 lg:w-[520px] xl:-start-16" />

          <p className="inline-flex flex-wrap items-center justify-center gap-x-2 gap-y-1 rounded-full bg-white/[.07] px-3.5 py-1.5 text-[13px] font-medium text-white/75 ring-1 ring-white/10">
            <span className="flex items-center gap-1.5"><Store className="size-3.5 text-[#b9b2f2]" />Small businesses</span>
            <span aria-hidden className="text-white/30">·</span>
            <span className="flex items-center gap-1.5"><Building2 className="size-3.5 text-[#b9b2f2]" />Agencies</span>
          </p>
          <h1 className="mx-auto mt-7 max-w-4xl text-[2.8rem] font-semibold leading-[1] tracking-[-0.045em] text-balance sm:text-[4.8rem]">Your new website is one sentence away.</h1>
          <p className="mx-auto mt-6 max-w-xl text-lg text-white/60">No card, no templates to wrestle with. Just tell Caspa Studio what you do.</p>
          <div className="mt-10 flex justify-center"><PromptBox id="hero-prompt" dark /></div>
          <div className="mt-4 flex flex-wrap justify-center gap-2 text-[13px]">
            {SUGGESTIONS.map((s, i) => (
              <a key={s} href={appHref(`/app/create?prompt=${encodeURIComponent(s)}`)} className={`${i > 1 ? "hidden sm:inline-block " : ""}rounded-full bg-white/[.06] px-3.5 py-1.5 text-white/70 ring-1 ring-white/10 transition hover:bg-white/[.12] hover:text-white`}>{s}</a>
            ))}
          </div>
          <ul className="mt-8 flex flex-wrap justify-center gap-x-6 gap-y-2.5 text-[14px] text-white/65">
            {["Free plan, no card needed", "Hosting included", "Shop, bookings and events built in", "Made in the UK"].map((t) => (
              <li key={t} className="flex items-center gap-2"><span className="flex size-5 items-center justify-center rounded-full bg-white/10"><Check className="size-3 text-[#b9b2f2]" strokeWidth={3} /></span>{t}</li>
            ))}
          </ul>
          <p className="mt-6 text-[15px] font-medium text-white/85">Agencies: build and run every client&apos;s site from one workspace.</p>

          {/* A website made by Caspa Studio (rendered live) and a real recording of its shop taking an order */}
          <div className="relative mx-auto mt-14 w-full max-w-[900px] text-start sm:mt-16">
            <div className="relative mx-auto w-[88%] sm:w-[84%]">
              <BrowserFrame url={`${slug(hero.brand.name)}.studio.site`}>
                <Thumbnail aspect={0.5}><SiteRenderer doc={hero} page={hero.pages[0]} basePath="#" mode="thumb" /></Thumbnail>
              </BrowserFrame>
            </div>
            <div className="absolute bottom-0 end-0 w-[34%] max-w-[210px] translate-y-[8%] sm:end-[2%] sm:w-[24%]">
              <PhoneVideo />
            </div>
            <div className="absolute top-10 start-0 hidden flex-col gap-2 sm:flex">
              {(["store", "bookings", "reviews"] as const).map((id, i) => {
                const a = APPS.find((x) => x.id === id);
                return a ? (
                  <span key={id} className="flex items-center gap-2.5 rounded-2xl bg-white py-2 ps-2 pe-4 text-[13.5px] font-semibold text-[#151420] shadow-[0_18px_40px_-18px_rgba(0,0,0,.6),0_0_0_1px_rgba(19,16,41,.06)]" style={{ transform: `translateX(${i % 2 ? 18 : 0}px)` }}>
                    <AppIcon app={a} size={30} />{a.name}
                  </span>
                ) : null;
              })}
            </div>
          </div>
        </div>
        <p className="mx-auto max-w-xl px-5 pt-4 text-center text-[12px] leading-snug text-[#77748a]">Real recording: a customer orders from a Caspa Studio shop, and the order lands in the owner&apos;s dashboard.</p>
      </section>

      {/* ------------------------------------------------------------ who it's for */}
      <section id="agencies" className="scroll-mt-24 py-24 sm:py-32">
        <div className="mx-auto max-w-7xl px-5 sm:px-8">
          <div className="mx-auto max-w-3xl text-center">
            <p className="text-[13px] font-semibold uppercase tracking-[0.16em] text-accent">Who it&apos;s for</p>
            <h2 className="mt-4 text-[2.6rem] font-semibold leading-[1.02] tracking-[-0.04em] text-balance sm:text-[3.8rem]">For the business owner. And the agency behind them.</h2>
          </div>
          <div className="mt-16 grid gap-5 lg:grid-cols-2">
            <div className="flex flex-col rounded-[30px] bg-[#fbf3ea] p-8 sm:p-11">
              <span className="inline-flex w-fit items-center gap-2 rounded-full bg-white px-3 py-1 text-[13px] font-semibold text-[#9a4a12]"><Store className="size-4" />Small businesses</span>
              <h3 className="mt-6 text-[2rem] font-semibold leading-[1.08] tracking-[-0.035em] sm:text-[2.4rem]">Get online and start selling, without the faff.</h3>
              <ul className="mt-8 flex-1 space-y-4 text-[16px] text-[#3c3848]">
                {[
                  "A complete website from one sentence, with your own words and photos",
                  "Sell online with a shop, basket and checkout, and orders in one list",
                  "Take bookings, event RSVPs and enquiries, all in your dashboard",
                  "Change anything by clicking on it or by asking in plain English",
                ].map((t) => <li key={t} className="flex gap-3"><Check className="mt-1 size-4 shrink-0 text-[#c2621f]" strokeWidth={3} />{t}</li>)}
              </ul>
              <a href={appHref("/app/create")} className="mt-10 inline-flex h-12 w-fit items-center gap-2 rounded-full bg-[#151420] px-6 text-[15px] font-semibold text-white transition hover:bg-[#2b2938]">Build my website<ArrowRight className="size-4" /></a>
            </div>
            <div className="relative flex flex-col overflow-hidden rounded-[30px] bg-[#151420] p-8 text-white sm:p-11">
              <div className="pointer-events-none absolute -end-24 -top-24 size-80 rounded-full bg-accent/40 blur-3xl" />
              <span className="relative inline-flex w-fit items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-[13px] font-semibold text-[#c8c4eb]"><Building2 className="size-4" />Agencies &amp; freelancers</span>
              <h3 className="relative mt-6 text-[2rem] font-semibold leading-[1.08] tracking-[-0.035em] sm:text-[2.4rem]">Launch client websites faster, and run them all in one place.</h3>
              <ul className="relative mt-8 flex-1 space-y-4 text-[16px] text-white/80">
                {[
                  { t: "Up to 30 client websites on the Agency plan" },
                  { t: "Redesign a client's current website from its web address" },
                  { t: "Team access with roles", soon: true },
                  { t: "Version history on every website, with one-click rollback" },
                  { t: "White-label branding and client management", soon: true },
                ].map((f) => (
                  <li key={f.t} className="flex gap-3"><Check className="mt-1 size-4 shrink-0 text-[#a8a1e0]" strokeWidth={3} /><span>{f.t}{f.soon && <span className="ms-2 inline-block rounded-full bg-white/10 px-1.5 py-px align-middle text-[10.5px] font-semibold uppercase tracking-wide text-white/60">Soon</span>}</span></li>
                ))}
              </ul>
              <div className="relative mt-10 flex flex-wrap gap-3">
                <a href={startHref} className="inline-flex h-12 items-center gap-2 rounded-full bg-white px-6 text-[15px] font-semibold text-[#151420] transition hover:bg-white/90">Start free<ArrowRight className="size-4" /></a>
                <Link href={marketingHref(ENTERPRISE_HREF)} className="inline-flex h-12 items-center rounded-full px-5 text-[15px] font-semibold text-white/80 ring-1 ring-white/20 transition hover:bg-white/10 hover:text-white">Talk to our team</Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ------------------------------------------------------------ apps */}
      <section id="apps" className="scroll-mt-24 bg-[#f4f2ee] py-24 sm:py-32">
        <div className="mx-auto max-w-7xl px-5 sm:px-8">
          <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
            <div className="max-w-2xl">
              <p className="text-[13px] font-semibold uppercase tracking-[0.16em] text-accent">Apps</p>
              <h2 className="mt-4 text-[2.6rem] font-semibold leading-[1.02] tracking-[-0.04em] text-balance sm:text-[3.8rem]">Add what your business needs.</h2>
            </div>
            <p className="max-w-sm text-[#4a4658]">Install apps on any website in a click. They add real pages and forms, and everything they collect lands in your dashboard.</p>
          </div>
          <div className="mt-14 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {apps.map((a) => (
              <a key={a.id} href={appHref(`/app/apps/${a.id}`)} className="group flex gap-4 rounded-[22px] bg-white p-5 ring-1 ring-black/[.05] transition hover:-translate-y-0.5 hover:shadow-[0_24px_50px_-28px_rgba(19,16,41,.45)]">
                <AppIcon app={a} size={48} />
                <span className="min-w-0">
                  <span className="flex items-center gap-2 font-semibold tracking-[-0.01em]">{a.name}{NEW_APPS.has(a.id) && <span className="rounded-full bg-accent/10 px-1.5 py-px text-[10.5px] font-semibold uppercase tracking-wide text-accent">New</span>}</span>
                  <span className="mt-1 block text-[14px] leading-snug text-[#5d596b]">{a.tagline}</span>
                </span>
              </a>
            ))}
          </div>
        </div>
      </section>

      {/* ------------------------------------------------------------ demo */}
      <section id="demo" className="relative isolate overflow-hidden bg-[#100e0b] py-24 text-white sm:py-32">
        <div className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(60%_50%_at_50%_0%,rgba(114,104,205,.4),transparent_70%)]" />
        <div className="mx-auto max-w-6xl px-5 sm:px-8">
          <div className="mx-auto max-w-3xl text-center">
            <p className="text-[13px] font-semibold uppercase tracking-[0.16em] text-[#a8a1e0]">See it work</p>
            <h2 className="mt-4 text-[2.6rem] font-semibold leading-[1.02] tracking-[-0.04em] text-balance sm:text-[3.8rem]">Watch a website get made.</h2>
            <p className="mx-auto mt-5 max-w-xl text-lg text-white/60">Describe it, name it, let Caspa Studio build it, tweak it by asking, then publish.</p>
          </div>
          <div className="mt-14">
            <BrowserFrame url="Caspa Studio" dark><DemoVideo /></BrowserFrame>
            <p className="mt-3 text-center text-[12px] text-white/40">Real recording of Caspa Studio, sped up to fit.</p>
          </div>
        </div>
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
              { icon: MessageSquareText, n: "01", title: "Describe it", text: "Tell Caspa Studio what you do, where you are and the feel you want. It writes the copy, chooses colours and fonts and builds every page.", href: appHref("/app/create"), doc: showcase[3].doc },
              { icon: Globe, n: "02", title: "Redesign your website", text: "Paste your current web address. Caspa Studio keeps your real name, services and contact details, then gives them a modern design.", href: appHref("/app/create?mode=url"), doc: showcase[1].doc },
              { icon: ImageIcon, n: "03", title: "Start from a screenshot", text: "Upload a design you love. Caspa Studio picks up its colours and mood and creates an original site inspired by it.", href: appHref("/app/create?mode=image"), doc: showcase[0].doc },
            ].map((c) => (
              <div key={c.n} className="group relative flex flex-col overflow-hidden rounded-[28px] bg-[#f0f0f4] ring-1 ring-black/[.04] transition hover:-translate-y-1 hover:shadow-[0_30px_70px_-30px_rgba(31,26,77,.35)]">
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
            <div className="relative overflow-hidden rounded-[28px] bg-[#0d0c16] p-8 text-white lg:col-span-4 sm:p-10">
              <div className="pointer-events-none absolute -end-20 -top-20 size-80 rounded-full bg-accent/40 blur-3xl" />
              <Sparkles className="size-6 text-[#c4bef5]" />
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
              { icon: Globe, title: "Hosting included", text: "Publish in one click to a free Caspa Studio address." },
              { icon: History, title: "Version history", text: "Every save is kept. Roll back in one click." },
              { icon: LayoutTemplate, title: "Themes Library", text: "Proven starting points for 13 kinds of business." },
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

      {/* ------------------------------------------------------------ learn */}
      <section id="learn" className="scroll-mt-24 py-24 sm:py-32">
        <div className="mx-auto max-w-7xl px-5 sm:px-8">
          <div className="relative isolate overflow-hidden rounded-[32px] bg-[linear-gradient(135deg,#1e195b,#4f2bd8_55%,#6256c7)] p-8 text-white sm:p-12 lg:p-14">
            <span aria-hidden className="pointer-events-none absolute -end-20 -top-24 -z-10 size-80 rounded-full bg-white/10 blur-3xl" />
            <div className="grid items-center gap-10 lg:grid-cols-[1.1fr_1fr]">
              <div>
                <p className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3.5 py-1.5 text-[13px] font-medium ring-1 ring-inset ring-white/20"><GraduationCap className="size-4" />Free website courses</p>
                <h2 className="mt-5 text-[2.4rem] font-semibold leading-[1.02] tracking-[-0.04em] text-balance sm:text-[3.4rem]">New to websites? We&apos;ll teach you.</h2>
                <p className="mt-5 max-w-lg text-[16.5px] leading-relaxed text-white/75">{`${COURSES.length} short courses from Caspa, our ghost teacher. Build your first website, get found on Google and take bookings, one friendly chat at a time. Free on every plan.`}</p>
                <div className="mt-8 flex flex-wrap gap-3">
                  <Link href="/learn" className="inline-flex h-12 items-center gap-2 rounded-full bg-white px-6 text-[15px] font-semibold text-[#33289e] transition hover:bg-white/90">Explore the courses<ArrowRight className="size-4" /></Link>
                </div>
              </div>
              <div className="flex items-center gap-6">
                <GhostCharacter mood="happy" look={{ x: 0.4, y: 0.1 }} className="hidden size-24 shrink-0 motion-safe:animate-[caspa-float_4s_ease-in-out_infinite] sm:block" />
                <ul className="flex-1 space-y-2.5">
                  {COURSES.filter((c) => c.level === "Beginner").slice(0, 2).concat(COURSES.filter((c) => c.level === "Grow your business").slice(0, 2)).map((c) => (
                    <li key={c.id} className="flex items-center gap-3 rounded-2xl bg-white/10 px-4 py-3 ring-1 ring-inset ring-white/15">
                      <span className="min-w-0 flex-1"><span className="block text-[14.5px] font-semibold">{c.title}</span><span className="block truncate text-[13px] text-white/65">{c.blurb}</span></span>
                      <span className="shrink-0 text-[12.5px] text-white/60">{`${c.lessons.length} lessons`}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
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
          <div className="mt-16 grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
            {(plans ?? []).map((p) => {
              const hot = p.id === FEATURED_PLAN;
              const custom = Boolean(p.custom_pricing);
              const yearly = yearlyNote(p);
              return (
                <div key={p.id} className={`relative flex flex-col rounded-[24px] p-7 ${hot ? "bg-[#0d0c16] text-white shadow-[0_30px_80px_-30px_rgba(90,72,224,.7)] xl:-my-4 xl:py-11" : "bg-white ring-1 ring-black/[.05]"}`}>
                  {hot && <span className="absolute start-7 -top-3 rounded-full bg-accent px-2.5 py-1 text-[11px] font-semibold">Best for most businesses</span>}
                  <p className="font-semibold">{p.name}</p>
                  <p className="mt-6 text-[2.6rem] font-semibold leading-none tracking-[-0.04em]">
                    {planPrice(p)}
                    {!custom && <span className={`ms-1 text-sm font-normal tracking-normal ${hot ? "text-white/50" : "text-ink-3"}`}>/month</span>}
                  </p>
                  {custom && <p className="mt-2 text-[13px] text-ink-3">Priced for your needs</p>}
                  {yearly && <p className={`mt-2 text-[13px] ${hot ? "text-white/55" : "text-ink-3"}`}>{yearly}</p>}
                  <ul className={`mt-7 flex-1 space-y-3 border-t pt-7 text-[14px] ${hot ? "border-white/10 text-white/80" : "border-line text-ink-2"}`}>
                    {planFeatures(p).map((f) => (
                      <li key={f.text} className="flex gap-2.5">
                        <Check className={`mt-0.5 size-4 shrink-0 ${hot ? "text-[#c4bef5]" : "text-accent"}`} />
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
      <section className="py-24 sm:py-32">
        <div className="mx-auto grid max-w-7xl gap-12 px-5 sm:px-8 lg:grid-cols-[1fr_1.5fr]">
          <h2 className="text-[2.6rem] font-semibold leading-[1.02] tracking-[-0.04em] sm:text-[3.4rem]">Questions, answered.</h2>
          <div className="divide-y divide-line border-y border-line">
            {[
              ["Do I need any design or technical skills?", "No. Describe your business in a sentence and Caspa Studio builds the whole site. You can then change anything by clicking on it or by asking the AI in plain English."],
              ["Can I use Caspa Studio for client work?", "Yes. Build a website for each client from your dashboard. The Agency plan includes up to 30 websites. Team access, white-label branding and client management are coming soon."],
              ["Can I sell online?", "Yes. Install the Online Store app to add a shop, basket and checkout to your website. Card payments aren't taken on the website yet: customers choose a payment link you send, bank transfer or paying on collection, and you mark orders paid when the money arrives."],
              ["Is the website limit per month?", "No. It’s how many websites you can have at the same time, not how many you can make each month. Archive one you no longer need and you can start another."],
              ["Can I use my own domain name?", "Every site gets a free Caspa Studio address straight away. Connecting your own domain is coming soon on the Starter plan and above."],
              ["Where do enquiries from my contact form go?", "Straight into the Leads inbox in your dashboard, where you can mark them as read or export them to a spreadsheet."],
              ["Can I bring my existing website?", "Yes. Paste its address and Caspa Studio reads your public pages, keeps your real business details, and gives you a fresh modern design."],
              ["Who owns the content?", "You do. Your text, images and enquiries belong to you, and you can export your leads at any time."],
            ].map(([q, a], i) => (
              <details key={q} className="group py-6" open={i === 0}>
                <summary className="flex cursor-pointer list-none items-center justify-between gap-6 text-lg font-semibold tracking-[-0.01em]">
                  {q}<span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-[#f4f2ee] text-xl text-accent transition group-open:rotate-45">+</span>
                </summary>
                <p className="mt-4 max-w-2xl leading-relaxed text-[#4a4658]">{a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      <footer className="mx-auto max-w-7xl px-5 py-14 sm:px-8">
        <div className="flex flex-col justify-between gap-10 md:flex-row">
          <div>
            <Logo className="text-[19px]" />
            <p className="mt-3 max-w-xs text-sm text-[#77748a]">The AI website builder for small businesses and agencies, built in the UK.</p>
            <LanguageButton variant="pill" className="mt-5" />
          </div>
          <div className="grid grid-cols-2 gap-12 text-sm sm:grid-cols-3">
            <div className="space-y-2.5"><p className="font-semibold">Product</p><a href="#apps" className="block text-[#4a4658] hover:text-[#151420]">Apps</a><a href="#agencies" className="block text-[#4a4658] hover:text-[#151420]">For agencies</a><a href="#features" className="block text-[#4a4658] hover:text-[#151420]">Features</a><Link href="/learn" className="block text-[#4a4658] hover:text-[#151420]">Free courses</Link><a href="#pricing" className="block text-[#4a4658] hover:text-[#151420]">Pricing</a><Link href={marketingHref("/about")} className="block text-[#4a4658] hover:text-[#151420]">About Caspa Studio</Link></div>
            <div className="space-y-2.5"><p className="font-semibold">Start</p><a href={appHref("/app/create")} className="block text-[#4a4658] hover:text-[#151420]">Describe your business</a><a href={appHref("/app/create?mode=url")} className="block text-[#4a4658] hover:text-[#151420]">Redesign a website</a><a href={appHref("/app/templates")} className="block text-[#4a4658] hover:text-[#151420]">Themes Library</a><Link href={marketingHref(ENTERPRISE_HREF)} className="block text-[#4a4658] hover:text-[#151420]">Enterprise</Link></div>
            <div className="space-y-2.5"><p className="font-semibold">Account</p><a href={loginHref} className="block text-[#4a4658] hover:text-[#151420]">Log in</a><a href="/admin/command" className="block text-[#4a4658] hover:text-[#151420]">Admin page</a><a href={appHref("/signup")} className="inline-flex items-center gap-1 text-[#4a4658] hover:text-[#151420]">Create account <ArrowUpRight className="size-3.5" /></a></div>
          </div>
        </div>
        <p className="mt-14 border-t border-line pt-6 text-sm text-[#77748a]">© {new Date().getFullYear()} Caspa Studio. All rights reserved.</p>
      </footer>
    </div>
  );
}
