"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { getContext } from "@/lib/data";
import { aiLive } from "@/lib/config";
import type { ActionResult } from "./sites";
import { FEEDBACK_KINDS } from "@/lib/points";
import { WEBSITE_LIMIT_ENABLED } from "@/lib/limits";

export async function submitFeedback(kind: string, message: string, page: string): Promise<ActionResult<{ points: number }>> {
  await getContext();
  if (!(kind in FEEDBACK_KINDS)) return { ok: false, error: "Pick what kind of feedback this is." };
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("submit_feedback", { p_kind: kind, p_message: String(message).slice(0, 4000), p_page: String(page).slice(0, 200) });
  if (error) return { ok: false, error: "Couldn't send your feedback. Please try again." };
  const r = data as { error?: string; points?: number };
  if (r.error) return { ok: false, error: r.error };
  revalidatePath("/app", "layout");
  return { ok: true, points: r.points ?? 0 };
}

export type RewardKind = "website_slot" | "ai_boost" | "plan_upgrade";

export async function redeemReward(reward: RewardKind): Promise<ActionResult<{ balance: number }>> {
  await getContext();
  if (reward !== "website_slot" && reward !== "ai_boost" && reward !== "plan_upgrade") return { ok: false, error: "Unknown reward." };
  // AI generations are free and unlimited in demo mode, so a boost would do nothing yet.
  if (reward === "ai_boost" && !aiLive()) return { ok: false, error: "AI is in demo mode, where generations are free. Save your points for when it's switched on." };
  // There's no website limit right now, so an extra slot would do nothing.
  if (reward === "website_slot" && !WEBSITE_LIMIT_ENABLED) return { ok: false, error: "There's no website limit right now, so you don't need an extra slot. Save your points for later." };
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("redeem_reward", { p_reward: reward });
  if (error) return { ok: false, error: "Couldn't use your points. Please try again." };
  const r = data as { error?: string; balance?: number };
  if (r.error) return { ok: false, error: r.error };
  revalidatePath("/app", "layout");
  return { ok: true, balance: r.balance ?? 0 };
}
