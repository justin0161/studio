import { FlowIc } from "@/components/app/NavIcons";
import type { Metadata } from "next";
import Link from "next/link";
import { CircleAlert, CircleCheck, Plus } from "lucide-react";
import { Card, PageHeader, buttonClass } from "@/components/ui";
import { canEdit, getContext } from "@/lib/data";
import { createClient } from "@/lib/supabase/server";
import { normalizeAutomations } from "@/lib/apps/automations";
import { TRIGGERS, WORKFLOW_TEMPLATES, describeWorkflow } from "@/lib/workflows";
import { TRIGGER_ICON } from "@/components/app/workflow-icons";
import { formatDateTime } from "@/lib/utils";
import { WorkflowRow } from "./WorkflowRow";
import { DeskChat } from "@/components/employees/chat/DeskChat";
import { getCurrentSite } from "@/lib/current-site";
import { TEAM_ON } from "@/lib/features";

export const metadata: Metadata = { title: "Workflows" };

export default async function WorkflowsPage() {
  const ctx = await getContext();
  const supabase = await createClient();
  // Only the website picked in the switcher.
  const site = await getCurrentSite();
  const sid = site?.id ?? "00000000-0000-0000-0000-000000000000";
  const [{ data: rows }, { data: runs }] = await Promise.all([
    supabase.from("site_apps").select("site_id,settings,enabled").eq("workspace_id", ctx.workspace.id).eq("site_id", sid).eq("app_id", "automations"),
    supabase.from("automation_runs").select("id,site_id,rule_id,rule_name,subject,ok,detail,created_at").eq("workspace_id", ctx.workspace.id).eq("site_id", sid).order("created_at", { ascending: false }).limit(15),
  ]);
  const siteName = new Map(site ? [[site.id, site.name]] : []);
  const workflows = (rows ?? []).filter((r) => siteName.has(r.site_id)).flatMap((r) =>
    normalizeAutomations(r.settings).rules.map((rule) => ({ siteId: r.site_id, site: siteName.get(r.site_id)!, appOn: r.enabled !== false, rule })),
  );
  const editable = canEdit(ctx.role);

  return (
    <div className="animate-fade-up">
      {TEAM_ON && <DeskChat member="bruno" />}
      <PageHeader icon={<FlowIc />} title="Workflows" description={`Let ${site?.name ?? "your website"} do the busywork. Pick what starts a workflow, add the steps, and it runs every time, even while you sleep.`}
        actions={editable ? <Link href="/app/workflows/new" className={buttonClass("primary")}><Plus className="size-4" />New workflow</Link> : undefined} />

      {workflows.length > 0 && (
        <section className="mb-10">
          <h2 className="mb-3 text-[15px] font-semibold">{`Your workflows (${workflows.length})`}</h2>
          <Card className="divide-y divide-line p-0">
            {workflows.map((w) => (
              <WorkflowRow key={`${w.siteId}-${w.rule.id}`} siteId={w.siteId} id={w.rule.id} name={w.rule.name} on={w.rule.enabled && w.appOn} appOff={!w.appOn}
                trigger={w.rule.trigger} sentence={describeWorkflow(w.rule)} editable={editable} />
            ))}
          </Card>
        </section>
      )}

      <section className="mb-10">
        <h2 className="text-[15px] font-semibold">{workflows.length ? "More ideas" : "Start with a ready-made workflow"}</h2>
        <p className="mt-1 text-[13.5px] text-ink-3">Pick one, check the steps and switch it on. You can change anything.</p>
        <ul className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {WORKFLOW_TEMPLATES.map((t) => {
            const Icon = TRIGGER_ICON[t.rule.trigger];
            return (
              <li key={t.id}>
                <Link href={`/app/workflows/new?template=${t.id}`} className="group flex h-full flex-col rounded-2xl bg-panel p-5 shadow-card transition hover:-translate-y-0.5 hover:shadow-[0_14px_34px_-18px_rgba(17,17,24,.35)]">
                  <span className="flex items-center gap-2 text-[11.5px] font-semibold uppercase tracking-[0.08em] text-ink-3"><Icon className="size-3.5 text-accent" />{TRIGGERS[t.rule.trigger].short}</span>
                  <span className="mt-2 text-[15px] font-semibold leading-snug">{t.title}</span>
                  <span className="mt-1.5 flex-1 text-[13.5px] leading-relaxed text-ink-3">{t.text}</span>
                  <span className="mt-4 text-[13px] font-semibold text-accent group-hover:underline">Use this workflow</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </section>

      {(runs ?? []).length > 0 && (
        <section>
          <h2 className="mb-3 text-[15px] font-semibold">Recent activity</h2>
          <Card className="divide-y divide-line p-0">
            {(runs ?? []).map((r) => (
              <div key={r.id} className="flex items-start gap-3 px-5 py-3.5 text-[13.5px]">
                {r.ok ? <CircleCheck className="mt-0.5 size-4 shrink-0 text-good" /> : <CircleAlert className="mt-0.5 size-4 shrink-0 text-bad" />}
                <div className="min-w-0 flex-1">
                  <p><span className="font-medium">{r.rule_name}</span>{r.subject ? <span className="text-ink-3">{` · ${r.subject}`}</span> : null}</p>
                  <p className="text-ink-3">{r.detail}</p>
                </div>
                <time className="shrink-0 text-[12.5px] text-ink-3">{formatDateTime(r.created_at)}</time>
              </div>
            ))}
          </Card>
        </section>
      )}
    </div>
  );
}
