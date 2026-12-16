// Who's on the AI team. Everyone is hired until the owner fires them (table team_hires).
import type { SupabaseClient } from "@supabase/supabase-js";
import { TEAM, type MemberId } from "@/lib/employees/roster";

/** The teammates that can be hired and fired (Ghozio, the manager, always stays). */
export const HIREABLE = TEAM.map((m) => m.id) as Exclude<MemberId, "caspa">[];
export const isHireable = (v: unknown): v is Exclude<MemberId, "caspa"> => typeof v === "string" && (HIREABLE as string[]).includes(v);

/** The fired teammates, from the workspace's rows. Unknown members are ignored. */
export function firedFrom(rows: { member: string; hired: boolean }[] | null | undefined): MemberId[] {
  return (rows ?? []).filter((r) => !r.hired && isHireable(r.member)).map((r) => r.member as MemberId);
}

export async function loadFired(supabase: SupabaseClient, workspaceId: string): Promise<MemberId[]> {
  const { data } = await supabase.from("team_hires").select("member,hired").eq("workspace_id", workspaceId);
  return firedFrom(data);
}
