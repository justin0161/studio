import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { randomBytes } from "node:crypto";
import { templateById } from "@/lib/workflows";
import type { Rule } from "@/lib/apps/automations";
import { loadBuilder } from "../load";
import { WorkflowBuilder } from "../WorkflowBuilder";

export const metadata: Metadata = { title: "New workflow" };

export default async function NewWorkflow({ searchParams }: { searchParams: Promise<{ template?: string; site?: string }> }) {
  const sp = await searchParams;
  const { sites, plan, editable } = await loadBuilder();
  if (!editable) redirect("/app/workflows");
  const t = templateById(sp.template);
  const id = randomBytes(6).toString("hex");
  const initial: Rule = t
    ? { id, enabled: true, ...structuredClone(t.rule) }
    : { id, enabled: true, name: "", trigger: "enquiry", condition: {}, actions: [] };
  const siteId = sites.find((s) => s.id === sp.site)?.id ?? sites[0]?.id ?? "";
  return <WorkflowBuilder key={t?.id ?? "blank"} sites={sites} plan={plan} initial={initial} siteId={siteId} isNew />;
}

