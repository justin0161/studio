import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import { getContext } from "@/lib/data";
import { LearnHome } from "./LearnHome";

export const metadata: Metadata = { title: "Learn" };

export default async function LearnPage() {
  const ctx = await getContext();
  const supabase = await createClient();
  const { data, error } = await supabase.from("learn_progress").select("lesson").eq("user_id", ctx.userId);
  if (error) throw new Error("Couldn't load your lessons.");
  return <LearnHome done={(data ?? []).map((r) => r.lesson as string)} />;
}
