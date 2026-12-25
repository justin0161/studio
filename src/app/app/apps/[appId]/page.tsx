import type { Metadata } from "next";
import { getCurrentSite } from "@/lib/current-site";
import Link from "next/link";
import { staffForApp, staffHref } from "@/lib/employees/staff";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight, Check, Globe, Info, Sparkles } from "lucide-react";
import { ButtonLink, Card, EmptyState } from "@/components/ui";
import { AppIcon } from "@/components/app/AppIcon";
import { Thumbnail } from "@/components/site/Thumbnail";
import { SiteRenderer } from "@/components/site/SiteRenderer";
import { canEdit, getContext } from "@/lib/data";
import { createClient } from "@/lib/supabase/server";
import { normalizeDoc } from "@/lib/site/schema";
import { appById, appIncluded, appPlanName, appPrice, CATEGORY_LABEL } from "@/lib/apps/catalog";
import { auditSeo, normalizeSeo } from "@/lib/apps/seo";
import { InstallButton } from "../InstallButton";
import { GetPill } from "@/components/app/AppStoreBits";
import { ScoreBadge } from "./ScoreRing";

export async function generateMetadata({ params }: { params: Promise<{ appId: string }> }): Promise<Metadata> {
  const app = appById((await params).appId);
  return { title: app ? app.name : "App not found" };
}

export default async function AppListingPage({ params }: { params: Promise<{ appId: string }> }) {
  const app = appById((await params).appId);
  if (!app) notFound();
  const ctx = await getContext();
  const supabase = await createClient();
  // Apps go on the website picked in the switcher.
  const current = await getCurrentSite();
  const [{ data: sites }, { data: installs }, { data: domains }] = await Promise.all([
    supabase.from("sites").select("id,name,slug,status,draft,published").eq("workspace_id", ctx.workspace.id).eq("id", current?.id ?? "00000000-0000-0000-0000-000000000000"),
    supabase.from("site_apps").select("site_id,enabled,settings").eq("workspace_id", ctx.workspace.id).eq("app_id", app.id),
    supabase.from("domains").select("site_id").eq("workspace_id", ctx.workspace.id),
  ]);
  const editor = canEdit(ctx.role);
  const lockedPlan = appIncluded(ctx.plan, app.id) ? null : appPlanName(app.id);

  return (
    <div className="animate-fade-up">
      {(() => { const who = staffForApp(app.id); return <Link href={who ? staffHref(who.id) : "/app/staff"} className="mb-6 inline-flex items-center gap-1.5 text-[13px] font-medium text-ink-3 hover:text-ink"><ArrowLeft className="size-3.5" />{who ? `Back to ${who.name}` : "Employees"}</Link>; })()}

      <div className="grid gap-8 xl:grid-cols-[1fr_400px]">
        <div className="min-w-0">
          <div className="flex items-start gap-5 sm:gap-7">
            <AppIcon app={app} size={128} className="hidden sm:inline-flex" />
            <AppIcon app={app} size={96} className="sm:hidden" />
            <div className="min-w-0 pt-1">
              <h1 className="text-[2rem] font-bold leading-[1.05] tracking-[-0.035em] sm:text-[2.4rem]">{app.name}</h1>
              <p className="mt-1.5 max-w-xl text-[15px] leading-snug text-ink-3">{app.tagline}</p>
              <a href="#your-websites" className="group mt-4 inline-flex"><GetPill solid big /></a>
            </div>
          </div>
          {/* Info strip, like an app store listing */}
          <dl className="mt-7 grid max-w-3xl grid-cols-3 divide-x divide-line rounded-2xl border border-line py-3 text-center rtl:divide-x-reverse">
            {[["Price", appPrice(app.id)], ["Category", CATEGORY_LABEL[app.category]], ["Developer", app.developer]].map(([k, v]) => (
              <div key={k} className="px-2"><dt className="text-[11px] font-semibold uppercase tracking-[0.1em] text-ink-3">{k}</dt><dd className="mt-1 truncate text-[14px] font-semibold">{v}</dd></div>
            ))}
          </dl>
          <p className="mt-6 max-w-3xl text-[15.5px] leading-relaxed text-ink-2">{app.description}</p>
          {app.starter && editor && !lockedPlan && (
            <Link href={`/app/create?app=${app.id}`} className="group mt-6 flex max-w-3xl items-center gap-4 rounded-2xl bg-accent-soft/60 p-4 ring-1 ring-inset ring-accent/15 transition hover:ring-accent/35">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-accent text-white"><Sparkles className="size-5" /></span>
              <span className="min-w-0 flex-1"><span className="block text-[14.5px] font-semibold">{app.starter.label}</span><span className="block text-[13px] text-ink-3">Describe it and Maxxe builds the website with {app.name} already installed.</span></span>
              <ArrowRight className="size-4 shrink-0 text-accent transition group-hover:translate-x-0.5" />
            </Link>
          )}

          <h2 className="mt-11 text-[1.35rem] font-bold tracking-[-0.025em]">What it does</h2>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {app.features.map((f) => (
              <div key={f.title} className="rounded-[22px] bg-panel p-5 shadow-card">
                <span className="flex size-8 items-center justify-center rounded-[10px] text-white" style={{ background: `linear-gradient(180deg, ${app.colors[0]}, ${app.colors[1]})` }}><Check className="size-4" strokeWidth={2.8} /></span>
                <p className="mt-3 text-[14.5px] font-semibold">{f.title}</p>
                <p className="mt-1 text-[13.5px] leading-relaxed text-ink-3">{f.text}</p>
              </div>
            ))}
          </div>

          {app.connects && app.connects.length > 0 && (
            <>
              <h2 className="mt-11 text-[1.35rem] font-bold tracking-[-0.025em]">Works with your other apps</h2>
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                {app.connects.map((c) => {
                  const other = appById(c.app);
                  return other && (
                    <Link key={c.app} href={`/app/apps/${other.id}`} className="group flex items-start gap-3 rounded-2xl bg-panel p-4 shadow-card transition hover:shadow-lift">
                      <AppIcon app={other} size={36} />
                      <span className="min-w-0"><span className="block text-[14px] font-semibold">{other.name}</span><span className="mt-0.5 block text-[13px] leading-relaxed text-ink-3">{c.text}</span></span>
                    </Link>
                  );
                })}
              </div>
            </>
          )}

          {app.notes && app.notes.length > 0 && (
            <>
              <h2 className="mt-11 text-[1.35rem] font-bold tracking-[-0.025em]">Good to know</h2>
              <ul className="mt-4 space-y-2.5">
                {app.notes.map((n) => <li key={n} className="flex gap-3 text-[14px] leading-relaxed text-ink-2"><Info className="mt-0.5 size-4 shrink-0 text-ink-3" />{n}</li>)}
              </ul>
            </>
          )}

          <h2 className="mt-11 text-[1.35rem] font-bold tracking-[-0.025em]">What it changes on your website</h2>
          <ul className="mt-4 space-y-2.5">
            {app.permissions.map((p) => (
              <li key={p} className="flex gap-3 text-[14px] text-ink-2"><span className="mt-[7px] size-1.5 shrink-0 rounded-full bg-accent" />{p}</li>
            ))}
            <li className="flex gap-3 text-[14px] text-ink-2"><span className="mt-[7px] size-1.5 shrink-0 rounded-full bg-accent" />Never changes your page content or design, and you can switch it off or remove it any time</li>
          </ul>
        </div>

        <div id="your-websites" className="scroll-mt-24 xl:sticky xl:top-24 xl:self-start">
          <Card className="overflow-hidden">
            <div className="border-b border-line px-5 py-4">
              <p className="text-[15px] font-semibold">This website</p>
              <p className="mt-0.5 text-[13px] text-ink-3">{lockedPlan ? `${app.name} comes with the ${lockedPlan} plan and above.` : editor ? "The app is added to this website only. Switch website in the menu to add it to another." : "Ask an owner or editor to install apps."}</p>
            </div>
            {(sites ?? []).length === 0 ? (
              <EmptyState icon={<Globe />} title="No websites yet" description="Create a website, then add apps to it." action={<ButtonLink href="/app/website/new" size="sm">Create a website</ButtonLink>} />
            ) : (
              <ul className="divide-y divide-line">
                {(sites ?? []).map((s) => {
                  const doc = normalizeDoc(s.published ?? s.draft);
                  const inst = (installs ?? []).find((i) => i.site_id === s.id);
                  const score = inst && app.id === "seo"
                    ? auditSeo(doc, normalizeSeo(inst.settings), { published: s.status === "published", customDomain: (domains ?? []).some((d) => d.site_id === s.id) }).score
                    : null;
                  return (
                    <li key={s.id} className="flex items-center gap-3 px-5 py-3.5">
                      <div className="w-14 shrink-0 overflow-hidden rounded-md ring-1 ring-ink/[.08]"><Thumbnail aspect={0.66}><SiteRenderer doc={doc} page={doc.pages[0]} basePath="#" mode="thumb" /></Thumbnail></div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[14px] font-semibold">{s.name}</p>
                        <p className="truncate text-[12.5px] text-ink-3">{inst ? (inst.enabled ? "Installed" : "Installed · switched off") : s.status === "published" ? "Online" : "Offline"}</p>
                      </div>
                      {inst ? (
                        <Link href={`/app/apps/${app.id}/${s.id}`} className="inline-flex items-center gap-2 rounded-lg px-2 py-1.5 text-[13px] font-semibold text-accent hover:bg-accent-soft">
                          {score !== null && <ScoreBadge score={score} />}Open<ArrowRight className="size-3.5" />
                        </Link>
                      ) : editor ? <InstallButton appId={app.id} siteId={s.id} lockedPlan={lockedPlan} /> : null}
                    </li>
                  );
                })}
              </ul>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}
