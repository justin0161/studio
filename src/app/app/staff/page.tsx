import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Plus, Users } from "lucide-react";
import { PageHeader } from "@/components/ui";
import { EmployeeAvatar } from "@/components/employees/EmployeeAvatar";
import { canEdit, getContext } from "@/lib/data";
import { getCurrentSite } from "@/lib/current-site";
import { createClient } from "@/lib/supabase/server";
import { appById } from "@/lib/apps/catalog";
import { STAFF, staffHref } from "@/lib/employees/staff";
import { memberOf } from "@/lib/employees/chat";
import { CustomGhost } from "@/components/employees/CustomGhost";
import { COLORS, MAX_CUSTOM, appSkills, customHref, skillName } from "@/lib/employees/custom";
import { listCustom } from "@/lib/employees/custom-load";

export const metadata: Metadata = { title: "Employees" };

/** Your AI employees: each one runs part of your website. Tap one to chat. */
export default async function TeamPage() {
  const ctx = await getContext();
  const site = await getCurrentSite();
  const supabase = await createClient();
  const [{ data }, mine] = await Promise.all([
    site ? supabase.from("site_apps").select("app_id").eq("workspace_id", ctx.workspace.id).eq("site_id", site.id) : Promise.resolve({ data: [] }),
    listCustom(supabase, ctx.workspace.id),
  ]);
  const editor = canEdit(ctx.role);
  const on = new Set(((data ?? []) as { app_id: string }[]).map((r) => r.app_id));
  return (
    <div className="mx-auto max-w-[1240px] animate-fade-up">
      <PageHeader icon={<Users />} title="Employees" description="Each one does a job for your business. Tap anyone to chat. Free on every plan." />
      {/* Employees the owner made, and the way to make one */}
      <section aria-labelledby="yours" className="mb-8">
        <div className="mb-3 flex items-end justify-between gap-3">
          <div>
            <h2 id="yours" className="text-[18px] font-bold tracking-[-0.01em] text-ink">Your employees</h2>
            <p className="text-[13.5px] text-ink-3">{mine.length ? `Made by you. ${mine.length} of ${MAX_CUSTOM}.` : "Make your own: say what they do and how they look."}</p>
          </div>
        </div>
        <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {mine.map((e) => {
            const c = COLORS[e.look.color];
            const working = appSkills(e.skills).filter((a) => on.has(a));
            return (
              <li key={e.id}>
                <Link href={customHref(e.id)} className="group flex h-full flex-col overflow-hidden rounded-[22px] bg-panel shadow-card ring-1 ring-line transition hover:-translate-y-0.5 hover:shadow-lift">
                  <span className="relative grid h-40 shrink-0 place-items-center" style={{ background: `linear-gradient(160deg, ${c.soft}, ${c.from}55)` }}>
                    <CustomGhost look={e.look} name={e.name} className="size-28" />
                    {working.length > 0 && <span className="absolute end-3 top-3 inline-flex items-center gap-1 rounded-full bg-white/90 px-2 py-0.5 text-[11px] font-semibold text-[#047857]"><span className="size-1.5 rounded-full bg-[#10b981]" />Working</span>}
                  </span>
                  <span className="flex flex-1 flex-col p-4">
                    <span className="text-[17px] font-bold tracking-[-0.01em]">{e.name}</span>
                    <span className="text-[13px] font-semibold" style={{ color: c.rim }}>{e.job}</span>
                    <span className="mt-2 flex flex-wrap gap-1.5">
                      {e.skills.map((k) => <span key={k} className={`rounded-full px-2 py-0.5 text-[11.5px] font-medium ${on.has(k) ? "bg-[#ecfdf5] text-[#047857]" : "bg-soft text-ink-3"}`}>{skillName(k)}</span>)}
                    </span>
                    <span className="mt-auto inline-flex items-center gap-1 pt-4 text-[13.5px] font-semibold text-accent">{`Chat with ${e.name}`}<ArrowRight className="size-3.5 transition group-hover:translate-x-0.5" /></span>
                  </span>
                </Link>
              </li>
            );
          })}
          {editor && mine.length < MAX_CUSTOM && (
            <li>
              <Link href="/app/staff/new" className="group flex h-full min-h-[15rem] flex-col items-center justify-center gap-3 rounded-[22px] border-2 border-dashed border-line bg-panel/60 p-6 text-center transition hover:border-accent hover:bg-panel">
                <span className="grid size-14 place-items-center rounded-2xl bg-ink text-on-ink shadow-card transition group-hover:scale-105"><Plus className="size-6" /></span>
                <span className="text-[16px] font-bold text-ink">Create an employee</span>
                <span className="max-w-[16rem] text-[13px] leading-relaxed text-ink-3">Describe what they do and how they look. We&apos;ll tell you straight what they can and can&apos;t do.</span>
              </Link>
            </li>
          )}
        </ul>
      </section>

      <h2 className="mb-3 text-[18px] font-bold tracking-[-0.01em] text-ink">The team</h2>
      <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {STAFF.map((s) => {
          const c = memberOf(s.id).colors;
          const working = s.apps.filter((a) => on.has(a));
          return (
            <li key={s.id} className={s.apps.length ? "" : "sm:col-span-2 xl:col-span-4"}>
              <Link href={staffHref(s.id)} className={`emp-host group flex h-full flex-col overflow-hidden rounded-[22px] bg-panel shadow-card ring-1 ring-line transition hover:-translate-y-0.5 hover:shadow-lift ${s.apps.length ? "" : "sm:flex-row"}`}>
                <span className={`relative grid h-40 shrink-0 place-items-center ${s.apps.length ? "" : "sm:h-auto sm:w-72"}`} style={{ background: `linear-gradient(160deg, ${c.soft}, ${c.from}55)` }}>
                  <EmployeeAvatar id={s.id} className="size-32" />
                  {working.length > 0 && <span className="absolute end-3 top-3 inline-flex items-center gap-1 rounded-full bg-white/90 px-2 py-0.5 text-[11px] font-semibold text-[#047857]"><span className="size-1.5 rounded-full bg-[#10b981]" />Working</span>}
                </span>
                <span className="flex flex-1 flex-col p-4">
                  <span className="text-[17px] font-bold tracking-[-0.01em]">{s.name}</span>
                  <span className="text-[13px] font-semibold" style={{ color: c.rim }}>{s.job}</span>
                  {!s.apps.length && <span className="mt-1.5 max-w-xl text-[14px] leading-relaxed text-ink-2">{s.intro.replace(/^I'm \w+\.\s*/, "")}</span>}
                  <span className="mt-2 flex flex-wrap gap-1.5">
                    {!s.apps.length && <span className="rounded-full px-2 py-0.5 text-[11.5px] font-medium" style={{ background: c.soft, color: c.rim }}>Ask me anything</span>}
                    {s.apps.map((a) => <span key={a} className={`rounded-full px-2 py-0.5 text-[11.5px] font-medium ${on.has(a) ? "bg-[#ecfdf5] text-[#047857]" : "bg-soft text-ink-3"}`}>{appById(a)?.name}</span>)}
                  </span>
                  <span className="mt-auto inline-flex items-center gap-1 pt-4 text-[13.5px] font-semibold text-accent">{`Chat with ${s.name}`}<ArrowRight className="size-3.5 transition group-hover:translate-x-0.5" /></span>
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
