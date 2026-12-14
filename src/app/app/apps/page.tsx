import type { Metadata } from "next";
import { getCurrentSite } from "@/lib/current-site";
import Link from "next/link";
import { ArrowRight, Blocks, ShieldCheck, Zap } from "lucide-react";
import { AppIcon } from "@/components/app/AppIcon";
import { getContext } from "@/lib/data";
import { createClient } from "@/lib/supabase/server";
import { APPS, CATEGORY_LABEL, type AppDef } from "@/lib/apps/catalog";
import { AppRow, GetPill } from "@/components/app/AppStoreBits";

import { cookies } from "next/headers";
import { MODE_COOKIE, readMode } from "@/lib/modes";

export const metadata: Metadata = { title: "Apps" };

export default async function AppStorePage() {
  const ctx = await getContext();
  const supabase = await createClient();
  // Apps are added to one website at a time: the one picked in the switcher.
  const site = await getCurrentSite();
  const { data: installs } = await supabase.from("site_apps").select("app_id,site_id,enabled").eq("workspace_id", ctx.workspace.id).eq("site_id", site?.id ?? "00000000-0000-0000-0000-000000000000");
  const installedOn = (appId: string) => (installs ?? []).filter((i) => i.app_id === appId).length;
  // An app already on this website opens straight to its dashboard.
  const open = (appId: string) => (site && installedOn(appId) ? `/app/apps/${appId}/${site.id}` : `/app/apps/${appId}`);
  const app = (id: string) => APPS.find((a) => a.id === id)!;
  const grow = APPS.filter((a) => a.category !== "build");
  // Website mode leads with website types; Marketing mode with the apps that bring in customers.
  const mode = readMode((await cookies()).get(MODE_COOKIE)?.value);
  const growTitle = mode === "web" ? "Marketing apps" : "Grow your business";

  return (
    <div className="animate-fade-up">
      <header className="mb-7">
        {site && <p className="text-[12.5px] font-semibold uppercase tracking-[0.12em] text-ink-3">{`For ${site.name}`}</p>}
        <h1 className="mt-1 text-[2.4rem] font-bold leading-none tracking-[-0.035em]">Apps</h1>
        <p className="mt-3 max-w-2xl text-[15px] text-ink-2">Add powerful features to this website. Install in a tap, switch on or off whenever you like. Each app is set up for this website only.</p>
      </header>

      {mode === "web" ? <>
      <WebsiteTypes installedOn={installedOn} open={open} />

      <section className="mb-12">
        <div className="mb-2 flex items-end justify-between border-b border-line pb-3">
          <h2 className="text-[1.45rem] font-bold tracking-[-0.025em]">{growTitle}</h2>
          <p className="text-[13px] text-ink-3">{`${grow.length} apps`}</p>
        </div>
        <div className="grid gap-x-10 md:grid-cols-2">
          {grow.map((a) => <AppRow key={a.id} app={a} href={open(a.id)} open={installedOn(a.id) > 0} sub={installedOn(a.id) > 0 ? `${CATEGORY_LABEL[a.category]} · On this website` : a.tagline} />)}
        </div>
      </section>

      {/* "Today"-style editorial cards */}
      <div className="mb-12 grid gap-5 lg:grid-cols-[1.6fr_1fr]">
        <StoryCard app={app("automations")} eyebrow="Featured" title="Let the follow-ups run themselves." text="When someone books, reviews or signs up, workflows do the next step for you." href="/app/workflows" open={installedOn("automations") > 0} big />
        <StoryCard app={app("bookings")} eyebrow="Most useful" title="Take bookings while you sleep." text={app("bookings").tagline} href={open("bookings")} open={installedOn("bookings") > 0} />
      </div>

      </> : <>
      {/* "Today"-style editorial cards */}
      <div className="mb-12 grid gap-5 lg:grid-cols-[1.6fr_1fr]">
        <StoryCard app={app("automations")} eyebrow="Featured" title="Let the follow-ups run themselves." text="When someone books, reviews or signs up, workflows do the next step for you." href="/app/workflows" open={installedOn("automations") > 0} big />
        <StoryCard app={app("bookings")} eyebrow="Most useful" title="Take bookings while you sleep." text={app("bookings").tagline} href={open("bookings")} open={installedOn("bookings") > 0} />
      </div>

      <section className="mb-12">
        <div className="mb-2 flex items-end justify-between border-b border-line pb-3">
          <h2 className="text-[1.45rem] font-bold tracking-[-0.025em]">{growTitle}</h2>
          <p className="text-[13px] text-ink-3">{`${grow.length} apps`}</p>
        </div>
        <div className="grid gap-x-10 md:grid-cols-2">
          {grow.map((a) => <AppRow key={a.id} app={a} href={open(a.id)} open={installedOn(a.id) > 0} sub={installedOn(a.id) > 0 ? `${CATEGORY_LABEL[a.category]} · On this website` : a.tagline} />)}
        </div>
      </section>

      <WebsiteTypes installedOn={installedOn} open={open} />

      </>}

      <BetterTogether />

      <div className="mt-10 grid gap-4 sm:grid-cols-3">
        {[{ icon: Zap, t: "One tap to install", d: "Apps set themselves up from your website's content." },
          { icon: ShieldCheck, t: "You stay in control", d: "See what an app changes before you add it. Switch it off any time." },
          { icon: Blocks, t: "Per website", d: "Each website has its own apps, settings and data." }].map((x) => (
          <div key={x.t} className="flex gap-3">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-[10px] bg-panel text-ink-2 shadow-card"><x.icon className="size-4" /></span>
            <div><p className="text-[14px] font-semibold">{x.t}</p><p className="mt-0.5 text-[13px] leading-relaxed text-ink-3">{x.d}</p></div>
          </div>
        ))}
      </div>
    </div>
  );
}

/** A big editorial card, like an app store's daily story: the app's colours as art, a headline, and the app underneath. */
function StoryCard({ app, eyebrow, title, text, href, open, big }: { app: AppDef; eyebrow: string; title: string; text: string; href: string; open: boolean; big?: boolean }) {
  const [a, b] = app.colors;
  return (
    <Link href={href} className={`group relative isolate flex flex-col justify-between overflow-hidden rounded-[28px] p-7 text-white shadow-[0_30px_60px_-30px_rgba(15,23,42,.55)] transition duration-500 hover:-translate-y-1 hover:shadow-[0_40px_80px_-30px_rgba(15,23,42,.6)] ${big ? "min-h-[380px] sm:p-9" : "min-h-[380px]"}`} style={{ background: `linear-gradient(150deg, ${a} 0%, ${b} 70%)` }}>
      {/* Art: the app's icon, oversized and soft, floating in its own colours */}
      <div aria-hidden className="pointer-events-none absolute -end-12 -top-10 -z-10 opacity-50 transition duration-700 group-hover:scale-105 group-hover:-rotate-3">
        <AppIcon app={app} size={big ? 240 : 190} className="rotate-12" />
      </div>
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(80%_60%_at_0%_100%,rgba(0,0,0,.35),transparent_70%)]" />
      <div>
        <p className="text-[12.5px] font-bold uppercase tracking-[0.12em] text-white/75">{eyebrow}</p>
        <h2 className={`mt-2 max-w-[68%] font-bold leading-[1.05] tracking-[-0.03em] ${big ? "text-[2.2rem] sm:text-[2.6rem]" : "text-[1.9rem]"}`}>{title}</h2>
      </div>
      <div className="mt-8 flex items-center gap-3.5 rounded-2xl bg-black/15 p-3 backdrop-blur-md">
        <AppIcon app={app} size={48} />
        <span className="min-w-0 flex-1"><span className="block text-[15px] font-semibold">{app.name}</span><span className="block line-clamp-2 text-[12.5px] leading-snug text-white/75">{text}</span></span>
        <GetPill open={open} light />
      </div>
    </Link>
  );
}

/** Apps that turn a website into a directory, property site, SaaS site, events or careers site. */
function WebsiteTypes({ installedOn, open }: { installedOn: (id: string) => number; open: (id: string) => string }) {
  const types = APPS.filter((a) => a.category === "build");
  return (
    <section className="mb-12">
      <div className="mb-4 border-b border-line pb-3">
        <h2 className="text-[1.45rem] font-bold tracking-[-0.025em]">Website types</h2>
        <p className="mt-0.5 text-[13.5px] text-ink-3">Turn this website into a directory, a property site and more, or start a new website with one built in.</p>
      </div>
      <div className="-mx-1 flex snap-x snap-mandatory gap-4 overflow-x-auto px-1 pb-4 [scrollbar-width:thin]">
        {types.map((app) => {
          const n = installedOn(app.id);
          const [c0, c1] = app.colors;
          return (
            <div key={app.id} className="group relative flex w-[270px] shrink-0 snap-start flex-col overflow-hidden rounded-[24px] bg-panel shadow-card transition duration-300 hover:-translate-y-1 hover:shadow-lift">
              <div className="relative flex h-36 items-center justify-center overflow-hidden" style={{ background: `linear-gradient(150deg, ${c0}33, ${c1}55)` }}>
                <div aria-hidden className="absolute -bottom-10 -end-6 opacity-40 blur-[2px]"><AppIcon app={app} size={120} className="rotate-12" /></div>
                <AppIcon app={app} size={76} className="relative transition duration-300 group-hover:scale-105" />
              </div>
              <div className="flex flex-1 flex-col p-5">
                <div className="flex items-center justify-between gap-2">
                  <Link href={open(app.id)} className="truncate text-[16px] font-semibold tracking-[-0.01em] after:absolute after:inset-0">{app.name}</Link>
                  <GetPill open={n > 0} />
                </div>
                <p className="mt-2 flex-1 text-[13px] leading-relaxed text-ink-3">{app.tagline}</p>
                {app.starter && (
                  <Link href={`/app/create?app=${app.id}`} className="relative z-10 mt-4 inline-flex items-center gap-1.5 text-[13px] font-semibold text-accent hover:underline">
                    {app.starter.label}<ArrowRight className="size-3.5" />
                  </Link>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}

/** How the apps feed each other: visitors act on the website, Contacts files them, Automations does the next step. */
function BetterTogether() {
  const app = (id: string) => APPS.find((a) => a.id === id)!;
  const node = (id: string, note: string) => (
    <Link href={`/app/apps/${id}`} className="group flex items-center gap-3 rounded-2xl bg-white/[.06] p-3 ring-1 ring-inset ring-white/10 transition hover:bg-white/[.1]">
      <AppIcon app={app(id)} size={36} />
      <span className="min-w-0"><span className="block text-[13.5px] font-semibold text-white">{app(id).name}</span><span className="block truncate text-[12px] text-white/55">{note}</span></span>
    </Link>
  );
  return (
    <section className="relative mb-10 overflow-hidden rounded-[22px] bg-[#0f0d1f] p-6 text-white shadow-lift sm:p-8">
      <div aria-hidden className="pointer-events-none absolute inset-0 bg-[radial-gradient(50%_80%_at_0%_0%,rgba(116,106,205,.35),transparent_60%),radial-gradient(40%_70%_at_100%_100%,rgba(135,126,212,.25),transparent_60%)]" />
      <div className="relative">
        <p className="text-[12px] font-semibold uppercase tracking-[0.14em] text-[#bfb9f4]">Better together</p>
        <h2 className="mt-2 max-w-2xl text-[1.5rem] font-semibold leading-tight tracking-[-0.02em]">Every app feeds the next. Set it up once and your website runs the follow-up for you.</h2>
        <div className="mt-7 grid items-center gap-3 lg:grid-cols-[1fr_auto_1fr_auto_1fr]">
          <div className="space-y-2">
            {node("bookings", "Someone books a visit")}
            {node("reviews", "Someone leaves a review")}
            {node("signups", "Someone joins your list")}
          </div>
          <ArrowRight aria-hidden className="mx-auto size-5 rotate-90 text-white/40 lg:rotate-0" />
          <div className="space-y-2">
            {node("contacts", "Everyone lands in one list")}
            {node("seo", "Ratings reach Google")}
          </div>
          <ArrowRight aria-hidden className="mx-auto size-5 rotate-90 text-white/40 lg:rotate-0" />
          <div className="space-y-2">
            {node("automations", "Does the next step")}
            <div className="flex flex-wrap gap-1.5 px-1">
              {["Confirm bookings", "Publish 5★ reviews", "Tag & stage contacts", "Slack · Discord · Teams", "Zapier · Make · n8n"].map((t) => (
                <span key={t} className="rounded-full bg-white/10 px-2.5 py-1 text-[11.5px] font-medium text-white/80">{t}</span>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
