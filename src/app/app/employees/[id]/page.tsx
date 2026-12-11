import type { Metadata } from "next";
import { getCurrentSite } from "@/lib/current-site";
import { notFound, redirect } from "next/navigation";
import { canEdit, getContext } from "@/lib/data";
import { createClient } from "@/lib/supabase/server";
import { DESK_ALIASES, employeeById, hasAiTeam } from "@/lib/employees/roster";
import { loadDuty, loadLeads, loadReviews, loadWork, siteScores, type DeskLead, type DeskReview, type SiteScore } from "@/lib/employees/briefing";
import { EmployeeDesk } from "./EmployeeDesk";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const e = employeeById((await params).id);
  return { title: e ? `${e.name}, ${e.role}` : "AI employees" };
}

export default async function EmployeeDeskPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ lead?: string; review?: string }> }) {
  const { id } = await params;
  const sp = await searchParams;
  // Old addresses and teammates' names lead to the right desk; Bruno looks after workflows.
  if (id === "bruno") redirect("/app/workflows");
  if (DESK_ALIASES[id]) {
    const q = new URLSearchParams(Object.entries(sp).filter((kv): kv is [string, string] => typeof kv[1] === "string")).toString();
    redirect(`/app/employees/${DESK_ALIASES[id]}${q ? `?${q}` : ""}`);
  }
  const e = employeeById(id);
  if (!e) notFound();
  const ctx = await getContext();
  const supabase = await createClient();

  // The desk works on the website the dashboard is showing; switch website from the sidebar.
  const site = await getCurrentSite();
  const sid = site?.id ?? null;
  const [work, duty] = await Promise.all([
    loadWork(supabase, ctx, sid, e.id),
    e.id === "enquiry" || e.id === "review" ? loadDuty(supabase, ctx, sid) : Promise.resolve(null),
  ]);
  let leads: DeskLead[] = [], reviews: DeskReview[] = [], scores: SiteScore[] = [];
  if (e.id === "enquiry") leads = await loadLeads(supabase, ctx, sid);
  if (e.id === "review") reviews = await loadReviews(supabase, ctx, sid);
  if (e.id === "seo") scores = await siteScores(supabase, ctx, sid);

  return (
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
    />
  );
}
