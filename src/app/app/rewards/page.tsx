import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import { getContext } from "@/lib/data";
import { aiLive } from "@/lib/config";
import { requestOrigin } from "@/lib/apps/public";
import type { Rewards } from "@/lib/points";
import { RewardsView } from "./RewardsView";

export const metadata: Metadata = { title: "Work Office Points" };

export default async function RewardsPage() {
  const ctx = await getContext();
  const supabase = await createClient();
  const [{ data, error }, { count: sites }] = await Promise.all([
    supabase.rpc("get_rewards"),
    supabase.from("sites").select("id", { count: "exact", head: true }).eq("workspace_id", ctx.workspace.id).neq("status", "archived"),
  ]);
  if (error || !data) throw new Error("Couldn't load your Work Office Points.");
  return (
    <RewardsView
      data={data as Rewards}
      // eslint-disable-next-line react-hooks/purity -- server render, one timestamp per request
      now={Date.now()}
      inviteUrl={`${await requestOrigin()}/r/${(data as Rewards).code}`}
      aiLive={aiLive()}
      isGuest={ctx.isGuest}
      workspaceName={ctx.workspace.name}
      sitesUsed={sites ?? 0}
      maxWebsites={ctx.plan.max_websites}
    />
  );
}
