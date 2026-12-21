// Who's on the AI team. Everyone is hired until the owner fires them (table team_hires).
import type { SupabaseClient } from "@supabase/supabase-js";
import { TEAM, isAlwaysOn, type MemberId } from "@/lib/employees/roster";

export type HireableId = Exclude<MemberId, "caspa" | "maxxe">;
/** The teammates that can be hired and fired (Work Office App and Maxxe, who looks after your website, always stay). */
export const HIREABLE = TEAM.map((m) => m.id).filter((id) => !isAlwaysOn(id)) as HireableId[];
export const isHireable = (v: unknown): v is HireableId => typeof v === "string" && (HIREABLE as string[]).includes(v);

/** The fired teammates, from the workspace's rows. Unknown members are ignored. */
export function firedFrom(rows: { member: string; hired: boolean }[] | null | undefined): MemberId[] {
  return (rows ?? []).filter((r) => !r.hired && isHireable(r.member)).map((r) => r.member as MemberId);
}

export async function loadFired(supabase: SupabaseClient, workspaceId: string): Promise<MemberId[]> {
  const { data } = await supabase.from("team_hires").select("member,hired").eq("workspace_id", workspaceId);
  return firedFrom(data);
}
