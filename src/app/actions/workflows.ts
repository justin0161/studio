"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { canEdit, getContext } from "@/lib/data";
import { appById } from "@/lib/apps/catalog";
import { normalizeAutomations, normalizeRule, type Rule } from "@/lib/apps/automations";
import { appsNeeded, workflowProblems } from "@/lib/workflows";
import { installApp, saveAppSettings } from "./apps";
import type { ActionResult } from "./sites";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

async function rulesOf(siteId: string): Promise<Rule[] | null> {
  const ctx = await getContext();
  const supabase = await createClient();
  const { data } = await supabase.from("site_apps").select("settings").eq("site_id", siteId).eq("app_id", "automations").eq("workspace_id", ctx.workspace.id).maybeSingle();
  return data ? normalizeAutomations(data.settings).rules : null;
}

function refresh() {
  revalidatePath("/app/workflows");
  revalidatePath("/app", "layout");
}

/**
 * Saves a workflow on a website. Adds any apps it needs first (Automations, where the event comes
 * from, and Contacts for tags and stages), so it works straight away. Moving a workflow to
 * another website removes it from the old one.
 */
export async function saveWorkflow(siteId: string, raw: unknown, fromSiteId?: string): Promise<ActionResult<{ id: string; added: string[] }>> {
  if (!UUID.test(siteId) || (fromSiteId && !UUID.test(fromSiteId))) return { ok: false, error: "Website not found." };
  const ctx = await getContext();
  if (!canEdit(ctx.role)) return { ok: false, error: "You don't have permission to change workflows in this workspace." };
  const rule = normalizeRule(raw);
  if (!rule) return { ok: false, error: "Choose what starts the workflow." };
  // normalizeRule drops unfinished steps; check what the person sent so nothing vanishes silently.
  const sent = (raw && typeof raw === "object" && Array.isArray((raw as { actions?: unknown }).actions)) ? (raw as { actions: Rule["actions"] }).actions : [];
  const problems = workflowProblems({ trigger: rule.trigger, actions: sent.length ? sent : rule.actions });
  if (problems.length) return { ok: false, error: problems[0] };
  if (rule.actions.length !== sent.length) return { ok: false, error: "One of the steps isn't valid. For messages to other apps, use an address from Slack, Discord, Teams, Google Chat, Zapier, Make, Pipedream or n8n." };

  const supabase = await createClient();
  const { data: installed } = await supabase.from("site_apps").select("app_id").eq("site_id", siteId).eq("workspace_id", ctx.workspace.id);
  const have = new Set((installed ?? []).map((a) => a.app_id));
  const added: string[] = [];
  for (const appId of appsNeeded(rule)) {
    if (have.has(appId)) continue;
    const r = await installApp(appId, siteId);
    if (!r.ok) return { ok: false, error: r.error };
    added.push(appById(appId)?.name ?? appId);
  }

  const rules = (await rulesOf(siteId)) ?? [];
  const at = rules.findIndex((x) => x.id === rule.id);
  if (at < 0 && rules.length >= 25) return { ok: false, error: "A website can have up to 25 workflows. Remove one you no longer need first." };
  const next = at >= 0 ? rules.map((x, i) => (i === at ? rule : x)) : [...rules, rule];
  const saved = await saveAppSettings("automations", siteId, { rules: next });
  if (!saved.ok) return { ok: false, error: saved.error };

  if (fromSiteId && fromSiteId !== siteId) {
    const old = await rulesOf(fromSiteId);
    if (old) await saveAppSettings("automations", fromSiteId, { rules: old.filter((x) => x.id !== rule.id) });
  }
  refresh();
  return { ok: true, id: rule.id, added };
}

export async function setWorkflowOn(siteId: string, id: string, on: boolean): Promise<ActionResult> {
  if (!UUID.test(siteId)) return { ok: false, error: "Website not found." };
  const rules = await rulesOf(siteId);
  if (!rules?.some((r) => r.id === id)) return { ok: false, error: "Workflow not found." };
  const saved = await saveAppSettings("automations", siteId, { rules: rules.map((r) => (r.id === id ? { ...r, enabled: on } : r)) });
  if (!saved.ok) return { ok: false, error: saved.error };
  refresh();
  return { ok: true };
}

export async function deleteWorkflow(siteId: string, id: string): Promise<ActionResult> {
  if (!UUID.test(siteId)) return { ok: false, error: "Website not found." };
  const rules = await rulesOf(siteId);
  if (!rules) return { ok: false, error: "Workflow not found." };
  const saved = await saveAppSettings("automations", siteId, { rules: rules.filter((r) => r.id !== id) });
  if (!saved.ok) return { ok: false, error: saved.error };
  refresh();
  return { ok: true };
}
