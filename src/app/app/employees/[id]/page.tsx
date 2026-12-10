import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { canEdit, getContext } from "@/lib/data";
import { createClient } from "@/lib/supabase/server";
import { employeeById } from "@/lib/employees/roster";
import { EmployeeDesk, type DeskLead, type DeskReview } from "./EmployeeDesk";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const e = employeeById((await params).id);
  return { title: e ? `${e.name}, ${e.role}` : "AI employees" };
}

export default async function EmployeeDeskPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ lead?: string; review?: string }> }) {
  const { id } = await params;
  const sp = await searchParams;
  const e = employeeById(id);
  if (!e) notFound();
  const ctx = await getContext();
  const supabase = await createClient();
  const { data: sites } = await supabase.from("sites").select("id,name,status").eq("workspace_id", ctx.workspace.id).neq("status", "archived").order("updated_at", { ascending: false });

  let leads: DeskLead[] = [];
  let reviews: DeskReview[] = [];
  if (e.id === "ivy") {
    const { data } = await supabase.from("leads").select("id,site_id,name,email,message,read_at,created_at").eq("workspace_id", ctx.workspace.id).order("created_at", { ascending: false }).limit(30);
    leads = (data ?? []) as DeskLead[];
  }
  if (e.id === "rex") {
    const { data } = await supabase.from("reviews").select("id,site_id,name,rating,body,reply,created_at").eq("workspace_id", ctx.workspace.id).order("created_at", { ascending: false }).limit(30);
    reviews = (data ?? []) as DeskReview[];
  }

  return (
    <EmployeeDesk
      employeeId={e.id}
      sites={(sites ?? []).map((s) => ({ id: s.id, name: s.name, live: s.status === "published" }))}
      leads={leads}
      reviews={reviews}
      canEdit={canEdit(ctx.role)}
      initialLead={sp.lead}
      initialReview={sp.review}
    />
  );
}
