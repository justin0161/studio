import Link from "next/link";
import type { Metadata } from "next";
import { ArrowRight, ArrowUpRight, Eye, Globe, ImageIcon, Inbox, LayoutTemplate, Pencil, Rocket, Sparkles } from "lucide-react";
import { SiteActions, type SiteRow } from "@/components/app/SiteActions";
import { canManage, getContext } from "@/lib/data";
import { createClient } from "@/lib/supabase/server";
import { cn, daysAgo, timeAgo } from "@/lib/utils";
import { normalizeDoc } from "@/lib/site/schema";
import { SiteRenderer } from "@/components/site/SiteRenderer";
import { Thumbnail } from "@/components/site/Thumbnail";
import { Showcase } from "@/components/app/Showcase";

function Orbs() {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
      <div className="studio-orb absolute -right-24 -top-32 size-[520px] rounded-full bg-[radial-gradient(circle,rgba(108,92,240,.6),transparent_62%)]" />
      <div className="studio-orb absolute -bottom-48 -left-24 size-[460px] rounded-full bg-[radial-gradient(circle,rgba(192,132,252,.32),transparent_62%)] [animation-delay:-6s]" />
      <div className="studio-orb absolute -bottom-40 right-1/4 size-[380px] rounded-full bg-[radial-gradient(circle,rgba(125,211,252,.22),transparent_62%)] [animation-delay:-11s]" />
      <div className="absolute inset-0 bg-[linear-gradient(rgba(255,255,255,.04)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,.04)_1px,transparent_1px)] bg-[size:48px_48px] [mask-image:radial-gradient(70%_60%_at_50%_40%,black,transparent)]" />
    </div>
  );
}

export const metadata: Metadata = { title: "Websites" };

const IDEAS = [
  "A cosy coffee shop in Bristol",
  "A personal trainer in Leeds",
  "A wedding photographer",
  "A dental clinic in London",
];

function PromptBar({ hero }: { hero?: boolean }) {
  return (
    <form action="/app/create" method="get"
      className={cn("group relative flex w-full items-center gap-2 rounded-[20px] bg-white p-2 ring-1 transition focus-within:ring-2 focus-within:ring-accent/50",
        hero ? "ring-black/[.06] shadow-[0_30px_80px_-24px_rgba(75,63,209,.45)]" : "ring-line shadow-[0_8px_30px_-12px_rgba(22,20,15,.12)]")}>
      <span className={cn("ml-1.5 flex shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-accent to-[#8b7bff] text-white", hero ? "size-11" : "size-9")}>
        <Sparkles className={hero ? "size-5" : "size-4"} />
      </span>
      <label htmlFor="home-prompt" className="sr-only">Describe the website you want</label>
      <input id="home-prompt" name="prompt" required minLength={8} maxLength={4000} autoComplete="off"
        placeholder={hero ? "Describe your business, e.g. a florist in Bath…" : "Describe a new website and AI will build it…"}
        className={cn("min-w-0 flex-1 bg-transparent px-2 text-ink outline-none placeholder:text-ink-3", hero ? "py-3 text-[17px]" : "py-2 text-[15px]")} />
      <button className={cn("inline-flex shrink-0 items-center gap-2 rounded-[14px] bg-ink font-semibold text-white transition hover:bg-accent", hero ? "h-12 px-6 text-[15px]" : "h-10 px-4 text-sm")}>
        <span className="hidden sm:inline">{hero ? "Build my website" : "Build"}</span><ArrowRight className="size-4" />
      </button>
    </form>
  );
}

function StartOptions() {
  const opts = [
    { href: "/app/create?mode=url", icon: Globe, title: "Redesign my website", text: "Paste your current address. We'll rebuild it, modern and fast." },
    { href: "/app/create?mode=image", icon: ImageIcon, title: "Copy a look I like", text: "Upload a screenshot and we'll match its colours and feel." },
    { href: "/app/templates", icon: LayoutTemplate, title: "Pick a template", text: "Start from a finished design for your kind of business." },
  ];
  return (
    <div className="grid gap-3 sm:grid-cols-3">
      {opts.map((o) => (
        <Link key={o.href} href={o.href} className="group flex items-start gap-3.5 rounded-2xl border border-line bg-white p-4 transition hover:-translate-y-0.5 hover:border-line-2 hover:shadow-[0_12px_30px_-14px_rgba(22,20,15,.2)]">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-soft text-ink-2 transition group-hover:bg-accent-soft group-hover:text-accent"><o.icon className="size-[18px]" /></span>
          <span>
            <span className="flex items-center gap-1 text-[14px] font-semibold">{o.title}<ArrowRight className="size-3.5 -translate-x-1 opacity-0 transition group-hover:translate-x-0 group-hover:opacity-100" /></span>
            <span className="mt-0.5 block text-[13px] leading-snug text-ink-3">{o.text}</span>
          </span>
        </Link>
      ))}
    </div>
  );
}

export default async function Home({ searchParams }: { searchParams: Promise<{ view?: string }> }) {
  const { view } = await searchParams;
  const ctx = await getContext();
  const supabase = await createClient();
  const since = daysAgo(30).toISOString();
  const [sitesQ, viewsQ, leadsQ] = await Promise.all([
    supabase.from("sites").select("id,name,slug,status,updated_at,draft").eq("workspace_id", ctx.workspace.id).order("updated_at", { ascending: false }),
    supabase.from("page_views").select("site_id,visitor_hash").eq("workspace_id", ctx.workspace.id).eq("event", "pageview").gte("created_at", since).limit(50000),
    supabase.from("leads").select("id", { count: "exact", head: true }).eq("workspace_id", ctx.workspace.id).is("read_at", null),
  ]);
  const sites = sitesQ.data ?? [];
  const archivedView = view === "archived";
  const archivedCount = sites.filter((s) => s.status === "archived").length;
  const list = sites.filter((s) => (archivedView ? s.status === "archived" : s.status !== "archived"));
  const liveCount = sites.filter((s) => s.status === "published").length;
  const views = viewsQ.data ?? [];
  const visitors = new Set(views.map((v) => v.visitor_hash)).size;
  const viewsBySite = new Map<string, number>();
  views.forEach((v) => viewsBySite.set(v.site_id, (viewsBySite.get(v.site_id) ?? 0) + 1));
  const unread = leadsQ.count ?? 0;
  const firstName = ctx.isGuest ? "" : (ctx.profile.full_name ?? "").split(" ")[0];
  const manage = canManage(ctx.role);

  // First run: one clear thing to do.
  if (sites.length === 0) {
    return (
      <div className="animate-fade-up">
        <div className="relative overflow-hidden rounded-[32px] bg-[#14120e] px-5 pb-14 pt-12 text-center text-white sm:px-10 sm:pb-20 sm:pt-20">
          <Orbs />
          <div className="relative mx-auto max-w-3xl">
            <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3 py-1 text-[13px] font-medium text-white/85 backdrop-blur">
              <Sparkles className="size-3.5" /> Your website, ready in under a minute
            </span>
            <h1 className="mt-6 text-[2.6rem] font-semibold leading-[1.02] tracking-[-0.04em] sm:text-[4rem]">
              {firstName ? <>Hi {firstName}, what are<br className="hidden sm:block" /> we <em className="bg-gradient-to-r from-[#e4dfff] via-[#a99bff] to-[#8b7bff] bg-clip-text font-serif font-normal italic tracking-[-0.01em] text-transparent pr-1">building</em> today?</> : <>What are we<br className="hidden sm:block" /> <em className="bg-gradient-to-r from-[#e4dfff] via-[#a99bff] to-[#8b7bff] bg-clip-text font-serif font-normal italic tracking-[-0.01em] text-transparent pr-1">building</em> today?</>}
            </h1>
            <p className="mx-auto mt-5 max-w-xl text-[17px] text-white/70">Tell us about your business in a sentence. We&apos;ll design the pages, write the words and pick the photos.</p>
            <div className="mt-9 text-left"><PromptBar hero /></div>
            <div className="mt-5 flex flex-wrap justify-center gap-2">
              {IDEAS.map((i) => (
                <Link key={i} href={`/app/create?prompt=${encodeURIComponent(i)}`} className="rounded-full border border-white/15 bg-white/5 px-3.5 py-1.5 text-[13px] text-white/80 transition hover:border-white/40 hover:text-white">{i}</Link>
              ))}
            </div>
          </div>
        </div>
        <Showcase />
        <div className="mx-auto mt-12 max-w-4xl">
          <p className="mb-3 text-center text-[13px] font-medium text-ink-3">Or start another way</p>
          <StartOptions />
        </div>
      </div>
    );
  }

  return (
    <div className="animate-fade-up">
      <div className="relative overflow-hidden rounded-[28px] bg-[#14120e] px-5 py-8 text-white sm:px-9 sm:py-10">
        <Orbs />
        <div className="relative flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <h1 className="text-[2rem] font-semibold tracking-[-0.035em] sm:text-[2.6rem]">{firstName ? <>Welcome back, <em className="bg-gradient-to-r from-[#e4dfff] to-[#8b7bff] bg-clip-text font-serif font-normal italic tracking-[-0.01em] text-transparent pr-1">{firstName}</em></> : "Your websites"}</h1>
            <p className="mt-1.5 text-[15px] text-white/65">
              {liveCount > 0 ? `${liveCount} live website${liveCount === 1 ? "" : "s"}` : "Nothing live yet. Publish a website to get visitors."}
              {unread > 0 && <> · <Link href="/app/leads" className="font-medium text-[#c4bbff] hover:underline">{unread} new enquir{unread === 1 ? "y" : "ies"}</Link></>}
            </p>
          </div>
          <div className="flex gap-2.5">
            <Link href="/app/analytics" className="flex min-w-[130px] items-center gap-3 rounded-2xl border border-white/12 bg-white/[.06] px-4 py-3 backdrop-blur transition hover:bg-white/10">
              <Eye className="size-4 text-white/60" />
              <span><span className="block text-lg font-semibold leading-tight tabular-nums">{visitors.toLocaleString("en-GB")}</span><span className="block text-[12px] text-white/55">visitors, 30 days</span></span>
            </Link>
            <Link href="/app/leads" className="flex min-w-[130px] items-center gap-3 rounded-2xl border border-white/12 bg-white/[.06] px-4 py-3 backdrop-blur transition hover:bg-white/10">
              <Inbox className={cn("size-4", unread ? "text-[#c4bbff]" : "text-white/60")} />
              <span><span className="block text-lg font-semibold leading-tight tabular-nums">{unread}</span><span className="block text-[12px] text-white/55">new enquiries</span></span>
            </Link>
          </div>
        </div>
        <div className="relative mt-7"><PromptBar /></div>
      </div>

      <div className="mt-12 flex items-center justify-between">
        <h2 className="text-lg font-semibold tracking-tight">{archivedView ? "Archived" : "Websites"}</h2>
        {(archivedCount > 0 || archivedView) && (
          <Link href={archivedView ? "/app" : "/app?view=archived"} className="text-[13px] font-medium text-ink-3 hover:text-ink">
            {archivedView ? "← Back to websites" : `Archived (${archivedCount})`}
          </Link>
        )}
      </div>

      <div className="mt-4 grid grid-cols-1 gap-x-6 gap-y-9 sm:grid-cols-2 xl:grid-cols-3">
        {list.map((s) => {
          const doc = normalizeDoc(s.draft);
          const live = s.status === "published";
          const archived = s.status === "archived";
          const frame = (
            <>
              <div className="flex items-center gap-1.5 border-b border-black/[.05] bg-soft px-3 py-2">
                <span className="size-2 rounded-full bg-[#ff5f57]" /><span className="size-2 rounded-full bg-[#febc2e]" /><span className="size-2 rounded-full bg-[#28c840]" />
                <span className="ml-2 flex-1 truncate rounded bg-white px-2 py-0.5 text-center text-[10.5px] text-ink-3">/s/{s.slug}</span>
              </div>
              <Thumbnail aspect={0.62} scroll={!archived}><SiteRenderer doc={doc} page={doc.pages[0]} basePath="#" mode="thumb" /></Thumbnail>
              {!archived && (
                <span className="absolute inset-0 flex items-center justify-center bg-ink/0 opacity-0 transition group-hover:bg-ink/25 group-hover:opacity-100">
                  <span className="inline-flex items-center gap-2 rounded-full bg-white px-4 py-2 text-sm font-semibold text-ink shadow-lg"><Pencil className="size-3.5" />Open editor</span>
                </span>
              )}
            </>
          );
          const frameClass = "group relative block overflow-hidden rounded-2xl bg-white ring-1 ring-black/[.07] shadow-[0_2px_6px_rgba(22,20,15,.04)] transition duration-300";
          return (
            <div key={s.id}>
              {archived
                ? <div className={cn(frameClass, "opacity-70 grayscale")}>{frame}</div>
                : <Link href={`/editor/${s.id}`} className={cn(frameClass, "hover:-translate-y-1 hover:shadow-[0_24px_50px_-20px_rgba(22,20,15,.35)]")}>{frame}</Link>}
              <div className="mt-3.5 flex items-start justify-between gap-3 px-0.5">
                <div className="min-w-0">
                  <p className="truncate text-[15px] font-semibold">{s.name}</p>
                  <p className="mt-0.5 flex items-center gap-1.5 text-[13px] text-ink-3">
                    <span className={cn("size-1.5 rounded-full", live ? "bg-good" : archived ? "bg-ink-3" : "bg-warn")} />
                    <span className={cn(live && "text-good")}>{live ? "Live" : archived ? "Archived" : "Draft"}</span>
                    <span>· edited {timeAgo(s.updated_at)}</span>
                    {live && <span className="hidden sm:inline">· {(viewsBySite.get(s.id) ?? 0).toLocaleString("en-GB")} views</span>}
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-1.5">
                  {live && (
                    <a href={`/s/${s.slug}`} target="_blank" rel="noopener" title="Visit live website" aria-label="Visit live website"
                      className="inline-flex size-8 items-center justify-center rounded-lg border border-line-2 bg-white text-ink-2 hover:bg-soft"><ArrowUpRight className="size-4" /></a>
                  )}
                  <SiteActions site={s as SiteRow} canManage={manage} compact />
                </div>
              </div>
            </div>
          );
        })}

        {!archivedView && (
          <Link href="/app/create" className="group flex min-h-[220px] flex-col items-center justify-center rounded-2xl border-2 border-dashed border-line-2 bg-white/50 p-6 text-center transition hover:border-accent/40 hover:bg-accent-soft/40">
            <span className="flex size-12 items-center justify-center rounded-2xl bg-gradient-to-br from-accent to-[#8b7bff] text-white shadow-[0_8px_24px_-8px_rgba(75,63,209,.6)] transition group-hover:scale-105"><Sparkles className="size-5" /></span>
            <span className="mt-4 font-semibold">Create a new website</span>
            <span className="mt-1 text-[13px] text-ink-3">Describe it, and AI builds it in seconds</span>
          </Link>
        )}
        {archivedView && list.length === 0 && <p className="text-sm text-ink-3">No archived websites.</p>}
      </div>

      {!archivedView && <Showcase />}

      {!archivedView && liveCount === 0 && list.length > 0 && (
        <div className="mt-12 flex flex-col items-start gap-4 rounded-3xl bg-ink p-6 text-white sm:flex-row sm:items-center sm:p-8">
          <span className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-white/10"><Rocket className="size-5" /></span>
          <div className="flex-1">
            <p className="text-lg font-semibold">Ready to go live?</p>
            <p className="mt-0.5 text-[14px] text-white/65">Open a website and press Publish. It gets a free address with HTTPS straight away.</p>
          </div>
          <Link href={`/editor/${list[0].id}`} className="inline-flex h-11 items-center gap-2 rounded-xl bg-white px-5 text-sm font-semibold text-ink hover:bg-white/90">Open {list[0].name}<ArrowRight className="size-4" /></Link>
        </div>
      )}
    </div>
  );
}
