import {
  ArrowRight, BarChart3, CalendarCheck, Check, CircleCheck, Globe, History, Inbox, Mail, MessageSquareText, MousePointerClick,
  Search, Smartphone, Ticket, Sparkles, Star, Tag, Users, Workflow, Zap, PenLine, Rss, Menu,
} from "lucide-react";
import { SiteRenderer } from "@/components/site/SiteRenderer";
import { Thumbnail } from "@/components/site/Thumbnail";
import { AppIcon } from "@/components/app/AppIcon";
import { AppRow } from "@/components/app/AppStoreBits";
import { DemoVideo } from "@/components/marketing/DemoVideo";
import { DOMAINS, appHref } from "@/lib/domains";
import type { SiteDoc } from "@/lib/site/schema";
import type { AppDef as App } from "@/lib/apps/catalog";

/*
 * The homepage story below the hero: Build it, Run it, Grow it. Each section has its own look
 * (white, tinted, bento) so the page is easy to scan. Previews of websites are rendered live by
 * the real generator; the dashboard, review and chart pictures are drawn in HTML and labelled
 * as examples, so nothing here pretends to be a customer's real numbers.
 */

export function BrowserFrame({ url, children, dark }: { url: string; children: React.ReactNode; dark?: boolean }) {
  return (
    <div className={`overflow-hidden rounded-[14px] ${dark ? "bg-[#2a2620] ring-1 ring-white/10" : "bg-white ring-1 ring-black/[.06]"} shadow-[0_40px_100px_-30px_rgba(0,0,0,.45)]`}>
      <div className={`flex items-center gap-1.5 px-3.5 py-2.5 ${dark ? "border-b border-white/10" : "border-b border-black/5 bg-[#f6f5f8]"}`}>
        <span className="size-2.5 rounded-full bg-[#ff5f57]" /><span className="size-2.5 rounded-full bg-[#febc2e]" /><span className="size-2.5 rounded-full bg-[#28c840]" />
        <span className={`ms-3 flex-1 truncate rounded-md px-2.5 py-1 text-center text-[11px] ${dark ? "bg-white/5 text-white/50" : "bg-white text-[#64748b]"}`}>{url}</span>
      </div>
      {children}
    </div>
  );
}

function Eyebrow({ n, label, tone = "#1d4ed8" }: { n: string; label: string; tone?: string }) {
  return (
    <p className="inline-flex items-center gap-2.5 text-[13px] font-semibold uppercase tracking-[0.16em]" style={{ color: tone }}>
      <span className="flex size-7 items-center justify-center rounded-full text-[12px] text-white" style={{ background: tone }}>{n}</span>{label}
    </p>
  );
}

const ExampleTag = ({ dark }: { dark?: boolean }) => (
  <span className={`rounded-full px-2 py-0.5 text-[10.5px] font-semibold uppercase tracking-wide ${dark ? "bg-white/10 text-white/60" : "bg-black/[.05] text-[#64748b]"}`}>Example</span>
);

/* ================================================================ 1. Build it */

export function BuildSection({ doc, prompt, address }: { doc: SiteDoc; prompt: string; address: string }) {
  const made = [
    { icon: Globe, t: `${doc.pages.length} pages`, desc: doc.pages.map((p) => p.title).join(", ") },
    { icon: MessageSquareText, t: "Words written for you", desc: "Headlines, services and calls to action in plain, friendly English." },
    { icon: Sparkles, t: "Photos chosen for you", desc: "Professional photos that suit your kind of business." },
    { icon: Smartphone, t: "Looks right on phones", desc: "Every page works on phones, tablets and computers." },
  ];
  return (
    <section id="build" className="scroll-mt-24 py-24 sm:py-32">
      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        <div className="mx-auto max-w-3xl text-center">
          <Eyebrow n="1" label="Build it" />
          <h2 className="mt-5 text-[2.5rem] font-semibold leading-[1.03] tracking-[-0.04em] text-balance sm:text-[3.6rem]">A complete website from one sentence.</h2>
          <p className="mx-auto mt-5 max-w-2xl text-lg leading-relaxed text-[#475569]">No templates to wrestle with, no blank pages, no designer to brief. Tell Maxxe what you do and where, and in a few minutes you have a finished website you can show customers.</p>
        </div>

        {/* Sentence in, website out */}
        <div className="mt-16 grid items-center gap-8 lg:grid-cols-[1fr_auto_1.35fr]">
          <div className="rounded-[26px] bg-[#f3f6fc] p-6 ring-1 ring-[#1d4ed8]/10 sm:p-8">
            <p className="text-[12.5px] font-semibold uppercase tracking-[0.14em] text-[#64748b]">You type</p>
            <div className="mt-4 rounded-2xl bg-white p-4 text-[16.5px] leading-snug text-[#0f172a] shadow-[0_14px_34px_-22px_rgba(23,37,84,.5)] ring-1 ring-black/[.05]">
              <Sparkles className="mb-2 size-4 text-accent" />&ldquo;{prompt}&rdquo;
            </div>
            <p className="mt-7 text-[12.5px] font-semibold uppercase tracking-[0.14em] text-[#64748b]">You get</p>
            <ul className="mt-4 space-y-3.5">
              {made.map((m) => (
                <li key={m.t} className="flex gap-3">
                  <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-white text-[#1d4ed8] ring-1 ring-black/[.05]"><m.icon className="size-4" /></span>
                  <span className="min-w-0"><span className="block text-[15px] font-semibold">{m.t}</span><span className="block text-[14px] leading-snug text-[#5d596b]">{m.desc}</span></span>
                </li>
              ))}
            </ul>
          </div>
          <div aria-hidden className="mx-auto flex size-12 rotate-90 items-center justify-center rounded-full bg-[#0f172a] text-white shadow-lg lg:rotate-0"><ArrowRight className="size-5" /></div>
          <div className="relative">
            <BrowserFrame url={address}>
              <Thumbnail aspect={0.66}><SiteRenderer doc={doc} page={doc.pages[0]} basePath="#" mode="thumb" /></Thumbnail>
            </BrowserFrame>
            <span className="absolute -bottom-4 start-4 inline-flex items-center gap-2 rounded-full bg-white px-3.5 py-2 text-[13px] font-semibold shadow-[0_14px_30px_-14px_rgba(19,16,41,.4)] ring-1 ring-black/[.06]">
              <span className="size-2 rounded-full bg-[#28c840]" />Live on a free .caspa.website address
            </span>
          </div>
        </div>
        <p className="mt-10 text-center text-[12.5px] text-[#64748b]">This preview was made by Maxxe from the sentence on the left.</p>

        {/* Then make it yours */}
        <div className="mt-20 grid gap-5 md:grid-cols-3">
          <div className="flex flex-col rounded-[26px] bg-[#fbeee4] p-7">
            <MousePointerClick className="size-6 text-[#c2621f]" />
            <h3 className="mt-5 text-[1.35rem] font-semibold tracking-[-0.02em]">Click to change anything</h3>
            <p className="mt-2 text-[15px] leading-relaxed text-[#475569]">Click on any words or photo to change them. Drag sections into place. No code, no settings menus.</p>
            <div aria-hidden className="mt-6 rounded-2xl bg-white p-4 shadow-sm">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-[#64748b]">Headline</p>
              <p className="mt-1 rounded-md px-1 text-[17px] font-semibold outline-2 outline-dashed outline-[#c2621f]/60">Grooming your dog will love<span className="ms-0.5 inline-block h-5 w-0.5 animate-pulse bg-[#0f172a] align-middle" /></p>
            </div>
          </div>
          <div className="flex flex-col rounded-[26px] bg-[#0d0c16] p-7 text-white">
            <Sparkles className="size-6 text-[#bfd4fd]" />
            <h3 className="mt-5 text-[1.35rem] font-semibold tracking-[-0.02em]">Or just ask</h3>
            <p className="mt-2 text-[15px] leading-relaxed text-white/65">Ask for changes in plain English. You see a preview first, then keep it or throw it away.</p>
            <div aria-hidden className="mt-6 space-y-2">
              {["Make it feel more premium", "Add a pricing page", "Use navy and gold"].map((t, i) => (
                <p key={t} className={`w-fit max-w-full rounded-2xl px-3.5 py-2 text-[14px] ${i % 2 ? "ms-auto bg-[#2563eb] text-white" : "bg-white/10 text-white/85"}`}>{t}</p>
              ))}
            </div>
          </div>
          <div className="flex flex-col rounded-[26px] bg-[#eef6f1] p-7">
            <History className="size-6 text-[#1f7a4d]" />
            <h3 className="mt-5 text-[1.35rem] font-semibold tracking-[-0.02em]">Nothing is ever lost</h3>
            <p className="mt-2 text-[15px] leading-relaxed text-[#475569]">Every save is kept. Went too far? Roll back to an earlier version in one click.</p>
            <ol aria-hidden className="mt-6 space-y-2 text-[13.5px]">
              {[["Changed the colours", "now"], ["Added a pricing page", "earlier"], ["First version", "first"]].map(([t, w], i) => (
                <li key={t} className="flex items-center gap-3 rounded-xl bg-white px-3.5 py-2.5 shadow-sm">
                  <span className={`size-2 rounded-full ${i === 0 ? "bg-[#1f7a4d]" : "bg-black/20"}`} /><span className="flex-1 font-medium">{t}</span><span className="text-[#64748b]">{w}</span>
                </li>
              ))}
            </ol>
          </div>
        </div>

        {/* The real recording */}
        <div id="demo" className="mt-20 scroll-mt-24">
          <div className="mb-6 flex flex-col items-start justify-between gap-3 sm:flex-row sm:items-end">
            <h3 className="text-[1.7rem] font-semibold tracking-[-0.03em]">Watch a website get made</h3>
            <p className="text-[14px] text-[#64748b]">Real recording of Maxxe, sped up to fit.</p>
          </div>
          <BrowserFrame url="Maxxe" dark><DemoVideo /></BrowserFrame>
        </div>
      </div>
    </section>
  );
}

/* ================================================================ 2. Run it */

const INBOX: { icon: typeof Inbox; label: string; who: string; text: string; action: string; tone: string }[] = [
  { icon: Ticket, label: "Event RSVP", who: "Priya S.", text: "2 places at Saturday's baking class", action: "View", tone: "#0f766e" },
  { icon: CalendarCheck, label: "Booking", who: "Tom H.", text: "Cake tasting, Saturday 10:30", action: "Confirm", tone: "#1d4ed8" },
  { icon: Inbox, label: "Enquiry", who: "Alex M.", text: "Do you make wedding cakes?", action: "Reply", tone: "#c2621f" },
  { icon: Star, label: "Review", who: "Jo P.", text: "★★★★★ The best sourdough in town", action: "Publish", tone: "#b45309" },
  { icon: Mail, label: "Sign-up", who: "sam@…", text: "Joined your email list", action: "View", tone: "#7c3aed" },
];

const RUN_BENEFITS = [
  { icon: Inbox, t: "One place to check", desc: "Bookings, enquiries, reviews, RSVPs and sign-ups arrive in your dashboard, not five different inboxes." },
  { icon: CircleCheck, t: "Act in a click", desc: "Confirm a booking, reply to an enquiry or publish a review, right where it lands." },
  { icon: Users, t: "Know every customer", desc: "Contacts fills itself with everyone who gets in touch, so you always know who they are and what they asked." },
  { icon: BarChart3, t: "See what's working", desc: "Visitors, top pages and where people came from, with no cookie banner needed." },
];

export function RunSection({ apps, isNew }: { apps: App[]; isNew: Set<string> }) {
  return (
    <section id="run" className="scroll-mt-24 overflow-x-clip bg-[linear-gradient(180deg,#f4f2ff_0%,#f8f7fc_100%)] py-24 sm:py-32">
      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        <div className="grid gap-14 lg:grid-cols-[1fr_1.25fr] lg:items-center">
          <div>
            <Eyebrow n="2" label="Run it" tone="#0f766e" />
            <h2 className="mt-5 text-[2.5rem] font-semibold leading-[1.03] tracking-[-0.04em] text-balance sm:text-[3.4rem]">Your whole business, in one simple dashboard.</h2>
            <p className="mt-5 max-w-xl text-lg leading-relaxed text-[#475569]">Your website doesn&apos;t just sit there. It takes bookings, enquiries and sign-ups for you, and everything comes back to one place you can check from your phone.</p>
            <ul className="mt-9 grid gap-5 sm:grid-cols-2">
              {RUN_BENEFITS.map((b) => (
                <li key={b.t}>
                  <span className="flex size-10 items-center justify-center rounded-xl bg-white text-[#0f766e] shadow-sm ring-1 ring-black/[.04]"><b.icon className="size-5" /></span>
                  <span className="mt-3 block text-[16px] font-semibold">{b.t}</span>
                  <span className="mt-1 block text-[14.5px] leading-snug text-[#5d596b]">{b.desc}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Drawn dashboard: an example of what lands in it */}
          <div className="relative">
            <div className="pointer-events-none absolute -inset-6 -z-10 rounded-[40px] bg-[radial-gradient(60%_60%_at_60%_40%,rgba(15,118,110,.16),transparent_70%)]" />
            <BrowserFrame url={DOMAINS?.app.host ?? "Maxxe"}>
              <div className="flex">
                <div aria-hidden className="hidden w-40 shrink-0 space-y-1 border-e border-black/5 bg-[#faf9fc] p-3 text-[12.5px] sm:block">
                  {["My websites", "Workflows", "Enquiries", "Analytics", "Apps"].map((t, i) => (
                    <p key={t} className={`rounded-lg px-2.5 py-1.5 ${i === 2 ? "bg-white font-semibold shadow-sm" : "text-[#5d596b]"}`}>{t}</p>
                  ))}
                </div>
                <div className="min-w-0 flex-1 p-4 sm:p-5">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-[15px] font-semibold">Today</p>
                    <ExampleTag />
                  </div>
                  <ul className="mt-3 space-y-2">
                    {INBOX.map((r) => (
                      <li key={r.label} className="flex items-center gap-3 rounded-xl bg-white px-3 py-2.5 ring-1 ring-black/[.06]">
                        <span className="flex size-9 shrink-0 items-center justify-center rounded-lg text-white" style={{ background: r.tone }}><r.icon className="size-4" /></span>
                        <span className="min-w-0 flex-1">
                          <span className="block text-[12px] font-semibold" style={{ color: r.tone }}>{r.label} · <span className="text-[#5d596b]">{r.who}</span></span>
                          <span className="block truncate text-[13.5px]">{r.text}</span>
                        </span>
                        <span className="hidden shrink-0 rounded-full bg-[#0f172a] px-3 py-1 text-[12px] font-semibold text-white sm:inline">{r.action}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </BrowserFrame>
          </div>
        </div>

        {/* Apps */}
        <div id="apps" className="mt-24 scroll-mt-24">
          <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
            <div className="max-w-2xl">
              <h3 className="text-[2rem] font-semibold leading-[1.08] tracking-[-0.035em] sm:text-[2.5rem]">Add the tools you need, in one tap.</h3>
              <p className="mt-3 text-[16.5px] text-[#475569]">Each app adds a feature to your website and a page to your dashboard. No plugins to install, no extra logins, nothing to connect.</p>
            </div>
            <a href={appHref("/app/apps")} className="inline-flex shrink-0 items-center gap-1.5 text-[15px] font-semibold underline-offset-4 hover:underline">See all apps<ArrowRight className="size-4" /></a>
          </div>
          <div className="mt-12 grid items-start gap-10 lg:grid-cols-[340px_1fr] lg:gap-14">
            {/* A phone home screen with every app on it */}
            <div aria-hidden className="mx-auto w-full max-w-[320px] rounded-[48px] bg-[#0f172a] p-3 shadow-[0_50px_100px_-40px_rgba(31,26,77,.6)]">
              <div className="relative overflow-hidden rounded-[38px] bg-[linear-gradient(160deg,#c9c1ff_0%,#f1c6e7_45%,#ffd9b0_100%)] px-5 pb-8 pt-12">
                <span className="absolute start-1/2 top-3 h-6 w-24 -translate-x-1/2 rounded-full bg-[#0f172a] rtl:translate-x-1/2" />
                <div className="grid grid-cols-4 gap-x-3 gap-y-5">
                  {apps.map((a) => (
                    <span key={a.id} className="flex flex-col items-center gap-1.5">
                      <AppIcon app={a} size={54} />
                      <span className="w-full truncate text-center text-[10px] font-medium text-[#0f172a]/80">{a.name}</span>
                    </span>
                  ))}
                </div>
                <div className="mt-8 flex justify-center gap-1.5"><span className="size-1.5 rounded-full bg-[#0f172a]/70" /><span className="size-1.5 rounded-full bg-[#0f172a]/25" /></div>
              </div>
            </div>
            {/* App store list */}
            <div className="rounded-[28px] bg-white p-4 shadow-[0_24px_60px_-34px_rgba(31,26,77,.4)] ring-1 ring-black/[.05] sm:p-6">
              <div className="grid gap-x-8 sm:grid-cols-2">
                {apps.map((a) => (
                  <AppRow key={a.id} app={a} href={appHref(`/app/apps/${a.id}`)} external size={56}
                    sub={isNew.has(a.id) ? `New · ${a.tagline}` : a.tagline} />
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ================================================================ 3. Grow it */

const FLOW: { icon: typeof Zap; label: string; text: string }[] = [
  { icon: CalendarCheck, label: "When", text: "Someone books" },
  { icon: CircleCheck, label: "Then", text: "Confirm the booking" },
  { icon: Tag, label: "Then", text: "Tag them \"Customer\"" },
  { icon: MessageSquareText, label: "Then", text: "Send a message to Slack" },
];

export function GrowSection() {
  const bars = [38, 52, 46, 64, 58, 76, 88];
  return (
    <section id="grow" className="scroll-mt-24 py-24 sm:py-32">
      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        <div className="max-w-3xl">
          <Eyebrow n="3" label="Grow it" tone="#b45309" />
          <h2 className="mt-5 text-[2.5rem] font-semibold leading-[1.03] tracking-[-0.04em] text-balance sm:text-[3.6rem]">Win more customers, with less chasing.</h2>
          <p className="mt-5 max-w-2xl text-lg leading-relaxed text-[#475569]">Good reviews, a list of people who want to hear from you, and follow-ups that happen on their own. The jobs that grow a business, without adding to your day.</p>
        </div>

        <div className="mt-14 grid gap-5 lg:grid-cols-6">
          {/* Workflows */}
          <div className="relative overflow-hidden rounded-[28px] bg-[#0f172a] p-7 text-white sm:p-10 lg:col-span-4">
            <div className="pointer-events-none absolute -end-24 -top-24 size-80 rounded-full bg-[#2563eb]/40 blur-3xl" />
            <div className="relative flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-[13px] font-semibold text-[#cadcfc]"><Workflow className="size-4" />Workflows</span>
              <span className="rounded-full bg-white/10 px-2.5 py-1 text-[11.5px] font-semibold text-white/60">Free on every plan</span>
            </div>
            <h3 className="relative mt-5 max-w-lg text-[1.9rem] font-semibold leading-[1.1] tracking-[-0.03em] sm:text-[2.2rem]">The follow-ups happen on their own.</h3>
            <p className="relative mt-3 max-w-lg text-[15.5px] leading-relaxed text-white/65">Pick what starts it and what should happen next, in plain English. Workflows run every time, even when you&apos;re busy with customers.</p>
            <ol className="relative mt-8 grid gap-2 sm:grid-cols-4">
              {FLOW.map((s, i) => (
                <li key={s.text} className="relative rounded-2xl bg-white/[.07] p-4 ring-1 ring-inset ring-white/10">
                  <span className={`flex size-9 items-center justify-center rounded-xl ${i === 0 ? "bg-[#f5b544] text-[#0f172a]" : "bg-[#2563eb] text-white"}`}><s.icon className="size-4" /></span>
                  <span className="mt-3 block text-[11px] font-semibold uppercase tracking-wide text-white/45">{s.label}</span>
                  <span className="mt-0.5 block text-[14px] font-medium leading-snug">{s.text}</span>
                  {i < FLOW.length - 1 && <ArrowRight aria-hidden className="absolute -end-2.5 top-1/2 z-10 hidden size-4 -translate-y-1/2 text-white/40 sm:block rtl:rotate-180" />}
                </li>
              ))}
            </ol>
            <a href={appHref("/app/workflows")} className="relative mt-8 inline-flex h-11 items-center gap-2 rounded-full bg-white px-5 text-[14.5px] font-semibold text-[#0f172a] transition hover:bg-white/90">See ready-made workflows<ArrowRight className="size-4" /></a>
          </div>

          {/* Reviews */}
          <div className="flex flex-col rounded-[28px] bg-[#fdf3e1] p-7 sm:p-9 lg:col-span-2">
            <Star className="size-6 text-[#b45309]" />
            <h3 className="mt-5 text-[1.5rem] font-semibold tracking-[-0.025em]">Reviews that win trust</h3>
            <p className="mt-2 text-[15px] leading-relaxed text-[#475569]">Customers leave star reviews on your website. You choose which ones to show, and your average rating is added to the details search engines read.</p>
            <div aria-hidden className="mt-auto pt-6">
              <div className="rounded-2xl bg-white p-4 shadow-[0_16px_34px_-22px_rgba(120,70,10,.5)]">
                <div className="flex items-center justify-between"><span className="text-[15px] tracking-[2px] text-[#f5a524]">★★★★★</span><ExampleTag /></div>
                <p className="mt-2 text-[14px] leading-snug">&ldquo;Booked online in a minute and they were brilliant. Will be back.&rdquo;</p>
                <p className="mt-2 text-[12.5px] text-[#64748b]">Jo P.</p>
              </div>
            </div>
          </div>

          {/* Email list */}
          <div className="flex flex-col rounded-[28px] bg-[#eef4ff] p-7 sm:p-9 lg:col-span-2">
            <Mail className="size-6 text-[#7c3aed]" />
            <h3 className="mt-5 text-[1.5rem] font-semibold tracking-[-0.025em]">An email list that builds itself</h3>
            <p className="mt-2 text-[15px] leading-relaxed text-[#475569]">A polite popup or bar invites visitors to join, with an optional reward like a discount code. Download your list any time.</p>
            <div aria-hidden className="mt-auto pt-6">
              <div className="rounded-2xl bg-white p-4 shadow-[0_16px_34px_-22px_rgba(80,50,160,.5)]">
                <p className="text-[14.5px] font-semibold">Get 10% off your first visit</p>
                <div className="mt-3 flex gap-2"><span className="flex-1 rounded-lg bg-[#f4f6fa] px-3 py-2 text-[13px] text-[#8a8796]">you@email.com</span><span className="rounded-lg bg-[#7c3aed] px-3 py-2 text-[13px] font-semibold text-white">Join</span></div>
              </div>
            </div>
          </div>

          {/* Get found */}
          <div className="flex flex-col rounded-[28px] bg-[#eef6f1] p-7 sm:p-9 lg:col-span-2">
            <Search className="size-6 text-[#1f7a4d]" />
            <h3 className="mt-5 text-[1.5rem] font-semibold tracking-[-0.025em]">Get found on Google</h3>
            <p className="mt-2 text-[15px] leading-relaxed text-[#475569]">Page titles, descriptions and a sitemap are done for you. The SEO Booster app helps you improve them, step by step.</p>
            <div aria-hidden className="mt-auto pt-6">
              <div className="theme-light rounded-2xl bg-white p-4 shadow-[0_16px_34px_-22px_rgba(20,90,50,.45)]">
                <p className="truncate text-[12px] text-[#1f7a4d]">yourbusiness.caspa.website</p>
                <p className="mt-0.5 text-[15px] font-medium text-[#1a0dab]">Dog Grooming in Leeds | Your Business</p>
                <p className="mt-1 line-clamp-2 text-[12.5px] text-[#4d5156]">Friendly, professional dog grooming in Leeds. Book online in a minute.</p>
              </div>
            </div>
          </div>

          {/* Analytics */}
          <div className="flex flex-col rounded-[28px] p-7 ring-1 ring-black/[.08] sm:p-9 lg:col-span-2">
            <BarChart3 className="size-6 text-[#1d4ed8]" />
            <h3 className="mt-5 text-[1.5rem] font-semibold tracking-[-0.025em]">Know what&apos;s working</h3>
            <p className="mt-2 text-[15px] leading-relaxed text-[#475569]">See how many people visit, which pages they read and where they came from. Privacy-friendly, with no cookie banner.</p>
            <div aria-hidden className="mt-auto pt-6">
              <div className="rounded-2xl bg-[#f3f6fc] p-4">
                <div className="flex items-center justify-between"><span className="text-[12.5px] font-semibold text-[#5d596b]">Visitors this week</span><ExampleTag /></div>
                <div className="mt-3 flex h-20 items-end gap-1.5">
                  {bars.map((h, i) => <span key={i} className="flex-1 rounded-t-md bg-[#2563eb]" style={{ height: `${h}%`, opacity: 0.45 + i * 0.08 }} />)}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ================================================================ closing call to action */

export function FinalCta({ children }: { children: React.ReactNode }) {
  return (
    <section className="px-5 py-24 sm:px-8 sm:py-28">
      <div className="relative isolate mx-auto max-w-5xl overflow-hidden rounded-[36px] bg-[linear-gradient(135deg,#efedff_0%,#f9f3ff_55%,#fdf3e1_100%)] px-6 py-16 text-center sm:px-12 sm:py-20">
        <div className="pointer-events-none absolute -start-20 -top-20 -z-10 size-72 rounded-full bg-[#2563eb]/15 blur-3xl" />
        <h2 className="mx-auto max-w-2xl text-[2.3rem] font-semibold leading-[1.05] tracking-[-0.04em] text-balance sm:text-[3.2rem]">Ready when you are.</h2>
        <p className="mx-auto mt-4 max-w-xl text-[17px] leading-relaxed text-[#475569]">Describe your business and see your website in minutes. Free to start, with a free .caspa.website address and hosting included.</p>
        <div className="mt-9 flex justify-center">{children}</div>
        <ul className="mx-auto mt-6 flex max-w-xl flex-wrap justify-center gap-x-5 gap-y-2 text-[13.5px] text-[#5d596b]">
          {["No card needed", "No code or design skills", "Change anything later"].map((t) => <li key={t} className="inline-flex items-center gap-1.5"><Check className="size-4 text-[#1d4ed8]" strokeWidth={3} />{t}</li>)}
        </ul>
      </div>
    </section>
  );
}

/** The blog, on the homepage: what it does, shown as a post being written next to the page it makes. */
export function BlogSection() {
  const points = [
    { icon: PenLine, t: "Write it like an email", d: "A title, your words and a photo. Bold, lists and links with one click. No code, no layout to fight." },
    { icon: Menu, t: "On your menu by itself", d: "Start your blog and a Blog page is added to your website and its menu, ready for your first post." },
    { icon: Search, t: "Ready for Google", d: "Every post gets its own address, title and description, and goes into your sitemap so search engines find it." },
    { icon: Rss, t: "Readers can follow along", d: "An RSS feed is made for you, and each post shows its date, reading time and photo." },
  ];
  return (
    <section id="blog" className="scroll-mt-24 bg-[#f3f6fc] py-24 sm:py-32">
      <div className="mx-auto grid max-w-7xl items-center gap-14 px-5 sm:px-8 lg:grid-cols-[1fr_1.05fr]">
        <div>
          <p className="text-[13px] font-semibold uppercase tracking-[0.16em] text-[#64748b]">Blog</p>
          <h2 className="mt-4 text-[2.5rem] font-semibold leading-[1.03] tracking-[-0.04em] text-balance sm:text-[3.4rem]">A blog in one click. Posts as easy as an email.</h2>
          <p className="mt-5 max-w-xl text-lg leading-relaxed text-[#475569]">Share news, tips and offers so customers keep coming back, and give Google more reasons to show your website.</p>
          <ul className="mt-9 grid gap-5 sm:grid-cols-2">
            {points.map((p) => (
              <li key={p.t} className="flex gap-3">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-white text-[#1d4ed8] shadow-sm ring-1 ring-black/[.05]"><p.icon className="size-[18px]" /></span>
                <span><span className="block text-[15.5px] font-semibold">{p.t}</span><span className="mt-1 block text-[14.5px] leading-snug text-[#475569]">{p.d}</span></span>
              </li>
            ))}
          </ul>
          <a href={appHref("/app/blog")} className="mt-10 inline-flex h-12 items-center gap-2 rounded-full bg-[#0f172a] px-6 text-[15px] font-semibold text-white transition hover:bg-[#2b2938]">Start my blog<ArrowRight className="size-4" /></a>
        </div>

        {/* A drawn example of the post editor: labelled, so it never looks like a real customer's post */}
        <div aria-hidden className="relative">
          <div className="rounded-[26px] bg-white p-6 shadow-[0_40px_90px_-40px_rgba(23,37,84,.55)] ring-1 ring-black/[.05] sm:p-8">
            <div className="flex items-center justify-between">
              <span className="rounded-full bg-[#eef3ff] px-2.5 py-1 text-[12px] font-semibold text-[#1d4ed8]">New post</span>
              <span className="text-[12px] text-[#64748b]">Example</span>
            </div>
            <p className="mt-6 text-[1.7rem] font-semibold leading-tight tracking-[-0.03em]">5 ways to keep your dog calm at the groomer</p>
            <div className="mt-5 flex gap-1.5 border-y border-black/[.06] py-2 text-[13px] font-semibold text-[#475569]">
              {["B", "I", "H2", "List", "Link", "Photo"].map((b) => <span key={b} className="rounded-md px-2 py-1 ring-1 ring-black/[.06]">{b}</span>)}
            </div>
            <div className="mt-5 space-y-2.5">
              {[100, 94, 97, 62].map((w, i) => <div key={i} className="h-2.5 rounded-full bg-[#ecebf3]" style={{ width: `${w}%` }} />)}
            </div>
            <div className="mt-6 h-36 rounded-2xl bg-[linear-gradient(135deg,#ffe8d6,#ffd1e0)]" />
            <div className="mt-6 flex items-center justify-between gap-3">
              <span className="text-[13px] text-[#64748b]">3 min read · Saved</span>
              <span className="inline-flex h-10 items-center gap-1.5 rounded-full bg-[#0f172a] px-5 text-[14px] font-semibold text-white"><Check className="size-4" />Publish</span>
            </div>
          </div>
          <div className="absolute -bottom-6 end-4 rounded-2xl bg-white px-4 py-3 text-[13px] shadow-[0_20px_50px_-24px_rgba(23,37,84,.6)] ring-1 ring-black/[.05] sm:-end-6">
            <span className="block font-semibold text-[#0f172a]">yourbusiness.caspa.website/blog</span>
            <span className="block text-[#64748b]">Added to your menu and sitemap</span>
          </div>
        </div>
      </div>
    </section>
  );
}

/**
 * The hero picture: a website Maxxe made, large in a browser window, with two more tilted
 * behind it and the same kind of site on a phone. Every one is rendered live by the real
 * generator, so the picture is exactly what the product makes.
 */
export function HeroShowcase({ main, left, right, phone, address }: { main: SiteDoc; left: SiteDoc; right: SiteDoc; phone: SiteDoc; address: string }) {
  return (
    <div aria-hidden className="relative mx-auto mt-14 max-w-6xl">
      <div className="pointer-events-none absolute inset-x-[8%] -bottom-10 top-16 -z-10 rounded-[50%] bg-[radial-gradient(closest-side,rgba(37,99,235,.28),transparent)] blur-2xl" />
      <div className={`absolute top-10 hidden w-[42%] overflow-hidden rounded-[14px] bg-white shadow-[0_30px_80px_-30px_rgba(31,26,77,.45)] ring-1 ring-black/[.06] lg:block -start-2 origin-bottom-right -rotate-[5deg] opacity-90 rtl:rotate-[5deg]`}>
        <Thumbnail aspect={0.66}><SiteRenderer doc={left} page={left.pages[0]} basePath="#" mode="thumb" /></Thumbnail>
      </div>
      <div className={`absolute top-10 hidden w-[42%] overflow-hidden rounded-[14px] bg-white shadow-[0_30px_80px_-30px_rgba(31,26,77,.45)] ring-1 ring-black/[.06] lg:block -end-2 origin-bottom-left rotate-[5deg] opacity-90 rtl:-rotate-[5deg]`}>
        <Thumbnail aspect={0.66}><SiteRenderer doc={right} page={right.pages[0]} basePath="#" mode="thumb" /></Thumbnail>
      </div>
      <div className="relative mx-auto w-full max-w-[820px] text-start">
        <BrowserFrame url={address}>
          <Thumbnail aspect={0.6}><SiteRenderer doc={main} page={main.pages[0]} basePath="#" mode="thumb" /></Thumbnail>
        </BrowserFrame>
        {/* The same kind of website on a phone */}
        <div className="absolute -bottom-8 -end-3 w-[26%] max-w-[170px] overflow-hidden rounded-[26px] bg-[#0f172a] p-1.5 shadow-[0_30px_60px_-20px_rgba(20,16,50,.6)] sm:-end-10">
          <div className="overflow-hidden rounded-[20px] bg-white">
            <Thumbnail aspect={2} width={390}><SiteRenderer doc={phone} page={phone.pages[0]} basePath="#" mode="thumb" /></Thumbnail>
          </div>
        </div>
        {/* What just happened, in one line */}
        <div className="absolute -start-3 top-[38%] hidden items-center gap-2 rounded-2xl bg-white px-3.5 py-2.5 text-[13px] font-semibold text-[#0f172a] shadow-[0_20px_50px_-20px_rgba(23,37,84,.55)] ring-1 ring-black/[.05] sm:flex sm:-start-8">
          <span className="flex size-6 items-center justify-center rounded-full bg-[#28c840] text-white"><Check className="size-3.5" strokeWidth={3} /></span>Published in one click
        </div>
      </div>
    </div>
  );
}
