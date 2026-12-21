import Link from "next/link";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Pencil } from "lucide-react";
import { canEdit, getContext } from "@/lib/data";
import { getCurrentSite } from "@/lib/current-site";
import { createClient } from "@/lib/supabase/server";
import { cn } from "@/lib/utils";
import { normalizeDoc } from "@/lib/site/schema";
import { SiteRenderer } from "@/components/site/SiteRenderer";
import { Thumbnail } from "@/components/site/Thumbnail";
import { ScanOverlay } from "@/components/app/ScanOverlay";
import { FirstRun } from "@/components/app/FirstRun";
import { ManagerHome, type ManagerStep } from "@/components/app/ManagerHome";
import { appById } from "@/lib/apps/catalog";
import { normalizeAutomations } from "@/lib/apps/automations";
import { AI_TEAM_PLAN, employeeById, hasAiTeam, type MemberId } from "@/lib/employees/roster";
import { loadFired } from "@/lib/employees/hires";
import { TeamWidgets } from "@/components/app/team/TeamWidgets";
import { BrainWidget } from "@/components/brain/BrainWidget";
import { loadBrain } from "@/lib/brain-load";
import { siteAddress } from "@/lib/domains";
import { siteHost } from "@/lib/connect";

export const metadata: Metadata = { title: "Home" };

/** Home: Work Office App's next step, the AI team at work and the plan. */
export default async function Home({ searchParams }: { searchParams: Promise<{ view?: string }> }) {
  const { view } = await searchParams;
  // The list of websites moved to its own page.
  if (view) redirect(`/app/sites?view=${encodeURIComponent(view)}`);
  const ctx = await getContext();
  const current = await getCurrentSite();
  const firstName = ctx.isGuest ? "" : (ctx.profile.full_name ?? "").split(" ")[0];
  if (!current) return <FirstRun firstName={firstName} />;

  const supabase = await createClient();
  const id = current.id;
  // The business brain for this website (its own notes plus the ones for every website), for the widget.
  const brainP = loadBrain(supabase, ctx.workspace.id, id);
  const [siteQ, unreadQ, domainsQ, appsQ, draftsQ, brainQ, socialQ, readQ, readyQ, fired] = await Promise.all([
    supabase.from("sites").select("draft,published_at").eq("id", id).single(),
    supabase.from("leads").select("id", { count: "exact", head: true }).eq("site_id", id).is("read_at", null),
    supabase.from("domains").select("hostname,status").eq("site_id", id),
    supabase.from("site_apps").select("app_id,enabled,settings").eq("site_id", id).order("installed_at"),
    supabase.from("employee_work").select("id", { count: "exact", head: true }).eq("site_id", id).eq("status", "ready"),
    supabase.from("business_brain").select("id", { count: "exact", head: true }).eq("workspace_id", ctx.workspace.id),
    // A saved week of social posts (trend reports are kept in the same table).
    supabase.from("employee_work").select("id", { count: "exact", head: true }).eq("site_id", id).eq("employee", "social").not("title", "like", "Trends for%"),
    // When Morgan last read this website (for the badge on its picture).
    supabase.from("business_brain").select("updated_at").eq("workspace_id", ctx.workspace.id).eq("site_id", id).eq("kind", "website").order("updated_at", { ascending: false }).limit(1),
    // Drafts waiting, per job, for the team widgets.
    supabase.from("employee_work").select("employee").eq("site_id", id).eq("status", "ready").limit(1000),
    loadFired(supabase, ctx.workspace.id),
  ]);
  const brain = await brainP;
  const lastRead = readQ.data?.[0]?.updated_at as string | undefined;
  const scanLabel = lastRead ? `Read by Work Office App · ${new Date(lastRead).toLocaleDateString("en-GB", { day: "numeric", month: "short" })}` : "Work Office App's view";

  const doc = normalizeDoc(siteQ.data?.draft);
  const live = current.status === "published";
  const domain = (domainsQ.data ?? []).find((d) => d.status === "active");
  // A connected website was built elsewhere: it lives at its own address and is edited there.
  const ext = current.external;
  const address = ext ? siteHost(ext) : domain?.hostname ?? siteAddress(current.slug);
  const setup = `/app/connect/${id}`;

  const unread = unreadQ.count ?? 0;
  const installs = (appsQ.data ?? []).map((a) => ({ app: appById(a.app_id as string), on: a.enabled !== false, settings: a.settings })).filter((a) => a.app);
  const automations = installs.find((a) => a.app!.id === "automations");
  const workflows = automations ? normalizeAutomations(automations.settings).rules : [];
  const activeWorkflows = automations?.on ? workflows.filter((r) => r.enabled).length : 0;
  const drafts = draftsQ.count ?? 0;
  const brainNotes = brainQ.count ?? 0;
  const team = hasAiTeam(ctx.plan);
  const readyBy: Partial<Record<MemberId, number>> = {};
  for (const r of readyQ.data ?? []) {
    const who = employeeById(r.employee as string)?.member;
    if (who) readyBy[who] = (readyBy[who] ?? 0) + 1;
  }

  // Work Office App's plan: the jobs that get the website live and win customers, in the order a beginner should do them.
  const appOn = (appId: string) => installs.some((a) => a.app!.id === appId && a.on);
  const appHref = (appId: string) => (installs.some((a) => a.app!.id === appId) ? `/app/apps/${appId}/${id}` : `/app/apps/${appId}`);
  const plan: ManagerStep[] = [
    ext
      ? { id: "live", title: "Finish connecting your website", why: "Add the install code to your website so Work Office App can see your visitors and your messages arrive here.", minutes: 5, href: setup, cta: "Get the code", ask: "How do I connect my website?", done: live }
      : { id: "live", title: "Put your website online", why: "People can only find you and send you messages once your website is live. Open the editor and press Publish.", minutes: 2, href: `/app/edit/${id}`, cta: "Open the editor", ask: "How do I put my website online?", done: live },
    { id: "brain", title: "Tell Morgan about your business", why: "Add your web address and Morgan reads your website for you: your services, prices, opening hours and contact details. Everything your team writes uses them.", minutes: 1, href: "/app/morgan?tab=brain#scan", cta: "Scan my website", ask: "How do I teach Morgan about my business?", done: brainNotes > 0, scan: ext ? current.external ?? "" : "" },
    { id: "seo", title: "Get found on Google", why: "SEO Booster sets up every page for search in one click, so local customers can find you.", minutes: 2, href: appHref("seo"), cta: "Set up SEO Booster", ask: "How do I show up on Google?", done: appOn("seo") },
    { id: "reviews", title: "Add a reviews button to your website", why: "Reviews are what make new customers trust you. Happy customers can leave one straight from your website.", minutes: 3, href: appHref("reviews"), cta: "Add Reviews", ask: "How do I collect customer reviews?", done: appOn("reviews") },
    { id: "social", title: "Plan this week's social posts", why: "Get a week of posts, carousels and short videos for your business, ready to download and post.", minutes: 5, href: "/app/employees/social", cta: "Make my week", ask: "How do I plan my social media posts?", done: (socialQ.count ?? 0) > 0, locked: team ? undefined : AI_TEAM_PLAN },
    { id: "follow", title: "Never miss a follow-up", why: "Make a workflow that thanks people for their message and reminds you to reply.", minutes: 3, href: "/app/workflows/new", cta: "Create a workflow", ask: "How do I automate the follow-up?", done: activeWorkflows > 0 },
  ];

  // The website, always being scanned: a picture that pans down the page with a scan line over it.
  const frame = "group relative m-2 block overflow-hidden rounded-xl bg-soft ring-1 ring-ink/[.06]";
  const scanning = ext
    ? (current.look.photo ? (
      <a href={ext} target="_blank" rel="noopener" aria-label={`Visit ${current.name}`} className={cn(frame, "aspect-[1.6]")}>
        {/* eslint-disable-next-line @next/next/no-img-element -- the photo from the owner's own website */}
        <img src={current.look.photo} alt="" referrerPolicy="no-referrer" className="size-full object-cover transition duration-700 group-hover:scale-[1.03]" />
        <ScanOverlay label={scanLabel} />
      </a>
    ) : null)
    : (
      <Link href={`/app/edit/${id}`} aria-label={`Edit ${current.name}`} className={frame}>
        <Thumbnail aspect={0.625} scroll auto><SiteRenderer doc={doc} page={doc.pages[0]} basePath="#" mode="thumb" /></Thumbnail>
        <ScanOverlay label={scanLabel} />
        <span className="absolute inset-0 z-10 flex items-center justify-center bg-black/0 opacity-0 transition duration-300 group-hover:bg-black/25 group-hover:opacity-100">
          <span className="inline-flex items-center gap-2 rounded-full bg-white px-4 py-2 text-[13px] font-semibold text-zinc-950 shadow-lg"><Pencil className="size-3.5" />Open editor</span>
        </span>
      </Link>
    );

  return (
    <div className="animate-fade-up">
      {/* Morgan and the one thing to do next */}
      <ManagerHome firstName={firstName} siteName={current.name} steps={plan} unread={unread} drafts={team ? drafts : 0} preview={scanning}
        // The team, each acting out their job, with a switch to hire or fire them.
        team={<>
          <BrainWidget entries={brain} />
          <TeamWidgets fired={fired} unlocked={team} canEdit={canEdit(ctx.role)} ready={readyBy} siteName={current.name} host={address} />
        </>} />
    </div>
  );
}
