import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { redirect } from "next/navigation";
import { ONE_WEBSITE } from "@/lib/features";

export const ONE_WEBSITE_TAKEN = "Your account already has its website. To start again, delete it first under My website, Web address, Settings.";

/** The account's website, when it has one and accounts are limited to one (archived ones don't count). */
export async function existingWebsite(supabase: SupabaseClient, workspaceId: string): Promise<string | null> {
  if (!ONE_WEBSITE) return null;
  const { data } = await supabase.from("sites").select("id").eq("workspace_id", workspaceId).neq("status", "archived").limit(1);
  return (data?.[0]?.id as string | undefined) ?? null;
}

/** For pages that start a new website: once the account has its website, they open it instead. */
export async function leaveIfHasWebsite() {
  if (!ONE_WEBSITE) return;
  const { getCurrentSite } = await import("@/lib/current-site");
  if (await getCurrentSite()) redirect("/app/website");
}
