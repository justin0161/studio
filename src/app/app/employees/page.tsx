import type { Metadata } from "next";
import { getCurrentSite } from "@/lib/current-site";
import Link from "next/link";
import { ArrowRight, BookOpen, Brain, CheckCircle2, MessageCircle, MessageSquareText, Send, Star, Users } from "lucide-react";
import { canEdit, getContext } from "@/lib/data";
import { createClient } from "@/lib/supabase/server";
import { deskFor } from "@/lib/employees/desks";
import { AI_TEAM_PLAN, CASPA, EMPLOYEES, TEAM, hasAiTeam, type Employee, type EmployeeId, type Member } from "@/lib/employees/roster";
import { loadDuty, loadLeads, loadReviews, loadWork, siteScores } from "@/lib/employees/briefing";
import { EmployeeAvatar } from "@/components/employees/EmployeeAvatar";
import { DutyRunner } from "./DutyRunner";
import { CaspaTrigger } from "./CaspaTrigger";
import { TeamChat } from "@/components/employees/chat/TeamChat";
import { loadChats } from "@/lib/employees/chat-run";
import { isChatMember } from "@/lib/employees/chat";
import { cn } from "@/lib/utils";
import { POINTS_ON } from "@/lib/features";

export const metadata: Metadata = { title: "AI employees" };

const RECENT_MS = 14 * 86_400_000;
const isRecent = (iso: string) => Date.parse(iso) >= Date.now() - RECENT_MS;

type Item = { key: string; e: Employee; title: string; detail: string; href: string; cta: string; ready: boolean };

/** Team or Chat: the same people, shown as a team or as a chat app. */
function ViewSwitch({ chat }: { chat: boolean }) {
  const tab = "inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-[13.5px] transition";
  return (
    <div className="mb-4 flex flex-wrap items-center gap-3">
    <nav aria-label="AI team view" className="inline-flex gap-1 rounded-full bg-soft p-1">
      <Link href="/app/employees" aria-current={!chat ? "page" : undefined} className={cn(tab, !chat ? "bg-panel font-semibold shadow-sm" : "text-ink-2 hover:text-ink")}><Users className="size-4" />Team</Link>
      <Link href="/app/employees?view=chat" aria-current={chat ? "page" : undefined} className={cn(tab, chat ? "bg-panel font-semibold shadow-sm" : "text-ink-2 hover:text-ink")}><MessageCircle className="size-4" />Chat</Link>
    </nav>
    <Link href="/app/brain" className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[13.5px] font-medium text-ink-2 ring-1 ring-line transition hover:text-ink hover:ring-accent/40"><Brain className="size-4 text-violet-500" />My business brain</Link>
    </div>
  );
}

export default async function EmployeesPage({ searchParams }: { searchParams: Promise<{ view?: string; with?: string }> }) {
  const sp = await searchParams;
  const chatView = sp.view === "chat";
  const ctx = await getContext();
  const supabase = await createClient();
  const editor = canEdit(ctx.role);
  const unlocked = hasAiTeam(ctx.plan);

  const site = await getCurrentSite();
  const sid = site?.id ?? null;
  const [work, duty, leads, reviews, scores] = await Promise.all([
    loadWork(supabase, ctx, sid, undefined, 80),
    loadDuty(supabase, ctx, sid),
    loadLeads(supabase, ctx, sid, 30),
    loadReviews(supabase, ctx, sid, 30),
    siteScores(supabase, ctx, sid),
  ]);
  const byId = Object.fromEntries(EMPLOYEES.map((e) => [e.id, e])) as Record<EmployeeId, Employee>;
  const drafted = new Map(work.filter((w) => w.source && w.source_id).map((w) => [`${w.source}:${w.source_id}`, w]));

  // Everything waiting for the owner, newest first: drafts first, then things nobody has looked at yet.
  const items: Item[] = [];
  for (const l of leads.filter((l) => !l.read_at)) {
    const w = drafted.get(`lead:${l.id}`);
    if (w && w.status !== "ready") continue;
    items.push({
      key: `l${l.id}`, e: byId.enquiry, title: `Enquiry from ${l.name || l.email}`, detail: l.message.slice(0, 120),
      href: `/app/employees/enquiry?lead=${l.id}`, cta: w ? "Check the reply" : "Write a reply", ready: !!w,
    });
  }
  for (const r of reviews.filter((r) => !r.reply)) {
    const w = drafted.get(`review:${r.id}`);
    if (w && w.status !== "ready") continue;
    items.push({
      key: `r${r.id}`, e: byId.review, title: `${r.rating}-star review from ${r.name}`, detail: r.body.slice(0, 120),
      href: `/app/employees/review?review=${r.id}`, cta: w ? "Check the reply" : "Write a reply", ready: !!w,
    });
  }
  for (const s of scores.filter((s) => s.score < s.total)) {
    items.push({
      key: `s${s.id}`, e: byId.seo, title: `${s.name}: ${s.score} of ${s.total} search basics in place`, detail: `To fix: ${s.misses.slice(0, 2).join(" · ")}`,
      href: "/app/employees/seo", cta: "Fix it with Ace", ready: false,
    });
  }
  for (const w of work.filter((w) => w.status === "ready" && !w.source && w.employee !== "seo").slice(0, 4)) {
    items.push({ key: `w${w.id}`, e: byId[w.employee], title: w.title, detail: "Saved in their history", href: `/app/employees/${w.employee}`, cta: "Open", ready: true });
  }
  items.sort((a, b) => Number(b.ready) - Number(a.ready));

  const pending = editor && unlocked
    ? (duty.enquiry ? leads.filter((l) => !l.read_at && !drafted.has(`lead:${l.id}`) && isRecent(l.created_at)).length : 0)
      + (duty.review ? reviews.filter((r) => !r.reply && !drafted.has(`review:${r.id}`) && isRecent(r.created_at)).length : 0)
    : 0;
  const readyCount = items.filter((i) => i.ready).length;
  const sentCount = work.filter((w) => w.status === "done").length;

  const status = (m: Member) => {
    if (m.id === "pip") {
      const n = leads.filter((l) => !l.read_at).length;
      return n ? (n === 1 ? "1 enquiry waiting" : `${n} enquiries waiting`) : duty.enquiry ? "On duty, inbox clear" : "Inbox clear";
    }
    if (m.id === "millie") {
      const n = reviews.filter((r) => !r.reply).length;
      return n ? (n === 1 ? "1 review to answer" : `${n} reviews to answer`) : duty.review ? "On duty, all replied" : "All replied";
    }
    if (m.id === "ace" && scores.length) {
      const left = scores[0].total - scores[0].score;
      return left ? (left === 1 ? "1 thing to improve for Google" : `${left} things to improve for Google`) : "Your website looks good in Google";
    }
    if (m.id === "maxxe") return "Here on every plan";
    if (m.id === "bruno") return items.length ? (items.length === 1 ? "1 thing on your list" : `${items.length} things on your list`) : "Everything's in order";
    const n = work.filter((w) => m.jobs.includes(w.employee)).length;
    return n ? (n === 1 ? "1 job in history" : `${n} jobs in history`) : "Ready when you are";
  };
  const deskOf = (m: Member) => deskFor(m.id);
  const jobsOf = (m: Member) => m.jobs.map((j) => byId[j]);

  if (chatView) {
    const chats = await loadChats(supabase, ctx, sid);
    const statuses = Object.fromEntries([CASPA, ...TEAM].map((m) => [m.id, m.id === "caspa" ? "Always here to help" : status(m)]));
    return (
      <div className="animate-fade-up">
        <ViewSwitch chat />
        <TeamChat messages={chats} initial={isChatMember(sp.with) ? sp.with : null} statuses={statuses} unlocked={unlocked} canEdit={editor} guest={ctx.isGuest} siteId={sid} />
      </div>
    );
  }

  return (
    <div className="animate-fade-up">
      <ViewSwitch chat={false} />
      {/* Hero: the whole team, and what needs you today */}
      <section className="relative mb-8 overflow-hidden rounded-[28px] bg-[radial-gradient(120%_120%_at_0%_0%,#2a1065_0%,#14082f_55%,#0b0618_100%)] px-5 pb-6 pt-8 text-white sm:px-10 sm:pb-8">
        <div aria-hidden className="pointer-events-none absolute -end-24 -top-24 size-80 rounded-full bg-[#7428ea]/40 blur-3xl" />
        <div aria-hidden className="pointer-events-none absolute -bottom-32 start-10 size-72 rounded-full bg-[#db2777]/25 blur-3xl" />
        <div className="relative grid items-center gap-8">
          <div>
            <p className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-[12px] font-semibold tracking-wide text-white/85 ring-1 ring-white/15">
              <span className="size-1.5 animate-pulse rounded-full bg-emerald-400" />{unlocked ? `Included in your ${ctx.plan.name} plan` : `Included in the ${AI_TEAM_PLAN} plan`}
            </p>
            <h1 className="mt-4 text-[2rem] font-semibold leading-[1.05] tracking-[-0.035em] sm:text-[2.6rem]">Your AI team</h1>
            {!unlocked ? (
              <>
                <p className="mt-3 max-w-md text-[15.5px] leading-relaxed text-white/75">
                  {`Your AI team comes with the ${AI_TEAM_PLAN} plan. Meet them below, then upgrade to put them to work. Ghozio is here to help on every plan.`}
                </p>
                <div className="mt-5 flex flex-wrap gap-2">
                  <Link href="/app/billing#plans" className="inline-flex items-center gap-2 rounded-full bg-white px-4 py-2 text-[14px] font-semibold text-[#14082f] transition hover:bg-white/90">
                    {`Upgrade to ${AI_TEAM_PLAN}`}<ArrowRight className="size-4" />
                  </Link>
                  {POINTS_ON && !ctx.isGuest && <Link href="/app/rewards" className="inline-flex items-center gap-2 rounded-full bg-white/10 px-4 py-2 text-[14px] font-semibold text-white ring-1 ring-white/20 transition hover:bg-white/15">Use Ghozio Points</Link>}
                </div>
              </>
            ) : (<>
            <p className="mt-3 max-w-md text-[15.5px] leading-relaxed text-white/75">
              {readyCount
                ? (readyCount === 1 ? "1 draft is ready for you to check." : `${readyCount} drafts are ready for you to check.`)
                : items.length
                  ? (items.length === 1 ? "1 thing could use your attention." : `${items.length} things could use your attention.`)
                  : "All caught up. Pick a teammate and give them a job."}
              {" "}Nothing is sent or posted until you say so.
            </p>
            {sentCount > 0 && <p className="mt-2 text-[13px] text-white/55">{sentCount === 1 ? "1 job finished so far" : `${sentCount} jobs finished so far`}</p>}
            {!scores.length && (
              <Link href="/app/create" className="mt-5 inline-flex items-center gap-2 rounded-full bg-white px-4 py-2 text-[14px] font-semibold text-[#14082f] transition hover:bg-white/90">
                Create a website first, so they can learn your business<ArrowRight className="size-4" />
              </Link>
            )}
            </>)}
            <DutyRunner pending={pending} />
          </div>
          {/* The whole team, spread out: who they are and what they do. Each one opens their desk. */}
          <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3 sm:gap-2.5 lg:grid-cols-5">
            {[CASPA, ...TEAM].map((m) => {
              const inner = (
                <>
                  <span aria-hidden className="pointer-events-none absolute -bottom-8 -start-8 size-24 rounded-full opacity-25 blur-2xl transition duration-300 group-hover:opacity-50" style={{ background: m.colors.from }} />
                  <EmployeeAvatar id={m.id} className="relative size-12 shrink-0 transition duration-300 group-hover:-translate-y-0.5 sm:size-14" />
                  <span className="relative min-w-0">
                    <span className="block text-[14px] font-semibold leading-tight text-white">{m.name}</span>
                    <span className="mt-0.5 line-clamp-2 text-[12px] leading-snug text-white/65">{m.short}</span>
                  </span>
                </>
              );
              const tile = "group relative flex h-full w-full items-center gap-2.5 overflow-hidden rounded-2xl bg-white/[.06] p-2.5 pe-3 text-start ring-1 ring-inset ring-white/10 backdrop-blur-sm transition duration-300 hover:-translate-y-0.5 hover:bg-white/[.1] hover:ring-white/20 sm:gap-3";
              return (
                <li key={m.id}>
                  {m.id === "caspa"
                    ? <CaspaTrigger label={`${m.name}, ${m.title}`} className={tile}>{inner}</CaspaTrigger>
                    : <Link href={deskOf(m)} aria-label={`${m.name}, ${m.title}: ${m.short}`} className={tile}>{inner}</Link>}
                </li>
              );
            })}
          </ul>
        </div>
      </section>

      {/* Ready for you */}
      <section className="mb-10" aria-labelledby="ready-h">
        <div className="mb-3 flex items-end justify-between gap-3">
          <h2 id="ready-h" className="text-[19px] font-semibold tracking-tight">Ready for you</h2>
          {items.length > 6 && <span className="text-[13px] text-ink-3">{`Showing 6 of ${items.length}`}</span>}
        </div>
        {items.length ? (
          <ul className="divide-y divide-line overflow-hidden rounded-[20px] bg-panel shadow-card ring-1 ring-line">
            {items.slice(0, 6).map((it) => (
              <li key={it.key}>
                <Link href={it.href} className="group flex items-center gap-3 px-4 py-3.5 transition hover:bg-black/[.02] sm:gap-4 sm:px-5">
                  <span className="flex size-12 shrink-0 items-center justify-center rounded-2xl" style={{ background: it.e.colors.soft }}>
                    <EmployeeAvatar id={it.e.member} still className="size-11" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                      <span className="truncate text-[14.5px] font-semibold">{it.title}</span>
                      {it.ready && <span className="rounded-full px-2 py-0.5 text-[11px] font-semibold" style={{ background: it.e.colors.soft, color: it.e.colors.face }}>Draft ready</span>}
                    </span>
                    <span className="mt-0.5 block truncate text-[13px] text-ink-3">{it.e.name} · {it.detail}</span>
                  </span>
                  <span className="hidden shrink-0 items-center gap-1 text-[13px] font-semibold sm:inline-flex" style={{ color: it.e.colors.rim }}>
                    {it.cta}<ArrowRight className="size-3.5 transition group-hover:translate-x-0.5" />
                  </span>
                  <ArrowRight className="size-4 shrink-0 text-ink-3 sm:hidden" />
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <div className="flex items-center gap-3 rounded-[20px] bg-panel px-5 py-4 text-[14px] text-ink-2 shadow-card ring-1 ring-line">
            <CheckCircle2 className="size-5 shrink-0 text-emerald-600" />
            Nothing waiting. New enquiries and reviews from this website will show up here with a reply already drafted.
          </div>
        )}
      </section>

      {/* The team */}
      <section className="mb-10" aria-labelledby="team-h">
        <h2 id="team-h" className="mb-3 text-[19px] font-semibold tracking-tight">Meet the team</h2>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {[CASPA, ...TEAM].map((m) => {
            const caspa = m.id === "caspa";
            const head = (
              <>
                <span aria-hidden className="absolute inset-0" style={{ background: `linear-gradient(160deg, ${m.colors.soft}, transparent 85%)` }} />
                <EmployeeAvatar id={m.id} className="relative size-[92px] shrink-0 transition duration-300 group-hover:-translate-y-1" />
                <span className="relative min-w-0 pb-2">
                  <span className="block text-[19px] font-semibold tracking-tight">{m.name}</span>
                  <span className="block text-[13px] font-semibold" style={{ color: m.colors.rim }}>{m.title}</span>
                  <span className="block text-[12.5px] text-ink-3">{m.nickname}</span>
                  <span className="mt-1 block text-[13px] italic text-ink-2">&ldquo;{m.catchphrase}&rdquo;</span>
                </span>
              </>
            );
            const btn = "inline-flex items-center gap-1 rounded-full px-3.5 py-1.5 text-[13px] font-semibold text-white transition hover:gap-2";
            const grad = { background: `linear-gradient(180deg, ${m.colors.from}, ${m.colors.to})` };
            return (
              <div key={m.id} className="group relative flex flex-col overflow-hidden rounded-[22px] bg-panel shadow-card ring-1 ring-line transition hover:-translate-y-0.5 hover:shadow-pop">
                {caspa
                  ? <CaspaTrigger className="relative flex items-end gap-4 px-5 pb-4 pt-5 text-start" label={`${m.name}, ${m.title}`}>{head}</CaspaTrigger>
                  : <Link href={deskOf(m)} className="relative flex items-end gap-4 px-5 pb-4 pt-5">{head}</Link>}
                <p className="px-5 text-[14px] leading-snug text-ink-2">{m.about}</p>
                <div className="mt-auto flex flex-wrap items-center justify-between gap-2 px-5 pb-5 pt-5">
                  <span className="inline-flex items-center gap-1.5 text-[12.5px] font-medium text-ink-3">
                    <span className="size-1.5 rounded-full" style={{ background: m.colors.rim }} />{caspa ? "Always here to help" : status(m)}
                  </span>
                  <span className="flex flex-wrap gap-2">
                    <Link href={`/app/employees?view=chat&with=${m.id}`} aria-label={`Chat with ${m.name}`} className="inline-flex items-center gap-1 rounded-full bg-soft px-3 py-1.5 text-[13px] font-semibold text-ink transition hover:bg-black/[.06]"><MessageCircle className="size-3.5" />Chat</Link>
                    {caspa ? (
                      <CaspaTrigger className={btn} style={grad}>Ask Ghozio<ArrowRight className="size-3.5" /></CaspaTrigger>
                    ) : m.jobs.length ? jobsOf(m).map((j) => (
                      <Link key={j.id} href={`/app/employees/${j.id}`} className={btn} style={grad}>{j.label}<ArrowRight className="size-3.5" /></Link>
                    )) : m.id === "maxxe" ? (
                      <Link href="/app/website" className={btn} style={grad}>Your website<ArrowRight className="size-3.5" /></Link>
                    ) : (
                      <Link href="/app/workflows" className={btn} style={grad}>Set up a workflow<ArrowRight className="size-3.5" /></Link>
                    )}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* How it works */}
      <section aria-labelledby="how-h" className="rounded-[22px] bg-panel p-5 shadow-card ring-1 ring-line sm:p-6">
        <h2 id="how-h" className="text-[17px] font-semibold tracking-tight">How your team works</h2>
        <ol className="mt-4 grid gap-4 sm:grid-cols-3">
          {[
            { icon: BookOpen, title: "They learn your business", desc: "Everything they write is based on your website: your services, prices, hours and the way you talk." },
            { icon: MessageSquareText, title: "You give them a job", desc: "Pick a teammate and click a job. Pip and Millie can also draft replies by themselves when new enquiries and reviews arrive, and Bruno keeps your workflows running." },
            { icon: Send, title: "You check, then send", desc: "Every draft waits for you. Edit it, copy it, send it or post it. Nothing goes out without you." },
          ].map((s, i) => (
            <li key={s.title} className="flex gap-3">
              <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-[#7428ea]/10 text-[#7428ea]"><s.icon className="size-[18px]" /></span>
              <span>
                <span className="block text-[14.5px] font-semibold"><span className="text-ink-3">{i + 1}.</span> {s.title}</span>
                <span className="mt-0.5 block text-[13.5px] leading-snug text-ink-3">{s.desc}</span>
              </span>
            </li>
          ))}
        </ol>
        <p className="mt-4 flex items-center gap-1.5 text-[12.5px] text-ink-3"><Star className="size-3.5" />Drafts written by AI can make mistakes. Always read them before you send.</p>
      </section>
    </div>
  );
}
