import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight, Check, Globe, Info, ShieldCheck, Sparkles } from "lucide-react";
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
  const [{ data: sites }, { data: installs }, { data: domains }] = await Promise.all([
    supabase.from("sites").select("id,name,slug,status,draft,published").eq("workspace_id", ctx.workspace.id).neq("status", "archived").order("updated_at", { ascending: false }),
    supabase.from("site_apps").select("site_id,enabled,settings").eq("workspace_id", ctx.workspace.id).eq("app_id", app.id),
    supabase.from("domains").select("site_id").eq("workspace_id", ctx.workspace.id),
  ]);
  const editor = canEdit(ctx.role);
  const lockedPlan = appIncluded(ctx.plan, app.id) ? null : appPlanName(app.id);

  return (
    <div className="animate-fade-up">
      <Link href="/app/apps" className="mb-6 inline-flex items-center gap-1.5 text-[13px] font-medium text-ink-3 hover:text-ink"><ArrowLeft className="size-3.5" />All apps</Link>

      <div className="grid gap-8 xl:grid-cols-[1fr_400px]">
        <div className="min-w-0">
          <div className="flex items-start gap-5">
            <AppIcon app={app} size={76} />
            <div className="min-w-0">
              <h1 className="text-[1.9rem] font-semibold leading-tight tracking-[-0.03em]">{app.name}</h1>
              <p className="mt-1 text-[14px] text-ink-3">{app.developer} · {CATEGORY_LABEL[app.category]}</p>
              <div className="mt-3 flex flex-wrap gap-2 text-[12.5px] font-medium">
                <span className="rounded-full bg-good-soft px-2.5 py-1 text-good">{appPrice(app.id)}</span>
                <span className="inline-flex items-center gap-1 rounded-full bg-soft px-2.5 py-1 text-ink-2"><ShieldCheck className="size-3.5" />Built by Caspa Studio</span>
              </div>
            </div>
          </div>
          <p className="mt-6 max-w-3xl text-[15.5px] leading-relaxed text-ink-2">{app.description}</p>
          {app.starter && editor && !lockedPlan && (
            <Link href={`/app/create?app=${app.id}`} className="group mt-6 flex max-w-3xl items-center gap-4 rounded-2xl bg-accent-soft/60 p-4 ring-1 ring-inset ring-accent/15 transition hover:ring-accent/35">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-accent text-white"><Sparkles className="size-5" /></span>
              <span className="min-w-0 flex-1"><span className="block text-[14.5px] font-semibold">{app.starter.label}</span><span className="block text-[13px] text-ink-3">Describe it and Caspa Studio builds the website with {app.name} already installed.</span></span>
              <ArrowRight className="size-4 shrink-0 text-accent transition group-hover:translate-x-0.5" />
            </Link>
          )}

          <h2 className="mt-10 text-[17px] font-semibold tracking-[-0.01em]">What it does</h2>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {app.features.map((f) => (
              <div key={f.title} className="rounded-2xl bg-panel p-5 shadow-card">
                <span className="flex size-7 items-center justify-center rounded-lg bg-good-soft text-good"><Check className="size-4" strokeWidth={2.6} /></span>
                <p className="mt-3 text-[14.5px] font-semibold">{f.title}</p>
                <p className="mt-1 text-[13.5px] leading-relaxed text-ink-3">{f.text}</p>
              </div>
            ))}
          </div>

          {app.connects && app.connects.length > 0 && (
            <>
              <h2 className="mt-10 text-[17px] font-semibold tracking-[-0.01em]">Works with your other apps</h2>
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
              <h2 className="mt-10 text-[17px] font-semibold tracking-[-0.01em]">Good to know</h2>
              <ul className="mt-4 space-y-2.5">
                {app.notes.map((n) => <li key={n} className="flex gap-3 text-[14px] leading-relaxed text-ink-2"><Info className="mt-0.5 size-4 shrink-0 text-ink-3" />{n}</li>)}
              </ul>
            </>
          )}

          <h2 className="mt-10 text-[17px] font-semibold tracking-[-0.01em]">What it changes on your website</h2>
          <ul className="mt-4 space-y-2.5">
            {app.permissions.map((p) => (
              <li key={p} className="flex gap-3 text-[14px] text-ink-2"><span className="mt-[7px] size-1.5 shrink-0 rounded-full bg-accent" />{p}</li>
            ))}
            <li className="flex gap-3 text-[14px] text-ink-2"><span className="mt-[7px] size-1.5 shrink-0 rounded-full bg-accent" />Never changes your page content or design, and you can switch it off or remove it any time</li>
          </ul>
        </div>

        <div className="xl:sticky xl:top-24 xl:self-start">
          <Card className="overflow-hidden">
            <div className="border-b border-line px-5 py-4">
              <p className="text-[15px] font-semibold">Your websites</p>
              <p className="mt-0.5 text-[13px] text-ink-3">{lockedPlan ? `${app.name} comes with the ${lockedPlan} plan and above.` : editor ? "Install on any website. Each one is set up separately." : "Ask an owner or editor to install apps."}</p>
            </div>
            {(sites ?? []).length === 0 ? (
              <EmptyState icon={<Globe />} title="No websites yet" description="Create a website, then add apps to it." action={<ButtonLink href="/app/create" size="sm">Create a website</ButtonLink>} />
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
                        <p className="truncate text-[12.5px] text-ink-3">{inst ? (inst.enabled ? "Installed" : "Installed · switched off") : s.status === "published" ? "Live" : "Draft"}</p>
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
