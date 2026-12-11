import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { loadBuilder } from "../../load";
import { WorkflowBuilder } from "../../WorkflowBuilder";

export const metadata: Metadata = { title: "Edit workflow" };

export default async function EditWorkflow({ params }: { params: Promise<{ siteId: string; id: string }> }) {
  const { siteId, id } = await params;
  const { sites, plan, editable, rulesFor } = await loadBuilder();
  if (!editable) redirect("/app/workflows");
  if (!sites.some((s) => s.id === siteId)) notFound();
  const rule = rulesFor(siteId).find((r) => r.id === id);
  if (!rule) notFound();
  // A workflow belongs to its website, so the builder only offers that one.
  return <WorkflowBuilder sites={sites.filter((s) => s.id === siteId)} plan={plan} initial={rule} siteId={siteId} isNew={false} />;
}
