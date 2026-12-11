import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { randomBytes } from "node:crypto";
import { templateById } from "@/lib/workflows";
import type { Rule } from "@/lib/apps/automations";
import { loadBuilder } from "../load";
import { WorkflowBuilder } from "../WorkflowBuilder";
import { getCurrentSite } from "@/lib/current-site";

export const metadata: Metadata = { title: "New workflow" };

export default async function NewWorkflow({ searchParams }: { searchParams: Promise<{ template?: string }> }) {
  const sp = await searchParams;
  const [{ sites: all, plan, editable }, current] = await Promise.all([loadBuilder(), getCurrentSite()]);
  // New workflows are added to the website the dashboard is showing.
  const sites = all.filter((s) => s.id === current?.id);
  if (!editable) redirect("/app/workflows");
  const t = templateById(sp.template);
  const id = randomBytes(6).toString("hex");
  const initial: Rule = t
    ? { id, enabled: true, ...structuredClone(t.rule) }
    : { id, enabled: true, name: "", trigger: "enquiry", condition: {}, actions: [] };
  const siteId = sites[0]?.id ?? "";
  return <WorkflowBuilder key={t?.id ?? "blank"} sites={sites} plan={plan} initial={initial} siteId={siteId} isNew />;
}

