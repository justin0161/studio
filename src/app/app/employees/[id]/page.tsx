import type { Metadata } from "next";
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

  const [{ data: sites }, work, duty] = await Promise.all([
    supabase.from("sites").select("id,name,status").eq("workspace_id", ctx.workspace.id).neq("status", "archived").order("updated_at", { ascending: false }),
    loadWork(supabase, ctx, e.id),
    e.id === "enquiry" || e.id === "review" ? loadDuty(supabase, ctx) : Promise.resolve(null),
  ]);
  let leads: DeskLead[] = [], reviews: DeskReview[] = [], scores: SiteScore[] = [];
  if (e.id === "enquiry") leads = await loadLeads(supabase, ctx);
  if (e.id === "review") reviews = await loadReviews(supabase, ctx);
  if (e.id === "seo") scores = await siteScores(supabase, ctx);

  return (
    <EmployeeDesk
      employeeId={e.id}
      sites={(sites ?? []).map((s) => ({ id: s.id, name: s.name, live: s.status === "published" }))}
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
