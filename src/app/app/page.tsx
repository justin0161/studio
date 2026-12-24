import { BRAIN_ON, TEAM_ON } from "@/lib/features";
import Link from "next/link";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { ArrowRight, BarChart3, Blocks, ExternalLink, Globe, Inbox, LayoutTemplate, Lock, Pencil, PenLine, Settings2 } from "lucide-react";
import { canEdit, getContext } from "@/lib/data";
import { getCurrentSite } from "@/lib/current-site";
import { createClient } from "@/lib/supabase/server";
import { cn } from "@/lib/utils";
import { normalizeDoc } from "@/lib/site/schema";
import { SiteRenderer } from "@/components/site/SiteRenderer";
import { Thumbnail } from "@/components/site/Thumbnail";
import { MaxxeStart } from "@/components/app/website/MaxxeStart";
import { LiveCanvas } from "@/components/app/website/LiveCanvas";
import { NextStep, PublishButton, type HomeStep } from "@/components/app/home/HomeBits";
import { EmployeeAvatar } from "@/components/employees/EmployeeAvatar";
import { appById } from "@/lib/apps/catalog";
import { normalizeAutomations } from "@/lib/apps/automations";
import { AI_TEAM_PLAN, CASPA, employeeById, hasAiTeam, type MemberId } from "@/lib/employees/roster";
import { loadFired } from "@/lib/employees/hires";
import { deskFor, teamInOrder } from "@/components/app/SidebarAgent";
import { siteAddress, siteHref } from "@/lib/domains";
import { siteHost } from "@/lib/connect";
import { loadChats } from "@/lib/employees/chat-run";
import { TeamChat } from "@/components/employees/chat/TeamChat";
import { OnlineTag } from "@/components/app/OnlineTag";

export const metadata: Metadata = { title: "Home" };

/**
 * Home, website first: your website big and one click from editing or publishing,
 * the one next step to grow it, and the team that helps, in a single row.
 */
export default async function Home({ searchParams }: { searchParams: Promise<{ view?: string; new?: string; ask?: string; build?: string }> }) {
  const { view, new: fresh, ask: asked, build } = await searchParams;
  // From the homepage box: "a hairdresser in Manchester" becomes a request Maxxe answers straight away.
  const b = build?.trim().slice(0, 1400) ?? "";
  const made = !b ? "" : /\b(make|build|create|design)\b/i.test(b) ? b : /\b(web ?site|site)\b/i.test(b) ? `Make me ${b}` : `Make me a website for ${b}`;
  const ask = made || asked;
  // The list of websites moved to its own page.
  if (view) redirect(`/app/sites?view=${encodeURIComponent(view)}`);
  const ctx = await getContext();
  const chosen = await getCurrentSite();
  // ?new=1: a fresh chat that makes a new website, apart from every website's own chat.
  const draft = !!fresh;
  const current = draft && !TEAM_ON ? null : chosen;
  const firstName = ctx.isGuest ? "" : (ctx.profile.full_name ?? "").split(" ")[0];
  // With no AI team, Home is one big chat with Maxxe: ask for anything from here.
  if (!TEAM_ON) {
    const sb = await createClient();
    const [chats, siteQ, domQ] = await Promise.all([
      loadChats(sb, ctx, current?.id ?? null, "maxxe"),
      current && !current.external ? sb.from("sites").select("draft,updated_at").eq("id", current.id).single() : Promise.resolve({ data: null }),
      current ? sb.from("domains").select("hostname,status").eq("site_id", current.id) : Promise.resolve({ data: [] }),
    ]);
    // No website and no chat yet: the first thing is the New website page. Once they're talking to Maxxe, they stay here.
    if (!current && !fresh && !made && !chats.length) redirect("/app/website/new");
    const doc = siteQ.data ? normalizeDoc(siteQ.data.draft) : null;
    const live = current?.status === "published";
    const domain = (domQ.data ?? []).find((d) => d.status === "active");
    const address = current ? (current.external ? siteHost(current.external) : domain?.hostname ?? siteAddress(current.slug)) : "";
    return (
      // Sized to the screen exactly so only the chat (and the preview beside it) scroll. On a phone -mb-24 cancels the page's bottom padding.
      <div className="-mb-24 w-full animate-fade-up lg:mb-0 lg:grid lg:h-[calc(100dvh-4rem-2.25rem)] lg:grid-cols-[minmax(0,1fr)_minmax(420px,47%)] lg:gap-5 2xl:grid-cols-[minmax(0,1fr)_minmax(520px,52%)]">
        <h1 className="sr-only">Chat with Maxxe</h1>
        <div className="mx-auto w-full max-w-3xl lg:h-full lg:min-h-0">
          <TeamChat key={fresh ? "new" : ask && !made ? `ask-${ask.slice(0, 40)}` : "chat"} start={ask ? ask.slice(0, 1500) : fresh ? "Make me a new website for " : undefined} autoSend={!!made} draft={draft} member="maxxe" messages={chats} unlocked={hasAiTeam(ctx.plan)} canEdit={canEdit(ctx.role)} guest={ctx.isGuest} siteId={current?.id ?? null}
            className="h-[calc(100dvh-9rem-2*env(safe-area-inset-bottom))] min-h-[360px] lg:h-full" />
        </div>
        <div className="hidden min-h-0 lg:block">
          <LiveCanvas
            site={doc ? <SiteRenderer doc={doc} page={doc.pages[0]} basePath="#" mode="thumb" /> : null}
            name={current?.name ?? ""} address={address} live={live} stamp={siteQ.data?.updated_at ?? ""}
            editHref={current && !current.external ? `/app/edit/${current.id}` : null}
            visitHref={current && live ? current.external ?? (domain ? `https://${domain.hostname}` : siteHref(current.slug)) : null} />
        </div>
      </div>
    );
  }
  if (!current) return <MaxxeStart firstName={firstName} canCreate={canEdit(ctx.role)} />;

  const supabase = await createClient();
  const id = current.id;
  const [siteQ, unreadQ, domainsQ, appsQ, draftsQ, brainQ, socialQ, readyQ, fired] = await Promise.all([
    supabase.from("sites").select("draft,published_at").eq("id", id).single(),
    supabase.from("leads").select("id", { count: "exact", head: true }).eq("site_id", id).is("read_at", null),
    supabase.from("domains").select("hostname,status").eq("site_id", id),
    supabase.from("site_apps").select("app_id,enabled,settings").eq("site_id", id).order("installed_at"),
    supabase.from("employee_work").select("id", { count: "exact", head: true }).eq("site_id", id).eq("status", "ready"),
    BRAIN_ON ? supabase.from("business_brain").select("id", { count: "exact", head: true }).eq("workspace_id", ctx.workspace.id) : Promise.resolve({ count: 0 }),
    // A saved week of social posts (trend reports are kept in the same table).
    supabase.from("employee_work").select("id", { count: "exact", head: true }).eq("site_id", id).eq("employee", "social").not("title", "like", "Trends for%"),
    // Drafts waiting, per teammate.
    supabase.from("employee_work").select("employee").eq("site_id", id).eq("status", "ready").limit(1000),
    loadFired(supabase, ctx.workspace.id),
  ]);

  const doc = normalizeDoc(siteQ.data?.draft);
  const live = current.status === "published";
  const domain = (domainsQ.data ?? []).find((d) => d.status === "active");
  // A connected website was built elsewhere: it lives at its own address and is set up there.
  const ext = current.external;
  const address = ext ? siteHost(ext) : domain?.hostname ?? siteAddress(current.slug);
  const visit = ext ?? (domain ? `https://${domain.hostname}` : siteHref(current.slug));
  const edit = ext ? `/app/connect/${id}` : `/app/edit/${id}`;
  const editor = canEdit(ctx.role);

  const unread = unreadQ.count ?? 0;
  const team = hasAiTeam(ctx.plan);
  const drafts = team && TEAM_ON ? draftsQ.count ?? 0 : 0;
  const installs = (appsQ.data ?? []).map((a) => ({ app: appById(a.app_id as string), on: a.enabled !== false, settings: a.settings })).filter((a) => a.app);
  const automations = installs.find((a) => a.app!.id === "automations");
  const activeWorkflows = automations?.on ? normalizeAutomations(automations.settings).rules.filter((r) => r.enabled).length : 0;
  const appOn = (appId: string) => installs.some((a) => a.app!.id === appId && a.on);
  const appHref = (appId: string) => `/app/apps/${appId}/${id}`;
  const readyBy: Partial<Record<MemberId, number>> = {};
  for (const r of readyQ.data ?? []) {
    const who = employeeById(r.employee as string)?.member;
    if (who) readyBy[who] = (readyBy[who] ?? 0) + 1;
  }

  // Growing the website, one step at a time (putting it online is the Publish button above).
  const steps: HomeStep[] = [
    ...(BRAIN_ON ? [{ id: "brain", title: "Tell Morgan about your business", why: "Morgan reads your website for your services, prices, opening hours and contact details, so everything the team writes sounds like you.", minutes: 1, href: "/app/morgan?tab=brain#scan", cta: "Scan my website", ask: "How do I teach Morgan about my business?", done: (brainQ.count ?? 0) > 0 }] : []),
    { id: "seo", title: "Get found on Google", why: "SEO Booster sets up every page for search in one click, so local customers can find you.", minutes: 2, href: appHref("seo"), cta: "Set up SEO Booster", ask: "How do I show up on Google?", done: appOn("seo") },
    { id: "blog", title: "Start a blog", why: "Posts about your work, tips and news give customers a reason to come back, and give Google more to show.", minutes: 2, href: "/app/blog", cta: "Start my blog", ask: "How do I add a blog?", done: appOn("blog") },
    { id: "reviews", title: "Add a reviews button to your website", why: "Reviews make new customers trust you. Happy customers can leave one straight from your website.", minutes: 3, href: appHref("reviews"), cta: "Add Reviews", ask: "How do I collect customer reviews?", done: appOn("reviews") },
    ...(TEAM_ON ? [{ id: "social", title: "Plan this week's social posts", why: "Get a week of posts, carousels and short videos for your business, ready to download and post.", minutes: 5, href: "/app/employees/social", cta: "Make my week", ask: "How do I plan my social media posts?", done: (socialQ.count ?? 0) > 0, locked: team ? undefined : AI_TEAM_PLAN }] : []),
    ...(TEAM_ON ? [{ id: "follow", title: "Never miss a follow-up", why: "Make a workflow that thanks people for their message and reminds you to reply.", minutes: 3, href: "/app/workflows/new", cta: "Create a workflow", ask: "How do I automate the follow-up?", done: activeWorkflows > 0 }] : []),
  ];

  // Morgan first, then everyone else who helps grow the website (Maxxe is the website itself).
  const crew = [CASPA, ...teamInOrder(fired).filter((m) => m.id !== "maxxe")];
  const btn = "inline-flex h-11 items-center justify-center gap-2 rounded-xl px-5 text-[14.5px] font-semibold transition disabled:opacity-60";
  const small = "inline-flex h-8 items-center gap-1.5 rounded-lg px-2.5 text-[12.5px] font-medium text-ink-2 ring-1 ring-inset ring-line transition hover:bg-soft hover:text-ink";

  return (
    <div className="space-y-5 animate-fade-up">
      {/* Your website: the main thing */}
      <section className="overflow-hidden rounded-[24px] bg-panel shadow-card">
        <div className="grid lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]">
          <div className="bg-soft/60 p-3 sm:p-4">
            {ext ? (
              <a href={ext} target="_blank" rel="noopener" aria-label={`Visit ${current.name}`} className="group relative block aspect-[1.6] overflow-hidden rounded-2xl bg-soft ring-1 ring-ink/[.06]">
                {current.look.photo
                  // eslint-disable-next-line @next/next/no-img-element -- the photo from the owner's own website
                  ? <img src={current.look.photo} alt="" referrerPolicy="no-referrer" className="size-full object-cover transition duration-700 group-hover:scale-[1.02]" />
                  : <span className="flex size-full items-center justify-center text-ink-3"><Globe className="size-10" /></span>}
              </a>
            ) : (
              <Link href={edit} aria-label={`Edit ${current.name}`} className="group relative block overflow-hidden rounded-2xl ring-1 ring-ink/[.06]">
                <Thumbnail aspect={0.62} scroll auto><SiteRenderer doc={doc} page={doc.pages[0]} basePath="#" mode="thumb" /></Thumbnail>
                <span className="absolute inset-0 z-10 flex items-center justify-center bg-black/0 opacity-0 transition duration-300 group-hover:bg-black/25 group-hover:opacity-100">
                  <span className="inline-flex items-center gap-2 rounded-full bg-white px-4 py-2 text-[13px] font-semibold text-zinc-950 shadow-lg"><Pencil className="size-3.5" />Edit website</span>
                </span>
              </Link>
            )}
          </div>

          <div className="flex flex-col p-5 sm:p-7">
            <p className="text-[14px] text-ink-3">{firstName ? `Hi ${firstName}, here's your website` : "Here's your website"}</p>
            <h1 className="mt-1 truncate text-[1.9rem] font-semibold leading-[1.1] tracking-[-0.035em] sm:text-[2.2rem]">{current.name}</h1>
            <div className="mt-3 flex flex-wrap items-center gap-2 text-[13px]">
              <OnlineTag online={live} />
              {live && <a href={visit} target="_blank" rel="noopener" className="inline-flex min-w-0 items-center gap-1 truncate text-ink-3 hover:text-ink">{address}<ExternalLink className="size-3" /></a>}
            </div>
            {!live && !ext && <p className="mt-3 max-w-md text-[14px] leading-relaxed text-ink-3">People can only find you and send you messages once it&apos;s online. Press Publish when you&apos;re happy with it.</p>}
            {!live && ext && <p className="mt-3 max-w-md text-[14px] leading-relaxed text-ink-3">Add the install code to your website so your visitors and messages show up here.</p>}

            <div className="mt-5 flex flex-wrap items-start gap-2">
              <Link href={edit} className={cn(btn, "bg-ink text-on-ink hover:bg-ink-hover")}>
                {ext ? <Settings2 className="size-4" /> : <Pencil className="size-4" />}{ext ? (live ? "Website settings" : "Finish setup") : "Edit website"}
              </Link>
              {!ext && !live && editor && <PublishButton siteId={id} className={cn(btn, "text-ink ring-1 ring-inset ring-line hover:bg-soft")} />}
              {live && <a href={visit} target="_blank" rel="noopener" className={cn(btn, "text-ink ring-1 ring-inset ring-line hover:bg-soft")}><ExternalLink className="size-4" />Visit website</a>}
            </div>

            <div className="mt-auto flex flex-wrap gap-1.5 pt-6">
              {!ext && <Link href={`/app/edit/${id}?tab=design`} className={small}><LayoutTemplate className="size-3.5" />Change design</Link>}
              <Link href="/app/apps" className={small}><Blocks className="size-3.5" />Apps</Link>
              {!ext && <Link href={`/app/hosting/${id}`} className={small}><Globe className="size-3.5" />Web address</Link>}
              <Link href="/app/analytics" className={small}><BarChart3 className="size-3.5" />Visitors</Link>
            </div>
          </div>
        </div>

        {/* Things waiting for you right now */}
        {(unread > 0 || drafts > 0) && (
          <div className="flex flex-wrap gap-2 border-t border-line/80 bg-soft/40 px-5 py-3 sm:px-7">
            <span className="me-1 self-center text-[12.5px] font-medium text-ink-3">Waiting for you</span>
            {unread > 0 && <Link href="/app/leads" className="inline-flex h-8 items-center gap-1.5 rounded-full bg-panel px-3 text-[12.5px] font-semibold text-ink shadow-card transition hover:bg-soft"><Inbox className="size-3.5" />{unread === 1 ? "1 new enquiry" : `${unread} new enquiries`}</Link>}
            {drafts > 0 && <Link href="/app/employees" className="inline-flex h-8 items-center gap-1.5 rounded-full bg-panel px-3 text-[12.5px] font-semibold text-ink shadow-card transition hover:bg-soft"><PenLine className="size-3.5" />{drafts === 1 ? "1 draft to check" : `${drafts} drafts to check`}</Link>}
          </div>
        )}
      </section>

      <NextStep steps={steps} />

      {/* The team that helps grow it: one row, one click to each */}
      {TEAM_ON && <section aria-labelledby="grow" className="rounded-[24px] bg-panel p-5 shadow-card sm:p-6">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 id="grow" className="text-[16px] font-semibold tracking-[-0.015em]">Grow it with your AI team</h2>
            <p className="mt-0.5 text-[13.5px] text-ink-3">{team ? "They write the replies, posts and emails. Nothing goes out until you say so." : `Morgan is on every plan. The rest of the team comes with the ${AI_TEAM_PLAN} plan.`}</p>
          </div>
          <Link href="/app/employees" className="inline-flex items-center gap-1 text-[13px] font-semibold text-ink-2 hover:text-ink">Meet the team<ArrowRight className="size-3.5 rtl:rotate-180" /></Link>
        </div>
        <ul className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
          {crew.map((m) => {
            const lockedOut = !team && m.id !== "caspa";
            const ready = readyBy[m.id] ?? 0;
            return (
              <li key={m.id}>
                <Link href={lockedOut ? "/app/billing" : deskFor(m.id)} className="group flex items-center gap-3 rounded-2xl p-2.5 ring-1 ring-inset ring-line/70 transition hover:bg-soft hover:ring-line">
                  <span className="relative shrink-0">
                    <EmployeeAvatar id={m.id} still className={cn("size-11 transition-transform duration-200 group-hover:scale-105", lockedOut && "opacity-60")} />
                    {ready > 0 && !lockedOut && <span className="absolute -end-1 -top-1 min-w-5 rounded-full bg-accent px-1 text-center text-[11px] font-bold leading-5 text-white ring-2 ring-panel">{ready}</span>}
                  </span>
                  <span className="min-w-0">
                    <span className="flex items-center gap-1 text-[14px] font-semibold">{m.name}{lockedOut && <Lock className="size-3 text-ink-3" />}</span>
                    <span className="hidden truncate text-[12.5px] text-ink-3 sm:block">{m.short}</span>
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      </section>}
    </div>
  );
}
