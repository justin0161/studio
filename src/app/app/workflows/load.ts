import { getContext, canEdit } from "@/lib/data";
import { createClient } from "@/lib/supabase/server";
import { appById, appIncluded, appPlanName } from "@/lib/apps/catalog";
import { normalizeBookings } from "@/lib/apps/bookings";
import { normalizeAutomations, type Rule } from "@/lib/apps/automations";
import type { BuilderSite } from "./WorkflowBuilder";

const APPS = ["automations", "contacts", "bookings", "reviews", "signups", "store", "events", "directory", "saas"];

/** Everything the workflow builder needs: the websites, what's installed on each, and what the plan includes. */
export async function loadBuilder() {
  const ctx = await getContext();
  const supabase = await createClient();
  const [{ data: sites }, { data: apps }] = await Promise.all([
    supabase.from("sites").select("id,name").eq("workspace_id", ctx.workspace.id).neq("status", "archived").order("updated_at", { ascending: false }),
    supabase.from("site_apps").select("site_id,app_id,settings").eq("workspace_id", ctx.workspace.id),
  ]);
  const list: BuilderSite[] = (sites ?? []).map((s) => {
    const mine = (apps ?? []).filter((a) => a.site_id === s.id);
    const booking = mine.find((a) => a.app_id === "bookings");
    return { id: s.id, name: s.name, installed: mine.map((a) => a.app_id), services: booking ? normalizeBookings(booking.settings).services.map((x) => x.name) : [] };
  });
  const plan = Object.fromEntries(APPS.map((id) => [id, { name: appById(id)?.name ?? id, included: appIncluded(ctx.plan, id), from: appPlanName(id) }]));
  const rulesFor = (siteId: string): Rule[] => normalizeAutomations((apps ?? []).find((a) => a.site_id === siteId && a.app_id === "automations")?.settings).rules;
  return { sites: list, plan, editable: canEdit(ctx.role), rulesFor };
}
