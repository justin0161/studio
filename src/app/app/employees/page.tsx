import type { Metadata } from "next";
import { getCurrentSite } from "@/lib/current-site";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowRight, CheckCircle2, Lock, Star } from "lucide-react";
import { canEdit, getContext } from "@/lib/data";
import { createClient } from "@/lib/supabase/server";
import { chatFor, deskFor } from "@/lib/employees/desks";
import { cn } from "@/lib/utils";
import { AI_TEAM_PLAN, CASPA, EMPLOYEES, TEAM, hasAiTeam, type Employee, type EmployeeId, type Member } from "@/lib/employees/roster";
import { loadDuty, loadLeads, loadReviews, loadWork, siteScores } from "@/lib/employees/briefing";
import { EmployeeAvatar } from "@/components/employees/EmployeeAvatar";
import { DutyRunner } from "./DutyRunner";
import { isChatMember } from "@/lib/employees/chat";

export const metadata: Metadata = { title: "AI team" };

const RECENT_MS = 14 * 86_400_000;
const isRecent = (iso: string) => Date.parse(iso) >= Date.now() - RECENT_MS;

type Item = { key: string; e: Employee; title: string; detail: string; href: string; cta: string; ready: boolean };

export default async function EmployeesPage({ searchParams }: { searchParams: Promise<{ view?: string; with?: string }> }) {
  const sp = await searchParams;
  // The old team chat: each teammate's chat is now at the top of their own page.
  if (sp.view === "chat") redirect(isChatMember(sp.with) ? chatFor(sp.with) : "/app/morgan");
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
  const deskOf = (m: Member) => (m.id === "caspa" ? "/app/morgan" : deskFor(m.id));
  const byMember = Object.fromEntries([CASPA, ...TEAM].map((m) => [m.id, m])) as Record<string, Member>;
  // The team by what they do for you, so it's clear who to go to.
  const GROUPS: { title: string; ids: string[] }[] = [
    { title: "Look after your customers", ids: ["dot", "pip", "millie"] },
    { title: "Win more customers", ids: ["ace", "ziggy", "penny"] },
    { title: "Run things for you", ids: ["caspa", "bruno", "maxxe"] },
  ];
  const summary = !unlocked
    ? `Morgan and Maxxe are on every plan. The rest of the team comes with the ${AI_TEAM_PLAN} plan.`
    : readyCount
      ? (readyCount === 1 ? "1 draft is ready for you to check." : `${readyCount} drafts are ready for you to check.`)
      : items.length
        ? (items.length === 1 ? "1 thing could use your attention." : `${items.length} things could use your attention.`)
        : "All caught up. Pick a teammate and give them a job.";

  return (
    <div className="space-y-8 animate-fade-up">
      {/* What the team is, and what needs you */}
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-[1.9rem] font-semibold leading-tight tracking-[-0.03em]">Your AI team</h1>
          <p className="mt-1.5 max-w-xl text-[15px] text-ink-3">{summary} Nothing is sent or posted until you say so.</p>
          {unlocked && sentCount > 0 && <p className="mt-1 text-[13px] text-ink-3">{sentCount === 1 ? "1 job finished so far" : `${sentCount} jobs finished so far`}</p>}
        </div>
        {!unlocked && (
          <Link href="/app/billing#plans" className="inline-flex h-10 items-center gap-2 rounded-xl bg-ink px-4 text-[14px] font-semibold text-on-ink transition hover:bg-ink-hover">
            {`Upgrade to ${AI_TEAM_PLAN}`}<ArrowRight className="size-4 rtl:rotate-180" />
          </Link>
        )}
        {unlocked && !scores.length && (
          <Link href="/app/website/new" className="inline-flex h-10 items-center gap-2 rounded-xl bg-ink px-4 text-[14px] font-semibold text-on-ink transition hover:bg-ink-hover">
            Make a website first, so they can learn your business<ArrowRight className="size-4 rtl:rotate-180" />
          </Link>
        )}
      </header>
      <DutyRunner pending={pending} />

      {/* Ready for you */}
      {unlocked && (
        <section aria-labelledby="ready-h">
          <div className="mb-3 flex items-end justify-between gap-3">
            <h2 id="ready-h" className="text-[17px] font-semibold tracking-tight">Ready for you</h2>
            {items.length > 6 && <span className="text-[13px] text-ink-3">{`Showing 6 of ${items.length}`}</span>}
          </div>
          {items.length ? (
            <ul className="divide-y divide-line overflow-hidden rounded-[20px] bg-panel shadow-card ring-1 ring-line">
              {items.slice(0, 6).map((it) => (
                <li key={it.key}>
                  <Link href={it.href} className="group flex items-center gap-3 px-4 py-3.5 transition hover:bg-soft/60 sm:gap-4 sm:px-5">
                    <EmployeeAvatar id={it.e.member} still className="size-10 shrink-0" />
                    <span className="min-w-0 flex-1">
                      <span className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                        <span className="truncate text-[14.5px] font-semibold">{it.title}</span>
                        {it.ready && <span className="rounded-full bg-accent-soft px-2 py-0.5 text-[11px] font-semibold text-accent">Draft ready</span>}
                      </span>
                      <span className="mt-0.5 block truncate text-[13px] text-ink-3">{it.e.name} · {it.detail}</span>
                    </span>
                    <span className="hidden shrink-0 items-center gap-1 text-[13px] font-semibold text-ink sm:inline-flex">
                      {it.cta}<ArrowRight className="size-3.5 transition group-hover:translate-x-0.5 rtl:rotate-180" />
                    </span>
                    <ArrowRight className="size-4 shrink-0 text-ink-3 sm:hidden rtl:rotate-180" />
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
      )}

      {/* The team, by what they do */}
      <section aria-labelledby="team-h">
        <h2 id="team-h" className="sr-only">The team</h2>
        <div className="grid gap-5 lg:grid-cols-3">
          {GROUPS.map((g) => (
            <div key={g.title}>
              <h3 className="mb-2 px-1 text-[13px] font-semibold text-ink-3">{g.title}</h3>
              <ul className="divide-y divide-line overflow-hidden rounded-[20px] bg-panel shadow-card ring-1 ring-line">
                {g.ids.map((id) => byMember[id]).filter(Boolean).map((m) => {
                  const open = m.id === "caspa" || m.id === "maxxe" || unlocked;
                  return (
                    <li key={m.id}>
                      <Link href={deskOf(m)} aria-label={`${m.name}, ${m.title}`} className="group flex items-center gap-3 px-4 py-3.5 transition hover:bg-soft/60">
                        <EmployeeAvatar id={m.id} still className={cn("size-12 shrink-0 transition-transform duration-200 group-hover:scale-105", !open && "opacity-60")} />
                        <span className="min-w-0 flex-1">
                          <span className="flex items-center gap-1.5 text-[15px] font-semibold">{m.name}{!open && <Lock className="size-3 text-ink-3" />}</span>
                          <span className="block truncate text-[13px] text-ink-2">{m.short}</span>
                          {open && m.id !== "caspa" && <span className="mt-0.5 block truncate text-[12px] text-ink-3">{status(m)}</span>}
                        </span>
                        <ArrowRight className="size-4 shrink-0 text-ink-3 transition group-hover:translate-x-0.5 group-hover:text-ink rtl:rotate-180" />
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </div>
        <p className="mt-4 flex items-center gap-1.5 px-1 text-[12.5px] text-ink-3"><Star className="size-3.5" />Drafts written by AI can make mistakes. Always read them before you send.</p>
      </section>
    </div>
  );
}
