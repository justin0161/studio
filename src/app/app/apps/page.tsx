import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Blocks, Check, ShieldCheck, Zap } from "lucide-react";
import { PageHeader } from "@/components/ui";
import { AppIcon } from "@/components/app/AppIcon";
import { getContext } from "@/lib/data";
import { createClient } from "@/lib/supabase/server";
import { APPS, appPrice, CATEGORY_LABEL } from "@/lib/apps/catalog";

export const metadata: Metadata = { title: "Apps" };

export default async function AppStorePage() {
  const ctx = await getContext();
  const supabase = await createClient();
  const [{ data: installs }, { count: siteCount }] = await Promise.all([
    supabase.from("site_apps").select("app_id,site_id,enabled").eq("workspace_id", ctx.workspace.id),
    supabase.from("sites").select("id", { count: "exact", head: true }).eq("workspace_id", ctx.workspace.id).neq("status", "archived"),
  ]);
  const installedOn = (appId: string) => (installs ?? []).filter((i) => i.app_id === appId).length;
  const featured = APPS[0];

  return (
    <div className="animate-fade-up">
      <PageHeader icon={<Blocks />} title="Apps" description="Add powerful features to any of your websites. Install once, switch on or off whenever you like." />

      {/* Featured app */}
      <Link href={`/app/apps/${featured.id}`} className="group relative mb-10 block overflow-hidden rounded-[22px] bg-frame p-7 text-white shadow-lift sm:p-10">
        <div aria-hidden className="pointer-events-none absolute inset-0 bg-[radial-gradient(60%_90%_at_85%_10%,rgba(34,197,94,.28),transparent_60%),radial-gradient(50%_80%_at_100%_100%,rgba(14,165,233,.3),transparent_60%)]" />
        <div aria-hidden className="pointer-events-none absolute inset-0 opacity-[.07] [background-image:linear-gradient(rgba(255,255,255,.6)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,.6)_1px,transparent_1px)] [background-size:32px_32px] [mask-image:radial-gradient(70%_70%_at_80%_30%,#000,transparent)]" />
        <div className="relative grid items-center gap-8 lg:grid-cols-[1.2fr_1fr]">
          <div>
            <p className="text-[12px] font-semibold uppercase tracking-[0.14em] text-[#86efac]">Featured app</p>
            <div className="mt-4 flex items-center gap-4">
              <AppIcon app={featured} size={60} />
              <div>
                <h2 className="text-[1.75rem] font-semibold leading-tight tracking-[-0.03em]">{featured.name}</h2>
                <p className="text-[13.5px] text-white/55">{featured.developer} · {appPrice(featured.id)}</p>
              </div>
            </div>
            <p className="mt-5 max-w-xl text-[15.5px] leading-relaxed text-white/75">{featured.tagline}</p>
            <span className="mt-6 inline-flex h-10 items-center gap-2 rounded-[10px] bg-white px-4 text-sm font-semibold text-zinc-950 transition group-hover:gap-3">
              {installedOn(featured.id) ? "Manage" : "Get the app"}<ArrowRight className="size-4" />
            </span>
          </div>
          {/* A miniature Google result, the thing this app improves */}
          <div aria-hidden className="theme-light hidden rounded-2xl bg-white p-5 text-start text-zinc-950 shadow-pop lg:block">
            <div className="flex items-center gap-2 rounded-full border border-line px-4 py-2 text-[13px] text-ink-3"><span className="size-3 rounded-full border-2 border-ink-3/60" />plumber in leeds</div>
            <div className="mt-4 space-y-4">
              {[{ t: "Your Business | Plumber in Leeds", d: "Fast, friendly plumbing across Leeds. Boilers, leaks and bathrooms. Call 0113 000 0000 for a free quote.", you: true },
                { t: "Another result", d: "", you: false }].map((r) => (
                <div key={r.t} className={r.you ? "" : "opacity-40"}>
                  <div className="flex items-center gap-2"><span className="size-5 rounded-full bg-soft ring-1 ring-line" /><span className="h-2 w-24 rounded bg-soft" /></div>
                  {r.you ? <p className="mt-1.5 text-[16px] font-medium text-[#2f2877]">{r.t}</p> : <span className="mt-2 block h-3 w-3/4 rounded bg-soft" />}
                  {r.you ? <p className="mt-0.5 text-[12.5px] leading-snug text-ink-2">{r.d}</p> : <span className="mt-1.5 block h-2 w-full rounded bg-soft" />}
                  {r.you && <div className="mt-2 flex gap-1.5">{["★ 4.9", "Open today", "Leeds"].map((c) => <span key={c} className="rounded-full bg-soft px-2 py-0.5 text-[11px] font-medium text-ink-2">{c}</span>)}</div>}
                </div>
              ))}
            </div>
          </div>
        </div>
      </Link>

      <WebsiteTypes installedOn={installedOn} />

      <BetterTogether />

      <div className="mb-4 flex items-end justify-between">
        <h2 className="text-[17px] font-semibold tracking-[-0.01em]">Grow your website</h2>
        <p className="text-[13px] text-ink-3">{APPS.filter((a) => a.category !== "build").length} apps</p>
      </div>
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {APPS.filter((a) => a.category !== "build").map((app) => {
          const n = installedOn(app.id);
          return (
            <Link key={app.id} href={`/app/apps/${app.id}`} className="group flex flex-col rounded-[18px] bg-panel p-5 shadow-card transition hover:-translate-y-0.5 hover:shadow-lift">
              <div className="flex items-start gap-4">
                <AppIcon app={app} size={52} />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <p className="truncate text-[15.5px] font-semibold">{app.name}</p>
                    {n > 0 ? <span className="inline-flex items-center gap-1 rounded-full bg-good-soft px-2 py-0.5 text-[11.5px] font-semibold text-good"><Check className="size-3" />Installed</span>
                      : <span className="rounded-full bg-soft px-2 py-0.5 text-[11.5px] font-semibold text-ink-2">{appPrice(app.id)}</span>}
                  </div>
                  <p className="text-[12.5px] text-ink-3">{CATEGORY_LABEL[app.category]}</p>
                </div>
              </div>
              <p className="mt-4 flex-1 text-[13.5px] leading-relaxed text-ink-2">{app.tagline}</p>
              <div className="mt-5 flex items-center justify-between border-t border-line pt-4 text-[13px]">
                <span className="text-ink-3">{n > 0 ? `On ${n} of ${siteCount ?? 0} website${siteCount === 1 ? "" : "s"}` : `By ${app.developer}`}</span>
                <span className="inline-flex items-center gap-1 font-semibold text-accent">{n > 0 ? "Manage" : "View"}<ArrowRight className="size-3.5 transition group-hover:translate-x-0.5" /></span>
              </div>
            </Link>
          );
        })}

      </div>

      <div className="mt-10 grid gap-4 sm:grid-cols-3">
        {[{ icon: Zap, t: "One click to install", d: "Apps set themselves up from your website's content." },
          { icon: ShieldCheck, t: "You stay in control", d: "See what an app changes before you add it. Switch it off any time." },
          { icon: Blocks, t: "Per website", d: "Install an app on just the websites that need it." }].map((x) => (
          <div key={x.t} className="flex gap-3">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-[10px] bg-panel text-ink-2 shadow-card"><x.icon className="size-4" /></span>
            <div><p className="text-[14px] font-semibold">{x.t}</p><p className="mt-0.5 text-[13px] leading-relaxed text-ink-3">{x.d}</p></div>
          </div>
        ))}
      </div>
    </div>
  );
}

/** Apps that turn a website into a shop, directory, property site, SaaS site, events or careers site. */
function WebsiteTypes({ installedOn }: { installedOn: (id: string) => number }) {
  const types = APPS.filter((a) => a.category === "build");
  return (
    <section className="mb-10">
      <div className="mb-4">
        <h2 className="text-[17px] font-semibold tracking-[-0.01em]">Website types</h2>
        <p className="mt-0.5 text-[13.5px] text-ink-3">Turn any website into an online store, a directory and more. Add one to a website you have, or start a new website with it built in.</p>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {types.map((app) => {
          const n = installedOn(app.id);
          return (
            <div key={app.id} className="group relative flex flex-col overflow-hidden rounded-[18px] bg-panel p-5 shadow-card transition hover:-translate-y-0.5 hover:shadow-lift">
              <div className="flex items-center gap-3.5">
                <AppIcon app={app} size={46} />
                <div className="min-w-0 flex-1">
                  <Link href={`/app/apps/${app.id}`} className="block truncate text-[15.5px] font-semibold after:absolute after:inset-0">{app.name}</Link>
                  <p className="text-[12.5px] text-ink-3">{n > 0 ? `On ${n} website${n === 1 ? "" : "s"}` : appPrice(app.id)}</p>
                </div>
                {n > 0 && <Check className="size-4 text-good" aria-label="Installed" />}
              </div>
              <p className="mt-3 flex-1 text-[13.5px] leading-relaxed text-ink-2">{app.tagline}</p>
              {app.starter && (
                <Link href={`/app/create?app=${app.id}`} className="relative z-10 mt-4 inline-flex h-9 items-center justify-center gap-1.5 self-start rounded-[9px] bg-ink px-3 text-[13px] font-semibold text-on-ink transition hover:opacity-90">
                  {app.starter.label}<ArrowRight className="size-3.5" />
                </Link>
              )}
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
        <p className="text-[12px] font-semibold uppercase tracking-[0.14em] text-[#bebae8]">Better together</p>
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
