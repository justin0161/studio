import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Check } from "lucide-react";
import { getContext } from "@/lib/data";
import { createClient } from "@/lib/supabase/server";
import { EMPLOYEES } from "@/lib/employees/roster";
import { EmployeeGhost } from "@/components/employees/EmployeeGhost";

export const metadata: Metadata = { title: "AI employees" };

export default async function EmployeesPage() {
  const ctx = await getContext();
  const supabase = await createClient();
  const [{ count: unread }, { count: unreplied }, { count: sites }] = await Promise.all([
    supabase.from("leads").select("id", { count: "exact", head: true }).eq("workspace_id", ctx.workspace.id).is("read_at", null),
    supabase.from("reviews").select("id", { count: "exact", head: true }).eq("workspace_id", ctx.workspace.id).is("reply", null),
    supabase.from("sites").select("id", { count: "exact", head: true }).eq("workspace_id", ctx.workspace.id).neq("status", "archived"),
  ]);
  const waiting: Record<string, string | null> = {
    ivy: unread ? (unread === 1 ? "1 enquiry to answer" : `${unread} enquiries to answer`) : null,
    rex: unreplied ? (unreplied === 1 ? "1 review to reply to" : `${unreplied} reviews to reply to`) : null,
  };

  return (
    <div className="animate-fade-up">
      {/* The whole team, floating together */}
      <section className="relative mb-8 overflow-hidden rounded-[28px] bg-[radial-gradient(120%_120%_at_0%_0%,#2a1065_0%,#14082f_55%,#0b0618_100%)] px-6 pb-8 pt-9 text-white sm:px-10">
        <div aria-hidden className="pointer-events-none absolute -end-24 -top-24 size-80 rounded-full bg-[#7428ea]/40 blur-3xl" />
        <div aria-hidden className="pointer-events-none absolute -bottom-32 start-10 size-72 rounded-full bg-[#db2777]/25 blur-3xl" />
        <div className="relative grid items-center gap-8 lg:grid-cols-[1.05fr_1fr]">
          <div>
            <p className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-[12px] font-semibold tracking-wide text-white/85 ring-1 ring-white/15">
              <span className="size-1.5 animate-pulse rounded-full bg-emerald-400" />Free on every plan
            </p>
            <h1 className="mt-4 text-[2rem] font-semibold leading-[1.05] tracking-[-0.035em] sm:text-[2.6rem]">Meet your AI team.</h1>
            <p className="mt-3 max-w-md text-[15.5px] leading-relaxed text-white/70">
              Five ghosts who already know your business. They answer enquiries, reply to reviews, plan your social posts, fix your Google listing and write your emails.
            </p>
            {!sites && (
              <Link href="/app/create" className="mt-5 inline-flex items-center gap-2 rounded-full bg-white px-4 py-2 text-[14px] font-semibold text-[#14082f] transition hover:bg-white/90">
                Create a website first, so they can learn your business<ArrowRight className="size-4" />
              </Link>
            )}
          </div>
          <div className="flex items-end justify-center gap-1 sm:gap-3">
            {EMPLOYEES.map((e, i) => (
              <Link key={e.id} href={`/app/employees/${e.id}`} aria-label={`${e.name}, ${e.role}`}
                className="group flex flex-col items-center" style={{ transform: `translateY(${[8, -6, 0, -10, 6][i]}px)` }}>
                <EmployeeGhost employee={e} className="size-16 drop-shadow-[0_12px_24px_rgba(0,0,0,.35)] transition group-hover:-translate-y-1 sm:size-20" />
                <span className="mt-1 text-[12px] font-semibold text-white/80">{e.name}</span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {EMPLOYEES.map((e) => (
          <Link key={e.id} href={`/app/employees/${e.id}`}
            className="group relative flex flex-col overflow-hidden rounded-[22px] bg-panel p-5 shadow-card ring-1 ring-line transition hover:-translate-y-0.5 hover:shadow-pop">
            <div aria-hidden className="absolute inset-x-0 top-0 h-24 opacity-90" style={{ background: `linear-gradient(135deg, ${e.colors.soft}, transparent 80%)` }} />
            <div className="relative flex items-start gap-4">
              <span className="flex size-[72px] shrink-0 items-center justify-center rounded-[22px]" style={{ background: `linear-gradient(180deg, ${e.colors.from}33, ${e.colors.to}22)` }}>
                <EmployeeGhost employee={e} className="size-14" />
              </span>
              <div className="min-w-0 pt-1">
                <p className="text-[17px] font-semibold tracking-tight">{e.name}</p>
                <p className="text-[13px] font-semibold" style={{ color: e.colors.rim }}>{e.role}</p>
              </div>
            </div>
            <p className="relative mt-4 text-[14.5px] leading-snug text-ink-2">{e.tagline}</p>
            <ul className="relative mt-3 space-y-1.5">
              {e.does.map((d) => (
                <li key={d} className="flex gap-2 text-[13px] text-ink-3"><Check className="mt-0.5 size-3.5 shrink-0" style={{ color: e.colors.rim }} />{d}</li>
              ))}
            </ul>
            <div className="relative mt-auto flex items-center justify-between gap-2 pt-5">
              {waiting[e.id]
                ? <span className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[12px] font-semibold" style={{ background: e.colors.soft, color: e.colors.face }}><span className="size-1.5 rounded-full" style={{ background: e.colors.rim }} />{waiting[e.id]}</span>
                : <span className="text-[12px] text-ink-3">Ready when you are</span>}
              <span className="inline-flex items-center gap-1 rounded-full px-3.5 py-1.5 text-[13px] font-semibold text-white transition group-hover:gap-2" style={{ background: `linear-gradient(180deg, ${e.colors.from}, ${e.colors.to})` }}>
                Open desk<ArrowRight className="size-3.5" />
              </span>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
