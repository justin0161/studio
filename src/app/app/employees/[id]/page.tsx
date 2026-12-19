import type { Metadata } from "next";
import { getCurrentSite } from "@/lib/current-site";
import { notFound, redirect } from "next/navigation";
import { canEdit, getContext } from "@/lib/data";
import { createClient } from "@/lib/supabase/server";
import { DESK_ALIASES, IN_MARKETING, employeeById, hasAiTeam, memberById, type EmployeeId } from "@/lib/employees/roster";
import { loadFired } from "@/lib/employees/hires";
import { FiredDesk } from "@/components/app/team/FiredDesk";
import { loadDuty, loadLeads, loadReviews, loadWork, siteScores, type DeskLead, type DeskReview, type SiteScore } from "@/lib/employees/briefing";
import { EmployeeDesk } from "./EmployeeDesk";
import { DeskChat } from "@/components/employees/chat/DeskChat";
import { ZiggyHub } from "@/components/employees/social/hub/ZiggyHub";
import { isHubTab } from "@/lib/social/platforms";
import { loadQueue } from "@/lib/social/queue";
import { autoPostReady } from "@/lib/supabase/admin";
import { loadAccounts, loadStatDays } from "@/lib/social/store";
import { readyProviders } from "@/lib/social/providers";
import { DEFAULT_SOCIAL_SETTINGS, brandKit, learnFrom, templatePlan, type SocialSettings } from "@/lib/employees/social";
import { kitWithExtras, loadSocialExtras, type SocialExtras } from "@/lib/employees/social-run";
import { factsFromDoc } from "@/lib/employees/work";
import { normalizeDoc } from "@/lib/site/schema";
import { siteHref } from "@/lib/domains";
import { aiLive } from "@/lib/config";
import { headers } from "next/headers";
import { MarketingHub } from "@/components/employees/marketing/MarketingHub";
import { localChecks, reviewStats, type LocalCheck } from "@/lib/employees/marketing";
import { cleanSettings, type ReceptionSettings } from "@/lib/employees/reception";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const e = employeeById((await params).id);
  return { title: e ? `${e.name}, ${e.role}` : "AI employees" };
}

export default async function EmployeeDeskPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ lead?: string; review?: string; tab?: string; show?: string; goal?: string; view?: string; more?: string; panel?: string; connected?: string; social_error?: string }> }) {
  const { id } = await params;
  const sp = await searchParams;
  // Old addresses and teammates' names lead to the right desk; Bruno looks after workflows.
  if (id === "bruno") redirect("/app/workflows");
  // Checking the website and the competitors happen on Ace's marketing page.
  const to = DESK_ALIASES[id] ?? id;
  const q = new URLSearchParams(Object.entries(sp).filter((kv): kv is [string, string] => typeof kv[1] === "string"));
  if (IN_MARKETING.includes(to as EmployeeId)) {
    q.set("tab", to);
    redirect(`/app/employees/ads?${q}`);
  }
  if (to !== id) redirect(`/app/employees/${to}${q.size ? `?${q}` : ""}`);
  const e = employeeById(id);
  if (!e) notFound();
  const ctx = await getContext();
  const supabase = await createClient();
  // A fired teammate's desk is closed until they're hired back.
  if (hasAiTeam(ctx.plan) && (await loadFired(supabase, ctx.workspace.id)).includes(e.member)) {
    return <FiredDesk member={memberById(e.member)!} canEdit={canEdit(ctx.role)} />;
  }

  // The desk works on the website the dashboard is showing; switch website from the sidebar.
  const site = await getCurrentSite();
  const sid = site?.id ?? null;
  const [work, duty] = await Promise.all([
    loadWork(supabase, ctx, sid, e.id),
    e.id === "enquiry" || e.id === "review" ? loadDuty(supabase, ctx, sid) : Promise.resolve(null),
  ]);
  // Ziggy has his own studio: he designs posts, carousels and videos in the business's brand.
  if (e.id === "social") {
    const locked = !hasAiTeam(ctx.plan);
    let kit = null, preview = null;
    let settings: SocialSettings = DEFAULT_SOCIAL_SETTINGS;
    let platformsSet = false;
    let extras: SocialExtras = { photos: [], videos: [], designs: [], reviews: [], learn: learnFrom([]) };
    if (site) {
      const { data } = await supabase.from("sites").select("draft,slug,status").eq("id", site.id).eq("workspace_id", ctx.workspace.id).maybeSingle();
      if (data) {
        const h = await headers();
        const href = data.status === "published" ? siteHref(data.slug) : "";
        const url = href.startsWith("/") ? `https://${h.get("host") ?? ""}${href}` : href;
        const doc = normalizeDoc(data.draft);
        const [ex, set] = await Promise.all([
          loadSocialExtras(supabase, ctx.workspace.id, site.id),
          supabase.from("social_settings").select("autopilot,platforms,media").eq("site_id", site.id).maybeSingle(),
        ]);
        extras = ex;
        platformsSet = !!set.data;
        if (set.data) settings = { media: set.data.media === "mine" || set.data.media === "ziggy" ? set.data.media : null, autopilot: set.data.autopilot !== false, platforms: (set.data.platforms as SocialSettings["platforms"])?.length ? set.data.platforms as SocialSettings["platforms"] : DEFAULT_SOCIAL_SETTINGS.platforms };
        kit = kitWithExtras(brandKit(doc, url), extras);
        if (locked) preview = templatePlan(factsFromDoc(doc, url), kit, { days: 7, topic: "", platforms: ["instagram", "facebook", "tiktok"], today: new Date(), reviews: extras.reviews });
      }
    }
    // Connected social media accounts and their daily numbers.
    const accounts = site && !locked ? await loadAccounts(supabase, ctx.workspace.id, site.id) : [];
    const days = await loadStatDays(supabase, ctx.workspace.id, accounts.map((a) => a.id));
    const queue = site && !locked ? await loadQueue(supabase, ctx.workspace.id, site.id) : [];
    const tab = isHubTab(sp.tab) ? sp.tab : sp.more === "photos" ? "library" : sp.view || sp.more || sp.panel ? "plan" : "accounts";
    return <ZiggyHub kit={kit} preview={preview} siteId={site?.id ?? null} workspaceId={ctx.workspace.id} photos={extras.photos} videos={extras.videos} reviews={extras.reviews} settings={settings} work={work} locked={locked} guest={ctx.isGuest} canEdit={canEdit(ctx.role)} live={aiLive()}
      initialView={sp.view} initialMore={sp.more} initialPanel={sp.panel}
      accounts={accounts} days={days} ready={readyProviders()} tab={tab} platformsSet={platformsSet} designs={extras.designs} queue={queue} autoReady={autoPostReady()}
      connected={Number(sp.connected) > 0 ? Math.min(50, Number(sp.connected)) : undefined} socialError={typeof sp.social_error === "string" ? sp.social_error.slice(0, 300) : undefined} />;
  }

  // Ace looks after all the marketing on one page.
  if (e.id === "ads") {
    let checks: LocalCheck[] = [], business = "", url = "", reviewsOn = false;
    const [reviews, scores, rivals, seoWork] = await Promise.all([
      loadReviews(supabase, ctx, sid, 200), siteScores(supabase, ctx, sid),
      loadWork(supabase, ctx, sid, "competitors"), loadWork(supabase, ctx, sid, "seo"),
    ]);
    if (site) {
      const [{ data }, { data: apps }] = await Promise.all([
        supabase.from("sites").select("draft,slug,status").eq("id", site.id).eq("workspace_id", ctx.workspace.id).maybeSingle(),
        supabase.from("site_apps").select("app_id").eq("site_id", site.id).eq("workspace_id", ctx.workspace.id),
      ]);
      const installed = (apps ?? []).map((a) => a.app_id as string);
      reviewsOn = installed.includes("reviews");
      if (data) {
        const live = data.status === "published";
        const href = live ? siteHref(data.slug) : "";
        url = href.startsWith("/") ? `https://${(await headers()).get("host") ?? ""}${href}` : href;
        const facts = factsFromDoc(normalizeDoc(data.draft), url);
        business = facts.name;
        checks = localChecks(facts, { live, apps: installed, reviews: reviews.length });
      }
    }
    return (
      <>
      <DeskChat member={e.member} />
      <MarketingHub site={site ? { id: site.id, name: site.name, live: site.status === "published" } : null} business={business} url={url}
        checks={checks} stats={reviewStats(reviews)} reviews={reviews} reviewsOn={reviewsOn} scores={scores}
        work={{ ads: work, competitors: rivals, seo: seoWork }} canEdit={canEdit(ctx.role)} locked={!hasAiTeam(ctx.plan)} guest={ctx.isGuest} initialTab={sp.tab} />
      </>
    );
  }

  let leads: DeskLead[] = [], reviews: DeskReview[] = [];
  const scores: SiteScore[] = [];
  if (e.id === "enquiry") leads = await loadLeads(supabase, ctx, sid);
  if (e.id === "review") reviews = await loadReviews(supabase, ctx, sid);
  // Dot: this website's hours and rules, and the business name for her texts.
  let reception: ReceptionSettings | undefined, business = "";
  if (e.id === "reception" && site) {
    const [{ data: rs }, { data: sd }] = await Promise.all([
      supabase.from("reception_settings").select("settings").eq("site_id", site.id).eq("workspace_id", ctx.workspace.id).maybeSingle(),
      supabase.from("sites").select("draft").eq("id", site.id).eq("workspace_id", ctx.workspace.id).maybeSingle(),
    ]);
    reception = cleanSettings(rs?.settings);
    business = sd ? factsFromDoc(normalizeDoc(sd.draft)).name : site.name;
  }

  return (
    <>
    <DeskChat member={e.member} />
    <EmployeeDesk
      employeeId={e.id}
      sites={site ? [{ id: site.id, name: site.name, live: site.status === "published" }] : []}
      scores={scores}
      leads={leads}
      reviews={reviews}
      work={work}
      duty={duty ? duty[e.id as "enquiry" | "review"] : null}
      canEdit={canEdit(ctx.role)}
      locked={!hasAiTeam(ctx.plan)}
      guest={ctx.isGuest}
      initialLead={sp.lead}
      initialReview={sp.review}
      initialShow={sp.show}
      initialGoal={sp.goal}
      reception={reception}
      business={business}
    />
    </>
  );
}
